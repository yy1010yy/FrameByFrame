# StoryboardService.java

`StoryboardService` owns the last saved storyboard in one Java server process.

- `StoryboardService(files)` loads and retains the committed snapshot or records the startup failure so the server can keep serving health checks.
- `requireAvailable()` checks the startup result. If loading failed, it throws the retained `DataPersistenceException`.
- `snapshot()` checks availability and returns a copy under the same lock as mutation. A caller can change the returned copy without modifying the committed state.
- `mutate(mutation)` holds the service lock across copying, invoking the mutation, saving and publishing. It saves an independent copy of the changed candidate, publishes that copy after a successful save, and returns the callback's result. A callback or save exception propagates and leaves the previous committed state available.
- `Mutation.apply(candidate)` performs a synchronous edit of the supplied candidate and returns the operation result. It can report invalid input, an invalid storyboard or a missing record through the existing checked exceptions.
