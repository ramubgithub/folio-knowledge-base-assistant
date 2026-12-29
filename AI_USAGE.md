# AI Usage

## Tools used

OpenAI Codex (ChatGPT) was used as a development assistant. It reviewed the supplied assessment, proposed the project structure, and helped generate the initial client, API, styles, and documentation in this repository.

The application can optionally call the OpenAI API at runtime when `OPENAI_API_KEY` is set. That integration is separate from the development assistant. With no key, the app uses a local passage search and labels that mode in the UI.

## How AI was used

- Converted the assessment PDF into a checklist of required features and deliverables.
- Drafted the React and Express workspace structure, Mongoose schemas, authentication flow, document extraction, answer service, and responsive interface.
- Reviewed the generated implementation for ownership checks, input validation, error states, and documentation gaps.
- Helped write the setup, architecture, and debugging notes.

## Example prompts

- “Build me a project with proper [submission documents]” with the provided assessment email and PDF.
- “Implement the assessment as a React/TypeScript client with an Express/TypeScript API, MongoDB persistence, JWT authentication, document-grounded Q&A, and the required submission docs.”
- “Review the upload, ownership, and error-handling paths and document real implementation issues and their fixes.”

## AI-generated code and review

Most of the initial code in this repository was generated with Codex assistance, including the workspace manifests, server routes and services, client pages and styles, and the Markdown documents. No independent user-authored code changes were recorded during this generation session. The candidate should review the code, make any changes they consider necessary, and update this file so it accurately describes their own review and contributions before submitting.

One generated styling choice initially imported fonts from Google Fonts at runtime. That dependency was removed; the interface now uses system fonts and does not need an external font request.

The implementation was reviewed against the assessment requirements and its data access paths. The project build should be run in an environment with npm dependencies installed. No runtime OpenAI response was used to validate the answer service, and the local answer mode is intentionally described as passage search rather than model output.

## Verification approach

- Check that each document and conversation query includes the authenticated owner.
- Check request schemas, file extension/MIME allowlists, the 10 MB upload limit, and centralized error responses.
- Run the documented local setup and build commands after installing dependencies and starting MongoDB.
- If an OpenAI key is supplied, ask questions whose answers are present and absent from the uploaded file and confirm the response stays within the file's contents.
