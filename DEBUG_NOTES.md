# Debug Notes

These are implementation issues found while building and reviewing the user flows. They were identified from the state and request paths in the code; no claim is made that a deployed environment was exercised.

## 1. The pending question disappeared while an answer was loading

- **Problem:** The chat UI clears the composer as soon as a request starts, so a loading message that reads from the composer state shows a blank question.
- **Root cause:** The same state was used for both the editable input and the submitted request display.
- **Investigation:** Followed the submit handler through the `asking` render and saw that `setQuestion('')` runs before the loading view reads the question.
- **Solution:** Keep the submitted text in a separate `pendingQuestion` state until the request finishes. The composer can now clear immediately while the loading message retains the question.

## 2. Selecting an invalid replacement could leave an earlier file queued

- **Problem:** If a valid file was selected and then replaced with a file of an unsupported type or size, the old file could remain selected while an error was shown.
- **Root cause:** The invalid-file branch set an error but did not clear the previous `File` state.
- **Investigation:** Reviewed the picker and drag-and-drop paths, which share the same `chooseFile` function, and checked how the upload button reads `file`.
- **Solution:** Clear the current selection before showing an extension or size error. The upload action remains disabled until a valid file is selected.

## 3. A fast library search could show stale results

- **Problem:** Overlapping search requests can finish out of order, allowing an older response to overwrite the result for the latest query.
- **Root cause:** Debouncing limits request frequency but does not guarantee response order.
- **Investigation:** Traced the debounced search effect and API completion path. Also checked the initial loading state so a query entered during the first list request is not skipped.
- **Solution:** Track a monotonically increasing request number and only apply the result or loading state from the newest request. The first query effect is skipped because the initial list load already covers it.

## 4. Invalid UTF-8 text uploads need a useful response

- **Problem:** A binary file renamed to `.txt` or malformed text can fail during decoding and otherwise surface as an internal server error.
- **Root cause:** `TextDecoder` throws before a document can be saved.
- **Investigation:** Followed the text extraction exception through the async route and central error handler.
- **Solution:** Convert decode failures into a `422` response explaining that the file should be saved as UTF-8. No partially extracted document is created.

## 5. Starting a second API process on the same port

- **Problem:** Starting the API while another instance is listening on port 4000 raises `EADDRINUSE` and previously printed an unhandled server error stack.
- **Root cause:** A compiled API process was still running from an earlier `npm run start` command.
- **Investigation:** Checked the listener for port 4000 and found an existing `node dist/index.js` process launched by npm.
- **Solution:** The API now prints a direct port-conflict message and exits cleanly. Stop the older process with `Ctrl+C`, or configure a free `PORT` and matching client `VITE_API_URL` as described in the README.
