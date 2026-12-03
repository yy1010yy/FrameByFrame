# FrameByFrame | User Flow

**Status:** Proposed MVP workflow for review.  
**Primary actor:** A local creator, from a first-time film student to an independent filmmaker.  
**Requirements:** [Product Requirements Document](PRD.md)

A creator opens a project, works on one scene at a time and leaves with a saved storyboard. Export is optional. Two decisions shape the result: which camera shots tell the story, and what each illustration should show. The creator can revisit either decision after seeing the images.

## 1. Start or resume a scene

| Where | Creator action | Expected result |
|---|---|---|
| Projects view | Open FrameByFrame. | The GUI lists projects loaded by the Java backend. On first use, the empty view offers project creation. |
| Projects view | Create a project with a title, genre and synopsis, or open an existing project. | The selected project opens with its own scene list. A new project starts with an empty list. |
| Scene list and editor | Create a scene, enter its title, description, location and time of day, optionally add dialogue, then save. Alternatively, select an existing scene and review or edit its information. | The saved scene belongs to the open project. Its description supplies the narrative for the shot breakdown. |
| Storyboard workspace | Open the selected scene’s storyboard. | A new scene offers shot breakdown. A returning creator sees the saved shots, descriptions and available illustrations and can continue from the relevant review step. |

The same entry path applies after a backend restart. For example, if the creator saved a frame description and stopped before generating its image, reopening that scene should show the saved text and offer image generation for that shot.

## 2. Develop and review the storyboard

The diagram follows one scene from its first breakdown to export or exit. A creator returning to an existing scene can enter at the review step that matches the saved work.

```mermaid
flowchart TD
    Scene["Open saved scene"] --> Breakdown["Request AI shot breakdown"]
    Breakdown --> Shots{"Keep suggested shot plan?"}
    Shots -->|Revise| EditShots["Edit camera choices or remove a shot"]
    EditShots --> Shots
    Shots -->|Continue| Context["Generate shared visual context"]
    Context --> Describe["Generate frame descriptions"]
    Describe --> Text{"Ready to illustrate?"}
    Text -->|Revise| EditText["Edit and save a frame description"]
    EditText --> Text
    Text -->|Generate| Images["Request illustrations"]
    Images --> Result{"Image saved for this shot?"}
    Result -->|Yes| Board["Review storyboard in shot order"]
    Result -->|No| Failure["Show failed shot and its saved description"]
    Failure -->|Retry this shot| Images
    Failure -->|Review available frames| Board
    Board --> Next{"What needs to change?"}
    Next -->|Shot or description| Edit["Edit and save the selected frame"]
    Edit --> Board
    Next -->|Illustration| Regen["Regenerate the selected image"]
    Regen --> Result
    Next -->|Nothing| Export{"Export this scene?"}
    Export -->|Yes| Report["Save local text report"]
    Export -->|No| Leave["Leave storyboard saved for later"]
```

| Step | Creator action and visible result | PRD |
|---|---|---|
| 1. Break down the scene | Request a breakdown of the saved scene. The workspace displays a suggested sequence of approximately 3–5 shots, each with a number, description, size, angle and camera movement. | FR-03 |
| 2. Review the camera plan | Read the shots in sequence. Keep a suggestion, revise its description or camera choices, or delete an unwanted shot. Save changes before continuing. For example, change a wide shot to a close-up to reveal the handwriting on a letter. | FR-03, FR-07 |
| 3. Establish continuity | Generate shared context for this scene. It describes character appearance and clothing, surroundings, lighting, mood and illustration style. The same details carry into every shot’s description and image request. | FR-04 |
| 4. Describe each frame | With the context available, request descriptions for the reviewed shots. Each description appears alongside its shot and explains what the camera will see, including composition, action and expression. | FR-05 |
| 5. Review the image inputs | Read each description. Keep it or edit and save it. For the letter close-up, the creator might specify that the character’s thumb covers the signature. Illustration begins when the creator requests it. | FR-05, FR-06 |
| 6. Generate illustrations | Request images for the desired shots. For each successful image, Java uses the saved description and scene context, stores the image locally and associates it with the correct shot. The GUI displays the result on that frame. | FR-04, FR-06 |
| 7. Review and revise | View the frames in shot order with their illustrations, numbers, descriptions, camera specifications and frame descriptions. Edit a selected shot or its text and save. To see a revised illustration, request regeneration for that shot. The other frames keep their images. | FR-07, FR-08 |
| 8. Export or finish | Export the reviewed scene when a report is needed. The GUI identifies the saved local `.txt` file. It contains project and scene details, shots in order, camera choices, frame descriptions and references to the generated image files. The creator may also leave and reopen the saved storyboard later. | FR-09 |

## 3. Manage existing work

| Action | Where the creator continues |
|---|---|
| Edit or delete a project (FR-01) | Save revised project details and reopen the same project to see them. After deleting a project, return to the projects view. Other projects remain available. |
| Edit or delete a scene (FR-02) | Save scene changes within the open project. After deleting a scene, continue from that project’s scene list and select another scene or create one. |
| Delete a shot (FR-07) | Remove the selected shot during either review. The storyboard displays the surviving shots in sequence, each with its own description and image association. |
| Revisit one illustration (FR-08) | Select the frame whose appearance needs work. If the intended composition has changed, save the revised text first. Request a new image for that shot, then review it alongside the neighbouring frames for continuity. |

## 4. Alternative flows and recovery

The GUI should identify the operation that failed and, for a shot-specific request, identify the affected shot. A creator may leave after any saved step and return later.

| Situation | What the creator sees and can do |
|---|---|
| Project list cannot load | The projects view reports a loading error. Retry once the Java backend and local data are available. An empty-project prompt is appropriate only after a successful load. |
| Invalid input or missing record | For invalid input, the editor identifies the field or action to correct. For a missing project, scene or shot, return to the nearest available list and select an existing record. |
| Shot breakdown fails | The scene remains available. Review the saved scene description, revise it if needed and retry the breakdown. Advance to shot review when suggestions are available. |
| Shared context or frame description generation fails | The workspace identifies the failed stage. Resume from the saved shot plan if context is missing, or from the saved scene context if descriptions are missing. Review the resulting descriptions before generating images. |
| An image fails to generate or save | The affected frame shows the failure alongside its shot information and saved description. Review any successful frames, then retry the affected shot using its latest saved text. This also applies to a failed regeneration. |
| An edit or export cannot be written | The GUI identifies the unsuccessful save or export. Retry after the local storage issue is resolved. A successful export ends with a report the creator can locate and open independently. |
