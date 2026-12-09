# FrameByFrame | Implementation report draft

**Evidence status:** BE-04 through BE-06 verify project and scene management and shot review operations through the Java API. The snapshot and restart evidence is in the [file persistence report](file-persistence.md). Sections 4 and 5 reserve space for the integrated frontend, AI and image workflow.

| Other report sections | Supporting document |
|---|---|
| 2.1–2.2 Class diagram and descriptions | [Class diagram](class-diagram.mmd) and [class descriptions](class-descriptions.md) |
| 2.3 Inheritance and polymorphism, 3.1 Arrays, 3.3 Custom exception handling | [FOP requirements](fop-requirements.md) |
| 2.4 Data files and 3.4 File input and output | [File persistence](file-persistence.md) |

## 3.2 Key methods and business rules

| Method or operation | What it does and the rule it enforces |
|---|---|
| `ApiHandler.handle(exchange)` | Dispatches the HTTP method, API-relative path and body stream. Sends JSON, a PNG or an empty 204 and translates custom exceptions to HTTP errors. |
| `ApiRoutes.dispatch(method, path, body)` | Dispatches health, project, scene and shot operations. Write routes read editable fields from JSON and take parent or record IDs from the path. |
| `StoryboardService.listProjects()` and `getProject(id)` | Return committed projects in storage order or read one project by ID. A missing ID gives HTTP 404. |
| `StoryboardService.createProject(title, genre, synopsis)` and `updateProject(id, title, genre, synopsis)` | Require a nonblank title and supplied genre and synopsis. Java generates a UUID on creation. Updates keep the existing ID. The methods return after the snapshot commit succeeds. |
| `StoryboardService.deleteProject(id)` | Removes the project, its scenes and their shots from the candidate and commits them in one snapshot. The API returns an empty 204 after the save succeeds. |
| `StoryboardService.listScenes(projectId)` and `getScene(id)` | Check that the requested project or scene exists. List only the committed scenes owned by the requested project, or read one scene by ID. |
| `StoryboardService.createScene(...)` and `updateScene(...)` | Require a nonblank title and supplied description, location and time of day. Creation validates the parent and assigns a UUID. An update saves the editable values, including optional dialogue, and retains ownership and generated context. |
| `StoryboardService.deleteScene(id)` | Removes the selected scene and its shot records using the same helper as project deletion. The candidate is saved once and the API returns an empty 204 after success. |
| `StoryboardService.listShots(sceneId)` | Checks that the scene exists and returns its committed shots in numeric order. |
| `StoryboardService.updateShot(id, changes)` | Applies the supplied action, camera choices or frame description. The saved owner, ID, shot number and image path carry forward to the replacement. The response exposes the public image URL for an associated image. |
| `StoryboardService.deleteShot(id)` | Removes the selected shot and decrements later shot numbers in its scene. One snapshot commits the removal and numbering changes together. |
| `StoryboardData.findShot(id)` and `shotsForScene(sceneId)` | Find one shot by stable ID or return the requested scene’s shots in display order. The shot number can change while its ID and image association stay stable. |
| `StoryboardService.generateBreakdown(sceneId)` | Requires saved scene text. Requests approximately 3–5 suggestions, validates the response, assigns IDs and shot numbers, then saves the set together for review. An existing shot plan prevents a repeated breakdown from overwriting edits. |
| `generateContext(sceneId)` | Requires at least one shot. Saves one visual context on the scene for all its descriptions and illustrations. |
| `generateDescription(shotId)` | Requires scene context. Combines it with the selected shot’s saved action and camera choices. The resulting description is editable before illustration. |
| `generateImage(shotId)` | Requires both scene context and a saved frame description. Stores a fresh PNG, commits its reference on the selected shot, then returns the result. Regeneration follows the same path. Other shots retain their illustrations. |
| `exportScene(sceneId)` | Selects the parent project, the scene and its ordered shots. Uses their report overrides to assemble a readable text export, including references to available images. |
| `FileStore.load()`, `save(candidate)`, `writeImage`, `readImage` and `writeReport` | Restore valid records, commit updates and resolve local files. The write order and failure behaviour are specified in [section 3.4](file-persistence.md#34-file-input-and-output). |

**Project HTTP verification.** A Java 25 check created two projects, updated one, and reopened it after a process restart under the same ID. A seeded snapshot verified that deletion removed only the selected project's scenes and shots. A write failure forced with a Windows file lock returned 500 and preserved the previous data. The check also observed 201 on creation, 400 for invalid input, 404 for an unknown ID and a response body of zero bytes on 204.

**Scene HTTP verification.** A Java 25 check created three scenes across two projects, including scenes with omitted, null and multiline dialogue. The API returned only each project's own scenes, rejected attempts to set IDs or generated context with 400, and returned 404 for unknown projects and scenes. With shots and generated context seeded in the snapshot, an edit retained the scene ID, owner and context across a restart. Scene and project deletion returned empty 204 responses and removed only the expected records from each saved snapshot. A Windows file lock forced a scene deletion to return 500 and preserved the last committed state.

**Shot HTTP verification.** A seeded Java 25 snapshot stored shots out of order. The API returned them in story order and accepted both full and partial edits. Deleting a middle shot returned an empty 204 and closed the gap within its scene. The next Java process returned the surviving shots with their original IDs, saved edits and image associations. Invalid and server-owned fields returned 400. A Windows file lock forced a deletion to return 500, and the committed shot records and numbering remained readable.

**Image generation guard.** The service checks the saved scene context and frame description before calling the provider.

```java
if (scene.visualContext == null || scene.visualContext.isBlank()
        || shot.frameDescription == null || shot.frameDescription.isBlank()) {
    throw new InvalidStoryboardException("Save scene context and a frame description before generating an image.");
}
```

```java
StoryboardData next = candidate.copy();
files.save(next);
committed = next;
```

The second fragment is the current commit point in [`StoryboardService.mutate`](../../backend/src/main/java/com/framebyframe/storyboard/StoryboardService.java). If saving throws, the previous state remains readable. The array and report examples appear in [sections 3.1 and 2.3](fop-requirements.md).

## 3.5 Frontend and connection to the backend

[`Main.start`](../../backend/src/main/java/com/framebyframe/Main.java) binds Java’s `HttpServer` to `127.0.0.1` and registers [`ApiHandler`](../../backend/src/main/java/com/framebyframe/api/ApiHandler.java) at `/api`. The default port is 8080. With JDK 25, import `backend/pom.xml` into IntelliJ and run `com.framebyframe.Main`. Open `http://127.0.0.1:8080/api/health` to check the connection.

```java
HttpServer server = HttpServer.create(new InetSocketAddress(loopback, port), 0);
server.createContext("/api", handler);
server.start();
```

The running entry point returned 200 with `{"status":"ok"}` for `GET /api/health` and a JSON 404 for `GET /api/unknown`. The BE-01 fixture routes checked the error mappings. BE-04 through BE-06 use [`ApiRoutes`](../../backend/src/main/java/com/framebyframe/api/ApiRoutes.java) to serve project, scene and shot operations on the regular Java entry point. The [request-response diagram](request-response-diagram.mmd) traces these operations through the service and file store.

The GUI is implemented with **React, TypeScript and Vite** with HTML and CSS. `ProjectsView` lists projects and opens each saved project’s details. Inside those details, `ScenesView` calls the typed `api.listScenes(project.id)` route and renders that project’s actual scene records, a successful empty state, loading feedback or a retry action after an error. `SceneEditor` creates and updates scenes through the existing typed `api.createScene` and `api.updateScene` functions, and leaves dialogue optional. Deletion uses `api.deleteScene` and removes the record from the visible list only after the request succeeds.

Selecting **Open storyboard** passes both the scene ID and project ID from the scene list to `App`. The app adds them to the browser history, keeps the project view mounted while `StoryboardWorkspace` loads the selected scene and ordered shots, and returns to the same project and its scene list when the creator goes back. Direct `?sceneId=` links can also resume the existing workspace. `ShotCard` presents each saved shot’s number, action, camera fields, frame description and public image URL when present.

The frontend production build and lint pass. The FE-10 isolated browser walkthrough used the React screens and Vite proxy with a separate Java process and temporary data directory. It created two projects and scenes, generated a five-shot breakdown, edited a camera angle, generated shared context and two descriptions, and saved a revised description. The revised values were visible after navigating away and reopening the scene and after restarting Java. The isolated Vite server forwarded application requests to Java; the regular user services on ports 5173 and 8080 remained available.

The live browser run also exercised invalid input (400), a missing record (404), a missing prerequisite (409), and an export write failure followed by a successful retry. Export produced a UTF-8 report whose shot order, camera edit and revised text matched the UI. The current Cloudflare image request returned 401. The UI identified the affected shot and offered retry while retaining its description, but no PNG was created. Therefore successful image display, regeneration, image-backed export and the complete FE-10 walkthrough remain pending. Shot deletion was opened and canceled; live deletion and renumbering also remain unverified. Figures are reserved below; no application screenshots were saved as report evidence during this run.

For the observed API flow, React’s typed `api.ts` sends `POST /api/shots/{shotId}/image` to Java. `ApiHandler` invokes the service, and `AiClient` makes the provider HTTPS request while keeping provider credentials in Java. On success Java stores the PNG and shot reference and returns a shot record with `imageUrl`; React then requests that URL and displays the returned PNG. In the current walkthrough, Cloudflare rejected the request before the successful PNG response could be observed. The [technical design](../TECHNICAL_DESIGN.md) contains the full route contract, and the [user flow](../USER_FLOW.md) covers navigation and recovery.

## 3.6 AI feature

BE-07 implements [`AiClient`](../../backend/src/main/java/com/framebyframe/ai/AiClient.java). Text requests use ILMU's Gemini-compatible HTTPS endpoint and default to `ilmu-mini-v3.3`. Image requests go to Cloudflare Workers AI's FLUX.1 Schnell using the Cloudflare account ID and API token. The Java client checks the reply, decodes the Base64 image and returns PNG bytes. [ILMU Gemini compatibility](https://docs.ilmu.ai/docs/getting-started/sdks) · [FLUX.1 Schnell API](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)

A previous live request through `AiClient.generateImage` converted the FLUX.1 Schnell response to a 1024 × 1024 PNG. In the latest FE-10 browser run, however, Cloudflare returned HTTP 401 for the configured token, so successful live image generation could not be repeated. A Java 25 loopback check with fixture provider responses verified the separate request formats and credentials, multipart ILMU text, image generation and regeneration, PNG retrieval after restart, missing-image handling and the prompt length limit. The check also verified that provider errors and snapshot-save errors preserved the previous image, and that a failed save removed the new uncommitted PNG.

**Live backend check.** A synthetic study scene about a student unfolding a letter produced four saved ILMU shots, a shared visual context and a frame description. FLUX.1 Schnell generated an illustration. A new service instance loaded the saved shot and decoded its PNG at 1024 × 1024.

**HTTP workflow check.** A local server with fixture responses verified that malformed breakdowns save no shots, repeating a successful breakdown preserves camera edits, both description requests use the same saved context, and a failed description preserves its neighbour. It also verified per-shot regeneration, previous-image retention after a provider error, restart persistence and HTTP 404 for a missing PNG.

**Illustrative scene input.** “At dusk in the study, a student unfolds a letter under a desk lamp. Her thumb covers the signature.” The following examples illustrate how review carries from one stage to the next.

| Stage | Input and illustrative output | Use in the application |
|---|---|---|
| Scene breakdown | From the written scene, suggest (1) a static eye-level wide shot of the study, (2) a static high-angle close-up of the unfolding letter and (3) a static eye-level close-up of the student’s reaction. | Save the ordered camera plan. The creator may change the angle, framing or action before continuing. |
| Shared visual context | From the scene and reviewed shots, propose a blue cardigan, a wooden desk, warm light from one desk lamp and a pencil-sketch style. | Save those details once on the scene and supply them with each description and illustration request. |
| Individual frame description | For shot 2, use the approved angle and context. Example output reads, “Seen from above, the student’s blue cuff rests against the wooden desk. Her thumb hides the signature in the pool of lamplight.” | Save the text on the selected shot and let the creator edit it before generating the image. |
| Storyboard illustration | The FLUX.1 Schnell request includes the saved frame description, camera choices and shared context. The expected result is an illustration of the overhead view of the letter. | Java validates the returned image, stores a local PNG and associates it with the shot. A failed request leaves the shot and reviewed description available for retry. |

Shared context gives each request the same character and lighting cues. The creator reviews the resulting frames for visual differences and can regenerate a single illustration.

## 4. Screenshots of output

The application workflow was observed in the browser, but captures were not saved as report evidence. These figure numbers remain reserved; add actual captures with captions that identify the action and visible result. The image and image-backed export figures require a successful Cloudflare image request. The same scene can be used throughout so the reader can follow one shot from text to image.

| Figure | Planned capture and caption |
|---|---|
| 4.1 | **Project management.** Projects view with a saved project. Include creation, editing and deletion results as panels when available. |
| 4.2 | **Scene management.** Selected project’s scene list and editor with saved scene text, setting and optional dialogue. Include the result of editing or deleting a scene. |
| 4.3 | **AI breakdown and shot review.** Suggested shot sequence beside the creator’s saved change to one camera choice. |
| 4.4 | **Shared context and frame review.** Scene context with a generated description and its saved revision before illustration. |
| 4.5 | **Storyboard editing and regeneration.** Ordered illustrated frames before and after regenerating one shot. Include a neighbour for comparison and show the sequence after deleting an unwanted shot. |
| 4.6 | **GUI–Java connection.** Capture a successful image POST, its JSON response, the PNG GET and displayed frame. The current browser request returned 401, so this capture is pending. |
| 4.7 | **Text export and local assets.** A live GUI export and independent report read matched the saved shot order, camera edit and revised description. Capture the report and resolve image references after image generation succeeds. The backend example is in [file-persistence.md](file-persistence.md#be-11-export-example). |
| 4.8 | **Restart and reload.** The edited text and context were observed after restarting Java and reopening the scene. Save paired captures; the illustrated-image comparison remains pending. |
| 4.9a–e | **Exception handling.** One panel for each proposed exception, in the order listed in [section 3.3](fop-requirements.md#33-custom-exception-handling). Show the triggering action, visible error and recovery. |

## 5. Requirements checklist

| Requirement | Status | Evidence |
|---|---|---|
| Backend written in Java | Verified | The BE-12 check communicates over HTTP with `ApiHandler` and starts `Main` in a fresh JVM. |
| GUI frontend connected to the backend | Partial; FE-10 pending | Live browser requests passed through Vite to Java for breakdown, context, descriptions and export. Image generation returned Cloudflare 401, so the successful PNG request and full illustrated flow are unverified. |
| Plain arrays with counters (no Collections for application records) | Yes | [§3.1](fop-requirements.md#31-use-of-arrays-and-counters) records growth, deletion, stable ID lookup and the observed count changes for each record type. |
| Inheritance and polymorphism | In-memory and export checks passed | [§2.3](fop-requirements.md#23-inheritance-and-polymorphism) records the three overrides and the parent-reference call used by BE-11. |
| Custom exceptions thrown and caught | Verified through Java HTTP | [§3.3](fop-requirements.md#33-custom-exception-handling) records the actual throw and catch sites, status codes and saved state. |
| Data saved to and reloaded from files | Java and partial GUI restart verified | BE-12 restored backend records in a fresh JVM. In the live UI, context, five shots, camera edit and two descriptions survived navigation and Java restart. Live shot deletion and image persistence were not verified. |
| AI feature | Text verified; image blocked | Live text generation succeeded. The current Cloudflare image request returned HTTP 401. Fixture-backed BE-12 checks still cover provider response parsing and failures. |
| All planned features working | Pending FE-10 | Browser integration and export recovery passed, but two illustrated shots, successful regeneration, image-backed export, live shot deletion and saved captures remain unverified. |

### BE-12 acceptance results

The Java 25 [acceptance check](../../backend/src/test/java/com/framebyframe/ai/BackendAcceptanceCheck.java) uses temporary data and fixture ILMU and Cloudflare responses. A separate Java process reopens the saved data after the first HTTP server stops. To run it in PowerShell with Maven and Java 25, from the repository root:

```powershell
Set-Location backend
mvn test-compile dependency:copy-dependencies
java -cp 'target/test-classes;target/classes;target/dependency/*' com.framebyframe.ai.BackendAcceptanceCheck target
```

| PRD item | Observed result |
|---|---|
| FR-01 · Projects | Java HTTP passed. Created two projects, saved and reopened a synopsis edit, and deleted one project without removing the other. |
| FR-02 · Scenes | Java HTTP passed. Created scenes under both projects with omitted dialogue, checked ownership, and verified an edit and deletion stayed within the selected project. |
| FR-03 · Breakdown | Java HTTP passed. Saved three ordered shots, rejected a partial plan, and preserved the revised camera angle when a duplicate breakdown returned 409. |
| FR-04 · Shared context | Java HTTP passed. The fixture observed the same saved context in both description requests and both image requests. |
| FR-05 · Frame descriptions | Java HTTP and live UI generated descriptions; a saved edit survived scene reopen and Java restart. Missing-only resume and shot-specific description failure/retry remain unverified in the GUI. |
| FR-06 · Illustrations | The live UI image request reached Cloudflare and returned 401; no PNG was generated in this walkthrough. Two displayed PNGs remain pending. |
| FR-07 · Shot review | Camera edit persisted in the UI after restart. Live delete/renumber was not exercised because the confirmation was canceled; backend deletion remains covered by the Java acceptance check. |
| FR-08 · Regeneration | The failed image card retained text and offered retry. A successful regeneration and previous-image retention after a failed regeneration remain unverified in the live UI. |
| FR-09 · Export | Live export opened independently and matched shot order and edited text. An injected file-write obstruction produced a UI error and retry succeeded. Image references remain pending. |
| NF-01 · Stack and connection | Production build/lint passed; live browser requests were proxied from Vite to Java. The regular app and backend returned HTTP 200. |
| NF-02 · Credentials | Java reads provider settings server-side. The built frontend bundle was checked against local provider values and contained none. No credential values were printed. |
| NF-03 · Arrays and counters | Verified through typed storage inspection and post-deletion record counts. See [§3.1](fop-requirements.md#31-use-of-arrays-and-counters) for capacity-growth evidence. |
| NF-04 · Polymorphism | Verified by the export's project, scene and shot sections and the parent-reference call in [§2.3](fop-requirements.md#23-inheritance-and-polymorphism). |
| NF-05 · Exceptions | Backend acceptance verified the HTTP exception mappings and save/load failures. Live UI showed 400/404/409 responses, a Cloudflare 401 and a recoverable export write error. |
| NF-06 · Local persistence | Backend acceptance verified fresh-JVM persistence. The live UI’s context, shots and edited descriptions also survived Java restart; images were not generated in this run. |
| NF-07 · Usability and recovery | Partial: UI identified the failed image shot and exposed Retry image; export error recovery succeeded. Full FE-10 recovery and illustration workflow remain pending. |

### FE-10 browser integration checkpoint · 10 December 2026

The walkthrough ran against an isolated Java process and temporary data directory, with a separate Vite proxy on port 5174 forwarding to Java on port 8081. It did not reuse or stop the user’s normal Vite server on port 5173 or Java server on port 8080. The production build and lint both passed before the browser run.

| Check | Observed result |
|---|---|
| Project and scene scope | Created two projects with separate scenes; the second scene appeared under its owning project. |
| Breakdown and camera review | Generated five ordered shots with live text generation. Saved a `Low Angle` camera edit through the UI and verified it after Java restart. Delete confirmation was canceled, so live deletion and renumbering were not checked. |
| Context and descriptions | Generated saved scene context and descriptions for two shots. Edited shot 1, left and reopened the scene, restarted Java, then verified context and revised text remained. No image call occurred before the explicit Generate image action. |
| Input and prerequisite errors | Invalid project input returned 400, a missing project returned 404, and attempting a breakdown before its prerequisites returned 409. |
| Image generation | The explicit request reached Cloudflare and returned 401. The selected card retained the saved text and showed a retry action; no PNG was produced. |
| Export and recovery | Export returned a report path; independently opened report text matched shot order, camera edit and revised description. A temporary file-path obstruction produced a visible failure; restoring the directory and retrying succeeded. |
| Restart and frontend checks | The Java process restarted with the same isolated data and the UI restored saved context, shots and edited descriptions. `npm.cmd run build` and `npm.cmd run lint` passed. |

This is partial FE-10 evidence. The acceptance checklist remains open until two illustrated shots, successful regeneration, image-backed export, the live deletion/reordering path and saved application captures are verified. The latest image failure indicates the configured Cloudflare token was rejected; the token’s value was not printed or included in frontend assets.

## 6. Challenges faced

| Challenge encountered | Resolution and available evidence |
|---|---|
| The team needed a UML file that could open directly in draw.io. | The Mermaid source was tested with draw.io’s converter. An editable native file was produced and checked for all 16 class boxes (14 application classes and two Java library types) and 22 connected relationships. [Mermaid source](class-diagram.mmd) · [Editable draw.io file](class-diagram.drawio) |

**Reserved for implementation or teamwork experience.** When a real issue arises, add what the team observed, what it changed and how it confirmed the result. Useful evidence includes a failing and passing run, a before/after capture or a team decision linked to the affected work.
