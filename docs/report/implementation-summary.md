# FrameByFrame | Implementation report draft

**Evidence status:** The Java HTTP layer is implemented and its local HTTP checks are recorded in §3.5. The later workflow, images and persistence are planned. Sections 4 and 5 reserve space for integrated results.

| Other report sections | Supporting document |
|---|---|
| 2.1–2.2 Class diagram and descriptions | [Class diagram](class-diagram.mmd) and [class descriptions](class-descriptions.md) |
| 2.3 Inheritance and polymorphism, 3.1 Arrays, 3.3 Custom exception handling | [FOP requirements](fop-requirements.md) |
| 2.4 Data files and 3.4 File input and output | [File persistence](file-persistence.md) |

## 3.2 Key methods and business rules

| Proposed method or operation | What it does and the rule it enforces |
|---|---|
| `ApiHandler.handle(exchange)` | Dispatches the HTTP method, API-relative path and body stream. Sends a JSON response or an empty 204 and translates custom exceptions to HTTP errors. |
| Project and scene edits and deletions in `StoryboardService` | Validate the record and its parent before applying edits. Removing a project removes its scenes and shots in the same save. Deleting a shot closes the numbering gap only in its scene. Concrete CRUD method names are pending implementation. |
| `StoryboardData.findShot(id)` and `shotsForScene(sceneId)` | Find one shot by stable ID or return the requested scene’s shots in display order. The shot number can change while its ID and image association stay stable. |
| `StoryboardService.generateBreakdown(sceneId)` | Requires saved scene text. Requests approximately 3–5 suggestions, validates the response, assigns IDs and shot numbers, then saves the set together for review. An existing shot plan prevents a repeated breakdown from overwriting edits. |
| `generateContext(sceneId)` | Requires at least one shot. Saves one visual context on the scene for all its descriptions and illustrations. |
| `generateDescription(shotId)` | Requires scene context. Combines it with the selected shot’s saved action and camera choices. The resulting description is editable before illustration. |
| `generateImage(shotId)` | Requires both scene context and a saved frame description. Stores a fresh PNG, commits its reference on the selected shot, then returns the result. Regeneration follows the same path. Other shots retain their illustrations. |
| `exportScene(sceneId)` | Selects the parent project, the scene and its ordered shots. Uses their report overrides to assemble a readable text export, including references to available images. |
| `FileStore.load()`, `save(candidate)`, `writeImage`, `readImage` and `writeReport` | Restore valid records, commit updates and resolve local files. The write order and failure behaviour are specified in [section 3.4](file-persistence.md#34-file-input-and-output). |

**Illustrative Java fragments.** The first shows a guard after loading the selected scene and shot. The second shows the commit point once a complete candidate state is ready. The exception constructor and local variable names are illustrative.

```java
if (scene.visualContext.isBlank() || shot.frameDescription.isBlank()) {
    throw new InvalidStoryboardException(
        "Generate scene context and save a frame description before requesting an image.");
}
byte[] png = ai.illustrateFrame(scene, shot);
String imagePath = files.writeImage(shot.id, png);
```

```java
// candidate contains the edited shot and its new image path.
files.save(candidate);
data = candidate;
```

If saving the snapshot throws, control never reaches the assignment. The previous in-memory shot remains readable. The array and export-loop examples appear in [sections 3.1 and 2.3](fop-requirements.md). Replace the fragments with source excerpts and file locations after implementation.

## 3.5 Frontend and connection to the backend

[`Main.start`](../../backend/src/main/java/com/framebyframe/Main.java) binds Java’s `HttpServer` to `127.0.0.1` and registers [`ApiHandler`](../../backend/src/main/java/com/framebyframe/ApiHandler.java) at `/api`. The default port is 8080. With JDK 25, import `backend/pom.xml` into IntelliJ and run `com.framebyframe.Main`. Open `http://127.0.0.1:8080/api/health` to check the connection.

```java
HttpServer server = HttpServer.create(new InetSocketAddress(loopback, port), 0);
server.createContext("/api", handler);
server.start();
```

The running entry point returned 200 with `{"status":"ok"}` for `GET /api/health` and a JSON 404 for `GET /api/unknown`. Temporary HTTP routes using the same handler verified a typed UTF-8 JSON round trip, 400 with `error` and `message` for malformed input, and a bodyless 204 for a successful delete. They also verified 409 for a storyboard conflict, 502 for a provider failure, 500 for a failed save and 503 for an unavailable store. These routes exercised the HTTP layer with fixture data. Project CRUD and the browser connection are later checkpoints.

The planned GUI uses **React, TypeScript and Vite** with HTML and CSS. The creator starts in `ProjectsView`, opens or creates a film project, then selects or writes a scene in `SceneEditor`. In `StoryboardWorkspace`, the creator reviews the shot breakdown, generates shared context and frame descriptions, and edits the descriptions before requesting images. A `ShotCard` presents each frame’s camera choices, text, image and current operation status. From the storyboard, the creator can revise one frame, export the selected scene or return later.

A planned image request illustrates both HTTP connections:

1. React’s proposed `api.ts` sends `POST /api/shots/H1/image` to the Java backend. The shot ID is sufficient because Java already holds the saved description and context.
2. Java’s `HttpServer` hands the request to `ApiHandler.handle(HttpExchange)`. The handler invokes the service. On the provider side, `AiClient` uses `HttpURLConnection` to send the HTTPS request and read the response. The provider key stays in Java.
3. After Java saves the PNG and its shot reference, the handler returns the shot as JSON, including `"imageUrl":"/api/shots/H1/image"`. React requests that URL with `GET`. Java returns `image/png`, which the card displays.

The [technical design](../TECHNICAL_DESIGN.md) contains the full route contract. The [user flow](../USER_FLOW.md) covers navigation and recovery. Figure 4.6 below reserves space for the browser-to-Java exchange.

## 3.6 AI feature

**Illustrative scene input:** “At dusk in the study, a student unfolds a letter under a desk lamp. Her thumb covers the signature.” The following outputs are examples written for the report. A real provider response and its rendered frame are pending.

| Stage | Input and illustrative output | Use in the application |
|---|---|---|
| Scene breakdown | From the written scene, suggest (1) a static eye-level wide shot of the study, (2) a static high-angle close-up of the unfolding letter and (3) a static eye-level close-up of the student’s reaction. | Save the ordered camera plan. The creator may change the angle, framing or action before continuing. |
| Shared visual context | From the scene and reviewed shots, propose a blue cardigan, a wooden desk, warm light from one desk lamp and a pencil-sketch style. | Save those details once on the scene and supply them with each description and illustration request. |
| Individual frame description | For shot 2, use the approved angle and context. Example output reads, “Seen from above, the student’s blue cuff rests against the wooden desk. Her thumb hides the signature in the pool of lamplight.” | Save the text on the selected shot and let the creator edit it before generating the image. |
| Storyboard illustration | The proposed Nano Banana request includes the saved frame description, camera choices and shared context. The expected result is image data showing the overhead view of the letter. | Java validates the returned image, stores a local PNG and associates it with the shot. A failed request leaves the shot and reviewed description available for retry. |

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
| 4.7 | **Text export and local assets.** Open report with the project, scene, ordered shot details and a reference resolving to the saved PNG. |
| 4.8 | **Restart and reload.** Paired captures of the same edited scene, shot and image before stopping Java and after reopening the project. |
| 4.9a–e | **Exception handling.** One panel for each proposed exception, in the order listed in [section 3.3](fop-requirements.md#33-custom-exception-handling). Show the triggering action, visible error and recovery. |

## 5. Requirements checklist

**No** means the current repository has no implementation evidence for that requirement. The last column identifies the report section and evidence needed to change the answer to **Yes**. Figure numbers refer to the reserved slots above.

| Requirement | Demonstrated? | Report section and evidence to add |
|---|---|---|
| Backend written in Java | No | §3.2 and §3.5. Cite the Java server entry point and handler, then show a successful request in Fig. 4.6. |
| GUI frontend connected to the backend | No | §3.5, Figs. 4.1 and 4.6. Show the displayed result and matching Java response. |
| Plain arrays with counters (no Collections for application records) | Yes | [§3.1](fop-requirements.md#31-use-of-arrays-and-counters) records growth, deletion, stable ID lookup and the observed count changes for each record type. |
| Inheritance and polymorphism | In-memory check passed | [§2.3](fop-requirements.md#23-inheritance-and-polymorphism) records the three overrides and the checked parent-reference call. BE-11 will provide the export operation and evidence for Fig. 4.7. |
| Custom exceptions thrown and caught | No | [§3.3](fop-requirements.md#33-custom-exception-handling), Fig. 4.9a–e. Cite the actual throw/catch sites and resulting error for each case. |
| Data saved to and reloaded from files | Snapshot check passed | [§2.4 and §3.4](file-persistence.md) records the Java restart, error recovery and overlapping edit checks. The illustrated GUI walkthrough remains pending for Figs. 4.7–4.8. |
| AI feature | No | §3.6, Figs. 4.3–4.6. Record an actual scene input, generated text, reviewed description and resulting illustration. |
| All planned features working | No | [PRD acceptance criteria](../PRD.md), Figs. 4.1–4.9. Add pass/fail results for FR-01 through FR-09 and the checks for NF-01 through NF-07. |

## 6. Challenges faced

| Challenge encountered | Resolution and available evidence |
|---|---|
| The team needed a UML file that could open directly in draw.io. | The Mermaid source was tested with draw.io’s converter. An editable native file was produced and checked for all 16 class boxes (14 application classes and two Java library types) and 22 connected relationships. [Mermaid source](class-diagram.mmd) · [Editable draw.io file](class-diagram.drawio) |

**Reserved for implementation or teamwork experience.** When a real issue arises, add what the team observed, what it changed and how it confirmed the result. Useful evidence includes a failing and passing run, a before/after capture or a team decision linked to the affected work.
