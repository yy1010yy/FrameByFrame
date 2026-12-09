package com.framebyframe.api;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.framebyframe.exception.AIServiceException;
import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.storyboard.FilmProject;
import com.framebyframe.storyboard.Scene;
import com.framebyframe.storyboard.Shot;
import com.framebyframe.storyboard.StoryboardService;
import com.framebyframe.storyboard.StoryboardService.ShotChanges;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

public final class ApiRoutes implements ApiHandler.Dispatcher {
    private static final String PROJECTS_PATH = "/projects";
    private static final String PROJECT_PATH_PREFIX = PROJECTS_PATH + "/";
    private static final String SCENES_PATH = "/scenes";
    private static final String SCENE_PATH_PREFIX = SCENES_PATH + "/";
    private static final String SHOTS_PATH = "/shots";
    private static final String SHOT_PATH_PREFIX = SHOTS_PATH + "/";
    private static final String IMAGE_PATH = "/image";

    private final StoryboardService storyboard;

    public ApiRoutes(StoryboardService storyboard) {
        this.storyboard = storyboard;
    }

    @Override
    public ApiResponse dispatch(String method, String path, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException, AIServiceException {
        if ("GET".equals(method) && "/health".equals(path)) {
            return ApiResponse.json(200, json -> {
                json.writeStartObject();
                json.writeStringField("status", "ok");
                json.writeEndObject();
            });
        }
        if (isDataPath(path)) {
            storyboard.requireAvailable();
        }
        if (PROJECTS_PATH.equals(path)) {
            return switch (method) {
                case "GET" -> listProjects();
                case "POST" -> {
                    ProjectFields fields = JsonRequests.readObject(body, ApiRoutes::readProjectFields);
                    FilmProject project = storyboard.createProject(fields.title(), fields.genre(), fields.synopsis());
                    yield ApiResponse.json(201, json -> writeProject(json, project));
                }
                default -> throw new RecordNotFoundException("API route not found.");
            };
        }
        if (path.startsWith(PROJECT_PATH_PREFIX) && path.length() > PROJECT_PATH_PREFIX.length()) {
            int childStart = path.indexOf('/', PROJECT_PATH_PREFIX.length());
            if (childStart > PROJECT_PATH_PREFIX.length() && path.substring(childStart).equals(SCENES_PATH)) {
                String projectId = URI.create(path.substring(0, childStart)).getPath()
                        .substring(PROJECT_PATH_PREFIX.length());
                return dispatchProjectScenes(method, projectId, body);
            }
            if (childStart < 0) {
                String id = URI.create(path).getPath().substring(PROJECT_PATH_PREFIX.length());
                return dispatchProject(method, id, body);
            }
        }
        if (path.startsWith(SCENE_PATH_PREFIX) && path.length() > SCENE_PATH_PREFIX.length()) {
            int childStart = path.indexOf('/', SCENE_PATH_PREFIX.length());
            if (childStart > SCENE_PATH_PREFIX.length()) {
                String sceneId = URI.create(path.substring(0, childStart)).getPath()
                        .substring(SCENE_PATH_PREFIX.length());
                return dispatchSceneChild(method, path.substring(childStart), sceneId);
            }
            if (childStart < 0) {
                String id = URI.create(path).getPath().substring(SCENE_PATH_PREFIX.length());
                return dispatchScene(method, id, body);
            }
        }
        if (path.startsWith(SHOT_PATH_PREFIX) && path.length() > SHOT_PATH_PREFIX.length()) {
            int childStart = path.indexOf('/', SHOT_PATH_PREFIX.length());
            if (childStart > SHOT_PATH_PREFIX.length()) {
                String id = URI.create(path.substring(0, childStart)).getPath().substring(SHOT_PATH_PREFIX.length());
                String action = path.substring(childStart);
                if (IMAGE_PATH.equals(action)) {
                    return dispatchShotImage(method, id);
                }
                if ("POST".equals(method) && "/description".equals(action)) {
                    Shot shot = storyboard.generateDescription(id);
                    return ApiResponse.json(200, json -> writeShot(json, shot));
                }
            }
            if (childStart < 0) {
                String id = URI.create(path).getPath().substring(SHOT_PATH_PREFIX.length());
                return dispatchShot(method, id, body);
            }
        }
        throw new RecordNotFoundException("API route not found.");
    }

    private ApiResponse dispatchSceneChild(String method, String action, String sceneId) throws DataPersistenceException,
            RecordNotFoundException, InvalidInputException, InvalidStoryboardException, AIServiceException {
        if ("GET".equals(method) && SHOTS_PATH.equals(action)) {
            Shot[] shots = storyboard.listShots(sceneId);
            return ApiResponse.json(200, json -> writeShots(json, shots));
        }
        if ("POST".equals(method)) {
            switch (action) {
                case "/breakdown" -> {
                    Shot[] shots = storyboard.generateBreakdown(sceneId);
                    return ApiResponse.json(201, json -> writeShots(json, shots));
                }
                case "/context" -> {
                    Scene scene = storyboard.generateContext(sceneId);
                    return ApiResponse.json(200, json -> writeScene(json, scene));
                }
                case "/export" -> {
                    String reportPath = storyboard.exportScene(sceneId);
                    return ApiResponse.json(201, json -> {
                        json.writeStartObject();
                        json.writeStringField("reportPath", reportPath);
                        json.writeEndObject();
                    });
                }
            }
        }
        throw new RecordNotFoundException("API route not found.");
    }

    private ApiResponse dispatchShotImage(String method, String id) throws DataPersistenceException,
            RecordNotFoundException, InvalidInputException, InvalidStoryboardException, AIServiceException {
        return switch (method) {
            case "GET" -> ApiResponse.png(storyboard.readImage(id));
            case "POST" -> {
                Shot shot = storyboard.generateImage(id);
                yield ApiResponse.json(200, json -> writeShot(json, shot));
            }
            default -> throw new RecordNotFoundException("API route not found.");
        };
    }

    private ApiResponse dispatchProject(String method, String id, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException {
        return switch (method) {
            case "GET" -> {
                FilmProject project = storyboard.getProject(id);
                yield ApiResponse.json(200, json -> writeProject(json, project));
            }
            case "PUT" -> {
                ProjectFields fields = JsonRequests.readObject(body, ApiRoutes::readProjectFields);
                FilmProject project = storyboard.updateProject(id, fields.title(), fields.genre(), fields.synopsis());
                yield ApiResponse.json(200, json -> writeProject(json, project));
            }
            case "DELETE" -> {
                storyboard.deleteProject(id);
                yield ApiResponse.noContent();
            }
            default -> throw new RecordNotFoundException("API route not found.");
        };
    }

    private ApiResponse dispatchProjectScenes(String method, String projectId, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException {
        return switch (method) {
            case "GET" -> listScenes(projectId);
            case "POST" -> {
                SceneFields fields = JsonRequests.readObject(body, ApiRoutes::readSceneFields);
                Scene scene = storyboard.createScene(projectId, fields.title(), fields.description(), fields.location(),
                        fields.timeOfDay(), fields.dialogue());
                yield ApiResponse.json(201, json -> writeScene(json, scene));
            }
            default -> throw new RecordNotFoundException("API route not found.");
        };
    }

    private ApiResponse dispatchScene(String method, String id, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException {
        return switch (method) {
            case "GET" -> {
                Scene scene = storyboard.getScene(id);
                yield ApiResponse.json(200, json -> writeScene(json, scene));
            }
            case "PUT" -> {
                SceneFields fields = JsonRequests.readObject(body, ApiRoutes::readSceneFields);
                Scene scene = storyboard.updateScene(id, fields.title(), fields.description(), fields.location(),
                        fields.timeOfDay(), fields.dialogue());
                yield ApiResponse.json(200, json -> writeScene(json, scene));
            }
            case "DELETE" -> {
                storyboard.deleteScene(id);
                yield ApiResponse.noContent();
            }
            default -> throw new RecordNotFoundException("API route not found.");
        };
    }

    private ApiResponse listProjects() throws DataPersistenceException {
        FilmProject[] projects = storyboard.listProjects();
        return ApiResponse.json(200, json -> {
            json.writeStartArray();
            for (FilmProject project : projects) {
                writeProject(json, project);
            }
            json.writeEndArray();
        });
    }

    private static ProjectFields readProjectFields(JsonParser json) throws IOException, InvalidInputException {
        String title = null;
        String genre = null;
        String synopsis = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            if (json.nextToken() != JsonToken.VALUE_STRING) {
                throw new InvalidInputException("Project field " + field + " must be a string.");
            }
            String value = json.getText();
            switch (field) {
                case "title" -> title = value;
                case "genre" -> genre = value;
                case "synopsis" -> synopsis = value;
                default -> throw new InvalidInputException("Unsupported project field: " + field + ".");
            }
        }
        return new ProjectFields(title, genre, synopsis);
    }

    private static void writeProject(JsonGenerator json, FilmProject project) throws IOException {
        json.writeStartObject();
        json.writeStringField("id", project.id);
        json.writeStringField("title", project.title);
        json.writeStringField("genre", project.genre);
        json.writeStringField("synopsis", project.synopsis);
        json.writeEndObject();
    }

    private ApiResponse listScenes(String projectId) throws DataPersistenceException, RecordNotFoundException {
        Scene[] scenes = storyboard.listScenes(projectId);
        return ApiResponse.json(200, json -> {
            json.writeStartArray();
            for (Scene scene : scenes) {
                writeScene(json, scene);
            }
            json.writeEndArray();
        });
    }

    private static SceneFields readSceneFields(JsonParser json) throws IOException, InvalidInputException {
        String title = null;
        String description = null;
        String location = null;
        String timeOfDay = null;
        String dialogue = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            JsonToken valueToken = json.nextToken();
            if ("dialogue".equals(field) && valueToken == JsonToken.VALUE_NULL) {
                continue;
            }
            if (valueToken != JsonToken.VALUE_STRING) {
                throw new InvalidInputException("Scene field " + field + " must be a string.");
            }
            String value = json.getText();
            switch (field) {
                case "title" -> title = value;
                case "description" -> description = value;
                case "location" -> location = value;
                case "timeOfDay" -> timeOfDay = value;
                case "dialogue" -> dialogue = value;
                default -> throw new InvalidInputException("Unsupported scene field: " + field + ".");
            }
        }
        return new SceneFields(title, description, location, timeOfDay, dialogue);
    }

    private static void writeScene(JsonGenerator json, Scene scene) throws IOException {
        json.writeStartObject();
        json.writeStringField("id", scene.id);
        json.writeStringField("projectId", scene.projectId);
        json.writeStringField("title", scene.title);
        json.writeStringField("description", scene.description);
        json.writeStringField("location", scene.location);
        json.writeStringField("timeOfDay", scene.timeOfDay);
        json.writeStringField("dialogue", scene.dialogue);
        json.writeStringField("visualContext", scene.visualContext);
        json.writeEndObject();
    }

    private static void writeShots(JsonGenerator json, Shot[] shots) throws IOException {
        json.writeStartArray();
        for (Shot shot : shots) {
            writeShot(json, shot);
        }
        json.writeEndArray();
    }

    private ApiResponse dispatchShot(String method, String id, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException {
        return switch (method) {
            case "PATCH" -> {
                ShotChanges changes = JsonRequests.readObject(body, ApiRoutes::readShotChanges);
                Shot shot = storyboard.updateShot(id, changes);
                yield ApiResponse.json(200, json -> writeShot(json, shot));
            }
            case "DELETE" -> {
                storyboard.deleteShot(id);
                yield ApiResponse.noContent();
            }
            default -> throw new RecordNotFoundException("API route not found.");
        };
    }

    private static ShotChanges readShotChanges(JsonParser json) throws IOException, InvalidInputException {
        String description = null;
        String shotSize = null;
        String cameraAngle = null;
        String cameraMovement = null;
        String frameDescription = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            if (json.nextToken() != JsonToken.VALUE_STRING) {
                throw new InvalidInputException("Shot field " + field + " must be a string.");
            }
            String value = json.getText();
            switch (field) {
                case "description" -> description = value;
                case "shotSize" -> shotSize = value;
                case "cameraAngle" -> cameraAngle = value;
                case "cameraMovement" -> cameraMovement = value;
                case "frameDescription" -> frameDescription = value;
                default -> throw new InvalidInputException("Unsupported shot field: " + field + ".");
            }
        }
        return new ShotChanges(description, shotSize, cameraAngle, cameraMovement, frameDescription);
    }

    private static void writeShot(JsonGenerator json, Shot shot) throws IOException {
        json.writeStartObject();
        json.writeStringField("id", shot.id);
        json.writeStringField("sceneId", shot.sceneId);
        json.writeNumberField("shotNumber", shot.shotNumber);
        json.writeStringField("description", shot.description);
        json.writeStringField("shotSize", shot.shotSize);
        json.writeStringField("cameraAngle", shot.cameraAngle);
        json.writeStringField("cameraMovement", shot.cameraMovement);
        json.writeStringField("frameDescription", shot.frameDescription);
        String imageUrl = null;
        if (shot.imagePath != null && !shot.imagePath.isEmpty()) {
            String encodedId = URLEncoder.encode(shot.id, StandardCharsets.UTF_8).replace("+", "%20");
            imageUrl = "/api" + SHOT_PATH_PREFIX + encodedId + IMAGE_PATH;
        }
        json.writeStringField("imageUrl", imageUrl);
        json.writeEndObject();
    }

    private static boolean isDataPath(String path) {
        String[] roots = {PROJECTS_PATH, SCENES_PATH, SHOTS_PATH};
        for (String root : roots) {
            if (path.equals(root) || path.startsWith(root + "/")) {
                return true;
            }
        }
        return false;
    }

    private record ProjectFields(String title, String genre, String synopsis) {
    }

    private record SceneFields(String title, String description, String location, String timeOfDay, String dialogue) {
    }
}
