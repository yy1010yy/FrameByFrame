# ApiResponse.java

Represents the HTTP status and an optional callback that writes a JSON body.

- `ApiResponse(status, body)` stores those values. Callers use the factory methods.
- `json(status, body)` requires a writer and rejects status 204.
- `noContent()` creates an empty 204 response.
- `error(status, code, message)` creates a JSON object with `error` and `message` fields.
- `send(exchange)` sends headers only for an empty response or a HEAD request. For a JSON body it encodes into a byte buffer, sets the UTF-8 JSON content type, and sends the byte length and bytes.
- `JsonBody.write(json)` supplies the fields to a Jackson `JsonGenerator` when the response is sent.
