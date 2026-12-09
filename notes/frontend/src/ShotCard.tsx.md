# ShotCard.tsx

`ShotCard` presents one public shot and lets the creator edit or delete it during camera-plan review.

- `ShotCardProps.shot` is the public Java `Shot` containing `imageUrl` but no local image path. `onUpdate`, `onDelete` and `onGenerateDescription` perform the parent-owned operations for its stable ID. `onEditingChange` reports whether a draft is open so the workspace can prevent advancing with unsaved edits.
- `ShotDraft` and `draftFromShot(shot)` hold the action, camera choices and nullable frame description as editable strings.
- `startEditing()` copies saved values into the form; `cancelEditing()` discards the draft. `saveChanges(event)` PATCHes all editable shot text and camera fields, closes the editor after success and retains the draft with an error after failure.
- `deleteShot()` calls the parent after an inline confirmation. It disables actions while pending and keeps an operation error visible if deletion fails.
- The read view displays the shot number, action, camera fields, frame-description state and image when `imageUrl` is available. An image load failure shows a placeholder instead of a broken image.
- If context exists and the shot description is missing, the per-card action requests one description and shows loading or shot-specific retry feedback. It does not issue an image request.
