# FrameByFrame | Fundamentals of Programming requirements

**Report sections 2.3, 3.1 and 3.3.** The repository currently contains design documents. The Java fragments below illustrate the proposed behaviour. Replace them with excerpts from the implemented classes and cite their source locations when available. The eight-item [report checklist](implementation-summary.md#5-requirements-checklist) tracks implementation evidence.

## 2.3 Inheritance and polymorphism

A scene export needs three kinds of content in a specific order. The proposed abstract superclass `ReportEntry` declares `public abstract void appendToReport(StringBuilder out)`. Each subclass overrides that method and appends its own section to the same report.

| Subclass | Contribution of its override | Illustrative output |
|---|---|---|
| `FilmProject` | Writes the project heading, genre and synopsis once, at the start of the export. | `Project: The Letter` |
| `Scene` | Introduces the selected scene, including its setting, time of day, action and any dialogue. | `Location: Study` |
| `Shot` | Writes the shot number, action, camera choices, frame description and image reference. A shot awaiting illustration is marked pending. | `Shot 1: She unfolds the letter.` |

In the proposed `StoryboardService.exportScene`, the creator’s project, selected scene and ordered shots occupy a single `ReportEntry[]`. At each iteration Java uses the actual object type to choose the override. The first two iterations write the headings. Subsequent iterations write one frame each.

```java
// Excerpt from the proposed export loop. entryCount counts the occupied slots.
for (int i = 0; i < entryCount; i++) {
    ReportEntry entry = entries[i];
    entry.appendToReport(report);
}
```

**Evidence to add:** the superclass declaration, the three override locations, the parent-reference call site and a text export containing all three section types. The [class diagram](class-diagram.mmd) records the proposed hierarchy.

## 3.1 Use of arrays and counters

| Array in `StoryboardData` | Occupied-slot count | Lookup or ordering rule |
|---|---|---|
| `FilmProject[] projects` | `int projectCount` | Locate a project by stable ID. |
| `Scene[] scenes` | `int sceneCount` | Find a scene by ID or select scenes with the requested `projectId`. |
| `Shot[] shots` | `int shotCount` | Find a shot by ID. For a storyboard, filter by `sceneId` and present the result in `shotNumber` order. |

The count marks the first unused slot. Searches stop at the count even when the array has spare capacity. An edit replaces the record at the index found by ID and leaves the count unchanged. A deletion shifts later records left and clears the former last slot. In the shot array, the service also closes the numbering gap within the affected scene. A surviving shot keeps its ID and image path even when its displayed number changes.

The two fragments illustrate separate operations on a candidate shot array. For the addition, `newShot` is a validated shot. For the removal, `index` is the position of a shot already found by ID.

```java
if (shotCount == shots.length) {
    Shot[] larger = new Shot[Math.max(1, shots.length * 2)];
    System.arraycopy(shots, 0, larger, 0, shotCount);
    shots = larger;
}
shots[shotCount] = newShot;
shotCount++;
```

```java
for (int i = index; i < shotCount - 1; i++) {
    shots[i] = shots[i + 1];
}
shotCount--;
shots[shotCount] = null;
```

**Evidence to add:** the three array/count declarations and an add–remove example from the implementation. Record the count before and after removing a middle shot and show that the next shot remains searchable by its original ID.

## 3.3 Custom exception handling

These five exception classes are proposed in the design. Their actual throw and catch locations will be available after implementation.

| Exception | When it would be thrown | Where it would be caught | Expected handling |
|---|---|---|---|
| `InvalidInputException` | The handler receives malformed JSON or the service receives a blank required title. | `ApiHandler.handle` | Return HTTP 400. The editor identifies the input to correct and keeps the draft. |
| `RecordNotFoundException` | A lookup such as `StoryboardData.findShot` cannot find the requested ID. | `ApiHandler.handle` | Return HTTP 404. The GUI lets the creator return to the parent list. |
| `InvalidStoryboardException` | The service receives an image request for a shot whose frame description is empty. | `ApiHandler.handle` | Return HTTP 409 and identify the missing description. The existing shot remains available for editing. |
| `AIServiceException` | `AiClient` encounters a provider failure, timeout or unusable response. | `ApiHandler.handle`, after propagation through the service | Return HTTP 502 and identify the failed operation. The creator can retry using the saved inputs. |
| `DataPersistenceException` | `FileStore` cannot load the snapshot, commit a change or write an export. | Startup loading logic for a failed load, or `ApiHandler.handle` for a failed request | A load failure leaves data operations unavailable (503). A failed write returns 500 and retains the last committed state. |

**Evidence to add:** for each exception, record the actual throw site, catch site, input that triggered it and observed response. Reserve the error screenshots in [report section 4](implementation-summary.md#4-screenshots-of-output).
