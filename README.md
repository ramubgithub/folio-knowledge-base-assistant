# Folio — AI-Powered Knowledge Base Assistant

Folio is a private workspace for uploading reference documents and asking questions about their contents. It includes account registration and login, a searchable document library, document preview, document-grounded Q&A, searchable conversation history, and a small activity dashboard.

The implementation follows the assessment stack: React and TypeScript in the browser, an Express and TypeScript API, MongoDB with Mongoose, JWT authentication, and an optional OpenAI integration. Without an OpenAI key, Folio uses a clearly labelled local passage search so the core flow can be explored with no AI service account.

## What is included

- Email and password registration and login, with bcrypt password hashes and expiring JWTs.
- Private PDF, TXT, and Markdown uploads up to 10 MB. Extracted text and upload metadata are stored in MongoDB.
- Document detail view with extracted-text preview and document-grounded questions.
- Conversation persistence, document and conversation search, and a dashboard with document, question, and word counts.
- Responsive empty, loading, and error states, request validation, upload limits, rate limits, and ownership checks.
- Docker Compose configuration for a local MongoDB instance.

## Requirements

- Node.js 20 or later and npm.
- MongoDB 7 or later, either installed locally or started with Docker Compose.
- An OpenAI API key only if you want model-generated answers. Local passage search is enabled when no key is configured.

## Setup

1. Start MongoDB. With Docker installed, run from the project root:

   ```bash
   docker compose up -d mongo
   ```

   Or use an existing MongoDB instance.

2. Install workspace dependencies:

   ```bash
   npm install
   ```

3. Create the API environment file:

   ```powershell
   Copy-Item server/.env.example server/.env
   ```

   On macOS or Linux, use `cp server/.env.example server/.env`.

4. Set `JWT_SECRET` in `server/.env` to a private random value at least 24 characters long. The sample value is only for local development. Keep `OPENAI_API_KEY` empty to use local passage search, or add your key to enable OpenAI answers.

5. Start the API and web app together:

   ```bash
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173). The API listens on port `4000` and exposes a health endpoint at `/api/health`.

### Port 4000 is already in use

Stop the older API process in the terminal that started it with `Ctrl+C`, then rerun `npm run dev`. To keep the older process running, set `PORT=4001` in `server/.env`, set `VITE_API_URL=http://localhost:4001/api` in `client/.env`, and restart the dev processes.

## Environment variables

The API reads `server/.env`. The browser client optionally reads `client/.env` at build time.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `4000` | API port |
| `CLIENT_URL` | `http://localhost:5173` | Allowed browser origin for CORS |
| `MONGODB_URI` | Local MongoDB URL | MongoDB connection string |
| `JWT_SECRET` | Development-only sample | Secret used to sign session tokens |
| `JWT_EXPIRES_IN` | `7d` | JWT lifetime |
| `OPENAI_API_KEY` | Empty | Optional key for model answers |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model sent to the OpenAI chat completions API |
| `VITE_API_URL` | `http://localhost:4000/api` | Optional client API base URL |

Never commit `.env` files or production secrets.

## Useful commands

```bash
npm run dev       # Start the API and client in watch mode
npm run build     # Build both workspaces
npm start         # Start the compiled API (build first)
npm run dev:api   # Start only the API
npm run dev:web   # Start only the client
```

## Live deployment

The API serves the built client from the same origin in production, so the client and API can run as one Node web service. This repository includes a [Render Blueprint](./render.yaml) with the following settings:

- **Build command:** `npm ci && npm run build`
- **Start command:** `npm start`
- **Health check:** `/api/health`
- **Build environment:** `VITE_API_URL=/api`
- **Runtime environment:** `NODE_ENV=production`, a generated `JWT_SECRET`, and an Atlas `MONGODB_URI`

To deploy it, push the repository to GitHub, open Render, create a **Blueprint Instance**, and select this repository. Render reads `render.yaml`, generates `JWT_SECRET`, and asks you to enter `MONGODB_URI`. Create an Atlas database user and add an appropriate hosting network entry before deploying. The service deploys on the free plan; its database remains in Atlas. The local Atlas URI shape is shown as a commented example in `server/.env.example`; keep the completed URI only in `server/.env` or the hosting provider's secret settings.

The server binds to `0.0.0.0` and the host-provided `PORT`. Atlas also requires a database user and an appropriate network access list entry for the hosting service. Keep the connection string and JWT secret in the host's secret settings, not in Git. See the [Atlas application connection guide](https://www.mongodb.com/docs/atlas/driver-connection/).

The repository needs to be pushed to GitHub and connected to Render before it can receive a public URL. The source code is ready, but this workspace does not have a Render account connected.

### Vercel

**Live deployment:** [folio-knowledge-base-assistant.vercel.app](https://folio-knowledge-base-assistant.vercel.app/)

The repository includes a Vercel configuration for the Vite client and the Express API. Import the GitHub repository into Vercel and deploy from the repository root. Set these production environment variables in the Vercel project before deployment:

- `MONGODB_URI`: a reachable MongoDB Atlas connection string.
- `JWT_SECRET`: a private random value at least 24 characters long.
- `OPENAI_API_KEY`: optional; leave empty to use local passage search.

The client uses the same-origin `/api` path in production. Vercel runs the Express app as a function and the app connects to MongoDB on request. MongoDB Atlas must allow connections from the deployed service.

## API overview

All routes are prefixed with `/api`.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | Public | Create an account |
| `POST` | `/auth/login` | Public | Start a session |
| `GET` | `/auth/me` | JWT | Read the current account |
| `POST` | `/auth/refresh` | JWT | Issue a fresh session token |
| `GET` | `/documents?q=` | JWT | List and search owned documents |
| `POST` | `/documents` | JWT | Upload a PDF, TXT, or Markdown file (`file` multipart field) |
| `GET` | `/documents/:documentId` | JWT | Read an owned document and its extracted text |
| `DELETE` | `/documents/:documentId` | JWT | Delete an owned document and its conversations |
| `POST` | `/ask` | JWT | Ask a question about an owned document |
| `GET` | `/history?q=&documentId=` | JWT | Search and filter owned conversations |
| `GET` | `/dashboard` | JWT | Read workspace metrics and recent activity |
| `GET` | `/health` | Public | Check API availability |

Authenticated requests send `Authorization: Bearer <token>`. Error responses use `{ "error": { "code", "message" } }`.

## Design decisions and limits

- Each document and conversation is scoped to its owner in database queries. A valid ID alone is not enough to access another account's data.
- Passwords use bcrypt. The API validates request bodies with Zod, limits uploads to 10 MB, and applies rate limits to sign-in and question routes.
- Uploaded bytes are processed in memory. The database keeps the extracted text and metadata; the original binary file is not retained.
- PDFs must contain selectable text. Scanned PDFs need OCR, which is not included in this version.
- The OpenAI path sends at most the first 16,000 characters of extracted document text in one request. Retrieval with chunking and embeddings would be a better fit for long documents.
- If no OpenAI key is configured, the app returns passages ranked by words from the question and labels the response `LOCAL SEARCH`. This fallback is not a generative model.
- The list and history endpoints return the latest 100 matching records. Cursor pagination and background indexing are sensible next steps for larger libraries.

## Next improvements

Add automated API and component tests, chunked retrieval with citations, OCR for scanned PDFs, pagination, object storage for original files, and deployment-specific monitoring and secret management. See [ARCHITECTURE.md](./ARCHITECTURE.md) for the system outline and scaling notes.

## Submission documents

- [AI_USAGE.md](./AI_USAGE.md)
- [DEBUG_NOTES.md](./DEBUG_NOTES.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
