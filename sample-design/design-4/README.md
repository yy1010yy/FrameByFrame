# FrameByFrame · Design 4

[Open the interactive prototype](index.html). Scroll through the Projects page to see the gallery treatment, or use **Browse library** to jump directly to the saved films. **Preview** opens the editor, reviews, storyboard, and recovery states. The sample film and scene match the earlier designs.

## How the video informed the flow

| Reference video | FrameByFrame adaptation |
|---|---|
| Opening seconds, pale canvas with a compact central action and an oversized serif wordmark below | A Projects title and **New project** action sit above the FrameByFrame wordmark. Existing projects are reachable through **Browse library**. |
| Around 4–10 seconds, a full-bleed painting with a dark information panel | A full-width painting leads into a gallery caption for **Last Train**. The caption scrolls with the painting and links to the project and its saved storyboard. |
| Around 10–22 seconds, a hard cut into black with large serif text and circular image crops | The project gallery uses a black canvas and circular artwork links. The storyboard also opens on black, with a larger selected frame and an ordered contact strip. |
| Final seconds, a return to a pale section | A simple putty footer returns the reader to the title. The scene editor and shot reviews use a light working surface. |

## Previews

| Projects | Workflow |
|---|---|
| [Opening](previews/projects.png) | [Scene editor](previews/scene-editor.png) |
| [Featured project](previews/featured-project.png) | [Camera plan](previews/camera-plan.png) |
| [Project gallery](previews/project-library.png) | [Frame descriptions](previews/frame-descriptions.png) |
| [Mobile opening](previews/mobile-projects.png) · [Mobile featured project](previews/mobile-featured-project.png) | [Storyboard](previews/storyboard.png) · [Mobile storyboard](previews/mobile-storyboard.png) · [Image retry](previews/retry-frame.png) |
| [Project overview](previews/project-overview.png) | [Before breakdown](previews/before-breakdown.png) · [Mobile scene editor](previews/mobile-scene-editor.png) |

## Inside a project

The project overview pairs the cover art and synopsis with a scene index that shows storyboard progress. The scene editor puts the script on a paper surface beside the storyboard preview and scene list. Editing switches the filled action from **Open storyboard** to **Save scene**. Drafts stay available while moving between scenes in the same preview session.

The camera plan and frame-description review use numbered viewfinder diagrams and group camera settings beside each shot. The stage strip shows the shot count and how many descriptions and images are ready. Each review puts its next step in a filled pill and keeps per-shot editing as a text action.

The screening room fills the next useful action. On an unfinished board this is generating an image, retrying a failed frame, or moving to the next unfinished shot. A completed board gives the filled treatment to **Export report** and leaves **Regenerate image** outlined. Export stays available on incomplete boards.

## Style and behavior

The prototype uses the supplied [CSS variables](variables.css) and cross-checks the palette and type against the Structured design guide, Tailwind theme, and token JSON. Davinci falls back to Times New Roman or Georgia. Helvetica Now falls back to Helvetica Neue or Arial when unavailable.

The `ui-ux-pro-max` pass informed keyboard focus, reduced-motion behavior, 44 px controls, labeled inputs, inline error feedback, and the visible current step. The prototype follows the [documented user flow](../../docs/USER_FLOW.md), [requirements](../../docs/PRD.md), and [frontend tasks](../../docs/FRONTEND_TASKS.md). Forms, shot generation, description editing, retries, and export run on sample data. Changing the preview state or reloading resets that data.

## Artwork

- J. M. W. Turner, *Rain, Steam and Speed – The Great Western Railway*. Public-domain reproduction from the National Gallery. [Wikimedia Commons file](https://commons.wikimedia.org/wiki/File:Turner_-_Rain,_Steam_and_Speed_-_National_Gallery_file.jpg)
- John Atkinson Grimshaw, *Liverpool Docks by Night*. Public-domain reproduction from the Walker Art Gallery. [Wikimedia Commons file](https://commons.wikimedia.org/wiki/File:John_Atkinson_Grimshaw_(1836-1893)_-_Liverpool_Docks_by_Night_-_WAG_10328_-_Walker_Art_Gallery.jpg)

The storyboard thumbnails are original sample drawings for the fictional film.
