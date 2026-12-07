# Scene.java

`Scene` stores the written scene, its owning project ID and its shared visual context as immutable fields.

- `Scene(id, projectId, title, description, location, timeOfDay, dialogue, visualContext)` stores the supplied fields. A null scene or project ID throws `NullPointerException`. Dialogue can be absent and visual context can begin empty.
- `appendToReport(out)` adds the scene title, location, time of day and written action. It includes dialogue when it has nonblank text, preserves line breaks in the dialogue, and ends the section with a blank line. It returns no value.
