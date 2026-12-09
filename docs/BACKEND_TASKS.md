# FrameByFrame | Backend implementation tasks

**Status: 11 of 12 tasks complete.** BE-12's Java HTTP and restart checks passed. The FE-10 GUI walkthrough has partial evidence, but full acceptance remains pending because Cloudflare rejected the image-generation token and two illustrated shots could not be verified. All routes below are relative to `/api`. See the [technical design](TECHNICAL_DESIGN.md) and [class diagram](report/class-diagram.mmd).

Use the [proposed backend package layout](TECHNICAL_DESIGN.md#proposed-backend-package-layout) to locate the classes for your task and see how a request passes between them.

The first live integration milestone is a project created in React, saved by Java and reopened after a Java restart. This exercises HTTP, validation and file persistence before AI credentials are needed. The [frontend task list](FRONTEND_TASKS.md) identifies the screen that consumes each later operation.

## Report checkpoints for the four-person team

The person or agent completing a task updates the applicable report material after verifying it. Coordinate shared edits with the other contributors, and record the actual contributor and work for the final individual-contribution section. The four team members can divide ownership as they choose. An agent assists its assigned contributor.

Document the code and behaviour that exist at that checkpoint. Replace proposed examples with real excerpts and source locations as they become available. Leave unavailable screenshots and unverified requirements pending. Follow the matching [frontend report checkpoints](FRONTEND_TASKS.md#report-checkpoints-for-the-four-person-team) for integrated features.

| After completing | Update in `docs/report/` |
|---|---|
| BE-01 | Update [class-diagram.mmd](report/class-diagram.mmd), [class-descriptions.md](report/class-descriptions.md) and [implementation-summary.md](report/implementation-summary.md) §3.5 with the actual handler and HTTP connection. Keep the editable `class-diagram.drawio` aligned when the diagram changes. |
| BE-02 | Update both class diagrams and class descriptions. Replace proposed inheritance and array examples in [fop-requirements.md](report/fop-requirements.md) §§2.3 and 3.1 with actual declarations, overrides and verified code excerpts. |
| BE-03 | Update [file-persistence.md](report/file-persistence.md) §§2.4 and 3.4 with actual formats, example entries and restart behaviour. Update the class documents for the implemented persistence component. Add restart evidence when it can be captured. |
| BE-04–BE-06 | Update implementation-summary.md §3.2 with actual CRUD methods and business rules. Update the class documents and relevant file examples if the implementation has changed the design. |
| BE-07–BE-09 | Update the class documents and implementation-summary.md §3.6 with the actual AI integration, scene input, breakdown, context and description outputs. Record exceptions in fop-requirements.md §3.3 as they are implemented and verified. |
| BE-10 | Update file-persistence.md with actual PNG paths and image association behaviour. Add image generation and failure evidence to implementation-summary.md §§3.6 and 4 with FE-08. |
| BE-11 | Update fop-requirements.md §2.3 with the actual polymorphic export call, and file-persistence.md with an actual export example. Add the report and image-reference evidence to implementation-summary.md Fig. 4.7 with FE-09. |
| BE-12 | Complete verified exception throw/catch details and the restart evidence. With FE-10, record pass/fail results and evidence in the [requirements checklist](report/implementation-summary.md#5-requirements-checklist). Add real challenges, resolutions and contributor details for the final report. |

## Phase 1 · Establish the server, records and storage

- [x] **BE-01 · Start the Java HTTP server and implement request handling.** Bind `com.sun.net.httpserver.HttpServer` to loopback. Register `ApiHandler`, implement `HttpHandler.handle(HttpExchange)`, and establish JSON parsing, typed responses, empty 204 responses and the exception-to-status mappings in the design.
  - **Depends on** the HTTP contract. FE-01 and FE-02 consume this boundary.
  - **Acceptance:** Java starts locally and dispatches a request under `/api`. An unknown route returns 404. As feature routes are registered, malformed JSON returns 400 with `error` and `message`, and a successful delete returns an empty 204. Covers NF-01 and NF-05.
  - **Verified** through the running server and temporary HTTP routes. See [implementation summary §3.5](report/implementation-summary.md#35-frontend-and-connection-to-the-backend).

- [x] **BE-02 · Implement model classes, typed arrays and stable identities.** Define `FilmProject`, `Scene` and `Shot` as subclasses of abstract `ReportEntry`, each overriding `appendToReport(StringBuilder out)`. Give `StoryboardData` typed arrays with `projectCount`, `sceneCount` and `shotCount`. Implement append, growth, lookup by ID, replacement, removal and ordered child selection.
  - **Depends on** the record and class designs. Can start alongside BE-01.
  - **Acceptance:** Fill and grow an array, remove a middle element and find the next record by its original ID. Counts match occupied slots and the vacated slot is clear. No Java Collections Framework container stores application records. A call through a `ReportEntry` reference produces distinct project, scene and shot text. Covers NF-03 and NF-04.
  - **Verified** with an in-memory Java 25 check and the BE-11 export. See [inheritance and polymorphism](report/fop-requirements.md#23-inheritance-and-polymorphism) and [arrays and counters](report/fop-requirements.md#31-use-of-arrays-and-counters).
  - **Contribution record:** Codex implemented the record classes and array storage, ran the in-memory acceptance checks, and updated the class diagrams, report and code notes.

- [x] **BE-03 · Implement snapshot save and startup reload.** Use `FileStore` for a UTF-8 `storyboard.txt` containing one tagged JSON record per line. Load into temporary arrays and validate IDs, parent links, numbering and relative paths. Serialise mutations, write a candidate snapshot to a temporary sibling file, then atomically replace the saved file before publishing the candidate.
  - **Depends on** BE-02. See the [file formats and restart rules](report/file-persistence.md).
  - **Acceptance:** Round-trip a project, scene and shot containing quotes or multiline dialogue. After restart the same IDs, values and counts return. A fresh directory starts empty. A damaged snapshot or a missing snapshot in a populated directory preserves the existing files and yields a load error. A failed save leaves the previous state readable. Covers NF-06.
  - **Verified** with separate Java processes, two overlapping updates, damaged snapshots, a populated directory with a missing snapshot, an operating-system write failure and loopback HTTP startup checks. [File persistence evidence](report/file-persistence.md#34-file-input-and-output)
  - **Contribution record:** Codex implemented startup loading, snapshot storage and serialized updates, ran the acceptance checks and updated the report and code notes.

## Phase 2 · Expose project, scene and shot operations

- [x] **BE-04 · Implement project management.** Wire list/create at `/projects` and read/update/delete at `/projects/{id}` through `StoryboardService`. Validate input, assign IDs in Java and commit changes through `FileStore`. Deleting a project removes its descendant records together.
  - **Depends on** BE-01 through BE-03. First live handoff to FE-03.
  - **Acceptance:** Create two projects, update one, restart Java and reopen it under its original ID. Delete it and confirm the other remains. Check 201 on creation, 400 for a blank title, 404 for an unknown ID and 204 on deletion. Covers FR-01.
  - **Verified** over HTTP with a Java 25 restart, a seeded snapshot for descendant removal, and a forced save failure. [Project CRUD methods and evidence](report/implementation-summary.md#32-key-methods-and-business-rules)
  - **Contribution record:** Codex implemented the project routes and service methods, checked the HTTP and restart behaviour, and updated the report and code notes.

- [x] **BE-05 · Implement scene management.** Add list/create at `/projects/{id}/scenes` and read/update/delete at `/scenes/{id}`. Resolve the parent from the route. Preserve optional dialogue and keep user-editable fields separate from generated context.
  - **Depends on** BE-04. Handoff to FE-04.
  - **Acceptance:** Save scenes under different projects, including one without dialogue. Edit one, delete another and reload. Check ownership, saved fields and isolation. Verify deletion of a project or scene with shots removes exactly its descendants in one committed snapshot. Covers FR-02.
  - **Verified** over HTTP across Java 25 restarts with scenes in two projects, a snapshot seeded with shots and visual context, and a forced save failure. [Scene CRUD methods and evidence](report/implementation-summary.md#32-key-methods-and-business-rules)
  - **Contribution record:** Codex implemented and verified the scene API and shared deletion logic, and updated the report and code notes.

- [x] **BE-06 · Implement ordered shot reads, edits and deletion.** Serve `GET /scenes/{id}/shots` and `PATCH` or `DELETE /shots/{id}`. Accept edits to action, camera choices and frame description. Keep IDs and image paths server-owned. Renumber surviving shots within the affected scene.
  - **Depends on** BE-05. Use a sample snapshot with shots until breakdown is available. Handoff to FE-05 and FE-06.
  - **Acceptance:** Edit one shot and delete a middle shot. The next read returns the correct sequence, with each survivor’s description and image reference attached to its original ID. An unsupported field is rejected and another scene retains its numbering. Covers FR-07.
  - **Verified** over HTTP with a seeded snapshot and a Java 25 restart. A middle deletion closed the numbering gap and preserved the surviving shot’s image association and edit. Rejected patches and a forced save failure preserved the committed snapshot. [Shot methods and evidence](report/implementation-summary.md#32-key-methods-and-business-rules)
  - **Contribution record:** Codex implemented and verified the shot routes and service operations and updated the report and code notes.

## Phase 3 · Implement AI generation and the review boundaries

- [x] **BE-07 · Implement outbound provider communication in `AiClient`.** Use `java.net.HttpURLConnection` with HTTPS provider URLs for text and image requests. Read credentials from the Java environment. Handle timeouts, provider errors and unusable responses as `AIServiceException`.
  - **Depends on** BE-02 for record types. Provider access is needed for live verification; controlled sample responses can exercise parsing and failure handling beforehand.
  - **Acceptance:** Java can obtain a text result and decode a valid image response. A timeout or unusable response produces a controlled provider error. Browser requests, client assets and public errors contain no provider credentials. Covers NF-02 and NF-05.
  - **Provider configuration:** `AiClient` uses ILMU for text and Cloudflare Workers AI's FLUX.1 Schnell for images. The [AI feature report](report/implementation-summary.md#36-ai-feature) records the checks.
  - [x] **Live text verification:** Sent a storyboard prompt through `AiClient.generateText` with `ILMU_API_KEY` and received generated text from ILMU.
  - [x] **Live image verification:** Called FLUX.1 Schnell through `AiClient.generateImage` with the Cloudflare account ID and token in the Java environment. Java decoded the response to a 1024 × 1024 PNG.

- [x] **BE-08 · Generate and commit a shot breakdown.** `POST /scenes/{id}/breakdown` uses the saved scene, requests approximately 3–5 shots, validates each action and camera field, and assigns stable IDs and sequential numbers before saving the complete sequence.
  - **Depends on** BE-06 and BE-07. Handoff to FE-06.
  - **Acceptance:** A short scene yields reviewable ordered shots. An incomplete provider result leaves the scene without a partial sequence. A repeated breakdown on an existing plan returns 409 and preserves reviewed edits. Covers FR-03.

- [x] **BE-09 · Generate shared context and frame descriptions in separate requests.** `POST /scenes/{id}/context` uses the reviewed shots. `POST /shots/{id}/description` uses the saved scene context and the selected shot’s current action and camera settings.
  - **Depends on** BE-08. Handoff to FE-07.
  - **Acceptance:** Generate context for a scene with two shots. Verify both description requests use the same character, environment and style cues and that a saved camera edit reaches the appropriate prompt. A missing prerequisite returns 409. A description failure preserves the context and the other shot’s reviewed text. Covers FR-04 and FR-05.

- [x] **BE-10 · Generate, regenerate and serve local PNGs.** `POST /shots/{id}/image` sends the latest saved frame description, camera choices and shared context to FLUX.1 Schnell. Java writes a fresh PNG, commits its relative path on the selected shot and returns its API `imageUrl`. `GET /shots/{id}/image` serves the current PNG.
  - **Depends on** BE-03 and BE-07. BE-08 and BE-09 supply the saved shots and visual context in the complete workflow. Handoff to FE-08.
  - **Acceptance:** Generate two images and regenerate one. The selected GET serves the new PNG with `Content-Type: image/png` and `Cache-Control: no-store`. The neighbour keeps its original image. A failed provider call or snapshot commit retains the previous image association and description. A missing PNG returns 404 while the shot stays readable. Covers FR-06 and FR-08.

## Phase 4 · Export and verify the integrated system

- [x] **BE-11 · Export a scene through the report hierarchy.** `POST /scenes/{id}/export` assembles the project, scene and ordered shots in a `ReportEntry[]` with an occupied-entry counter. It calls each override through the parent type, writes `exports/<sceneId>-<exportId>.txt` and returns `reportPath` after the write succeeds.
  - **Depends on** BE-03 and BE-06. BE-10 supplies real PNGs for checking references. Handoff to FE-09.
  - **Acceptance:** Open the exported file independently. It contains project and scene details, shot order, camera choices, edited descriptions and image paths that resolve relative to the export folder. A pending illustration is identified. An old report’s reference still resolves after regeneration. Covers FR-09 and NF-04.

- [ ] **BE-12 · Verify business rules, error handling and restart recovery.** Run the [PRD checks](PRD.md) through the Java API and complete the GUI walkthrough with FE-10. Exercise each custom exception and record the throw site, catch site, HTTP response and saved state after failure.
  - **Depends on** BE-01 through BE-11. For the GUI walkthrough use FE-01 through FE-09.
  - **Acceptance:** Demonstrate `InvalidInputException` (400), `RecordNotFoundException` (404), `InvalidStoryboardException` (409), `AIServiceException` (502) and `DataPersistenceException` (500 for failed writes, 503 for an unavailable store on startup). Restart after editing and deleting shots and verify counts, ordering, descriptions and PNG associations. Record observed results for FR-01 through FR-09 and NF-01 through NF-07 in the [report checklist](report/implementation-summary.md#5-requirements-checklist).
  - [x] **Backend verification.** The repeatable Java check exercises the HTTP routes and reopens saved data in a fresh JVM. See the [run instructions and results](report/implementation-summary.md#be-12-acceptance-results).
  - [ ] **GUI verification.** The current React entry point has no project or storyboard screens, so the walkthrough and screenshots depend on FE-03 through FE-10.
