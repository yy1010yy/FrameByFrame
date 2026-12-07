# Shot.java

`Shot` stores a shot's stable ID, owning scene ID, current story position, camera plan, frame description and image path as immutable fields.

- `Shot(id, sceneId, shotNumber, description, shotSize, cameraAngle, cameraMovement, frameDescription, imagePath)` stores the supplied fields. A null shot or scene ID throws `NullPointerException`. The frame description and image path can begin empty.
- `appendToReport(out)` adds the numbered action, shot size, camera angle and camera movement. It includes a nonblank frame description. An empty or absent image path yields `Image: Pending`. A stored data-relative path such as `images/H3-G1.png` is written relative to the proposed `exports/` directory as `../images/H3-G1.png`. The method only appends text to the builder and returns no value.
