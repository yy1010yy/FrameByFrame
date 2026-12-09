# ScenesView.css

`ScenesView.css` styles the project-scoped scene list and controlled scene editor.

- `.scenes-section` separates scene management from the opened project details. `.scenes-heading-row` and `.scene-management-layout` arrange the project’s scene list beside its editor.
- `.scene-list-column`, `.scene-card`, `.scene-card-facts` and `.scene-card-actions` style actual scene records, their setting/dialogue indicators and open/edit/delete actions.
- `.scene-delete-confirm` provides an inline confirmation before a destructive scene delete.
- `.empty-scenes-card` and shared state-card classes distinguish a successful empty list from loading or failed requests.
- `.scene-editor-card`, `.scene-editor-two-fields` and `.scene-editor-prompt` style the create/edit form and the idle editor prompt.
- Responsive rules stack the list and editor and adjust card controls for smaller widths.
