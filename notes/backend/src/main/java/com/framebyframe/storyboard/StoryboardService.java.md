# StoryboardService.java

`StoryboardService` owns the last saved storyboard in one Java server process.

- `StoryboardService(files)` loads and retains the committed snapshot or records the startup failure so the server can keep serving health checks.
- `requireAvailable()` checks the startup result. If loading failed, it throws the retained `DataPersistenceException`.
- `snapshot()` checks availability and returns a copy under the same lock as mutation. A caller can change the returned copy without modifying the committed state.
- `listProjects()` returns the occupied project slots in their saved order under the service lock. `getProject(id)` returns the immutable project with that ID or throws `RecordNotFoundException`. Both check availability.
- `createProject(title, genre, synopsis)` validates the input, generates a UUID and appends the new project through `mutate`. It returns the saved project.
- `updateProject(id, title, genre, synopsis)` validates the input and replaces the project with the same ID through `mutate`. A missing ID throws `RecordNotFoundException`.
- `deleteProject(id)` removes the project and all of its scenes and shots in one mutation. It throws `RecordNotFoundException` for an unknown project. If saving fails, the previous records remain committed.
- `validateProjectFields(title, genre, synopsis)` requires a nonblank title and requires both genre and synopsis to be supplied. It throws `InvalidInputException` if a check fails.
- `listScenes(projectId)` checks availability and the parent project's existence and returns the committed scenes for that project in storage order under the service lock. A missing project throws `RecordNotFoundException`. `getScene(id)` also reads under the service lock and returns the committed immutable scene or throws for a missing ID.
- `createScene(projectId, title, description, location, timeOfDay, dialogue)` validates the editable fields and resolves the parent inside the mutation so a concurrent project deletion cannot leave an orphan. It assigns a UUID and saves the scene with the supplied optional dialogue and null visual context. A missing parent throws `RecordNotFoundException`.
- `updateScene(id, title, description, location, timeOfDay, dialogue)` validates the replacement fields and looks up the current scene inside the mutation. It replaces the editable values while retaining the scene ID, project ID and visual context. Null dialogue clears the saved dialogue. It throws `RecordNotFoundException` if the scene is missing and returns the updated scene after a successful save.
- `deleteScene(id)` removes one scene and its shots through `mutate`. The same `removeSceneWithShots(candidate, sceneId)` helper removes each descendant scene when deleting a project. The helper throws `RecordNotFoundException` for a missing scene and operates only on the candidate so both deletion routes publish their changes in one save.
- `validateSceneFields(title, description, location, timeOfDay)` requires a nonblank title and supplied strings for the other three fields. It throws `InvalidInputException` when a required value is missing or the title is blank. Dialogue is optional.
- `mutate(mutation)` holds the service lock across copying, invoking the mutation, saving and publishing. It saves an independent copy of the changed candidate, publishes that copy after a successful save, and returns the callback's result. A callback or save exception propagates and leaves the previous committed state available.
- `Mutation.apply(candidate)` performs a synchronous edit of the supplied candidate and returns the operation result. It can report invalid input, an invalid storyboard or a missing record through the existing checked exceptions.
