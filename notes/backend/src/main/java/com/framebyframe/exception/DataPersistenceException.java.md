# DataPersistenceException.java

`DataPersistenceException(message, cause, loadFailure)` retains a `FileStore` validation or I/O failure and records whether loading failed. `loadFailure()` exposes the flag to `ApiHandler`, which sends 503 for a load failure and 500 for a failed save. `StoryboardService` keeps the startup failure available to subsequent data requests.
