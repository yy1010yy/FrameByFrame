# ShotCard.tsx

`ShotCard` presents one public shot and lets the creator edit or delete it during camera-plan review, request an illustration and retry a failed image request.

- `ShotCardProps.shot` is the public Java `Shot` containing `imageUrl` but no local image path. `onUpdate`, `onDelete`, `onGenerateDescription` and `onGenerateImage` perform the parent-owned operations for its stable ID. Image status, error and revision props keep feedback attached to the correct shot. `onEditingChange` reports whether a draft is open so the workspace can prevent advancing with unsaved edits.
- `ShotDraft` and `draftFromShot(shot)` hold the action, camera choices and nullable frame description as editable strings.
- `startEditing()` copies saved values into the form; `cancelEditing()` discards the draft. `saveChanges(event)` PATCHes all editable shot text and camera fields, closes the editor after success and retains the draft with an error after failure.
- `deleteShot()` calls the parent after an inline confirmation. It disables actions while pending and keeps an operation error visible if deletion fails.
- The read view displays the shot number, action, camera fields, frame-description state and image when `imageUrl` is available. An image load failure shows a placeholder instead of a broken image; the generate action remains available when saved frame text exists.
- If context exists and the shot description is missing, the per-card action requests one description and shows loading or shot-specific retry feedback. Image generation is a separate explicit action and is unavailable until a frame description is saved.
- The image action shows per-shot progress and errors, labels existing images for regeneration, and invokes the BE-10 callback only on click. It stays unavailable until a frame description is saved and is hidden during edits, so an unsaved draft cannot be sent to Java. `imageSourceForRevision(imageUrl, revision)` adds a changing query value after successful generation so the browser reloads a PNG even when Java returns the same URL. A failed regeneration leaves the previous image URL visible and offers a retry.
