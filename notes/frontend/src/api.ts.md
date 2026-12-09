# api.ts

`api.ts` defines the public TypeScript boundary between React views and the Java HTTP API. It sends same-origin `/api` requests, so Vite can forward them to the loopback backend during development.

## Record and input types

- `FilmProject` describes the JSON project record, including the Java-owned ID.
- `Scene` describes the public scene record, including its parent ID and nullable `dialogue` and `visualContext` values.
- `Shot` describes the public shot record, including its ordered number and `imageUrl: string | null`. It deliberately has no local filesystem path field.
- `SceneExport` describes the backend response to a scene export and exposes its backend-relative `reportPath`.
- `FilmProjectFields` contains only the editable project fields accepted by create and update.
- `SceneFields` contains only editable scene fields; dialogue may be omitted or sent as a string or `null`.
- `ShotChanges` contains only fields accepted by the shot PATCH route. A public shot may have a null `frameDescription`, but a patch takes a string; an empty string clears it.

## Error and request helpers

- `ApiError` extends `Error` with the backend error code and HTTP status. Views can display its `message`; network failures use `SERVER_UNREACHABLE` with a retry-oriented message.
- `isRecord(value)` narrows a parsed JSON value to a non-array object before reading the backend error shape.
- `pathSegment(id)` URL-encodes a record ID before adding it to a route.
- `request<T>(path, init)` sends a request under `/api`, sets JSON content type when a body exists, returns `undefined` for a 204 without reading its body, parses JSON responses, preserves backend `{error, message}` failures, and converts connection failures and proxy 502/503 responses without a backend error body into a retry-oriented `ApiError`.
- `jsonRequest(method, fields)` serializes the explicitly assembled editable fields and pairs them with the HTTP method.

## Public `api` operations

- `listProjects()` returns the JSON project array as `Promise<FilmProject[]>`; `getProject(id)` fetches one record.
- `createProject(fields)` and `updateProject(id, fields)` send only `title`, `genre` and `synopsis`; `deleteProject(id)` resolves after a successful empty 204 response.
- `listScenes(projectId)` fetches that project's scene array; `getScene(id)` fetches one scene.
- `createScene(projectId, fields)` and `updateScene(id, fields)` send only `title`, `description`, `location`, `timeOfDay` and `dialogue`; `deleteScene(id)` handles an empty 204 response.
- `listShots(sceneId)` fetches ordered public shots; `updateShot(id, changes)` sends only the supported editable fields; `deleteShot(id)` handles an empty 204 response.
- `generateBreakdown(sceneId)` sends a bodyless POST to the Java breakdown route and returns the committed ordered `Shot[]`.
- `generateSceneContext(sceneId)` sends a bodyless POST to the BE-09 context route and returns the updated scene with its saved `visualContext`.
- `generateShotDescription(shotId)` sends a bodyless POST to the BE-09 description route and returns the updated shot with its saved `frameDescription`.
- `generateShotImage(id)` posts to the selected shot's image route with no request body. The backend chooses and retains the local image path; the frontend only receives a public `imageUrl`.
- `exportScene(sceneId)` sends a bodyless POST to the BE-11 scene export route and returns the saved report's relative path.
