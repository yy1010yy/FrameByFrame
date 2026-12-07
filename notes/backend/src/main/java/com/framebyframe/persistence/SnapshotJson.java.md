# SnapshotJson.java

`SnapshotJson` reads and writes the tagged JSON records in the UTF-8 snapshot. Its schemas list only field names, and records go into `StoryboardData` arrays.

- `SnapshotJson()` is private because the codec exposes static methods.
- `readRecord(line, data)` selects a schema using the type tag, reconstructs the matching record and appends it with its stored ID. Unknown record types and invalid fields raise an I/O error. Duplicate IDs of the same type are rejected by the array storage.
- `recordType(line)` locates the string type tag wherever it appears in a JSON object.
- `readFields(line, schema)` returns values in schema order and checks field names, types, duplicates, missing fields and trailing content. Shot numbers must be JSON integers in Java's integer range.
- `writeRecords(output, data)` streams project, scene and shot records in that order, preserving storage order within each type. It closes the JSON generator and its writer.
- `writeRecord(json, type, schema, values)` writes one object followed by a physical newline. Jackson escapes line breaks and quotes inside strings.
- `allowsNull(field)` identifies optional or pending values that the format preserves as JSON null.
