# FrameByFrame frontend design

Open [index.html](index.html) for the clickable preview. **Preview** switches between seeded screens. Choose **Before breakdown** to try the full sequence from a saved scene. Forms, generation, retries and export use sample data in memory.

| Preview | What the creator can do |
|---|---|
| [Projects](previews/projects.png) | Open a film project or create, edit or delete one. |
| [Scene editor](previews/scene-editor.png) | Choose a scene, edit its action, setting and dialogue, save it, then open its storyboard. |
| [Camera plan](previews/camera-plan.png) | Review an ordered breakdown. Edit framing, angle and movement or remove a shot. Generate shared visual context when the plan is ready. |
| [Frame descriptions](previews/frame-descriptions.png) | Read the shared context, generate only missing descriptions, and save edits before requesting images. |
| [Storyboard](previews/storyboard.png) | Review the contact sheet, select a frame, edit its text, generate or regenerate its image, and export the scene. |
| [Image retry](previews/retry-frame.png) | Review the successful frames and retry the failed shot using its saved description. |
| [Mobile storyboard](previews/mobile-storyboard.png) | Review the same shot order in two columns and select a shot to reach its controls. |

## Visual reference

The supplied Slush style guide and matching tokens inform the sky-blue canvas, lavender and mint paper, one-pixel black outlines, black pill actions, and oversized display type. The browser loads the supplied [CSS custom properties](variables.css). The attached Tailwind theme expresses the same tokens for a future Tailwind setup, and the token JSON supplies their names and roles. Lateral and Aeonik Pro use local fallbacks when those fonts are unavailable.

The Projects screen carries the largest type and the electric-blue loop. The film strip borrows Slush’s ribbon idea and adds perforations and frame impressions drawn on a canvas. The project covers and storyboard shots are original, deliberately flat compositions. Scene editing and shot review use the same palette with smaller headings and less decoration.

## Workflow and Java integration

This is a design preview. The React frontend remains an implementation task. The current Java dispatch includes the project, scene, and shot operations as well as the generation and export routes. The backend task list records Java API checks and outstanding live Gemini and end-to-end GUI verification.

| Frontend area | Java requests |
|---|---|
| Projects | `GET/POST /api/projects` and `GET/PUT/DELETE /api/projects/{id}`. Send title, genre and synopsis. |
| Scenes | `GET/POST /api/projects/{id}/scenes` and `GET/PUT/DELETE /api/scenes/{id}`. Send title, description, location, time of day and optional dialogue. |
| Camera plan | `GET /api/scenes/{id}/shots`, `POST /api/scenes/{id}/breakdown`, and `PATCH/DELETE /api/shots/{id}`. Use the saved scene action for breakdown. Reload the shot list after deletion to pick up renumbering. |
| Context and descriptions | `POST /api/scenes/{id}/context` and `POST /api/shots/{id}/description`. Save description edits through the shot patch. If a description batch stops early, continue with only the missing shots. |
| Illustrations | `POST /api/shots/{id}/image` and `GET /api/shots/{id}/image`. Reload the returned image URL after generation. Keep the previous illustration visible during regeneration and if it fails. |
| Export | `POST /api/scenes/{id}/export`. Show the returned report path relative to the Java data directory. Export can include pending illustrations. |

On resume, use the saved shot list, scene context, frame descriptions and image references to pick the review stage. Key requests and frame components by record ID. Keep form drafts available after invalid input and failed writes. Treat an unreachable server as a load error. Let the creator return to the nearest available list when a record has been removed. Breakdowns, context, each description, each image and the export need independent failure messages and retry actions.

[User flow](../../docs/USER_FLOW.md) · [Requirements](../../docs/PRD.md) · [Technical design](../../docs/TECHNICAL_DESIGN.md) · [Frontend tasks](../../docs/FRONTEND_TASKS.md) · [Backend tasks](../../docs/BACKEND_TASKS.md)
