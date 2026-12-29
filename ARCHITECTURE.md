# Architecture

## Project structure

```text
client/
  src/auth/          Authentication context and session lifecycle
  src/components/    App shell, logo, route guard
  src/lib/           API client and formatting helpers
  src/pages/         Sign-in, dashboard, library, document chat, history
  src/styles.css     Responsive design system and page styles
server/
  src/config/        Validated environment and database connection
  src/controllers/   REST route handlers
  src/middleware/    JWT guard and central error responses
  src/models/        User, document, and conversation schemas
  src/services/      Authentication, extraction, and answer generation
compose.yaml         Local MongoDB service
```

The client uses React Router for page transitions and a small authentication context for the current user. `client/src/lib/api.ts` adds the current bearer token and normalizes network and API errors. The server uses Express routers, Mongoose models, and services for the pieces that can be reused independently from HTTP handlers.

## Request flow

```mermaid
flowchart LR
  Browser[React client] -->|JSON or multipart + JWT| API[Express API]
  API --> Auth[JWT guard and validation]
  Auth --> Mongo[(MongoDB)]
  API --> Extract[PDF / TXT / Markdown extraction]
  Extract --> Mongo
  API --> Answer[Answer service]
  Answer -->|Configured key| LLM[OpenAI API]
  Answer -->|No key| Local[Ranked local passages]
  Answer --> Mongo
```

## Data model

- **User** stores a display name, normalized unique email address, and bcrypt password hash. The hash is excluded from ordinary Mongoose reads.
- **KnowledgeDocument** stores the owner reference, original display filename, file extension and MIME type, byte size, extracted text, upload timestamp, word count, and PDF page count when available. Extracted text is excluded by default and selected only for the owned document preview and question-answering paths.
- **Conversation** stores the owner and document references, question, answer, provider label (`openai` or `local`), and timestamp. Deleting a document removes its conversations as well.

Indexes support owner-scoped recent lists, document name lookup, and text search fields. The current endpoints cap result lists at 100 records.

## Authentication and authorization

Signup validates input, lowercases the email address, hashes the password with bcrypt, and returns a signed JWT. Login compares the supplied password with the stored hash and returns the same session shape. The token subject contains the user ID and expires after the configured lifetime.

Protected routes validate the bearer token and attach its subject as `request.userId`. Each data query includes that ID as an owner condition, including document reads, deletes, questions, and history. This keeps authorization close to the data access and avoids trusting owner IDs from request bodies.

## Upload and answer flow

The upload route accepts one in-memory file, checks the extension and MIME type, and enforces a 10 MB ceiling. PDF text is read with `pdf-parse`; TXT and Markdown are decoded as UTF-8. Empty or unreadable files return a clear client error. Only normalized extracted text and metadata are written to MongoDB.

For questions, the server first loads the document with both the document ID and authenticated owner. If an OpenAI key is configured, the answer service sends the question and a bounded document context to the chat completions endpoint, with instructions to stay within the supplied text. Without a key, it ranks paragraphs by terms from the question and returns the best matches. Both responses are saved as conversations with the provider recorded for display.

## Major engineering decisions

- Keep the client and server in one npm workspace so the project installs and builds from the root.
- Keep binary uploads out of MongoDB and process them in memory for this assessment sized application. This avoids a second storage service, while making upload size limits important.
- Use an optional LLM key so reviewers can run the application without a paid external account. The UI and history identify local passage search separately from model output.
- Use one central API error format and explicit status codes for validation, ownership misses, upload parsing, and AI failures.
- Use a custom CSS design system rather than requiring a runtime style service or remote UI assets.

## Scaling path

For long files, split extracted text into overlapping chunks, store chunk metadata, compute embeddings, and retrieve only the most relevant chunks. Include page or section citations in stored answers. Move original files to private object storage, persist upload jobs, and process extraction asynchronously. Add cursor pagination and indexes based on query plans, then consider a dedicated search service when MongoDB text indexes are no longer sufficient. Production deployment should also use managed secrets, TLS, structured logs, metrics, backups, and a restrictive CORS origin.

In production the Express service can serve the Vite `client/dist` bundle from the same origin as `/api`. This avoids separate frontend and API origin configuration for a single-service deployment. The service binds to the platform-provided `PORT` on `0.0.0.0`; MongoDB must be a reachable managed instance rather than the local development default.
