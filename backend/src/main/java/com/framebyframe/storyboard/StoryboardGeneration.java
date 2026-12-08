package com.framebyframe.storyboard;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.core.StreamReadFeature;
import com.framebyframe.exception.AIServiceException;

import java.io.IOException;
import java.util.Arrays;

final class StoryboardGeneration {
    private static final JsonFactory JSON = JsonFactory.builder()
            .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
            .build();

    private StoryboardGeneration() {
    }

    static String breakdownPrompt(Scene scene) {
        return """
                Plan approximately 3–5 ordered camera shots for the scene below.
                Return only a JSON array of objects with four nonblank string fields:
                description (visible action), shotSize, cameraAngle, cameraMovement.
                Include all four fields for every shot. Do not include shot numbers or IDs.

                %s""".formatted(sceneDetails(scene));
    }

    static String contextPrompt(Scene scene, Shot[] shots) {
        StringBuilder prompt = new StringBuilder("""
                Write one shared visual context for this scene and its reviewed camera plan.
                Describe recurring character features and clothing, environment, lighting, mood and illustration style.
                Return one plain-text paragraph of about 500 characters for use in every frame.

                """);
        prompt.append(sceneDetails(scene)).append("\nReviewed camera plan:\n");
        for (Shot shot : shots) {
            prompt.append("Shot ").append(shot.shotNumber).append('\n').append(shotDetails(shot));
        }
        return prompt.toString();
    }

    static String descriptionPrompt(Scene scene, Shot shot) {
        return """
                Describe one still storyboard frame using the shared visual context and reviewed camera plan below.
                Describe the visible subjects, positions, action, expressions, background, lighting and composition as applicable.
                Return one concrete plain-text paragraph of about 650 characters.

                %s
                Shared visual context: %s

                Selected shot:
                %s""".formatted(sceneDetails(scene), scene.visualContext, shotDetails(shot));
    }

    private static String sceneDetails(Scene scene) {
        return """
                Scene: %s
                Action: %s
                Location: %s
                Time of day: %s
                Dialogue: %s
                """.formatted(scene.title, scene.description, scene.location, scene.timeOfDay,
                scene.dialogue == null ? "" : scene.dialogue);
    }

    private static String shotDetails(Shot shot) {
        return """
                Action: %s
                Shot size: %s
                Camera angle: %s
                Camera movement: %s
                """.formatted(shot.description, shot.shotSize, shot.cameraAngle, shot.cameraMovement);
    }

    static ShotSuggestion[] readBreakdown(String generated) throws AIServiceException {
        try (JsonParser json = JSON.createParser(unwrapJson(generated))) {
            requireToken(json.nextToken(), JsonToken.START_ARRAY);
            ShotSuggestion[] suggestions = new ShotSuggestion[5];
            int count = 0;
            while (json.nextToken() == JsonToken.START_OBJECT) {
                if (count == suggestions.length) {
                    suggestions = Arrays.copyOf(suggestions, suggestions.length * 2);
                }
                suggestions[count++] = readSuggestion(json);
            }
            requireToken(json.currentToken(), JsonToken.END_ARRAY);
            if (count == 0 || json.nextToken() != null) {
                throw new IOException("Expected one nonempty shot array.");
            }
            return Arrays.copyOf(suggestions, count);
        } catch (IOException unusable) {
            throw new AIServiceException("AI shot breakdown returned an invalid shot plan.", null);
        }
    }

    private static String unwrapJson(String generated) {
        String text = generated.strip();
        int newline = text.indexOf('\n');
        if (newline >= 0 && text.endsWith("```")) {
            String fence = text.substring(0, newline).stripTrailing();
            if (fence.equals("```") || fence.equalsIgnoreCase("```json")) {
                return text.substring(newline + 1, text.length() - 3);
            }
        }
        return text;
    }

    private static ShotSuggestion readSuggestion(JsonParser json) throws IOException {
        String description = null;
        String shotSize = null;
        String cameraAngle = null;
        String cameraMovement = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            requireToken(json.nextToken(), JsonToken.VALUE_STRING);
            String text = json.getText().strip();
            if (text.isEmpty()) {
                throw new IOException("Shot fields must not be blank.");
            }
            switch (field) {
                case "description" -> description = text;
                case "shotSize" -> shotSize = text;
                case "cameraAngle" -> cameraAngle = text;
                case "cameraMovement" -> cameraMovement = text;
                default -> throw new IOException("Unexpected shot field.");
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        if (description == null || shotSize == null || cameraAngle == null || cameraMovement == null) {
            throw new IOException("Missing required shot field.");
        }
        return new ShotSuggestion(description, shotSize, cameraAngle, cameraMovement);
    }

    private static void requireToken(JsonToken actual, JsonToken expected) throws IOException {
        if (actual != expected) {
            throw new IOException("Unexpected shot plan structure.");
        }
    }

    record ShotSuggestion(String description, String shotSize, String cameraAngle, String cameraMovement) {
    }
}
