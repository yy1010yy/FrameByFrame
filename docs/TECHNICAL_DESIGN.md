# FrameByFrame | Technical Design

**Phase 2 · Proposed design for review.** BE-01 establishes the Java HTTP server and request handling. The [backend task list](BACKEND_TASKS.md) tracks implementation progress. See the [product requirements](PRD.md) for acceptance criteria and the [user flow](USER_FLOW.md) for the creator’s decisions at each stage.

## 1. Architecture

React presents the creator’s work. Java owns the project records, applies the editing rules, calls the AI provider and writes files. The unit of work is a **scene** for planning and export, and an **individual shot** for description editing and image generation.

```mermaid
flowchart LR
    UI["React + TypeScript GUI"] -->|"HTTP /api requests"| API
    subgraph Backend["Local Java backend"]
        API["HttpServer and ApiHandler"] --> Service["StoryboardService"]
        Service --> Data["StoryboardData: arrays and counters"]
        Service --> AI["AiClient"]
        Service --> Store["FileStore"]
    end
    AI -->|"HTTPS via HttpURLConnection"| Provider["AI provider"]
    Store --> Records["storyboard.txt"]
    Store --> Images["Local PNG files"]
    Store --> Reports["Exported .txt reports"]
    API -->|"JSON results or PNG bytes"| UI
```

The Java server listens on loopback for the single-user MVP. In development, Vite forwards browser requests under `/api` to Java. The frontend can use the same relative URLs for data and images. Provider keys are read from the backend environment. Only Java can supply file locations or provider credentials to its integrations.

## 2. Records and ownership

| Record | Stored fields and Java types | Ownership and rules |
|---|---|---|
| `FilmProject` | `String id, title, genre, synopsis` | Owns zero or more scenes. Java assigns the ID on creation. |
| `Scene` | `String id, projectId, title, description, location, timeOfDay, dialogue, visualContext` | Belongs to one project. Dialogue is optional. Context starts empty and is shared across the scene’s shots. |
| `Shot` | `String id, sceneId, description, shotSize, cameraAngle, cameraMovement, frameDescription, imagePath`; `int shotNumber` | Belongs to one scene. The description summarises the action. The frame description specifies what to draw. The frame description and image path start empty. |

Use stable, Java-generated string IDs, for example UUIDs. A shot’s ID survives edits and renumbering. Each scene numbers its shots from 1 in story order. Deleting a shot closes the numbering gap. Deleting a scene removes its shot records, and deleting a project removes its scenes and their shots in the same save. Other projects retain their data.

The proposed export covers the selected scene and includes its parent project. A scene can be reopened at any saved stage. Its records hold the information needed to resume, including a reviewed description whose image has yet to be generated.

## 3. Java classes and FOP design

### Proposed backend package layout

Keep one Maven module in `backend/`. At the BE-01 checkpoint, all nine Java files are directly in `com.framebyframe`. The tree shows their proposed destinations and where to add later classes. Each folder below the base package adds its name to the Java package declaration. For example, `ApiHandler.java` belongs to `com.framebyframe.api`.

```text
backend/
├── pom.xml
└── src/main/java/com/framebyframe/
    ├── Main.java                     # Server startup and component wiring
    ├── api/
    │   ├── ApiHandler.java
    │   ├── ApiResponse.java
    │   ├── JsonRequests.java
    │   └── ApiRoutes.java            # HTTP routing and project JSON
    ├── storyboard/
    │   ├── ReportEntry.java
    │   ├── FilmProject.java
    │   ├── Scene.java
    │   ├── Shot.java
    │   ├── StoryboardData.java       # Typed arrays, counts and lookups
    │   └── StoryboardService.java    # Editing, generation and export operations
    ├── persistence/
    │   └── FileStore.java
    ├── ai/
    │   └── AiClient.java
    └── exception/
        ├── InvalidInputException.java
        ├── RecordNotFoundException.java
        ├── InvalidStoryboardException.java
        ├── AIServiceException.java
        └── DataPersistenceException.java
```

**First move.** Keep `Main` at the root, move the three existing HTTP helpers to `api`, and move the five existing exceptions to `exception`. Update package declarations and imports together, compile the backend, and check that `GET /api/health` returns 200 and an unknown API route returns 404. Add the other classes with the tasks that use them.

| Backend task | Where the work belongs |
|---|---|
| BE-02 · Records | Implement the `ReportEntry` hierarchy and `StoryboardData` in `storyboard`. Store records in typed arrays with occupied-slot counters. |
| BE-03 · Save and reload | Implement `persistence.FileStore` and wire startup loading in `Main`. The snapshot, PNGs and exports live in the configured application data directory described in §6. |
| BE-04–06 · Project, scene and shot operations | Implement `ApiHandler.Dispatcher` in `api.ApiRoutes`. Move health dispatch there alongside the first project routes. Parse requests and construct responses in `api`. Put ownership checks, cascading deletes and save-before-publish decisions in `StoryboardService`. |
| BE-07–10 · Generation | Put provider calls and provider response parsing in `AiClient`. Add each endpoint in `ApiRoutes`. Let `StoryboardService` check saved prerequisites and commit results. For images, `FileStore` reads and writes PNGs and the API serves the bytes. |
| BE-11 · Export | `StoryboardService.exportScene` selects and orders entries, the three `ReportEntry` subclasses format their sections, and `FileStore` writes the report. |
| BE-12 · Integration | Exercise the public routes and restart behaviour. Record verified outcomes using the [report checkpoints](BACKEND_TASKS.md#report-checkpoints-for-the-four-person-team). |

For example, a shot edit enters through `ApiRoutes` as `PATCH /api/shots/{id}`. The route reads the JSON fields and calls `StoryboardService`. The service finds the shot through `StoryboardData`, validates the edit, and asks `FileStore` to save the candidate state before publishing it. If the ID is missing, the lookup raises `RecordNotFoundException` and `ApiHandler` maps it to 404. Use this division of work when adding the next route.

### Class relationships

```mermaid
classDiagram
    class ReportEntry {
        <<abstract>>
        +appendToReport(StringBuilder out) void*
    }
    class FilmProject {
        +String id
        +String title
        +appendToReport(StringBuilder out) void
    }
    class Scene {
        +String id
        +String projectId
        +String visualContext
        +appendToReport(StringBuilder out) void
    }
    class Shot {
        +String id
        +String sceneId
        +int shotNumber
        +String imagePath
        +appendToReport(StringBuilder out) void
    }
    class StoryboardData {
        -FilmProject[] projects
        -int projectCount
        -Scene[] scenes
        -int sceneCount
        -Shot[] shots
        -int shotCount
        +findShot(String id) Shot
    }
    class StoryboardService {
        +generateBreakdown(String sceneId) Shot[]
        +generateContext(String sceneId) Scene
        +generateDescription(String shotId) Shot
        +generateImage(String shotId) Shot
        +exportScene(String sceneId) String
    }
    class ApiHandler {
        +handle(HttpExchange exchange) void
    }
    class AiClient
    class FileStore
    ReportEntry <|-- FilmProject
    ReportEntry <|-- Scene
    ReportEntry <|-- Shot
    FilmProject "1" --> "0..*" Scene : projectId
    Scene "1" --> "0..*" Shot : sceneId
    ApiHandler --> StoryboardService
    StoryboardService --> StoryboardData
    StoryboardService --> AiClient
    StoryboardService --> FileStore
    StoryboardService ..> ReportEntry : writes export sections
```

The diagram shows selected members. The record table above defines the complete stored field set. Model fields are readable by the service. All changes go through service operations.

| Component | Responsibility |
|---|---|
| `ApiHandler` | Implements Java’s `HttpHandler`. Reads the method, path and JSON body, dispatches to the service, translates exceptions into HTTP responses and serves validated PNG bytes. |
| `StoryboardService` | Implements project and scene CRUD, ordered shot lookup, editing, generation and export. Validates ownership and prerequisites. Returns success only after the requested write succeeds. |
| `StoryboardData` | Owns the three typed arrays and counters. Finds records by ID, filters children by parent, and updates counts and shot order during deletion. |
| `AiClient` | Uses `java.net.HttpURLConnection` for outbound text and image requests. Opening an HTTPS provider URL gives an `HttpsURLConnection`, a subclass of `HttpURLConnection`. The client accepts a prompt and returns generated text or PNG bytes. Storyboard operations supply stage-specific prompts and interpret the results. |
| `FileStore` | Loads and saves the record snapshot, stores and reads local PNGs, and writes the assembled report to disk. Resolves paths relative to the application data directory. |
| `ReportEntry` and its subclasses | Supply the three section formats needed by a real feature. A project writes the film heading, genre and synopsis. A scene writes the setting, action and dialogue. A shot writes its numbered camera plan, frame description and image reference. |

**Polymorphism in export.** `exportScene` assembles the project, selected scene and ordered shots into a temporary `ReportEntry[]` with an `entryCount`. The call through the parent reference dispatches each record's override.

```java
for (int i = 0; i < entryCount; i++) {
    ReportEntry entry = entries[i];
    entry.appendToReport(report);
}
```

**Arrays and counters.** Each counter is the number of occupied slots, independent of array capacity. Append at the counter index and increment once. If full, allocate a larger typed array and copy the occupied range. Search only indices below the counter. Update the slot found by stable ID. To remove a record, shift later entries left, decrement the count and clear the vacated slot. Use the same array-and-count pattern for temporary sets of records, including AI suggestions. Java Collections Framework containers must never hold application records. A small streaming JSON parser/writer, such as Jackson Core, can read and write individual fields directly into these typed records without introducing an application framework.

## 4. HTTP contract

All routes below are relative to `/api`. JSON uses the field names in section 2. The public shot response replaces the private `imagePath` with `imageUrl`, either `null` or the shot’s image route. Server-owned IDs, foreign keys, shot numbers, context and image locations come from Java. A collection response is a JSON array. A single-record response is a JSON object. Generation actions use saved inputs and take an empty request body.

| Method | Route | Request body | Successful response |
|---|---|---|---|
| GET | `/projects` | None | 200, projects |
| POST | `/projects` | `title, genre, synopsis` | 201, created project |
| GET / PUT / DELETE | `/projects/{id}` | PUT takes all three editable project fields | 200, project on read or update. 204 on deletion |
| GET | `/projects/{id}/scenes` | None | 200, scenes in the project |
| POST | `/projects/{id}/scenes` | `title, description, location, timeOfDay`, optional `dialogue` | 201, created scene |
| GET / PUT / DELETE | `/scenes/{id}` | PUT takes the scene creation fields | 200, scene on read or update. 204 on deletion |
| GET | `/scenes/{id}/shots` | None | 200, shots in sequence |
| POST | `/scenes/{id}/breakdown` | None | 201, suggested shots saved for review |
| POST | `/scenes/{id}/context` | None | 200, scene including `visualContext` |
| PATCH / DELETE | `/shots/{id}` | PATCH takes one or more of `description, shotSize, cameraAngle, cameraMovement, frameDescription` | 200, edited shot. 204 on deletion |
| POST | `/shots/{id}/description` | None | 200, shot with generated frame description |
| POST | `/shots/{id}/image` | None | 200, shot with `imageUrl` after generation or regeneration |
| GET | `/shots/{id}/image` | None | 200, `image/png`. 404 when the image is unavailable |
| POST | `/scenes/{id}/export` | None | 201, JSON containing `reportPath` relative to the data directory |

Scene writes require a nonblank `title` and string values for `description`, `location` and `timeOfDay`. `dialogue` accepts a string, JSON `null` or omission. On `PUT`, null or omitted dialogue clears the saved value. Java derives `projectId` from the create route, assigns the scene ID and carries forward the saved `visualContext` on updates. Scene responses include both IDs and all scene fields, with JSON `null` for unset dialogue or visual context. Listing scenes for an existing project with no scenes returns `[]`. An unknown project or scene returns 404.

Shot patches require one or more editable fields with string values. Omitted fields keep their saved values. The action and camera fields require nonblank text when supplied. An empty `frameDescription` clears the saved text. Shot lists return `[]` for an existing scene with no shots. An unknown scene or shot returns 404. Deletion removes the shot record and renumbers later shots in that scene in one save. Image GET returns the selected shot's saved PNG with `Cache-Control: no-store`.

For example, the request body for `PATCH /api/shots/H1` can be `{"frameDescription":"Close-up of the letter. Her thumb covers the signature."}`. A successful response before image generation would be:

```json
{
  "id": "H1",
  "sceneId": "S1",
  "shotNumber": 1,
  "description": "She unfolds the letter.",
  "shotSize": "close-up",
  "cameraAngle": "eye-level",
  "cameraMovement": "static",
  "frameDescription": "Close-up of the letter. Her thumb covers the signature.",
  "imageUrl": null
}
```

## 5. Generation, review and recovery

Set `ILMU_API_KEY` for text generation. `ILMU_TEXT_MODEL` optionally overrides the default `ilmu-mini-v3.3`. Text requests use ILMU's Gemini-compatible endpoint with bearer authentication. [ILMU API keys](https://docs.ilmu.ai/docs/admin/api-keys) · [ILMU Gemini compatibility](https://docs.ilmu.ai/docs/getting-started/sdks)

For images, open Workers AI in the Cloudflare dashboard, choose **Use REST API**, create a Workers AI API token, and copy the Account ID. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. The client calls `@cf/black-forest-labs/flux-1-schnell` on the Workers AI REST API. [Cloudflare setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) · [FLUX.1 Schnell model](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)

Store local values in the Git-ignored repository-root `.env`, using `.env.example` as a blank template. `EnvironmentConfig` reads a nonblank process environment value first, then falls back to the repository-root `.env`; this works when Java starts from the repository root, `backend`, or a nested build directory. In IntelliJ, process environment variables configured under **Run → Edit Configurations → Environment variables** still take precedence. Restart Java after changing either source because `AiClient` resolves the settings at startup. The local parser supports simple `NAME=value` assignments, optional `export`, matching single or double quotes and trailing comments on unquoted values; it does not expand variables or support multiline values. The application never logs credential values.

| Stage | Java input and processing | Saved result and creator decision |
|---|---|---|
| Shot breakdown | Read the saved scene narrative, setting and optional dialogue. Ask for approximately 3–5 shots. Parse the full response and check every action and camera field before assigning IDs and sequential numbers. | Save the suggestions together, then display them for editing or deletion. If shots already exist, return a conflict so a repeated request cannot overwrite reviewed work. |
| Shared visual context | Read the selected scene and its reviewed shots. Establish recurring character features, wardrobe, environment, lighting, mood and illustration style. | Save one non-empty `visualContext` on the scene. Reuse it for the subsequent stages. An ordinary resume uses the saved context. |
| Frame descriptions | For each requested shot, combine its current camera choices and action with scene details and the saved context. Request one concrete description of positions, expressions, composition and background. | Save the description on that shot. Show each result for review. When continuing an interrupted batch, request only missing descriptions to preserve edits. |
| Storyboard images | Combine the saved shared context, camera choices and reviewed frame description in a single prompt. FLUX.1 Schnell accepts up to 2,048 characters. Java rejects a longer combined prompt with HTTP 400 and validates and converts the Base64 image response to PNG. | Store the local path on the selected shot and return its image URL. Regeneration uses the same operation. Shared context encourages continuity, but independently generated frames can still differ. |

Each review ends with an explicit creator action. Saving an edit leaves the current illustration available until the creator requests a new one. The GUI can iterate over selected shots for descriptions or images, showing each result independently. Java requires saved scene text for a breakdown, at least one shot for context, saved context for a description, and both context and a nonblank frame description for an image. A failed shot can be retried without submitting the rest of the scene again.

Resume with GET to load the saved scene and shots. An explicit context POST replaces only the scene context. An explicit description POST replaces only the selected shot's frame description. A breakdown POST returns 409 when shots already exist. Missing prerequisites also return 409, and unusable provider output returns 502.

## 6. Files, restart and export

Use one UTF-8 **record snapshot** so a project deletion or multi-shot breakdown can be committed in a single file replacement. The following paths are relative to the local application data directory.

Java defaults the data directory to `.framebyframe` in the user's home directory. The second startup argument selects another directory. The first argument is the port, such as `8080`.

| Path | Contents and lifetime |
|---|---|
| `storyboard.txt` | One JSON object per line. The `type` tag selects `project`, `scene` or `shot`. Persist the fields in section 2. JSON escaping preserves quotes and line breaks in dialogue and descriptions. |
| `images/frame-<unique suffix>.png` | A local PNG written at generation time. The shot holds its relative path. A fresh file lets the previous illustration remain readable while its replacement is being saved. |
| `exports/<sceneId>-<exportId>.txt` | A human-readable report written on explicit export. Include project and scene details, ordered shots, camera choices, frame descriptions and each available image location relative to the report, such as `../images/H1-G1.png`. Mark a missing illustration as pending. |

**Example snapshot.** IDs are shortened for readability. These three lines represent a project, a scene and one illustrated shot.

```jsonl
{"type":"project","id":"P1","title":"The Letter","genre":"Drama","synopsis":"A student receives an unexpected letter."}
{"type":"scene","id":"S1","projectId":"P1","title":"At the desk","description":"She unfolds the letter.","location":"Study","timeOfDay":"Evening","dialogue":"","visualContext":"Blue cardigan, wooden desk, warm lamplight, pencil sketch."}
{"type":"shot","id":"H1","sceneId":"S1","shotNumber":1,"description":"She unfolds the letter.","shotSize":"close-up","cameraAngle":"eye-level","cameraMovement":"static","frameDescription":"Her thumb covers the signature.","imagePath":"images/H1-G1.png"}
```

**Save.** For the single-user MVP, serialise mutations in Java, including generation. Build a candidate state using separate arrays and replacement records for edits. Write the snapshot to a temporary sibling file and atomically replace the previous snapshot before publishing the new in-memory state. Reads use the last committed state. If replacement fails, return a save error and retain that state. For an image, finish writing the new PNG first, then commit its path. If the record save fails, remove the uncommitted PNG where possible. Previously referenced PNGs remain available to earlier exported reports.

**Load.** A fresh data directory starts with empty arrays and an initial empty snapshot. Otherwise, read the snapshot into temporary arrays, restore counts and validate types, unique IDs, parent references, scene numbering and relative image paths before serving records. Treat a missing snapshot in an existing populated directory or an invalid record as a load failure. Preserve the files and show a loading error. A missing PNG affects only that illustration. Keep the shot and its description available for regeneration.

**Export.** Java assembles the report through `ReportEntry`, writes it as UTF-8 under `exports/` and returns its data-relative location after an atomic move. Each export has a fresh filename. Available PNGs are referenced relative to the report, and missing ones are marked pending. A report remains readable without the app. To share it with its illustrations, preserve the relative positions of the `exports/` and `images/` directories.

## 7. Frontend integration and errors

The proposed React views are `ProjectsView`, `SceneEditor` (including the selected project’s scene list) and `StoryboardWorkspace`. A reusable `ShotCard` displays a shot’s camera choices, editable description, illustration and operation status. A TypeScript `api.ts` module sends requests, parses responses and exposes typed `FilmProject`, `Scene` and `Shot` values matching section 4. React holds unsaved form drafts and loading/error state. After a successful write, it uses the returned record or reloads the affected list. After regeneration, refresh the selected image request and serve it with `Cache-Control: no-store` so the same route displays the new PNG.

For an operation failure, the handler returns a JSON body such as `{"error":"MISSING_CONTEXT","message":"Generate the scene context before requesting a frame description."}`. React displays the message beside the failed operation. The backend omits provider payloads, credentials and stack traces from responses.

| Proposed Java exception | Throw site and example | Handling |
|---|---|---|
| `InvalidInputException` | Handler or service receives malformed JSON, a blank required title or an unsupported edit field. | Handler returns 400. The editor keeps the draft for correction. |
| `RecordNotFoundException` | Lookup of a requested project, scene or shot fails. | Handler returns 404. The GUI can reload the parent list. |
| `InvalidStoryboardException` | Service receives an image request without a frame description, a description request without context or a breakdown request for an existing plan. | Handler returns 409 and identifies the prerequisite or conflict. |
| `AIServiceException` | `AiClient` receives a timeout, provider error, unusable text result or invalid image data. | Handler returns 502 with the failed operation. Committed records remain available for retry. |
| `DataPersistenceException` | `FileStore` cannot parse the snapshot, save a mutation or write a report. | At startup, retain the load error and return 503 for data operations. During a request, return 500 for a failed write and keep the last committed state. |

## 8. Design verification

| Walkthrough | What to verify during implementation |
|---|---|
| Create two projects, edit a scene and delete a shot. | IDs remain stable, array counts match the occupied slots, surviving shots stay ordered and the other project is unaffected. |
| Edit a suggested camera angle, then edit the generated frame description. | The description request includes the revised angle. The image request includes the saved frame edit and the same scene context. |
| Generate two images, then interrupt a regeneration or force its file save to fail. | Both original images remain associated with their shots. A successful retry replaces only the selected shot’s reference. |
| Restart Java and export the scene. | Saved text and PNGs reopen through the GUI. The report contains the three section types in order and its image references resolve from the export folder. |
| Submit invalid input, request a missing record and simulate AI and storage failures. | The corresponding exception reaches its handler, the GUI identifies the failed operation, and a load failure cannot appear as an empty project list. |
