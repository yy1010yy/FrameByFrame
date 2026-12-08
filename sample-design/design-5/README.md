# FrameByFrame design 5

[Open the interactive preview](index.html) directly in a browser. Use **Browse projects** to visit the library and **Preview states** to jump to a sample screen.

The Projects opening adapts the supplied Pangram Pangram design reference with a blue-to-white stage and a glass film-frame sculpture. The project library uses flat gray cards and compact controls. Blue marks the active storyboard step, red marks an illustration failure, and the storyboard itself sits in a black screening panel.

## Walk through the flow

- Open **Last Train → Inside the carriage → Open storyboard** to start with a saved scene. Generate a shot breakdown and edit the camera plan. Generate shared visual context, create and review frame descriptions, then generate illustrations.
- Open **Last Train → The platform → Open storyboard** to review saved frames. Select shot **03** to see and retry an illustration failure. You can regenerate an individual image or download a frame as a PNG.
- Use **Export report** to download a scene-specific text report. It includes scene details, ordered shot specifications, frame descriptions, and filenames matching the individual PNG downloads.
- Create or edit projects and scenes from the library and scene index. The prototype stores changes in the browser and resumes a storyboard from the saved stage.

This is a standalone HTML, CSS, and JavaScript prototype. Generation is simulated with local sample drawings. The [user flow](../../docs/USER_FLOW.md), [product requirements](../../docs/PRD.md), [frontend tasks](../../docs/FRONTEND_TASKS.md), and [technical design](../../docs/TECHNICAL_DESIGN.md) informed the screens and their order.

## Screenshots

| Projects and scene editing | Storyboard workflow |
| --- | --- |
| [Projects opening](previews/projects.png) | [Before breakdown](previews/breakdown.png) |
| [Project library](previews/library.png) | [Camera plan](previews/camera-plan.png) |
| [Project overview](previews/project.png) | [Frame descriptions](previews/frame-descriptions.png) |
| [Scene editor](previews/scene-editor.png) | [Storyboard](previews/storyboard.png) |
| [Mobile projects](previews/mobile-projects.png) | [Mobile storyboard](previews/mobile-storyboard.png) · [Illustration retry](previews/retry.png) |

## Art

- [Glass film frames](assets/glass-frames.jpg) were made with the built-in image generator from a prompt for a photoreal studio sculpture of three overlapping ice-blue film frames. The front frame holds a night railway platform, an analog clock and a figure in a red coat. The stage has an ultramarine background and a reflective floor.
- The railway drawings adapt the sample illustrations from design 4 with a cool blue and vermilion palette. *Liverpool Docks by Night* by John Atkinson Grimshaw is the public-domain cover for **Blue Hour**. [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:John_Atkinson_Grimshaw_(1836-1893)_-_Liverpool_Docks_by_Night_-_WAG_10328_-_Walker_Art_Gallery.jpg)
