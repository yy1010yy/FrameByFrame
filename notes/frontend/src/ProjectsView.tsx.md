# ProjectsView.tsx

`ProjectsView` is the first screen and manages the backend project collection.

The root `projects-view` class scopes the design-1 hero and decorative treatment. The page title is presentation text; the project list, editor, API calls and feedback remain record-driven.

- `ProjectsViewProps.onOpenProject(projectId)` passes the selected Java-owned ID to the application shell.
- `ProjectDraft` contains only editable project fields; `blankDraft` initializes the create form. `messageFor(failure)` returns an API or JavaScript error message for visible feedback.
- `useEffect` calls `api.listProjects()` on mount and retry. A cleanup guard ignores a late response after unmount. The view separates loading, request failure, successful empty state and populated results.
- `retryLoading()` restores loading feedback and repeats the list request.
- `startCreate()` clears the editor for a new project. `startEdit(project)` copies the selected record's editable fields into the form.
- `saveProject(event)` prevents native navigation, calls create or update with only `title`, `genre` and `synopsis`, and updates the list from Java's returned record. A failure keeps the draft and displays the message beside the form.
- `deleteProject(projectId)` calls the Java delete route, removes the project locally after a successful empty 204, and retains an error if the request fails. The interface confirms deletion before calling it.
- The project card's open action calls `onOpenProject`; edit and delete controls operate on the stable project ID. No project records are fabricated in the frontend.
