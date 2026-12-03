# FrameByFrame | Backend implementation tasks

**Status: 0 of 12 tasks complete.** Each unchecked task is unstarted. Check it off once its acceptance criteria pass. Implement the Java classes against the [technical design](TECHNICAL_DESIGN.md) and [class diagram](report/class-diagram.mmd). All routes below are relative to `/api`.

The first live integration milestone is a project created in React, saved by Java and reopened after a Java restart. This exercises HTTP, validation and file persistence before AI credentials are needed. The [frontend task list](FRONTEND_TASKS.md) identifies the screen that consumes each later operation.

## Phase 1 · Establish the server, records and storage

- [ ] **BE-01 · Start the Java HTTP server and implement request handling.** Bind `com.sun.net.httpserver.HttpServer` to loopback. Register `ApiHandler`, implement `HttpHandler.handle(HttpExchange)`, and establish JSON parsing, typed responses, empty 204 responses and the exception-to-status mappings in the design.
  - **Depends on** the HTTP contract. FE-01 and FE-02 consume this boundary.
  - **Acceptance:** Java starts locally and dispatches a request under `/api`. An unknown route returns 404. As feature routes are registered, malformed JSON returns 400 with `error` and `message`, and a successful delete returns an empty 204. Covers NF-01 and NF-05.

- [ ] **BE-02 · Implement model classes, typed arrays and stable identities.** Define `FilmProject`, `Scene` and `Shot` as subclasses of abstract `ReportEntry`, each overriding `appendToReport(StringBuilder out)`. Give `StoryboardData` typed arrays with `projectCount`, `sceneCount` and `shotCount`. Implement append, growth, lookup by ID, replacement, removal and ordered child selection.
  - **Depends on** the record and class designs. Can start alongside BE-01.
  - **Acceptance:** Fill and grow an array, remove a middle element and find the next record by its original ID. Counts match occupied slots and the vacated slot is clear. No Java Collections Framework container stores application records. A call through a `ReportEntry` reference produces distinct project, scene and shot text. Covers NF-03 and NF-04.

- [ ] **BE-03 · Implement snapshot save and startup reload.** Use `FileStore` for a UTF-8 `storyboard.txt` containing one tagged JSON record per line. Load into temporary arrays and validate IDs, parent links, numbering and relative paths. Serialise mutations, write a candidate snapshot to a temporary sibling file, then atomically replace the saved file before publishing the candidate.
  - **Depends on** BE-02. See the [file formats and restart rules](report/file-persistence.md).
  - **Acceptance:** Round-trip a project, scene and shot containing quotes or multiline dialogue. After restart the same IDs, values and counts return. A fresh directory starts empty. A damaged snapshot or a missing snapshot in a populated directory preserves the existing files and yields a load error. A failed save leaves the previous state readable. Covers NF-06.

## Phase 2 · Expose project, scene and shot operations

- [ ] **BE-04 · Implement project management.** Wire list/create at `/projects` and read/update/delete at `/projects/{id}` through `StoryboardService`. Validate input, assign IDs in Java and commit changes through `FileStore`. Deleting a project removes its descendant records together.
  - **Depends on** BE-01 through BE-03. First live handoff to FE-03.
  - **Acceptance:** Create two projects, update one, restart Java and reopen it under its original ID. Delete it and confirm the other remains. Check 201 on creation, 400 for a blank title, 404 for an unknown ID and 204 on deletion. Covers FR-01.

- [ ] **BE-05 · Implement scene management.** Add list/create at `/projects/{id}/scenes` and read/update/delete at `/scenes/{id}`. Resolve the parent from the route. Preserve optional dialogue and keep user-editable fields separate from generated context.
  - **Depends on** BE-04. Handoff to FE-04.
  - **Acceptance:** Save scenes under different projects, including one without dialogue. Edit one, delete another and reload. Check ownership, saved fields and isolation. Verify deletion of a project or scene with shots removes exactly its descendants in one committed snapshot. Covers FR-02.

- [ ] **BE-06 · Implement ordered shot reads, edits and deletion.** Serve `GET /scenes/{id}/shots` and `PATCH` or `DELETE /shots/{id}`. Accept edits to action, camera choices and frame description. Keep IDs and image paths server-owned. Renumber surviving shots within the affected scene.
  - **Depends on** BE-05. Use a sample snapshot with shots until breakdown is available. Handoff to FE-05 and FE-06.
  - **Acceptance:** Edit one shot and delete a middle shot. The next read returns the correct sequence, with each survivor’s description and image reference attached to its original ID. An unsupported field is rejected and another scene retains its numbering. Covers FR-07.

## Phase 3 · Implement AI generation and the review boundaries

- [ ] **BE-07 · Implement outbound provider communication in `AiClient`.** Use `java.net.HttpURLConnection` with HTTPS provider URLs for text and image requests. Read credentials from the Java environment. Handle timeouts, provider errors and unusable responses as `AIServiceException`.
  - **Depends on** BE-02 for record types. Provider access is needed for live verification; controlled sample responses can exercise parsing and failure handling beforehand.
  - **Acceptance:** Java can obtain a text result and decode a valid image response. A timeout or unusable response produces a controlled provider error. Browser requests, client assets and public errors contain no provider credentials. Covers NF-02 and NF-05.

- [ ] **BE-08 · Generate and commit a shot breakdown.** Implement `generateBreakdown(sceneId)` and `POST /scenes/{id}/breakdown`. Use the saved scene, request approximately 3–5 shots, validate each suggested action and camera field, then assign stable IDs and sequential numbers. Save the complete sequence together.
  - **Depends on** BE-06 and BE-07. Handoff to FE-06.
  - **Acceptance:** A short scene yields reviewable ordered shots. An incomplete provider result leaves the scene without a partial sequence. A repeated breakdown on an existing plan returns 409 and preserves reviewed edits. Covers FR-03.

- [ ] **BE-09 · Generate shared context and frame descriptions in separate requests.** Implement `POST /scenes/{id}/context` from the reviewed shots and `POST /shots/{id}/description` from that scene’s saved context and the selected shot’s current action and camera settings.
  - **Depends on** BE-08. Handoff to FE-07.
  - **Acceptance:** Generate context for a scene with two shots. Verify both description requests use the same character, environment and style cues and that a saved camera edit reaches the appropriate prompt. A missing prerequisite returns 409. A description failure preserves the context and the other shot’s reviewed text. Covers FR-04 and FR-05.

- [ ] **BE-10 · Generate, regenerate and serve local PNGs.** Implement `POST /shots/{id}/image` and `GET /shots/{id}/image`. Use the latest saved frame description, camera choices and shared context for the Nano Banana request. Validate the bytes, write a PNG under a fresh generation ID, then commit its relative path to the selected shot. Return its API `imageUrl` in JSON.
  - **Depends on** BE-03, BE-07 and BE-09. Handoff to FE-08.
  - **Acceptance:** Generate two images and regenerate one. The selected GET serves the new PNG with `Content-Type: image/png` and `Cache-Control: no-store`. The neighbour keeps its original image. A failed provider call or snapshot commit retains the previous image association and description. A missing PNG returns 404 while the shot stays readable. Covers FR-06 and FR-08.

## Phase 4 · Export and verify the integrated system

- [ ] **BE-11 · Export a scene through the report hierarchy.** Implement `POST /scenes/{id}/export`. In `exportScene`, place the project, scene and ordered shots in a `ReportEntry[]` with an occupied-entry counter. Call the override through each parent reference. Write `exports/<sceneId>-<exportId>.txt` and return `reportPath` after the write succeeds.
  - **Depends on** BE-03 and BE-06. BE-10 supplies real PNGs for checking references. Handoff to FE-09.
  - **Acceptance:** Open the exported file independently. It contains project and scene details, shot order, camera choices, edited descriptions and image paths that resolve relative to the export folder. A pending illustration is identified. An old report’s reference still resolves after regeneration. Covers FR-09 and NF-04.

- [ ] **BE-12 · Verify business rules, error handling and restart recovery.** Run the [PRD checks](PRD.md) through the Java API and complete the GUI walkthrough with FE-10. Exercise each custom exception and record the throw site, catch site, HTTP response and saved state after failure.
  - **Depends on** BE-01 through BE-11. For the GUI walkthrough use FE-01 through FE-09.
  - **Acceptance:** Demonstrate `InvalidInputException` (400), `RecordNotFoundException` (404), `InvalidStoryboardException` (409), `AIServiceException` (502) and `DataPersistenceException` (500 for failed writes, 503 for an unavailable store on startup). Restart after editing and deleting shots and verify counts, ordering, descriptions and PNG associations. Record observed results for FR-01 through FR-09 and NF-01 through NF-07 in the [report checklist](report/implementation-summary.md#5-requirements-checklist).
