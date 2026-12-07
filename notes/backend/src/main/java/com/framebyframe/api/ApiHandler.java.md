# ApiHandler.java

Adapts a JDK `HttpExchange` to the application dispatcher.

- `ApiHandler(dispatcher)` stores the required `Dispatcher` callback and rejects null.
- `handle(exchange)` obtains a response from `responseFor`, sends it, and closes the exchange even if sending fails.
- `responseFor(exchange)` checks the `/api` path boundary, strips the prefix, and forwards the method, remaining path and body stream. It translates invalid input to 400, missing records or routes to 404, storyboard conflicts to 409, provider errors to 502, storage load failures to 503 and other storage failures to 500.
- `Dispatcher.dispatch(method, path, body)` is the functional interface implemented by the route code. It returns an `ApiResponse` and can propagate application exceptions for the handler to translate.
