# App.css

`App.css` styles the FrameByFrame shell and its project, scene and camera-plan review screens. The design uses a restrained forest-green and warm-paper palette, serif display headings and compact sans-serif form and record text.

- Root variables define the forest, paper, ink, muted, line, error and shadow colors used across the interface.
- Shell selectors style the top bar, brand mark, workspace label, content width and footer.
- Shared page, eyebrow, back-link, button, panel, editor and state selectors keep navigation, forms and feedback consistent.
- Project selectors style the library cards, empty state, metadata and create/edit panel.
- Scene selectors style the project scene list, scene rows, location/time summary and dialogue display.
- `.context-review` and `.context-text` present saved shared visual context; the empty and error selectors style its generation prerequisite and feedback. `.description-batch-controls` styles missing-description progress and retry actions.
- Shot selectors style ordered shot cards, action and camera fields, edit forms, frame descriptions, image previews and placeholders, deletion confirmation and per-operation errors.
- Per-shot description selectors style generation, progress and retry feedback beside the affected frame description.
- Image action selectors style explicit generate/regenerate controls, per-shot progress and error feedback, and the frame-description prerequisite at desktop and narrow widths.
- `.storyboard-heading-actions` aligns the shot count and explicit scene-export action. Export success, failure and unsaved-edit hint selectors show the returned report path and operation state.
- Loading selectors provide a spinner animation; responsive media queries stack panels and cards and collapse camera fields on narrow screens.

The stylesheet contains presentation only; Java records, API calls and request state remain in the React components.
