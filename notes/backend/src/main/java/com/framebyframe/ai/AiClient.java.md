# AiClient.java

`AiClient` sends text prompts to ILMU's Gemini-compatible HTTPS endpoint and image prompts to Google's Gemini HTTPS endpoint. It accepts a prompt from the backend and returns generated text or PNG bytes. It has no dependency on storyboard records or storage.

## Configuration and entry points

- `AiClient()` opens provider connections with `HttpURLConnection`. It reads `ILMU_API_KEY` for text and `GEMINI_API_KEY` for images from the Java process environment. `ILMU_TEXT_MODEL` defaults to `ilmu-mini-v3.3` and `GEMINI_IMAGE_MODEL` defaults to `gemini-3.1-flash-image`.
- The package-private constructor accepts both keys, both model IDs and an injectable `ConnectionFactory`. The factory's `open(url)` returns a fresh connection to the given provider URL. Controlled checks can substitute a fixture connection.
- `modelFromEnvironment(variable, defaultModel)` uses the default for an unset or blank variable and strips surrounding whitespace from an override.
- `generateText(prompt)` requests text and returns the selected candidate's final text parts in order. `generateImage(prompt)` requests an image and returns in-memory PNG bytes. Both throw `AIServiceException` on failure.

## Request and response

- `generate(prompt, model, imageRequested)` checks the key for the requested operation, the model ID and the prompt, sends the request, and selects usable output. It maps timeouts, connection failures and malformed or missing output to operation-specific messages suitable for a public HTTP response.
- `post(model, apiKey, prompt, imageRequested, operation)` posts JSON to the provider over HTTPS. Text requests use an `Authorization: Bearer` header for ILMU. Image requests use `x-goog-api-key` for Gemini. It sets connect and read timeouts, disables redirects, bounds the response size, reports unsuccessful HTTP statuses without reading their bodies, and disconnects in all outcomes.
- `encodeRequest(prompt, imageRequested)` builds UTF-8 JSON with Jackson. It places the prompt in the content parts and sets the image response modality for image requests.
- `readResponse(response, imageRequested)` reads the provider envelope, selects the first usable candidate for the requested modality and checks that the body contains one complete JSON object.
- `readCandidate(json)` reads the finish reason and delegates the content to `readContent(json, text)`. The latter appends final text in part order and retains the first final inline image. `readPart(json)` reads text, image data and the thought flag. `readInlineImage(json)` reads the declared MIME type and Base64 data. `requireToken(actual, expected)` rejects an unexpected JSON structure.
- `Candidate.isUsable(imageRequested)` rejects a non-successful finish reason and requires nonblank text or inline image data as appropriate. The private `Part` and `InlineImage` records carry the parsed values between helpers.
- `decodePng(image)` decodes the Base64 and checks that the image is PNG or JPEG as declared. It checks the pixel count before reading the image and encodes the decoded result as PNG in memory. Invalid Base64, unsupported formats and decoding failures become a controlled image error.
