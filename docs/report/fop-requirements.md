# FrameByFrame | Fundamentals of Programming requirements

**Report sections 2.3, 3.1 and 3.3.** The inheritance and array examples are from the BE-02 implementation and verification. The eight-item [report checklist](implementation-summary.md#5-requirements-checklist) tracks implementation evidence.

## 2.3 Inheritance and polymorphism

A scene export needs three kinds of content in a specific order. Each subclass implements the method declared in [`ReportEntry.java`](../../backend/src/main/java/com/framebyframe/storyboard/ReportEntry.java) and appends its section to the supplied builder.

```java
public abstract class ReportEntry {
    public abstract void appendToReport(StringBuilder out);
}
```

| Subclass | Contribution of its override | Verified output excerpt |
|---|---|---|
| [`FilmProject`](../../backend/src/main/java/com/framebyframe/storyboard/FilmProject.java) | Writes the project heading, genre and synopsis. | `Project: The Letter` |
| [`Scene`](../../backend/src/main/java/com/framebyframe/storyboard/Scene.java) | Writes the selected scene's title, location, time of day, action and any dialogue. | `Location: Study` |
| [`Shot`](../../backend/src/main/java/com/framebyframe/storyboard/Shot.java) | Writes the shot number, action, camera choices, any frame description and the image reference or pending marker. | `Shot 1: She unfolds the letter.` |

`FilmProject` implements the method by appending its own fields to the builder.

```java
@Override
public void appendToReport(StringBuilder out) {
    out.append("Project: ").append(title).append('\n');
    out.append("Genre: ").append(genre).append('\n');
    out.append("Synopsis: ").append(synopsis).append("\n\n");
}
```

`StoryboardService.exportScene` fills a `ReportEntry[]` with the project, scene and shots in sequence. The occupied-entry counter bounds the loop. The runtime type of each parent reference selects the formatting override.

```java
for (int i = 0; i < entryCount; i++) {
    ReportEntry entry = entries[i];
    entry.appendToReport(report);
}
```

The BE-11 loopback check opened the generated UTF-8 file independently and verified project and scene sections, ordered shots, a pending marker and a report-relative PNG path.

## 3.1 Use of arrays and counters

[`StoryboardData.java`](../../backend/src/main/java/com/framebyframe/storyboard/StoryboardData.java) declares a separate typed array and count for each record type.

```java
private FilmProject[] projects = new FilmProject[INITIAL_CAPACITY];
private int projectCount;
private Scene[] scenes = new Scene[INITIAL_CAPACITY];
private int sceneCount;
private Shot[] shots = new Shot[INITIAL_CAPACITY];
private int shotCount;
```

The count marks the first unused slot. Searches stop at the count even when the array has spare capacity. An edit replaces the record at the index found by ID and leaves the count unchanged. A deletion shifts later records left and clears the former last slot. BE-06 will close the gap in displayed shot numbers through the service. A replacement shot with a new number can keep its ID and image path.

The excerpts from `appendShot` and `removeShot` show growth and compaction of the shot array.

```java
if (shotCount == shots.length) {
    shots = Arrays.copyOf(shots, shots.length * 2);
}
shots[shotCount] = shot;
shotCount++;
```

```java
int index = requireIndex(shotIndex(id), "Shot", id);
System.arraycopy(shots, index + 1, shots, index, shotCount - index - 1);
shotCount--;
shots[shotCount] = null;
```

The Java 25 check appended five records of each type and observed each backing array grow from capacity 4 to 8. Removing a middle record in each array reduced its count from 5 to 4 and cleared its former last occupied slot. The next shot, `H1`, shifted from index 2 to index 1 and was still returned by `findShot("H1")`. The check also verified that scene and shot selection respected parent IDs and that selected shots came back in story order.

## 3.3 Custom exception handling

The exception classes and HTTP mappings are implemented. The table includes planned service and persistence cases. The BE-02 check verified `RecordNotFoundException` from in-memory record operations.

| Exception | When it would be thrown | Where it would be caught | Expected handling |
|---|---|---|---|
| `InvalidInputException` | The handler receives malformed JSON or the service receives a blank required title. | `ApiHandler.handle` | Return HTTP 400. The editor identifies the input to correct and keeps the draft. |
| `RecordNotFoundException` | A lookup such as `StoryboardData.findShot` cannot find the requested ID. | `ApiHandler.handle` | Return HTTP 404. The GUI lets the creator return to the parent list. |
| `InvalidStoryboardException` | `StoryboardService` rejects a repeated breakdown on a scene with shots, or generation without the required saved scene action, shot plan, context or frame description. | `ApiHandler.responseFor` | Return HTTP 409 with the conflict or missing prerequisite. The existing scene and shots remain available for editing. |
| `AIServiceException` | `AiClient` validates configuration, translates transport errors and checks provider replies. `StoryboardGeneration.readBreakdown` rejects malformed or incomplete shot plans. | `ApiHandler.responseFor` | Return HTTP 502 with an operation-specific message. The response omits provider bodies and credentials. A malformed plan saves no shots. |
| `DataPersistenceException` | `FileStore` cannot load the snapshot, commit a change or write an export. | Startup loading logic for a failed load, or `ApiHandler.handle` for a failed request | A load failure leaves data operations unavailable (503). A failed write returns 500 and retains the last committed state. |

**Evidence to add:** for each exception, record the actual throw site, catch site, input that triggered it and observed response. Reserve the error screenshots in [report section 4](implementation-summary.md#4-screenshots-of-output).
