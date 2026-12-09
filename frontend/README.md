# FrameByFrame frontend

The frontend is a React and TypeScript application built with Vite. It reads and saves projects, scenes and storyboard shots through the Java API.

## Run locally

1. Start the Java backend on its default loopback address, `http://127.0.0.1:8080`.
2. From this directory, install packages if needed and start the development server:

   ```sh
   npm install
   npm run dev
   ```

Vite forwards relative `/api` requests to the Java service. The frontend does not store or send AI provider credentials.

## Build and lint

```sh
npm run build
npm run lint
```
