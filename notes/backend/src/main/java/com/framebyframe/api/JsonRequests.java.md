# JsonRequests.java

Reads request bodies with Jackson’s streaming API. The shared `FACTORY` enables duplicate-field detection and also creates the generators used by `ApiResponse`.

- `JsonRequests()` is private because parsing uses a static entry point.
- `readObject(body, reader)` expects a single JSON object, invokes the supplied reader, checks the closing token and rejects trailing values. It returns the reader’s typed result. Malformed JSON becomes `InvalidInputException`, which the handler maps to 400.
- `ObjectReader<T>.read(json)` implements field parsing for a particular request. The parser enters on `START_OBJECT` and the reader must leave it on the matching `END_OBJECT`.
