# vite.config.ts

Vite reads this configuration when it starts the frontend development server and when it builds the app.

- `plugins` enables the React plugin for JSX transformation and React Fast Refresh.
- `server.proxy['/api']` forwards development requests with the `/api` prefix to `http://127.0.0.1:8080`, matching the Java server's default loopback port. `changeOrigin` sets the proxied request's host header for the backend. The API paths are preserved.

Production serving must route `/api` to the Java service through the deployment's web server or hosting configuration; this Vite development proxy applies only to the dev server.
