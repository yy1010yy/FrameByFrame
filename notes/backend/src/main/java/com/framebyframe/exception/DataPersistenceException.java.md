# DataPersistenceException.java

`DataPersistenceException(message, cause, loadFailure)` retains the cause and records whether loading failed. `loadFailure()` exposes the flag to `ApiHandler`, which sends 503 for a load failure and 500 for a failed save.
