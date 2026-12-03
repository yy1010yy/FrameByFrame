# FrameByFrame | Data files and file I/O

**Report sections 2.4 and 3.4.** The formats and examples below describe the proposed local storage design. No application-generated files are present in the repository yet. All paths are relative to the application data directory unless otherwise stated.

## 2.4 Data files

| File name | Purpose | Line format | Example line |
|---|---|---|---|
| `storyboard.txt` | Restores project, scene and shot records when Java starts. | UTF-8 text. Each physical line is a complete JSON object. The `type` field identifies the record. | `{"type":"project","id":"P1","title":"The Letter","genre":"Drama","synopsis":"A student receives an unexpected letter."}` |
| `exports/<sceneId>-<exportId>.txt` | Human-readable report for one scene, created on explicit export. | Project and scene headings followed by ordered shot blocks. A labelled line presents a value, such as a camera choice or image location. | `Image: ../images/H1-G1.png` |

The following three example lines belong to the **same snapshot**. Reading them together shows how the shot reaches its parent scene and project. Text containing a line break, such as multi-line dialogue, uses JSON’s escaped newline inside the field.

```jsonl
{"type":"project","id":"P1","title":"The Letter","genre":"Drama","synopsis":"A student receives an unexpected letter."}
{"type":"scene","id":"S1","projectId":"P1","title":"At the desk","description":"She unfolds the letter.","location":"Study","timeOfDay":"Evening","dialogue":"","visualContext":"Blue cardigan, wooden desk, warm lamplight, pencil sketch."}
{"type":"shot","id":"H1","sceneId":"S1","shotNumber":1,"description":"She unfolds the letter.","shotSize":"close-up","cameraAngle":"eye-level","cameraMovement":"static","frameDescription":"Her thumb covers the signature.","imagePath":"images/H1-G1.png"}
```

The illustration itself is a binary PNG. In this example the shot stores `images/H1-G1.png` relative to the data directory. A report inside `exports/` refers to the same image as `../images/H1-G1.png`. This distinction lets a creator locate the image from either file. The user can close and reopen the application before ever exporting a report.

## 3.4 File input and output

| Operation | Proposed Java behaviour |
|---|---|
| First run and restart | Start a fresh data directory with an empty snapshot. On restart, `FileStore.load()` reads each line into temporary typed arrays, incrementing the matching counter. Validate IDs, parent links, shot numbering and relative paths after parsing, then publish the loaded records. |
| Create, edit or delete | Apply the change to a candidate state. A project deletion also removes its scenes and their shots. `FileStore.save(candidate)` writes the complete snapshot to a temporary sibling file, then atomically replaces the old snapshot. The service publishes the new in-memory state only after the replacement succeeds. |
| Generate or regenerate | `writeImage` writes the new PNG under a fresh generation ID. Save its path against the shot’s stable ID. If committing the path fails, retain the previous shot and image reference and clean up the uncommitted PNG where possible. Earlier exports can still reference earlier successful images. |
| Export | `StoryboardService.exportScene` assembles the project, scene and ordered shot sections. `FileStore.writeReport` writes the resulting text under `exports/` and returns its location after a successful write. |
| Recover from missing or damaged files | A missing snapshot in a populated data directory, malformed record or broken parent reference produces a load error. Preserve the files for recovery. A missing PNG affects only its frame. Its shot and saved description remain available for regeneration. |

**Restart demonstration to add:** save two illustrated shots, edit one frame description and delete the other shot. Capture the saved text and remaining PNG, restart the Java process, then reopen the scene and compare its shot ID, edited text and illustration. Add the actual file paths and the before/after captures to [report section 4](implementation-summary.md#4-screenshots-of-output).
