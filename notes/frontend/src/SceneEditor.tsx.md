# SceneEditor.tsx

`SceneEditor` is the controlled form used by `ScenesView` to create or edit a scene. It receives typed `SceneFields`, saving/error state and callbacks; it does not issue API requests itself.

- `SceneEditorProps` carries create/edit mode, the current draft, save progress, error message and change/submit/cancel callbacks.
- `SceneEditor({ ...props })` renders title, description, location, time of day and optional dialogue fields. The first four are marked required and dialogue remains optional. It forwards changes to the parent, displays validation or API failures with an alert role, and disables controls while saving.
- On submit it passes the form event to `ScenesView`, which validates and selects the existing scene API function. Cancel delegates draft reset to the parent.
