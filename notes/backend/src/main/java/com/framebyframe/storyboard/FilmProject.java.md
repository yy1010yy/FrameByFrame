# FilmProject.java

`FilmProject` stores a film's ID, title, genre and synopsis as immutable fields.

- `FilmProject(id, title, genre, synopsis)` stores the supplied fields so a caller can use a new ID or reconstruct an existing project. A null ID throws `NullPointerException`.
- `appendToReport(out)` adds the project title, genre and synopsis followed by a blank line to the supplied builder. It returns no value.
