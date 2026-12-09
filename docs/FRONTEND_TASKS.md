# FrameByFrame | Frontend implementation tasks

**Status: 0 of 10 tasks acceptance-verified.** The repository contains a React, TypeScript and Vite application with a typed API client and Java integration. An unchecked task may have code implemented while its acceptance criteria remain unverified. Check it off only after the listed criteria pass. The Java dependency listed for each feature identifies when it can be tested live. Screen and component work can begin earlier using examples from the [HTTP contract](TECHNICAL_DESIGN.md#4-http-contract).

React owns navigation, form drafts and request feedback. Java owns saved records, validation, AI calls, local images and export. Follow the [user flow](USER_FLOW.md) for the creator’s two review steps and the [backend task list](BACKEND_TASKS.md) for the corresponding Java work.

## Report checkpoints for the four-person team

The person or agent completing a task updates the applicable report material after verifying it. Coordinate shared edits with the other contributors, and record the actual contributor and work for the final individual-contribution section. The four team members can divide ownership as they choose. An agent assists its assigned contributor.

Use actual implementation details and observed results. Keep unfinished evidence labelled pending, and change a report checklist answer only after its requirement has been demonstrated. If a screenshot depends on an unfinished backend task, record it as pending and return to it at the integration checkpoint. Follow the matching [backend report checkpoints](BACKEND_TASKS.md#report-checkpoints-for-the-four-person-team) when both sides contribute.

| After completing | Update in `docs/report/` |
|---|---|
| FE-01–FE-02, once the first Java connection works | Update [implementation-summary.md](report/implementation-summary.md) §3.5 with the actual frontend tools, API module and connection. Capture the exchange for Fig. 4.6 when it can be demonstrated. |
| FE-03–FE-04 | Update §3.5 with the actual project and scene screens and navigation. Add project and scene management screenshots to Figs. 4.1–4.2. |
| FE-05–FE-07 | Update §3.5 and add the actual shot review, shared context and frame-description screenshots to Figs. 4.3–4.4. Coordinate the AI example in §3.6 with BE-08–BE-09. |
| FE-08 | Add generated frame, regeneration and failure screenshots to Fig. 4.5 and update §3.5–3.6 with observed behaviour. Coordinate PNG details with BE-10. |
| FE-09 | Add the export interaction and actual report capture to Fig. 4.7. Coordinate the report contents with BE-11. |
| FE-10 | Complete the frontend evidence in §4 and the [requirements checklist](report/implementation-summary.md#5-requirements-checklist) with BE-12. Record tested results and any unresolved failures, and add verified challenges and contributions. |

## Phase 1 · Start the GUI and connect to Java

- [ ] **FE-01 · Set up React, TypeScript and Vite.** Create the GUI entry point and CSS, make the projects view the first screen, and configure Vite to forward relative `/api` requests to Java on loopback.
  - **Depends on** the agreed stack. The live connection check uses BE-01 and BE-04.
  - **Current status:** React, TypeScript, Vite and the `/api` loopback proxy are in place, with a projects-first app shell. The frontend page and `/api/projects` both return HTTP 200 through Vite while Java is running. Production build and lint pass. Full browser workflow acceptance remains pending.
  - **Acceptance:** The development server starts, the production build passes, and the browser can fetch `/api/projects` through Vite once Java serves that route. No provider key appears in frontend configuration or bundled assets. Covers NF-01 and NF-02.

- [ ] **FE-02 · Define the typed API boundary.** Add `FilmProject`, `Scene` and `Shot` types and an `api.ts` module. Handle JSON records and arrays, successful deletes with an empty body, backend errors containing `error` and `message`, and a server that cannot be reached. Type the public shot’s `imageUrl` as `string | null`.
  - **Depends on** FE-01. Use the response shapes and status codes from BE-01.
  - **Current status:** The typed records and CRUD boundary align with the current Java fields. The direct project list and Vite-proxied project list return HTTP 200; temporary project/scene create and delete calls succeeded. Java’s structured AI provider error returned HTTP 502. Build and lint pass; the complete frontend acceptance flow remains pending.
  - **Acceptance:** A list call returns typed records, a 204 delete completes without attempting JSON parsing, and a failed request reaches the calling view with a usable message. The client sends only editable fields and keeps local filesystem paths out of image requests.

## Phase 2 · Manage projects and scenes

- [ ] **FE-03 · Build project management in `ProjectsView`.** List, create, open, edit and delete projects with title, genre and synopsis. Distinguish loading, a successful empty result and a load failure. Keep an invalid form available for correction.
  - **Depends on** FE-02. Integrate with BE-04.
  - **Current status:** Project library, create/edit form, open navigation, delete confirmation, loading/empty/error states and retry are implemented against the Java API. Temporary project create/delete calls succeeded against the running backend; the two-project edit/reopen UI acceptance remains pending.
  - **Acceptance:** Create two projects, edit and reopen the first, then delete it. The second still opens with its own details. With Java unavailable, the view shows a retry action. A blank required title produces visible feedback. Covers FR-01 and NF-07.

- [ ] **FE-04 · Build the project’s scene list and `SceneEditor`.** Support creating, opening, editing and deleting scenes with title, description, location, time of day and optional dialogue. Carry the selected IDs from project to scene and back.
  - **Depends on** FE-03. Integrate with BE-05.
  - **Current status:** Project-scoped scene loading, editor, create/update/delete and navigation to a scene workspace are implemented with Java-owned IDs. Temporary scene create/delete calls succeeded against the running backend; scene edit/reopen and project-isolation acceptance remain pending.
  - **Acceptance:** Save a scene without dialogue. Switch between two projects, edit a scene and delete another. Each list shows only its project’s scenes, and reopening the edited scene displays the saved values. Covers FR-02.

## Phase 3 · Build the storyboard and its two review steps

- [ ] **FE-05 · Open or resume a scene in `StoryboardWorkspace`.** Load the scene and its ordered shots. Build a reusable `ShotCard` keyed by stable shot ID, showing its number, action, camera fields, frame description and illustration when available.
  - **Depends on** FE-04. Integrate with the ordered read in BE-06.
  - **Current status:** The workspace loads the saved scene and shot list, guards late responses, and renders stable-ID shot cards with camera, frame-description and image states. Live resume and scene-switch acceptance have not yet been exercised.
  - **Acceptance:** Open an empty scene and a partly completed scene. The first offers breakdown. The second shows its saved work, including a description awaiting an image. Switching scenes while a request is pending keeps the response associated with the correct scene. Covers FR-07 and NF-07.

- [ ] **FE-06 · Request breakdown and review the camera plan.** Display AI suggestions in sequence. Allow the creator to edit the action, size, angle or movement and delete an unwanted shot. Save edits before advancing to shared context.
  - **Depends on** FE-05, BE-06 (edits and deletion) and BE-08 (breakdown).
  - **Current status:** In the isolated FE-10 browser walkthrough, the live BE-08 request returned five ordered shots. Editing shot 1’s angle to `Low Angle` saved through Java and remained after a JVM restart. The shot-delete confirmation was opened and canceled; live deletion and renumbering are still unverified. `EnvironmentConfig` loaded the root `.env` settings, and live text generation succeeded. Frontend build/lint and the fixture-backed Java acceptance check pass.
  - **Acceptance:** Request a breakdown, change one angle, delete a different shot and reopen the scene. The saved angle and updated numbering appear on the correct cards. The creator can stop at this point, and a failed breakdown leaves the written scene available. Covers FR-03 and FR-07.

- [ ] **FE-07 · Generate shared context and review frame descriptions.** Show the saved scene context. Request a description per selected shot; when resuming an interrupted batch, request only missing descriptions. Allow text edits to be saved before illustration.
  - **Depends on** FE-06. Integrate with BE-09.
  - **Current status:** In the isolated browser workflow, Java generated and saved shared context and descriptions for shots 1 and 2. A creator edit to shot 1 survived leaving and reopening the scene and a JVM restart. No image request occurred until the creator clicked Generate image. The missing-only batch and description-specific failure/retry remain unverified. Frontend build/lint and the fixture-backed Java acceptance check pass.
  - **Acceptance:** Generate context and two descriptions. Edit one description, leave and reopen the scene, then continue. The revised text survives, and no image request occurs until the creator asks for an illustration. If one description fails, identify the affected shot and allow a retry. Covers FR-04 and FR-05.

## Phase 4 · Illustrate, export and verify

- [ ] **FE-08 · Display and regenerate individual images.** On request, send an image POST per selected shot. Use the `imageUrl` in each successful response to fetch its PNG. Refresh that image after regeneration, including when its URL stays the same. Show progress and failures on the affected card.
  - **Depends on** FE-07. Integrate with BE-10.
  - **Current status:** A real image request for shot 1 reached Java and Cloudflare but returned HTTP 401. The affected card kept its saved text and displayed Retry image. No PNG was created, so successful generation, regeneration and previous-image retention remain unverified. The Cloudflare account ID format is valid and the provider token is loaded, but Cloudflare rejected it; check the token value/permissions before retrying. Frontend build/lint and the fixture-backed Java acceptance check pass.
  - **Acceptance:** Generate two frames, save an edit to the first and regenerate it. Only that card refreshes. Force a failed regeneration, verify the previous image and text remain visible, then retry that shot. A missing PNG leaves the shot available for regeneration. Covers FR-06 and FR-08.

- [ ] **FE-09 · Export the selected scene.** Add the export action to the storyboard. Display Java’s returned `reportPath` on success and the failed operation on error. Allow leaving the storyboard without exporting.
  - **Depends on** FE-05. Integrate with BE-11. FE-08 supplies illustrated frames for the full export check.
  - **Current status:** Export succeeded through the isolated Vite proxy; the UI displayed Java’s relative `reportPath`, and the UTF-8 report was opened independently and matched the saved shot order, camera edit and revised description. A temporary export-path obstruction produced a visible retryable error; removing it and retrying succeeded. Because Cloudflare returned 401, image references remain pending and the complete illustrated export check is not verified.
  - **Acceptance:** Export a reviewed scene, locate the reported `.txt` file and compare its order, edited descriptions and image references with the GUI. A failed export retains the open scene. Covers FR-09.

- [ ] **FE-10 · Verify the complete workflow against the running backend.** Walk through the [PRD acceptance criteria](PRD.md) with two projects and at least two illustrated shots in one scene. Exercise input, missing-record, prerequisite, provider and file errors. Record the visible result and recovery for each.
  - **Depends on** FE-01 through FE-09 and the live routes through BE-11. Coordinate the restart and evidence capture with BE-12.
  - **Current status:** The isolated browser walkthrough exercised two projects and separate scenes, live breakdown, camera editing, shared context, two descriptions, saved text across scene reopen and Java restart, validation/missing/prerequisite errors (400/404/409), Cloudflare image failure (401) with per-shot retry, and export success plus file-error recovery. The normal user services on 5173 and 8080 stayed available. FE-10 remains incomplete because Cloudflare rejected the configured token, so no two illustrated shots or image-backed export could be verified; the live shot-delete action and saved report screenshots also remain pending.
  - **Acceptance:** The frontend builds, the browser sends all application requests to Java, both creative reviews work, and a restart restores the edited storyboard. Confirm that one failed shot can be retried and a successful export can be opened independently. Place actual captures in the [report’s reserved figure slots](report/implementation-summary.md#4-screenshots-of-output).
