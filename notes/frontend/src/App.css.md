# App.css

`App.css` styles the project library and detail view rendered by `ProjectsView`.

- `.app-shell`, `.topbar`, `.brand` and `.page-footer` define the shared page frame and brand header.
- `.projects-page`, `.page-heading` and `.projects-layout` provide responsive layout for the library, list and editor.
- `.project-card`, `.project-grid`, `.button-*`, `.genre-tag` and `.delete-confirm` style project records and their open, edit and delete actions.
- `.state-card` and its loading, error and empty variants keep request loading, request failure and a successful empty list visually distinct.
- `.project-form-card`, `.field-label`, form input, textarea, feedback and action selectors style the create/edit form and visible validation errors.
- `.editor-prompt` and `.prompt-art` style the empty editor panel shown when the form is closed.
- `.project-details-page`, `.detail-hero`, `.detail-cover` and `.detail-note` style the opened project’s saved details.
- Responsive media queries collapse the list/editor columns and adjust card layout for tablet and phone widths. The reduced-motion query minimizes animation for users who request it.
