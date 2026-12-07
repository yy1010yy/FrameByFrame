# StoryboardData.java

`StoryboardData` starts with three empty typed arrays. Each has capacity for four records and an independent count that marks its first unused slot.

- `copy()` returns independent backing arrays and the same counters. It shares the immutable project, scene and shot objects between copies.
- `projects()`, `scenes()` and `shots()` return copies of their occupied array ranges in storage order. The caller can change the returned array without changing storage.
- `appendProject(project)`, `appendScene(scene)` and `appendShot(shot)` add the supplied record and increment the corresponding count. They double the backing capacity if the array is full. An ID already in the same array causes `IllegalArgumentException` before storage changes.
- `findProject(id)`, `findScene(id)` and `findShot(id)` return the record with that ID. A missing ID throws `RecordNotFoundException`.
- `replaceProject(project)`, `replaceScene(scene)` and `replaceShot(shot)` find a record using the replacement's ID and update that slot. The count stays the same. A missing ID throws `RecordNotFoundException`.
- `removeProject(id)`, `removeScene(id)` and `removeShot(id)` remove one record, shift later entries left, decrement the count and clear the old last slot. A missing ID throws `RecordNotFoundException`. Cascading deletions and shot renumbering are service operations in later tasks.
- `scenesForProject(projectId)` returns a new array of matching scenes in storage order. `shotsForScene(sceneId)` returns a new array of matching shots sorted by `shotNumber`. Each returns an empty array when there are no matches.
- `projectIndex(id)`, `sceneIndex(id)` and `shotIndex(id)` scan the corresponding occupied range and return the matching index or `-1`.
- `requireIndex(index, type, id)` returns a found index or throws `RecordNotFoundException` naming the record type and ID.
