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

The frontend production build and lint pass. Live verification against Java returned the same project-scene lists through the backend and Vite proxy: P1 returned an empty array, while P2 returned its saved scene S2. The ordered-shot route returned S2’s saved shot with its frame description and a null public image URL. A temporary scene created through Vite without dialogue came back with `dialogue: null`; GET returned it, PUT saved edited values, and DELETE returned 204 and left P1 empty. The temporary record was removed after verification.

**The FE-04 and FE-05 browser walkthroughs and actual captures for Figs. 4.1–4.2 remain pending.** The browser-control host was unavailable, so scene selection and rendered workspace states could not be demonstrated in the GUI. The Java API and proxy contract are verified, but the task checkboxes remain open until the GUI acceptance steps are observed.

A planned image request illustrates both HTTP connections:

1. React’s proposed `api.ts` sends `POST /api/shots/H1/image` to the Java backend. The shot ID is sufficient because Java already holds the saved description and context.
2. Java’s `HttpServer` hands the request to `ApiHandler.handle(HttpExchange)`. The handler invokes the service. On the provider side, `AiClient` uses `HttpURLConnection` to send the HTTPS request and read the response. The provider key stays in Java.
3. After Java saves the PNG and its shot reference, the handler returns the shot as JSON, including `"imageUrl":"/api/shots/H1/image"`. React requests that URL with `GET`. Java returns `image/png`, which the card displays.

The [technical design](../TECHNICAL_DESIGN.md) contains the full route contract. The [user flow](../USER_FLOW.md) covers navigation and recovery. Figure 4.6 below reserves space for the browser-to-Java exchange.

## 3.6 AI feature

BE-07 implements [`AiClient`](../../backend/src/main/java/com/framebyframe/ai/AiClient.java). Text requests use ILMU's Gemini-compatible HTTPS endpoint and default to `ilmu-mini-v3.3`. Image requests go to Cloudflare Workers AI's FLUX.1 Schnell using the Cloudflare account ID and API token. The Java client checks the reply, decodes the Base64 image and returns PNG bytes. [ILMU Gemini compatibility](https://docs.ilmu.ai/docs/getting-started/sdks) · [FLUX.1 Schnell API](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)

A live request through `AiClient.generateImage` converted the FLUX.1 Schnell response to a 1024 × 1024 PNG. A Java 25 loopback check with fixture provider responses verified the separate request formats and credentials, multipart ILMU text, image generation and regeneration, PNG retrieval after restart, missing-image handling and the prompt length limit. The check also verified that provider errors and snapshot-save errors preserved the previous image, and that a failed save removed the new uncommitted PNG.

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

**Awaiting the running application.** These figure numbers reserve positions in the final report. Insert actual captures with captions that identify the action and visible result. The same scene can be used throughout so the reader can follow one shot from text to image.

| Figure | Planned capture and caption |
|---|---|
| 4.1 | **Project management.** Projects view with a saved project. Include creation, editing and deletion results as panels when available. |
| 4.2 | **Scene management.** Selected project’s scene list and editor with saved scene text, setting and optional dialogue. Include the result of editing or deleting a scene. |
| 4.3 | **AI breakdown and shot review.** Suggested shot sequence beside the creator’s saved change to one camera choice. |
| 4.4 | **Shared context and frame review.** Scene context with a generated description and its saved revision before illustration. |
| 4.5 | **Storyboard editing and regeneration.** Ordered illustrated frames before and after regenerating one shot. Include a neighbour for comparison and show the sequence after deleting an unwanted shot. |
| 4.6 | **GUI–Java connection.** Successful image POST with its JSON response, followed by the PNG GET and the displayed frame. |
| 4.7 | **Text export and local assets.** The backend check opened the UTF-8 report and resolved the original PNG after regenerating its shot. See the [verified export excerpt](file-persistence.md#be-11-export-example). The GUI capture remains pending for FE-09. |
| 4.8 | **Restart and reload.** Paired captures of the same edited scene, shot and image before stopping Java and after reopening the project. |
| 4.9a–e | **Exception handling.** One panel for each proposed exception, in the order listed in [section 3.3](fop-requirements.md#33-custom-exception-handling). Show the triggering action, visible error and recovery. |

## 5. Requirements checklist

| Requirement | Status | Evidence |
|---|---|---|
| Backend written in Java | Verified | The BE-12 check communicates over HTTP with `ApiHandler` and starts `Main` in a fresh JVM. |
| GUI frontend connected to the backend | Pending FE-10 | The React entry point still renders a starter view. Fig. 4.6 needs a visible result and matching Java response. |
| Plain arrays with counters (no Collections for application records) | Yes | [§3.1](fop-requirements.md#31-use-of-arrays-and-counters) records growth, deletion, stable ID lookup and the observed count changes for each record type. |
| Inheritance and polymorphism | In-memory and export checks passed | [§2.3](fop-requirements.md#23-inheritance-and-polymorphism) records the three overrides and the parent-reference call used by BE-11. |
| Custom exceptions thrown and caught | Verified through Java HTTP | [§3.3](fop-requirements.md#33-custom-exception-handling) records the actual throw and catch sites, status codes and saved state. |
| Data saved to and reloaded from files | Verified in a fresh JVM | After editing and deleting shots, the restart check restored both scenes and verified their shot order, saved context, edited text and PNG links. It also opened the earlier report on disk. |
| AI feature | Verified through Java | [§3.6](#36-ai-feature) records the live provider run. BE-12 exercises the full HTTP workflow with deterministic provider replies and failures. |
| All planned features working | Java criteria verified, GUI still pending | See the [BE-12 acceptance results](#be-12-acceptance-results) for the PRD checks and remaining browser evidence. |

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
| FR-05 · Frame descriptions | Java HTTP passed. An image request used the saved edit and camera choice, and the neighbouring shot generated its own illustration. GUI review is pending. |
| FR-06 · Illustrations | Java HTTP passed. Retrieved two distinct PNGs using their shot routes. Display in the GUI is pending. |
| FR-07 · Shot review | Java HTTP passed. Deleting the middle shot renumbered the remaining records, retained the edit, and restored both PNG associations after restart. GUI review is pending. |
| FR-08 · Regeneration | Java HTTP passed. Regenerated one PNG, left the other unchanged, and retained saved work after provider and snapshot errors. GUI retry is pending. |
| FR-09 · Export | Java HTTP passed. Opened the text report independently and decoded both report-relative PNGs, including the original image after regeneration. GUI export is pending. |
| NF-01 · Stack and connection | Java loopback HTTP and JSON responses verified. The project-edit walkthrough through React is pending. |
| NF-02 · Credentials | The check verified that each provider receives only its own fixture credential and that neither appears in Java HTTP response bodies. Browser traffic and bundle inspection are pending. |
| NF-03 · Arrays and counters | Verified through typed storage inspection and post-deletion record counts. See [§3.1](fop-requirements.md#31-use-of-arrays-and-counters) for capacity-growth evidence. |
| NF-04 · Polymorphism | Verified by the export's project, scene and shot sections and the parent-reference call in [§2.3](fop-requirements.md#23-inheritance-and-polymorphism). |
| NF-05 · Exceptions | All six HTTP responses verified, including separate save and load failures. GUI status feedback is pending. |
| NF-06 · Local persistence | Verified in a fresh JVM with two scenes, shot counts and order, edited descriptions, PNG associations and report references. |
| NF-07 · Usability and recovery | Pending FE-10. The React starter screen has no shot cards or retry controls to exercise. |

## 6. Challenges faced

| Challenge encountered | Resolution and available evidence |
|---|---|
| The team needed a UML file that could open directly in draw.io. | The Mermaid source was tested with draw.io’s converter. An editable native file was produced and checked for all 16 class boxes (14 application classes and two Java library types) and 22 connected relationships. [Mermaid source](class-diagram.mmd) · [Editable draw.io file](class-diagram.drawio) |

**Reserved for implementation or teamwork experience.** When a real issue arises, add what the team observed, what it changed and how it confirmed the result. Useful evidence includes a failing and passing run, a before/after capture or a team decision linked to the affected work.
