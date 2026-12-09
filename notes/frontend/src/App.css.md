# App.css

`App.css` styles the FrameByFrame shell and its project, scene and storyboard screens using the design-1 visual system: white canvas, sky-blue and lavender surfaces, mint and yellow accents, black one-pixel outlines, pill controls and oversized display headings. Display fonts use the local Lateral/Aeonik Pro names when installed and system fallbacks otherwise.

- Root aliases map component colors to the design-1 tokens declared in `index.css`; panels use flat surfaces and no drop shadow.
- Shell selectors style the top bar, brand mark, workspace label, content width and footer.
- Shared page, eyebrow, back-link, button, panel, editor and state selectors keep navigation, forms and feedback consistent.
- Project selectors style the large blue library hero, CSS-only geometric decoration, colored project cards, empty state, metadata and create/edit panel. Project records and card text remain supplied by Java.
- Scene selectors style the project scene list, scene rows, location/time summary and dialogue display.
- `.context-review` and `.context-text` present saved shared visual context; the empty and error selectors style its generation prerequisite and feedback. `.description-batch-controls` styles missing-description progress and retry actions.
- Shot selectors style ordered shot cards, action and camera fields, edit forms, frame descriptions, image previews and placeholders, deletion confirmation and per-operation errors.
- Per-shot description selectors style generation, progress and retry feedback beside the affected frame description.
- Image action selectors style explicit generate/regenerate controls, per-shot progress and error feedback, and the frame-description prerequisite at desktop and narrow widths.
- `.storyboard-heading-actions` aligns the shot count and explicit scene-export action. Export success, failure and unsaved-edit hint selectors show the returned report path and operation state.
- Loading selectors provide a spinner animation; responsive media queries stack management panels, adapt the storyboard grid and keep shot editing and image actions usable on narrow screens. Reduced-motion behavior is set globally in `index.css`.

The stylesheet contains presentation only; Java records, API calls and request state remain in the React components.
