# App.tsx

`App` is the frontend entry shell. It provides the shared header and footer, chooses the project, scene-list or storyboard screen, and stores navigation identifiers in the browser query string so a scene can be reopened directly.

- `AppRoute` is the discriminated route state: project library, project scene list, or storyboard with its scene ID and optional project ID.
- `readRoute()` reads `projectId` and `sceneId` from the current URL. A scene ID opens the storyboard, a project ID opens its scene list, and no IDs opens the project library.
- `App()` listens for browser `popstate` changes and renders `ProjectsView`, `ScenesView` or `StoryboardWorkspace`. `navigate(route)` updates the query string with `history.pushState` and changes the rendered screen. `openStoryboard(sceneId, projectId)` carries both backend-owned IDs into the storyboard route. `backFromStoryboard(projectId)` returns to the scene list when the project is known, or to the library for an unscoped deep link.

The application starts at the projects view. It does not create records or use placeholder project data; the views load records from `api.ts`.
