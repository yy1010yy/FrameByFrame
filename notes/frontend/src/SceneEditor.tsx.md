# SceneEditor.tsx

`SceneEditor` renders the create or edit form for one scene under a selected project.

- `SceneEditorProps.scene` is the saved scene being edited or `null` for creation. `onSave(fields)` sends editable scene fields through the parent and resolves with Java's saved `Scene`; `onCancel()` returns the editor to create mode.
- `SceneDraft` holds title, description, location, time of day and dialogue strings. `draftFromScene(scene)` initializes the fields and converts nullable dialogue to an empty form value.
- `submit(event)` sends those editable values, including the current dialogue string, so a PUT does not accidentally clear dialogue by omission. It disables the save action while pending, clears the draft after a successful create, and displays the error while retaining the draft on failure.
- Native required-field validation prevents an empty title, scene description, location or time of day from being submitted. Dialogue is optional.
