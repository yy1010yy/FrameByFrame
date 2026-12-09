# StoryboardWorkspace.tsx

`StoryboardWorkspace` opens or resumes one saved scene. The caller supplies its stable scene ID and a back callback; the scene list added by FE-04 can mount this component with the selected ID.

## Types and helpers

- `WorkspaceState` associates loading, error and ready data with a `sceneId`. Ready state contains the saved `Scene` and its ordered `Shot[]`.
- `StoryboardWorkspaceProps` contains the selected `sceneId`, navigation callback `onBack`, and optional `onRequestBreakdown` callback for the next review step.
- `messageFor(failure)` returns the API error message when available, another `Error.message` when present, or a general retry message.

## `StoryboardWorkspace`

- `useEffect` requests `api.getScene(sceneId)` and `api.listShots(sceneId)` together whenever the selected scene or retry counter changes. It commits the pair only while that scene's effect remains current; cleanup ignores late responses after switching scenes.
- The displayed state is checked against the current prop ID. If the parent switches scenes before the next response arrives, the workspace shows loading rather than the previous scene's information.
- `retryLoading()` restores loading for the current scene and starts both reads again.
- The view shows scene title, description, location, time of day and optional dialogue. It renders shots in backend order and uses each stable shot ID as the React key.
- For a scene with no shots, the workspace displays a camera-plan empty state and a breakdown action. If the parent supplies `onRequestBreakdown`, the action delegates the selected scene ID; otherwise it confirms that the saved scene is ready for the next review step.
- Loading and request failures have separate states. A failure includes a retry action and never appears as an empty storyboard.

## URL entry point

`App` recognizes `?sceneId=<id>` as a direct resume link. FE-04 can later navigate by setting the selected scene ID and use the same workspace component.
