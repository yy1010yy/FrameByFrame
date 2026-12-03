# FrameByFrame | Product Requirements Document

**Track 6 · Creative Content & Media**  
**Product:** AI-assisted film storyboarding studio  
**Status:** Phase 1 proposal, awaiting review. The project folder contained no application source at the time of drafting. All acceptance criteria below describe expected behaviour.

## 1. Project overview and problem

FrameByFrame will help a filmmaker turn a written scene into an ordered visual plan for filming. The user will organise scenes within a film project, review AI-suggested camera shots, and decide what each illustration should show before generating it. The result will be a storyboard the user can revisit locally and export as a text report with references to the illustrations.

A script can tell the reader that a character notices a letter without specifying when the audience should see it. A filmmaker still has to decide whether to show the room, the character’s reaction or a close-up of the handwriting. Sketching those alternatives and keeping the character, props and lighting recognisable across frames takes time and drawing experience. FrameByFrame will let beginners practise those decisions using editable shot plans and illustrations.

### Objectives

1. Help a beginner translate a written scene into a sequence of shots with explicit framing, angle and movement choices.
2. Give the filmmaker control over the shot plan and frame descriptions before illustration, and over individual frames after review.
3. Carry scene-wide visual details across shots so the illustrations can serve as a coherent planning aid.
4. Preserve creative work between sessions and produce a locally readable shot-by-shot report for pre-production.

## 2. Target users and role

| Audience | Typical use |
|---|---|
| Aspiring filmmakers | Plan how to cover a first scene before filming it. |
| Film and media students | Explore how changing shot size or camera angle affects what an audience sees. |
| Independent content creators | Prepare a visual plan they can refer to or share during production. |
| Beginner screenwriters | See how an action or line of dialogue could translate to a sequence of images. |

The MVP has one role, a local creator who manages all projects in the application. Each audience uses the same controls and permissions.

## 3. Sustainable Development Goal alignment

| UN goal and target | Intended contribution |
|---|---|
| SDG 4 · Quality Education, target 4.4 (skills for employment, decent work and entrepreneurship) | A student can edit a suggested camera choice, describe the intended composition and inspect the resulting frame. This provides a practical exercise in visual storytelling for learners with limited drawing experience. |
| SDG 8 · Decent Work and Economic Growth, target 8.3 (productive activity, entrepreneurship, creativity and innovation) | An independent creator can develop a scene into a shot plan and reuse it during production. Reducing the illustration effort involved in early planning may help individuals and small teams develop creative projects. |

These are intended contributions. The MVP acceptance checks assess the creative workflow. Learning gains, employment effects and productivity improvements would require separate evaluation.

## 4. MVP scope and user journey

The **projects view** is the entry point. The creator opens or creates a project, then uses its **scene list and editor** to select a scene and enter its narrative details. In the **storyboard workspace**, the creator requests a shot breakdown, reviews the shots, generates shared visual context and frame descriptions, and reviews the descriptions before requesting illustrations. From the ordered storyboard, the creator can revise a frame, regenerate its illustration or export a report. These are functional areas of the proposed GUI. Their layout is a later design decision.

**Excluded from the MVP**

- Authentication, account management, separate user roles, team collaboration, comments and notifications.
- Production scheduling, equipment tracking and budget management.
- Video generation or editing, advanced image editing and drag-and-drop shot arrangement.
- Cloud databases, cloud image hosting and custom AI model training or fine-tuning.

Project creation dates and AI activity logging are optional. Neither is needed to complete the core workflow.

## 5. Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criterion |
|---|---|---|
| FR-01 | Create, list, open, edit and delete film projects. Each has a project ID, title, genre and synopsis. | Create two projects, edit the first project’s synopsis and reopen it. The edit appears under the same ID. Delete that project and verify the second still opens with its original details. |
| FR-02 | Create, list, edit and delete scenes within a project. Each scene has a scene ID, project ID, title, description, location, time of day and optional dialogue. | Create scenes in two projects, including one scene without dialogue. Each project lists its own scenes. An edit or deletion in one project leaves the other project’s scenes intact. |
| FR-03 | On request, break a written scene into a suggested sequence of approximately 3–5 shots. Each shot has a number, description, shot size, camera angle and camera movement. | For a short scene with several distinct actions, inspect the suggested sequence and its camera fields. Change a shot’s angle and save it before advancing. The revised angle appears when the shot is reopened. The suggested count is a planning target. |
| FR-04 | Generate one shared visual context for the scene, covering character features and clothing, environment, lighting, mood and illustration style. | For a scene featuring the same character in two shots, inspect both frame-description inputs and both illustration inputs. Each uses that scene’s shared context. |
| FR-05 | Generate an editable frame description for each reviewed shot using its camera choices and the shared context. Describe subjects, positions, actions, expressions, background, lighting, composition and style as applicable. | Review the descriptions before requesting any images. Edit one to move a character to the left of the frame. Its illustration request uses the saved edit and the other shot retains its own description. |
| FR-06 | Generate one storyboard illustration per requested shot. Java stores each image locally and records its filename or path on the corresponding shot. | Generate two frames, open each through the GUI and verify that each shot’s stored reference resolves to the illustration produced for that shot. |
| FR-07 | Display the storyboard in shot order. Each frame shows its illustration when available, shot number, shot description, size, angle, movement and frame description. Allow shot edits and deletion. | Open a scene’s storyboard, check the fields against the saved shot plan, edit one shot and delete another. Reopen the scene and verify the remaining shots appear in sequence with the saved edit. |
| FR-08 | Regenerate a selected illustration independently using its current description and scene context. | Regenerate one of two illustrated shots and verify only the selected shot receives the new image. Force a generation failure and verify its shot and saved description can still be reopened and used for a retry. |
| FR-09 | Export the reviewed storyboard to a local `.txt` report. Include project and scene information, the ordered shots, camera specifications, frame descriptions and references to generated images. | Export a scene with two illustrated shots. Open the text file independently, compare the shot order and edited text with the GUI, and locate each local image using its reference. |

## 6. Business rules

- **Ownership and ordering.** A project can hold multiple scenes. Each scene belongs to one project and each shot belongs to one scene. A shot’s sequence number determines its position within that scene. Editing or deleting a shot must preserve the association between every remaining shot, its description and its image.
- **Creative review.** Generating suggestions must leave the creator an opportunity to edit the shot plan. Generating descriptions must leave a second opportunity to edit the image inputs. Each subsequent generation uses the latest saved values.
- **Continuity.** Shared context applies within its scene. Shot-specific action and framing can change while the same character and setting details inform each prompt. Independently generated images may still differ in appearance.
- **Failure and retry.** Java validates the requested records and inputs before acting. On an invalid request, provider failure or file error, the GUI must identify the failed operation. A failed image request must preserve the shot and its frame description. Retrying one image must leave other frames intact.
- **Local ownership of data.** Java manages the saved records, image files and exported reports. The GUI reads saved state through Java, including when reopening a project after a restart.

## 7. Non-functional and FOP requirements

| ID | Constraint | Acceptance evidence required from the eventual implementation |
|---|---|---|
| NF-01 | Build the graphical frontend with React, TypeScript, Vite, HTML and CSS. Use Java’s standard-library `com.sun.net.httpserver.HttpServer` for the backend. Exchange application data over HTTP using JSON. | Demonstrate a project edit from the GUI through the Java server and display the saved result. Source inspection locates validation, business logic, AI calls and file operations in Java. |
| NF-02 | Keep AI provider credentials on the backend. Java sends provider requests, checks responses and makes generated images available to the frontend. | Inspect the client build and browser traffic. Browser requests for generation and image retrieval go to Java, and client assets and responses contain no provider key. |
| NF-03 | Store application records in plain Java arrays, each with a separate integer count of occupied entries. Java Collections Framework containers are excluded from record storage. | Inspect the record declarations. Add, search, update and remove records. Verify the counts after insertion and deletion and verify that remaining records are still searchable. |
| NF-04 | Use a meaningful superclass with at least two subclasses overriding one or more methods. Invoke overridden behaviour through a parent-class reference in a real application operation. | Trace a call through a parent reference for both subclass types and explain the observable difference in behaviour and its purpose. |
| NF-05 | Throw and catch meaningful custom Java exceptions for invalid application situations. Handle invalid input, missing records, provider errors and file failures. | Demonstrate a triggering case for each custom exception and identify its throw and catch sites. For each failure category, verify the GUI reports the outcome and the application remains usable. |
| NF-06 | Save application records and metadata in documented local text-file formats. Store generated images as local binary assets and exports as local text reports. Restore saved state when Java restarts. | Save two scenes with shots, edit a description and delete a shot. Restart Java and reopen the project. Verify the edits, deletions, shared context, shot order and image associations persist. Open the previously exported report from disk. |
| NF-07 | Make review and recovery usable for a beginner. Keep each shot’s camera choices, editable text, illustration and generation status identifiable in the GUI. | During a walkthrough, locate the shot being edited, distinguish a failed image request from a completed one, and retry that shot without re-entering the scene. |

## 8. Phase 1 review

PRD approval confirms the product scope, the creator’s two review opportunities, the acceptance criteria and the FOP constraints. The next phase uses the approved requirements to define user flows and technical design. Concrete Java classes, API routes, file layouts and evidence of working features belong to those later stages.
