# ApiResponse.java

Represents the HTTP status with a JSON body, PNG bytes or an empty response.

- `ApiResponse(status, body, png)` stores the status and body supplied by the factory methods.
- `json(status, body)` requires a writer and rejects status 204.
- `png(bytes)` requires a byte array and creates a 200 response.
- `noContent()` creates an empty 204 response.
- `error(status, code, message)` creates a JSON object with `error` and `message` fields.
- `send(exchange)` writes PNG bytes with their length, `Content-Type: image/png` and `Cache-Control: no-store`. It sends headers only for an empty response or a JSON HEAD response. For other JSON responses it encodes into a byte buffer and sends the UTF-8 JSON content type, byte length and bytes.
- `JsonBody.write(json)` supplies the fields to a Jackson `JsonGenerator` when the response is sent.
