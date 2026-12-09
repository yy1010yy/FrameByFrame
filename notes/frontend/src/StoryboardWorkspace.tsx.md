# StoryboardWorkspace.tsx

`StoryboardWorkspace` opens a saved scene, displays its ordered shots and implements the FE-06 camera-plan, FE-07 description review, FE-08 illustration and FE-09 export stages.

The root `storyboard-view` class scopes the design-1 scene header and responsive shot-card layout. It changes presentation only; all scene and shot records, actions and operation state stay in this component and its existing API calls.

- `StoryboardWorkspaceProps` carries the Java-owned `sceneId`, optional `projectId` and a back callback. `WorkspaceState` associates loading, error or ready scene and shot data with the scene ID. `BreakdownState`, `ContextOperation` and `ExportOperation` track stage-specific requests and failures. `DescriptionOperation` records loading/error feedback by shot ID; `DescriptionBatch` records batch progress and failures. `ImageOperation` records per-shot image progress, errors and a refresh revision.
- `orderShots(shots)` returns a copy sorted by backend `shotNumber`. `messageFor(failure)` extracts an API or JavaScript message.
- `useEffect` requests the scene and its shot list together. Cleanup ignores late responses after unmount; a scene-ID mismatch renders loading until that scene's responses arrive.
- `retryLoading()` reloads the paired records. The scene summary displays the saved title, narrative, location, time and optional dialogue.
- `requestBreakdown(sceneId)` sends the bodyless breakdown POST, orders the returned committed shots and renders them. On a failed or interrupted request it retains scene details and reloads shots so a plan committed before a lost response is not hidden.
- The context panel displays the saved `visualContext` from the loaded scene. `requestContext(sceneId)` sends the bodyless context POST and updates the scene from Java's response. If its response is lost, it reloads the scene and uses a context that Java already saved.
- `requestDescription(shotId)` posts only when that shot's frame description is missing, then replaces the shot with Java's returned record. A failed or empty result stays associated with that shot and can be retried from its card.
- `generateMissingDescriptions()` builds a batch from shots whose saved frame description is blank, processes them one at a time and continues after a per-shot failure. A batch token stops further calls when the workspace unmounts. Resuming reloads saved records and therefore selects only descriptions still missing.
- The description batch action is disabled while a shot edit is open. It reports per-shot failures, preserves successful results and offers retry without regenerating descriptions already saved.
- `requestImage(shotId)` sends a bodyless BE-10 POST only after the creator clicks that shot's image action and a frame description is saved. It replaces the card with Java's returned shot on success, requires a returned `imageUrl`, advances the image refresh revision even when the URL is unchanged, and keeps the prior shot/image visible with a card-specific error on failure.
- `exportScene(sceneId)` sends a bodyless BE-11 POST only after the creator asks to export. It displays Java's returned relative report path or a retryable error without replacing the loaded scene. The action is disabled while an unsaved shot edit is open; the back action remains available without exporting.
- `saveShot(shotId, changes)` PATCHes only the selected shot's editable fields and replaces that shot with Java's returned record.
- `deleteShot(shotId)` waits for Java's 204, removes the selected card, then reloads the saved sequence to use Java's authoritative renumbering. If the reload fails, the view explains that the deletion succeeded but numbering needs refresh.
- Each saved record renders a `ShotCard` keyed by stable shot ID. Empty, loading and failed breakdown states remain distinct; no generation data is mocked.
