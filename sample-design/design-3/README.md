# FrameByFrame · Design 3

[Open the interactive prototype](index.html). Use **Preview** to jump between screens or choose **Before breakdown** to try the full scene-to-storyboard flow. The sample projects match [Design 1](../design-1/index.html) and [Design 2](../design-2/index.html).

| Preview | Design |
|---|---|
| [Projects](previews/projects.png) | An isolated film reel sits between the library title and the featured project. The project index begins beneath a dashed rule. |
| [Project overview](previews/project-overview.png) | Project artwork and synopsis sit above a scene index with storyboard status. |
| [Scene editor](previews/scene-editor.png) | The script sits alongside a storyboard preview and shot, description, and image counts. |
| [Before breakdown](previews/before-breakdown.png) | An empty viewfinder and a filled action lead into shot generation. |
| [Camera plan](previews/camera-plan.png) | An ordered strip pairs framing diagrams with camera settings and direct edit actions. |
| [Frame descriptions](previews/frame-descriptions.png) | Shared context and numbered shot sheets keep each description beside its framing and camera settings. |
| [Storyboard](previews/storyboard.png) | The selected frame has a larger viewing area above the contact strip, with camera details, the saved description and frame actions alongside. |
| [Image retry](previews/retry-frame.png) | The selected shot’s failure and retry sit beside its saved description. Successful frames stay in the strip. |
| [Mobile Projects](previews/mobile-projects.png), [mobile scene editor](previews/mobile-scene-editor.png), and [mobile storyboard](previews/mobile-storyboard.png) | Related panels stack, and the contact strip fits in two columns. |

## Action hierarchy

Inside a project, the cream-filled pill marks the action to take next. A saved scene emphasizes **Open storyboard** or **Start storyboard**. Editing makes **Save scene** primary and retains the draft if you visit another scene. Camera and description review emphasize their next generation or review step.

The storyboard emphasizes generating an image, retrying a failed frame, or moving to the next unfinished shot. Once all frames are illustrated, **Export report** becomes primary and **Regenerate image** becomes an outlined action. Edit actions use text links or buttons.

## Visual direction

The ORYZO AI references supply the walnut canvas, cream type, bark actions, pill geometry, and dashed dividers. The browser loads the supplied [CSS variables](variables.css). The Tailwind theme and token JSON were used to cross-check the values and roles. Halyard Display uses Inter or a system sans fallback when unavailable. Script text stays in sentence case, and labels keep legible sizes for the working screens.

The film reel was rendered from original 3D geometry. The warm storyboard thumbnails are drawn from the same shot compositions used in the earlier prototypes. The palette keeps orange out of primary actions.

The `ui-ux-pro-max` pass informed visible keyboard focus, 44 px controls, inline validation with a linked error summary, text statuses, and the active review-stage indicator. The preview covers the documented [user flow](../../docs/USER_FLOW.md), [requirements](../../docs/PRD.md), and [frontend tasks](../../docs/FRONTEND_TASKS.md). Project and scene editing, breakdown, description review, image retries, and export use in-memory data and simulated requests.
