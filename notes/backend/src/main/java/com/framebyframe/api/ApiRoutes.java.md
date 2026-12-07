# ApiRoutes.java

`ApiRoutes` connects HTTP requests to the Java backend's project operations. It implements `ApiHandler.Dispatcher`, whose contract is to take an HTTP method, an API-relative path and a body stream, then return an `ApiResponse`. BE-04 implements health and the five project routes.

## How the classes work together

| Class | Role in a request |
|---|---|
| `Main` | Creates one `StoryboardService`, passes it to `new ApiRoutes(storyboard)`, and gives that dispatcher to `ApiHandler`. |
| `ApiHandler` | Receives the HTTP exchange, removes the `/api` prefix, and calls `dispatch(method, path, body)`. It sends the returned response and translates recognised exceptions into HTTP errors. |
| `JsonRequests` and Jackson Core | `JsonRequests.readObject` opens a Jackson `JsonParser`, checks that the body contains one JSON object, and calls the route's field reader. Jackson detects duplicate fields. The `JsonGenerator` supplied during response writing escapes strings and produces JSON. |
| `StoryboardService` | Checks whether the store loaded, reads projects from the committed state and applies edits. It validates the project fields, assigns IDs on creation, and handles deletion of descendant records. |
| `StoryboardData` and `FileStore` | The service reads records from `StoryboardData`. On a write, it saves the candidate through `FileStore` before publishing the new state. The routes use both through the service. |
| `FilmProject` | The model the service returns. The route turns its `id`, `title`, `genre` and `synopsis` into a JSON object using `writeProject`. |
| `ApiResponse` | Holds the status and, for JSON, a function that writes the body. `ApiHandler` calls `send` on the response to write it to the HTTP exchange. |

See the companion notes for [Main](../Main.java.md), [ApiHandler](ApiHandler.java.md), [JsonRequests](JsonRequests.java.md), [ApiResponse](ApiResponse.java.md), [StoryboardService](../storyboard/StoryboardService.java.md) and [FileStore](../persistence/FileStore.java.md).

## Constructor and routing

**`ApiRoutes(storyboard)`** stores the shared service in the `storyboard` field. All project requests handled by this dispatcher use that instance, including its committed data and mutation lock.

**`dispatch(method, path, body)`** receives the method, raw API-relative path and request body as an `InputStream`. For example, `GET /api/projects/P1?view=summary` arrives with method `GET` and path `/projects/P1`. The handler takes the URI's path separately from its query string.

1. `GET /health` returns `200` with `{"status":"ok"}` before checking data availability.
2. For a data path, the dispatcher calls `storyboard.requireAvailable()`. A retained startup load error propagates to the handler, which returns `503`.
3. `PROJECTS_PATH` matches the exact collection path `/projects`. `PROJECT_PATH_PREFIX` is `/projects/`. The dispatcher matches an individual project when there is exactly one nonempty raw segment after that prefix. It uses `URI.getPath()` to decode the matched segment before looking up the ID.
4. The dispatcher switches on the HTTP method and selects the operation below. If the path and method match no implemented operation, it throws `RecordNotFoundException`, which the handler maps to `404`.

| Method and API-relative path | Service call and result |
|---|---|
| `GET /projects` | Calls the route's `listProjects()` helper. Returns `200` with an array of projects. |
| `POST /projects` | Reads the JSON body and calls `storyboard.createProject(title, genre, synopsis)`. Returns `201` with the saved project and its Java-generated ID. |
| `GET /projects/{id}` | Calls `storyboard.getProject(id)`. Returns `200` with the project. A missing ID gives `404`. |
| `PUT /projects/{id}` | Reads the JSON body and calls `storyboard.updateProject(id, title, genre, synopsis)`. Returns `200` with the saved replacement under the same ID. |
| `DELETE /projects/{id}` | Calls `storyboard.deleteProject(id)`. The service removes the project and its scenes and shots in one save. Returns `ApiResponse.noContent()` after that save succeeds, which sends an empty `204`. |

## Helper methods and request data

**`listProjects()`** calls `storyboard.listProjects()` to get a `FilmProject[]` in storage order. It captures the array in an `ApiResponse.json` body function. When the response is sent, that function opens a JSON array, calls `writeProject` for each element, and closes the array. An empty store produces `[]`.

**`readProjectFields(json)`** is the field reader for both `POST` and `PUT`. The route supplies it to `JsonRequests.readObject` as the method reference `ApiRoutes::readProjectFields`. `JsonRequests` positions the parser at the opening brace. The field reader then advances through each field name and its value using Jackson's `JsonToken` values. It accepts strings for `title`, `genre` and `synopsis` in any order. A value of another type or an unsupported field such as `id` throws `InvalidInputException`. An omitted field stays `null` in the returned record so the service can report a missing value. The service also checks that the title contains nonblank text.

**`ProjectFields`** is the private Java record that carries the three request values back to `dispatch`. Java supplies the `title()`, `genre()` and `synopsis()` accessors. The create route leaves ID assignment to the service. The update route passes the ID from the URL alongside the fields.

**`writeProject(json, project)`** takes an open Jackson `JsonGenerator` and one `FilmProject`. It writes an object with `id`, `title`, `genre` and `synopsis`. The same writer is used for single-project responses and each element of a project list.

**`isDataPath(path)`** compares the path with `/projects`, `/scenes` and `/shots`, including child paths under each root. The slash boundary keeps paths such as `/projects-old` outside the check. Scene and shot paths already use this availability check. Their operations are scheduled for BE-05 and BE-06.

## Example of a project update

For `PUT /api/projects/P1`, the dispatcher extracts `P1` and passes the body to `JsonRequests.readObject`. That method calls `readProjectFields`, which returns the three editable fields. The dispatcher calls `storyboard.updateProject` with the ID and those values. The service validates the input, updates a candidate copy and saves it through `FileStore`. Once the save succeeds, the service returns the updated `FilmProject`. The route builds a `200` response, and the handler sends the JSON produced by `writeProject`.

If parsing or validation throws `InvalidInputException`, the handler returns `400`. A missing project throws `RecordNotFoundException` and returns `404`. A snapshot write failure throws `DataPersistenceException` and returns `500`. The dispatcher also declares `IOException` for request-stream failures and propagates checked service exceptions through the dispatcher interface.
