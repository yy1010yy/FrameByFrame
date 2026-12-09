# AiClient.java

`AiClient` sends text prompts to ILMU's Gemini-compatible HTTPS endpoint and image prompts to Cloudflare Workers AI. It returns generated text or PNG bytes in memory.

## Configuration and entry points

- `AiClient()` opens provider connections with `HttpURLConnection`. It resolves `ILMU_API_KEY`, optional `ILMU_TEXT_MODEL`, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` through `EnvironmentConfig`. Process environment values take precedence; local development can fall back to the ignored repository-root `.env`. The default text model is `ilmu-mini-v3.3`; images use FLUX.1 Schnell.
- The package-private constructor accepts both credentials, the image account ID, the text model and an injectable `ConnectionFactory`. The factory's `open(url)` returns a fresh connection to the specified provider URL.
- `modelFromEnvironment(variable, defaultModel)` uses `EnvironmentConfig` and selects the default for an unset or blank model, stripping surrounding whitespace from an override.
- `generateText(prompt)` validates the model ID and returns the selected ILMU candidate's final text parts in order. `generateImage(prompt)` validates the Cloudflare account ID and enforces `MAX_IMAGE_PROMPT` (2,048 characters) before requesting an image. It returns PNG bytes. Both throw `AIServiceException` for failed requests and unusable output.

## Request and response

- `generate(prompt, url, apiKey, imageRequested)` requires a credential and nonblank prompt and returns the HTTP response bytes. It translates timeouts and connection failures into operation-specific errors.
- `post(providerUrl, apiKey, prompt, imageRequested, operation)` sends HTTPS JSON with a bearer credential. It sets connect and read timeouts, disables redirects, bounds the response size, reports unsuccessful HTTP statuses without reading their bodies, and disconnects in all outcomes.
- `encodeRequest(prompt, imageRequested)` builds UTF-8 JSON with Jackson. ILMU receives a `contents` array with the prompt in a text part. Cloudflare receives a top-level `prompt` string.
- `readTextResponse(response)` selects the first usable ILMU candidate. `readCandidate(json)` reads the finish reason and calls `readContent(json, text)` to append non-thought text in part order. `readPart(json)` reads text and the thought flag into a `Part`. `Candidate.isUsable()` requires nonblank text and an absent or successful finish reason.
- `readImageResponse(response)` requires a successful Cloudflare envelope and calls `readImageResult(json)` to extract the Base64 string from `result.image`. `requireToken(actual, expected)` rejects unexpected JSON tokens in either provider's parser.
- `decodePng(image)` decodes the Base64, verifies the bytes are PNG or JPEG, checks the pixel count, and encodes the decoded image as PNG. Invalid data results in a controlled error with no provider body.
