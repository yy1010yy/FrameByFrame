# ProjectsView.tsx

`ProjectsView` provides the project library and project detail screen. It uses the typed `api` module for Java requests and keeps drafts, loading feedback and operation feedback in React state. The selected project detail embeds `ScenesView`, which loads and edits only that project’s scenes and sends storyboard selection back to `App`.

## Helpers and state

- `LoadState` distinguishes an in-progress project list request, a successful result and a failed request. An empty project message is shown only in the successful state.
- `EMPTY_FIELDS` supplies blank title, genre and synopsis values for a new project form.
- `messageFor(failure)` returns `ApiError.message` for backend and connection errors, uses another `Error.message` when available, and otherwise provides a general message.
- The `ProjectsView` state holds saved projects, list loading and retry state, the editable form draft, the currently opened project, and progress or feedback for open, save and delete operations.

## `ProjectsView()` handlers and rendering

- Its `useEffect` calls `api.listProjects()` when the view mounts or the retry counter changes. It ignores late results after cleanup, stores successful records, and keeps failures separate from the empty list state.
- `retryLoading()` restores the loading state and increments the retry counter so the list request runs again.
- `startNewProject()` resets the draft and opens the create form. `startEditing(project)` fills the draft from the selected saved record, returns from details to the list, and opens the edit form. `closeForm()` closes and resets the editor.
- `saveProject(event)` checks that the title has non-whitespace content, keeps the form open and shows feedback on invalid input, then calls `api.createProject` or `api.updateProject` with only title, genre and synopsis. On success it inserts or replaces the returned record and closes the form. On failure it displays the usable request message and preserves the draft.
- `openProjectDetails(project)` fetches the current record by ID with `api.getProject`, then renders its saved title, genre and synopsis. A failed read leaves the library in place and shows the error.
- `deleteProject(project)` calls `api.deleteProject`, removes only the deleted ID from the local list after success, and shows errors without removing the record when the request fails.
- `ProjectsView({ onOpenScene })` receives the route callback from `App` and forwards it through `ProjectDetails` to `ScenesView`.
- The main render distinguishes loading, load failure with a retry action, successful empty state and the project-card list. Each project card offers open, edit and a two-step delete action. The create/edit form and project detail screen are separate components below.

## `ProjectForm`

`ProjectForm` receives the current draft, edit mode, request state and callbacks. It renders controlled title, genre and synopsis inputs, keeps the draft available after a blank-title validation error, reports request failures with an alert role and disables controls during a save. The title is required in the UI; genre and synopsis remain optional to match the backend rules.

## `ProjectDetails`

`ProjectDetails` renders the saved project's title, genre, synopsis and ID after an explicit open request. Its callbacks return to the list or start editing the shown record. It renders `ScenesView` keyed by project ID so scene requests and drafts do not carry over when a different project opens.
