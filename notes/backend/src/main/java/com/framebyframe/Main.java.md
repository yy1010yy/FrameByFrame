# Main.java

Starts the local Java HTTP server and connects it to the API handler.

- `Main()` is private because startup uses static methods.
- `main(args)` reads the port from the first argument or uses `DEFAULT_PORT` (8080). The second argument can select a data directory. The default is `.framebyframe` in the Java user's home directory. It creates one `StoryboardService` to load and manage that directory, logs any load failure locally, and starts the server with the service available to the dispatcher.
- `start(port, handler)` binds to `127.0.0.1`, registers `/api`, starts the server and returns it. Startup I/O failures propagate to the caller.
- `dispatch(method, path, storyboard)` returns a 200 JSON response containing `{"status":"ok"}` for `GET /health`. A data route with an unavailable store raises the retained `DataPersistenceException`, which the handler maps to 503. Requests with no registered operation raise `RecordNotFoundException`.
- `isDataPath(path)` recognises the `/projects`, `/scenes` and `/shots` API-relative path segments and their child paths.
