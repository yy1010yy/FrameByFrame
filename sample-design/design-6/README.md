# FrameByFrame · Design 6

[Open the interactive preview](index.html). The Projects page opens with the original film reel from [Design 3](../design-3/index.html). Scroll for the Turner painting and a quiet gallery caption, then browse saved projects through the circular painting crops from [Design 4](../design-4/index.html).

Use **Preview** to jump to a workflow or recovery state. **Before breakdown** starts the storyboard flow from a saved scene.

## Screen hierarchy

| Screen | What takes priority |
|---|---|
| [Projects](previews/projects.png) | **New project** is the largest control. The project count and library shortcut sit below it. |
| [Featured project](previews/featured-project.png) and [project library](previews/project-library.png) | The painting has its own space. The caption scrolls with it and gives **Open project** more weight than the storyboard shortcut. The gallery uses the project titles and circular covers to help users choose what to open. |
| [Project overview](previews/project-overview.png) | **New scene** gets the larger filled treatment. The scene index shows each storyboard’s status. |
| [Scene editor](previews/scene-editor.png) | **Open storyboard** becomes **Save scene** when the script changes. The shot counts and preview sit beside the script. |
| [Before breakdown](previews/before-breakdown.png), [camera plan](previews/camera-plan.png), and [frame descriptions](previews/frame-descriptions.png) | The next action sits in the same prominent position at each review step. The numbered framing studies show shot scale. Local edit actions stay with the shot. |
| [Storyboard](previews/storyboard.png) and [image retry](previews/retry-frame.png) | An unfinished board highlights the next frame action. A completed board gives the illustration count the largest type and places **Export report** alongside it. Regeneration and edits stay with the selected frame. |

[Mobile projects](previews/mobile-projects.png) · [Mobile scene editor](previews/mobile-scene-editor.png) · [Mobile storyboard](previews/mobile-storyboard.png)

Primary controls use larger, heavier text, taller targets, and more surrounding space. Secondary controls use compact text and quieter neutral tones. The library uses the walnut and cream tones from Design 3. The gallery and editing surfaces use the putty and bone tones from Design 4. Davinci and Helvetica Now use local fallbacks when unavailable.

The prototype uses the [documented workflow](../../docs/USER_FLOW.md) and in-memory sample data. Scene drafts are retained while moving between scenes in the same preview. Generation, retries, and export are simulated.

## Artwork

- Original film reel render from the Design 3 prototype.
- J. M. W. Turner, *Rain, Steam and Speed – The Great Western Railway*. Public-domain reproduction from the National Gallery. [Wikimedia Commons file](https://commons.wikimedia.org/wiki/File:Turner_-_Rain,_Steam_and_Speed_-_National_Gallery_file.jpg)
- John Atkinson Grimshaw, *Liverpool Docks by Night*. Public-domain reproduction from the Walker Art Gallery. [Wikimedia Commons file](https://commons.wikimedia.org/wiki/File:John_Atkinson_Grimshaw_(1836-1893)_-_Liverpool_Docks_by_Night_-_WAG_10328_-_Walker_Art_Gallery.jpg)
