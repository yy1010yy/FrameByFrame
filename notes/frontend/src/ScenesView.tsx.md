# ScenesView.tsx

`ScenesView` shows the scene collection for one selected project and coordinates scene create, edit, delete and storyboard selection. It reuses the `Scene`, `SceneFields` types and existing `api.listScenes`, `createScene`, `updateScene` and `deleteScene` functions.

## Helpers and state

- `SceneListState` associates loading, error and ready results with the project ID requested. The render hides old project records while another project’s request is pending.
- `EMPTY_SCENE` supplies blank editor values, including blank optional dialogue.
- `messageFor(failure)` returns the user-facing `ApiError.message`, another `Error.message`, or a general fallback.
- `ScenesView` stores the loaded scene array, project-scoped list state and retry counter, editor mode and draft, form/action errors, and save/delete progress.

## `ScenesView({ project, onOpenScene })`

- Its `useEffect` calls `api.listScenes(project.id)` when the project ID or retry counter changes. Cleanup ignores late results from a prior project view. A successful empty array is rendered separately from loading and failure.
- `retryLoading()` puts the current project list back into loading state and repeats the request.
- `startNewScene()` opens a clean editor. `startEditing(scene)` fills it from the selected saved record, translating nullable dialogue to an editable blank string. `closeEditor()` clears the editor after cancellation or a successful save.
- `saveScene(event)` checks the required title, description, location and time of day, then calls `api.createScene(project.id, fields)` or `api.updateScene(scene.id, fields)`. Blank dialogue is omitted so the backend stores it as unset. Success inserts or replaces the returned scene; request failure leaves the draft open with an error.
- `deleteScene(scene)` calls `api.deleteScene(scene.id)`. It removes only the selected ID from local state after the empty 204 succeeds, and reports errors without removing the record.
- The scene card’s Open storyboard action calls `onOpenScene(scene.id, project.id)`, which carries both stable IDs into the app route and workspace. Edit and Delete remain scoped to each scene ID.
- The view offers loading, list failure with Retry, successful empty state and actual API records. The editor stays available beside each state so users can create or correct scene details.
