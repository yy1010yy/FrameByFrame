# ScenesView.tsx

`ScenesView` manages one project's scenes and connects scene editing to the storyboard route.

The root `scenes-view` class scopes the design-1 project hero and scene-list/editor layout without changing project ownership, scene actions or navigation.

- `ScenesViewProps` carries the selected `projectId`, a back callback and `onOpenScene(sceneId, projectId)`. `ViewState` associates loading, error and ready project/scene data with the project ID. `messageFor(failure)` provides visible error text.
- `useEffect` loads `api.getProject(projectId)` and `api.listScenes(projectId)` together. Its cleanup guard ignores late responses; a project-ID mismatch renders loading instead of another project's data.
- `retryLoading()` repeats the paired reads. `startNewScene()` clears the editor. `startEditScene(scene)` seeds the editor from the selected saved record.
- `saveScene(fields)` calls the project-scoped create route or scene update route, then inserts or replaces only the returned stable scene ID in the current project's list.
- `deleteScene(sceneId)` calls the scene delete route and removes that scene after a successful 204. The inline confirmation reduces accidental deletion; failures stay visible in the scene-list panel.
- Scene cards show the returned scene details, open the storyboard with both IDs, or select the record for editing. `SceneEditor` owns the form draft and save feedback.
