# FileStore.java

`FileStore` manages `storyboard.txt`, generated PNGs and scene report exports in the selected data directory.

- `FileStore(dataDirectory)` normalises the directory's absolute path and derives the snapshot path.
- `load()` reads UTF-8 lines into fresh typed arrays and returns them after validation. A fresh directory gets an empty snapshot. A populated directory without a snapshot or a damaged snapshot yields a load-marked `DataPersistenceException`. Invalid record lines carry a line number in the exception cause.
- `save(candidate)` validates the candidate and writes it using `writeSnapshot`. A validation or write failure produces a save-marked `DataPersistenceException`.
- `writeImage(png)` writes the supplied PNG bytes to a unique file under `images/` and returns its data-relative path. It attempts to remove a partial file if writing fails and raises a save-marked `DataPersistenceException`.
- `readImage(relativePath)` checks the relative path and reads the file without following a symbolic link. A missing image raises `RecordNotFoundException`. Other I/O failures raise `DataPersistenceException`.
- `discardImage(relativePath)` validates a relative PNG path and deletes that file if present. It allows `IOException` to propagate so the caller can retain the cleanup error alongside the original failure.
- `hasImage(relativePath)` checks whether the saved path resolves to a regular PNG file under `images/` without following links at the image directory or file. Export uses this check to decide whether to mark an illustration pending.
- `writeReport(sceneId, text)` writes the supplied text as UTF-8 in the `exports/` directory and atomically moves it to a filename with a fresh UUID suffix. It uses a deterministic UUID prefix for older scene IDs that cannot be included in filenames. It returns the relative report path after the move succeeds and reports write failures through `DataPersistenceException`.
- `writeSnapshot(data)` writes and closes a UTF-8 temporary sibling file, then atomically moves it over the destination. If writing or moving fails, it tries to remove the temporary file and propagates the original error.
- `removeIncompleteFile(file, failure)` removes a temporary file if one was created. If removal fails, it attaches that error to the original I/O failure.
- `validate(data)` checks nonblank unique IDs, project and scene references, consecutive shot numbers within each scene and data-relative PNG paths inside `images/`. It validates path strings without requiring the corresponding images to exist.
