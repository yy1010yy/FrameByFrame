# Project instructions

## Maintain the shared code notes

Whenever you change a source, test, or configuration file under `backend/` or `frontend/`, maintain its companion under `notes/` as part of the same change. Keep the full project-relative path and append `.md` to the original filename. For example, `backend/pom.xml` maps to `notes/backend/pom.xml.md`.

- When adding a file, create its companion. Explain the file’s purpose and the role of each method, function, or component. For configuration files, explain the settings and which tool reads them.
- When editing a file, review its companion against the resulting implementation. Update any affected explanations, including inputs, outputs, side effects, and error handling.
- When moving or renaming a file, move its companion to match and correct any affected references. When deleting a file, remove its companion.

Before finishing, check each added, modified, moved, or deleted backend and frontend file in your change against its note. Include the companion changes alongside the implementation in any commit or pull request. Generated build output and installed dependencies are outside the scope of these notes.
