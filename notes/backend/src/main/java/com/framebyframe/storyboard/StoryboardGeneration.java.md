# StoryboardGeneration.java

`StoryboardGeneration` defines the text prompts and validates ILMU's structured shot plan. The service supplies saved records and handles provider calls and persistence. The private constructor keeps this class available through its static methods.

- `breakdownPrompt(scene)` includes the saved scene details and asks for approximately three to five ordered shots with action and camera fields. It requests JSON so Java can validate the complete plan before saving.
- `contextPrompt(scene, shots)` includes the scene and reviewed shots in sequence, then requests one shared paragraph about people, clothing, setting, lighting, mood and drawing style.
- `descriptionPrompt(scene, shot)` includes the scene, saved visual context and selected shot's current action and camera choices. The result is intended as one editable still-frame description.
- `sceneDetails(scene)` formats the title, action, location, time and dialogue. Missing dialogue becomes empty text. `shotDetails(shot)` formats the action, size, angle and movement used by context and description prompts.
- `readBreakdown(generated)` parses one complete nonempty JSON array into an array of `ShotSuggestion` records. It grows the typed array as necessary and trims its unused slots. Invalid or incomplete output raises `AIServiceException` without including the provider body.
- `unwrapJson(generated)` strips outer whitespace and removes an optional plain or JSON Markdown fence around the whole reply.
- `readSuggestion(json)` requires exactly the four known fields with nonblank string values and trims each value. The parser rejects duplicate fields. `ShotSuggestion` carries the validated text to the service, which assigns IDs and sequence numbers.
- `requireToken(actual, expected)` reports unexpected JSON structure as an `IOException` for the enclosing breakdown parser to translate.
