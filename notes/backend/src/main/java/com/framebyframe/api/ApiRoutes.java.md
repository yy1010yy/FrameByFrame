# ApiRoutes.java

`ApiRoutes` connects health, project, scene and shot requests to the Java backend. It implements `ApiHandler.Dispatcher`, whose contract is to take an HTTP method, an API-relative path and a body stream, then return an `ApiResponse`.

## How the classes work together

| Class | Role in a request |
|---|---|
| `Main` | Creates one `StoryboardService`, passes it to `new ApiRoutes(storyboard)`, and gives that dispatcher to `ApiHandler`. |
| `ApiHandler` | Receives the HTTP exchange, removes the `/api` prefix, and calls `dispatch(method, path, body)`. It sends the returned response and translates recognised exceptions into HTTP errors. |
| `JsonRequests` and Jackson Core | `JsonRequests.readObject` opens a Jackson `JsonParser`, checks that the body contains one JSON object, and calls the route's field reader. Jackson detects duplicate fields. The `JsonGenerator` supplied during response writing escapes strings and produces JSON. |
| `StoryboardService` | Checks whether the store loaded, reads committed records, validates editable fields, assigns IDs and handles deletion and shot renumbering. |
| `StoryboardData` and `FileStore` | The service reads records from `StoryboardData`. On a write, it saves the candidate through `FileStore` before publishing the new state. The routes use both through the service. |
| `FilmProject` | The model the service returns. The route turns its `id`, `title`, `genre` and `synopsis` into a JSON object using `writeProject`. |
| `Scene` | The model returned for scene requests. `writeScene` includes the saved ownership, editable fields and generated context. |
| `Shot` | The model returned for shot reads and edits. `writeShot` exposes the ordered record and derives its public image URL from the saved association. |
| `ApiResponse` | Holds the status and, for JSON, a function that writes the body. `ApiHandler` calls `send` on the response to write it to the HTTP exchange. |

See the companion notes for [Main](../Main.java.md), [ApiHandler](ApiHandler.java.md), [JsonRequests](JsonRequests.java.md), [ApiResponse](ApiResponse.java.md), [StoryboardService](../storyboard/StoryboardService.java.md) and [FileStore](../persistence/FileStore.java.md).

## Constructor and routing

**`ApiRoutes(storyboard)`** stores the shared service in the `storyboard` field. Project, scene and shot requests use that instance, including its committed data and mutation lock.

**`dispatch(method, path, body)`** receives the method, raw API-relative path and request body as an `InputStream`. For example, `GET /api/projects/P1?view=summary` arrives with method `GET` and path `/projects/P1`. The handler takes the URI's path separately from its query string.

1. `GET /health` returns `200` with `{"status":"ok"}` before checking data availability.
2. For a data path, the dispatcher calls `storyboard.requireAvailable()`. A retained startup load error propagates to the handler, which returns `503`.
3. `PROJECTS_PATH` matches `/projects`. The project, scene and shot prefixes each take one nonempty raw ID segment. The dispatcher separates and decodes that ID with `URI.getPath()`. Child actions match their exact suffixes.
4. The dispatcher delegates project and scene record routes, the project's scene collection, scene child routes, shot edits, and shot image routes to their helpers. The shot description POST returns the selected shot directly. An unmatched path or method throws `RecordNotFoundException`, which the handler maps to `404`.

| Method and API-relative path | Service call and result |
|---|---|
| `GET /projects` | Calls the route's `listProjects()` helper. Returns `200` with an array of projects. |
| `POST /projects` | Reads the JSON body and calls `storyboard.createProject(title, genre, synopsis)`. Returns `201` with the saved project and its Java-generated ID. |
| `GET /projects/{id}` | Calls `storyboard.getProject(id)`. Returns `200` with the project. A missing ID gives `404`. |
| `PUT /projects/{id}` | Reads the JSON body and calls `storyboard.updateProject(id, title, genre, synopsis)`. Returns `200` with the saved replacement under the same ID. |
| `DELETE /projects/{id}` | Calls `storyboard.deleteProject(id)`. The service removes the project and its scenes and shots in one save. Returns `ApiResponse.noContent()` after that save succeeds, which sends an empty `204`. |
| `GET /projects/{id}/scenes` | Calls `listScenes(projectId)` and returns `200` with the project's scenes. An existing project with no scenes returns `[]`. A missing project gives `404`. |
| `POST /projects/{id}/scenes` | Reads the scene fields and calls `storyboard.createScene` with the project ID from the path. Returns `201` with the saved scene and its Java-generated ID. |
| `GET /scenes/{id}` | Calls `storyboard.getScene(id)` and returns `200` with the saved scene. A missing scene gives `404`. |
| `PUT /scenes/{id}` | Reads the scene fields and calls `storyboard.updateScene` with the scene ID from the path. Returns `200` with the saved scene. Omitted or null dialogue clears the dialogue. |
| `DELETE /scenes/{id}` | Calls `storyboard.deleteScene(id)` and returns an empty `204` after the scene and its shot records are saved as deleted. |
| `GET /scenes/{id}/shots` | Calls `listShots(sceneId)` and returns `200` with shots in story order. An existing scene with no shots returns `[]`. A missing scene gives `404`. |
| `POST /scenes/{id}/breakdown` | Generates and saves a complete shot plan and returns `201` with the ordered shots. A repeated request for a scene with shots gives `409`. |
| `POST /scenes/{id}/context` | Generates shared context using the scene's reviewed shots and returns `200` with the saved scene. |
| `POST /scenes/{id}/export` | Calls `storyboard.exportScene(sceneId)` and returns `201` with a data-relative `reportPath` after saving. An unknown scene gives `404`, and a failed write gives `500`. |
| `PATCH /shots/{id}` | Reads the supplied shot fields, calls `storyboard.updateShot`, and returns `200` with the saved shot. A missing shot gives `404`. |
| `DELETE /shots/{id}` | Calls `storyboard.deleteShot` and returns an empty `204` after the removal and numbering changes are saved together. A missing shot gives `404`. |
| `POST /shots/{id}/description` | Generates a description from the shot and its saved scene context and returns `200` with the saved shot. |
| `POST /shots/{id}/image` | Calls `storyboard.generateImage(id)` with the saved inputs and returns the updated shot and `imageUrl` after saving. Missing prerequisites give `409`, an overlength prompt gives `400` and an AI failure gives `502`. |
| `GET /shots/{id}/image` | Calls `storyboard.readImage(id)` and serves the stored PNG with caching disabled. A missing shot or image gives `404`. |

## Helper methods and request data

**`dispatchSceneChild(method, action, sceneId)`** handles GET for the shot list and POST for breakdown, shared context and export. These POSTs use saved records and take an empty body. Missing generation prerequisites propagate as `409`. Provider errors and invalid generated plans propagate as `502`.

**`dispatchShotImage(method, id)`** handles the exact `/image` suffix after a shot ID. POST generates or regenerates from saved inputs and takes no request body. GET reads the current image and returns an `ApiResponse.png`. Other methods throw `RecordNotFoundException`.

**`listProjects()`** calls `storyboard.listProjects()` to get a `FilmProject[]` in storage order. It captures the array in an `ApiResponse.json` body function. When the response is sent, that function opens a JSON array, calls `writeProject` for each element, and closes the array. An empty store produces `[]`.

**`readProjectFields(json)`** is the field reader for both `POST` and `PUT`. The route supplies it to `JsonRequests.readObject` as the method reference `ApiRoutes::readProjectFields`. `JsonRequests` positions the parser at the opening brace. The field reader then advances through each field name and its value using Jackson's `JsonToken` values. It accepts strings for `title`, `genre` and `synopsis` in any order. A value of another type or an unsupported field such as `id` throws `InvalidInputException`. An omitted field stays `null` in the returned record so the service can report a missing value. The service also checks that the title contains nonblank text.

**`ProjectFields`** is the private Java record that carries the three request values back to `dispatch`. Java supplies the `title()`, `genre()` and `synopsis()` accessors. The create route leaves ID assignment to the service. The update route passes the ID from the URL alongside the fields.

**`writeProject(json, project)`** takes an open Jackson `JsonGenerator` and one `FilmProject`. It writes an object with `id`, `title`, `genre` and `synopsis`. The same writer is used for single-project responses and each element of a project list.

**`listScenes(projectId)`** obtains the committed `Scene[]` for the given project from the service and builds a `200` response. Its body writer calls `writeScene` for each item in storage order. A missing project propagates `RecordNotFoundException`.

**`readSceneFields(json)`** reads a scene creation or replacement request through `JsonRequests.readObject`. It accepts strings for `title`, `description`, `location`, `timeOfDay` and `dialogue`, and also accepts JSON `null` for dialogue. Unsupported fields, including `id`, `projectId` and `visualContext`, and invalid types produce `InvalidInputException`. The returned `SceneFields` record carries the five editable values to the route. Omitted fields arrive as `null` for service validation or optional dialogue storage.

**`writeScene(json, scene)`** writes the saved `id`, `projectId`, `title`, `description`, `location`, `timeOfDay`, `dialogue` and `visualContext`. It emits JSON `null` for optional fields without a saved value. The same writer handles individual responses and scene lists.

**`writeShots(json, shots)`** serializes the supplied ordered shot array with `writeShot`. The same writer serves a committed shot list and a new breakdown.

**`readShotChanges(json)`** reads `description`, `shotSize`, `cameraAngle`, `cameraMovement` and `frameDescription` through `JsonRequests.readObject`. It accepts JSON strings and carries omitted fields as null in `StoryboardService.ShotChanges`. Unsupported keys and non-string values throw `InvalidInputException`. The service validates that the patch includes at least one field and that supplied action and camera text contain nonblank text.

**`writeShot(json, shot)`** writes the shot identity, scene ID, numeric shot number and editable values. It emits `imageUrl` as null for an absent or empty saved image path. A saved association produces `/api/shots/{id}/image` with the ID encoded as one URL segment. The storage path stays private.

**`isDataPath(path)`** compares the path with `/projects`, `/scenes` and `/shots`, including child paths under each root. The slash boundary keeps paths such as `/projects-old` outside the check.

## Example of a project update

For `PUT /api/projects/P1`, the dispatcher extracts `P1` and passes the body to `JsonRequests.readObject`. That method calls `readProjectFields`, which returns the three editable fields. The dispatcher calls `storyboard.updateProject` with the ID and those values. The service validates the input, updates a candidate copy and saves it through `FileStore`. Once the save succeeds, the service returns the updated `FilmProject`. The route builds a `200` response, and the handler sends the JSON produced by `writeProject`.

If parsing or validation throws `InvalidInputException`, the handler returns `400`. A missing project throws `RecordNotFoundException` and returns `404`. A snapshot write failure throws `DataPersistenceException` and returns `500`. The dispatcher also declares `IOException` for request-stream failures and propagates checked service exceptions through the dispatcher interface.
