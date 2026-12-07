# RecordNotFoundException.java

`RecordNotFoundException(message)` describes a missing route or record. `Main.dispatch` uses it for an unknown API route and the handler returns 404. `StoryboardData` throws it when a lookup, replacement or removal cannot find the requested ID.
