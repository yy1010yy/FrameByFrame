# FrameByFrame | Data files and file I/O

**Report sections 2.4 and 3.4.** BE-03 implements `storyboard.txt` using `FileStore` and `SnapshotJson`. Paths are relative to the application data directory. Java defaults to `.framebyframe` in the user's home directory and accepts an alternate directory as its second startup argument.

## 2.4 Data files

| File name | Purpose | Line format | Example line |
|---|---|---|---|
| `storyboard.txt` | Restores project, scene and shot records when Java starts. | UTF-8 text. Each physical line is a complete JSON object. The `type` field identifies the record. | `{"type":"project","id":"P1","title":"New title","genre":"Drama","synopsis":"Synopsis"}` |
| `images/frame-<unique suffix>.png` | Stores one generated illustration. The shot record points to the current file. | Binary PNG | `images/frame-61749.png` |
| `exports/<sceneId>-<exportId>.txt` | Human-readable report for one scene. | UTF-8 text with project and scene headings followed by ordered shot blocks. | `Image: ../images/frame-13795069934642845247.png` |

These three lines are from the BE-03 restart check. The scene refers to project `P1`, and the shot refers to scene `S1`. Jackson escaped the quotes and newline in the dialogue while preserving its UTF-8 text.

```jsonl
{"type":"project","id":"P1","title":"New title","genre":"Drama","synopsis":"Synopsis"}
{"type":"scene","id":"S1","projectId":"P1","title":"Opening","description":"Action","location":"Study","timeOfDay":"Night","dialogue":"\"Open it.\"\n\"Sekarang?\" — 她问。","visualContext":""}
{"type":"shot","id":"H1","sceneId":"S1","shotNumber":1,"description":"Edited shot","shotSize":"Close-up","cameraAngle":"Eye level","cameraMovement":"Static","frameDescription":"","imagePath":"images/H1-G1.png"}
```

The illustration itself is a binary PNG. In this example the shot stores `images/H1-G1.png` relative to the data directory. A report inside `exports/` refers to the same image as `../images/H1-G1.png`. This distinction lets a creator locate the image from either file. The user can close and reopen the application before ever exporting a report.

## 3.4 File input and output

| Operation | Java behaviour |
|---|---|
| First run and restart | `FileStore.load()` creates an empty snapshot in a fresh directory. On restart it reads into fresh typed arrays and checks the record fields, IDs, parent links, shot numbers and image paths before the service accepts the records. |
| Save an edit | `StoryboardService.mutate` holds a single lock across copying the committed state, applying the edit, saving and publishing. `FileStore.save` closes a complete temporary sibling file before atomically replacing the snapshot. The service publishes the saved state only after replacement succeeds. The CRUD routes will call this method in BE-04 through BE-06. |
| Generate or regenerate | The service writes a unique `images/frame-*.png` before committing its path. A failed snapshot save triggers cleanup of the new file. Earlier PNGs stay on disk so previously saved references can still resolve. |
| Export | The service reads one committed scene and writes the report through a temporary sibling file. An atomic move publishes the UTF-8 report. The API returns its data-relative path with HTTP 201. Available images use report-relative paths, and unavailable images are marked pending. |
| Recover from missing or damaged files | `FileStore.load()` preserves the existing files and raises a load error if the snapshot is damaged or missing from a populated directory. Data routes return 503 and the server continues answering health requests. A missing PNG file does not prevent a valid shot record from loading. |

In the Java 25 check, one process saved a project, a scene and three shots. Two overlapping updates changed the project title and the first shot's action. A fresh JVM recovered both edits, all IDs, counts, shot order, multiline Unicode dialogue and image references. A Windows file lock made atomic replacement fail in a separate check. The service still returned the previous title, the original file was readable byte for byte, and the temporary file was removed. A loopback check confirmed that an unavailable snapshot returned 503 for `/api/projects` and 200 for `/api/health`.

The illustrated GUI restart demonstration remains scheduled for the integrated checks in [report section 4](implementation-summary.md#4-screenshots-of-output).

### BE-11 export example

The Java 25 HTTP check opened `exports/S1-0dc37e35-8164-4d8c-9223-b848dee494a4.txt` after export. This excerpt shows the saved dialogue, edited composition and a pending illustration.

```text
Scene: Study
Location: Wooden desk
Time of day: Dusk
Action: Maya unfolds the letter.
Dialogue: Café demain?

Shot 1: Maya opens the letter
Shot size: Close-up
Camera angle: Overhead
Camera movement: Static
Frame description: Her thumb covers the signature.
Image: ../images/frame-13795069934642845247.png

Shot 2: Maya reacts
Shot size: Medium
Camera angle: Eye level
Camera movement: Static
Image: Pending
```

After regeneration, a second export referenced the new PNG. The first report remained byte-for-byte unchanged and still opened its original PNG. Blocking the export directory produced HTTP 500 and left the saved storyboard unchanged.
