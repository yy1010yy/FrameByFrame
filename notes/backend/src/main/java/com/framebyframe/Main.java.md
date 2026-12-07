# Main.java

Starts the local Java HTTP server and connects it to the API handler.

- `Main()` is private because startup uses static methods.
- `main(args)` reads the port from the first argument or uses `DEFAULT_PORT` (8080). The second argument can select a data directory. The default is `.framebyframe` in the Java user's home directory. It creates one `StoryboardService` to load and manage that directory, logs any load failure locally, and passes an `ApiRoutes` dispatcher using that service to `ApiHandler`.
- `start(port, handler)` binds to `127.0.0.1`, registers `/api`, starts the server and returns it. Startup I/O failures propagate to the caller.
