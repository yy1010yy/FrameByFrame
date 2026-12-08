# FrameByFrame · Design 2

[Open the prototype](index.html). This variant uses the same sample film and scene as [Design 1](../design-1/index.html). Choose **Before breakdown** from **Preview** to work through the storyboard from a saved scene.

| Preview | What it shows |
|---|---|
| [Projects](previews/projects.png) | A full-width yellow opening with the illustrated train lens and a project index below. |
| [Scene editor](previews/scene-editor.png) | A scene index beside the script fields and an entry to the selected storyboard. |
| [Camera plan](previews/camera-plan.png) | Ordered shot suggestions with camera details and an explicit step to establish shared context. |
| [Frame descriptions](previews/frame-descriptions.png) | Shared visual context and the saved description for each shot. |
| [Storyboard](previews/storyboard.png) | A two-column contact sheet with the selected frame’s camera details, description and image action beside it. |
| [Image retry](previews/retry-frame.png) | The successful frames stay visible while an individual image can be retried. |
| [Mobile Projects](previews/mobile-projects.png) and [mobile storyboard](previews/mobile-storyboard.png) | The lens moves below the title. The selected-frame inspector stacks below the ordered illustrations. |

## Visual direction

The Karl reference informs the yellow canvas, flat blue circle, charcoal navigation, white clouds and coral illustration details. FrameByFrame’s opening artwork uses a viewfinder and railway viaduct to introduce *Last Train*. The working screens keep the reference’s flat surfaces and underline states, using rules to organize shots and square white fields for editable text. This keeps the genre, story and shot text readable when the workspace fills up.

The prototype loads [the supplied CSS properties](variables.css). The supplied Tailwind theme matches those values, and the token JSON records their roles and type scale. The display uses locally installed Changa One when available and falls back to Arial Rounded MT Bold. UI text uses Arial. Headings use more line height in the editor and board to accommodate creator-written titles.

## Scope

The workflow follows the [user flow](../../docs/USER_FLOW.md), [requirements](../../docs/PRD.md), and [frontend tasks](../../docs/FRONTEND_TASKS.md). Project and scene forms, breakdown, both reviews, individual image generation and retries, and export use in-memory sample data. The illustrations are drawn in the preview. Reloading or selecting a new preview state resets the sample data.
