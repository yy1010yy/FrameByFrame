# Main.java

Starts the local Java HTTP server and connects it to the API handler.

- `Main()` is private because startup uses static methods.
- `main(args)` reads an optional port from the first argument, defaults to `DEFAULT_PORT` (8080), passes `Main::dispatch` to `ApiHandler`, and prints the listening address.
- `start(port, handler)` binds to `127.0.0.1`, registers `/api`, starts the server and returns it. Startup I/O failures propagate to the caller.
- `dispatch(method, path, body)` returns a 200 JSON response containing `{"status":"ok"}` for `GET /health`. The handler has already removed `/api` from the path. Other requests raise `RecordNotFoundException`.
