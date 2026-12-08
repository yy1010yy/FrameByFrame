# App.tsx

`App` is the React entry component for the frontend. It loads the shared project view stylesheet, keeps `ProjectsView` mounted while a storyboard is open, and routes scene selection to `StoryboardWorkspace`.

## Component

- `SceneRoute` stores the selected scene ID for a workspace route. `readSceneRoute()` reads an optional `sceneId` from the URL so direct scene links still resume in the workspace.
- `App()` passes `openScene` to `ProjectsView`. That handler pushes `sceneId` and `projectId` into browser history and opens `StoryboardWorkspace`. The project view remains mounted inside a hidden wrapper so its selected project and scene list survive the trip to the workspace.
- `closeScene()` returns through browser history when the workspace was opened from the selected project; a direct scene link instead clears the scene query and returns to the projects view. A `popstate` listener synchronizes route state for browser Back and Forward navigation and is removed on unmount.
