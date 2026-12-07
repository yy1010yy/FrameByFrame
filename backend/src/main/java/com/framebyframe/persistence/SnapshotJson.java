package com.framebyframe.persistence;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.core.StreamReadFeature;
import com.framebyframe.storyboard.FilmProject;
import com.framebyframe.storyboard.Scene;
import com.framebyframe.storyboard.Shot;
import com.framebyframe.storyboard.StoryboardData;

import java.io.IOException;
import java.io.Writer;
import java.util.List;

final class SnapshotJson {
    private static final JsonFactory JSON = JsonFactory.builder()
            .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
            .build();
    private static final List<String> PROJECT = List.of("id", "title", "genre", "synopsis");
    private static final List<String> SCENE = List.of("id", "projectId", "title", "description",
            "location", "timeOfDay", "dialogue", "visualContext");
    private static final List<String> SHOT = List.of("id", "sceneId", "shotNumber", "description",
            "shotSize", "cameraAngle", "cameraMovement", "frameDescription", "imagePath");

    private SnapshotJson() {
    }

    static void readRecord(String line, StoryboardData data) throws IOException {
        switch (recordType(line)) {
            case "project" -> {
                String[] fields = readFields(line, PROJECT);
                data.appendProject(new FilmProject(fields[0], fields[1], fields[2], fields[3]));
            }
            case "scene" -> {
                String[] fields = readFields(line, SCENE);
                data.appendScene(new Scene(fields[0], fields[1], fields[2], fields[3], fields[4],
                        fields[5], fields[6], fields[7]));
            }
            case "shot" -> {
                String[] fields = readFields(line, SHOT);
                data.appendShot(new Shot(fields[0], fields[1], Integer.parseInt(fields[2]), fields[3],
                        fields[4], fields[5], fields[6], fields[7], fields[8]));
            }
            default -> throw new IOException("Unknown record type.");
        }
    }

    private static String recordType(String line) throws IOException {
        try (var json = JSON.createParser(line)) {
            if (json.nextToken() != JsonToken.START_OBJECT) {
                throw new IOException("Expected one JSON object.");
            }
            while (json.nextToken() == JsonToken.FIELD_NAME) {
                String field = json.currentName();
                JsonToken token = json.nextToken();
                if ("type".equals(field) && token == JsonToken.VALUE_STRING) {
                    return json.getText();
                }
                json.skipChildren();
            }
        }
        throw new IOException("Expected a string record type.");
    }

    private static String[] readFields(String line, List<String> schema) throws IOException {
        String[] values = new String[schema.size()];
        int fieldCount = 0;
        try (var json = JSON.createParser(line)) {
            json.nextToken();
            while (json.nextToken() == JsonToken.FIELD_NAME) {
                String field = json.currentName();
                JsonToken token = json.nextToken();
                if ("type".equals(field)) {
                    continue;
                }
                int index = schema.indexOf(field);
                if (index < 0) {
                    throw new IOException("Unexpected snapshot field " + field + ".");
                }
                if ("shotNumber".equals(field) && token == JsonToken.VALUE_NUMBER_INT) {
                    values[index] = Integer.toString(json.getIntValue());
                } else if (!"shotNumber".equals(field) && token == JsonToken.VALUE_STRING) {
                    values[index] = json.getText();
                } else if (token != JsonToken.VALUE_NULL || !allowsNull(field)) {
                    throw new IOException("Invalid value for snapshot field " + field + ".");
                }
                fieldCount++;
            }
            if (fieldCount != values.length || json.currentToken() != JsonToken.END_OBJECT
                    || json.nextToken() != null) {
                throw new IOException("Expected one complete snapshot record.");
            }
        }
        return values;
    }

    static void writeRecords(Writer output, StoryboardData data) throws IOException {
        try (var json = JSON.createGenerator(output)) {
            json.setRootValueSeparator(null);
            for (FilmProject project : data.projects()) {
                writeRecord(json, "project", PROJECT, project.id, project.title, project.genre, project.synopsis);
            }
            for (Scene scene : data.scenes()) {
                writeRecord(json, "scene", SCENE, scene.id, scene.projectId, scene.title, scene.description,
                        scene.location, scene.timeOfDay, scene.dialogue, scene.visualContext);
            }
            for (Shot shot : data.shots()) {
                writeRecord(json, "shot", SHOT, shot.id, shot.sceneId, Integer.toString(shot.shotNumber),
                        shot.description, shot.shotSize, shot.cameraAngle, shot.cameraMovement,
                        shot.frameDescription, shot.imagePath);
            }
        }
    }

    private static void writeRecord(JsonGenerator json, String type, List<String> schema,
                                    String... values) throws IOException {
        json.writeStartObject();
        json.writeStringField("type", type);
        for (int i = 0; i < values.length; i++) {
            String field = schema.get(i);
            String value = values[i];
            if (value == null && !allowsNull(field)) {
                throw new IOException("Required snapshot field " + field + " is null.");
            }
            if ("shotNumber".equals(field)) {
                json.writeNumberField(field, Integer.parseInt(value));
            } else {
                json.writeStringField(field, value);
            }
        }
        json.writeEndObject();
        json.writeRaw('\n');
    }

    private static boolean allowsNull(String field) {
        return switch (field) {
            case "dialogue", "visualContext", "frameDescription", "imagePath" -> true;
            default -> false;
        };
    }
}
