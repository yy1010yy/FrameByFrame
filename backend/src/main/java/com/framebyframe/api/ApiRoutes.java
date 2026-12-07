package com.framebyframe.api;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.storyboard.FilmProject;
import com.framebyframe.storyboard.StoryboardService;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;

public final class ApiRoutes implements ApiHandler.Dispatcher {
    private static final String PROJECTS_PATH = "/projects";
    private static final String PROJECT_PATH_PREFIX = PROJECTS_PATH + "/";

    private final StoryboardService storyboard;

    public ApiRoutes(StoryboardService storyboard) {
        this.storyboard = storyboard;
    }

    @Override
    public ApiResponse dispatch(String method, String path, InputStream body)
            throws IOException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException,
            DataPersistenceException {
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
        if (path.startsWith(PROJECT_PATH_PREFIX) && path.length() > PROJECT_PATH_PREFIX.length()
                && path.indexOf('/', PROJECT_PATH_PREFIX.length()) < 0) {
            String id = URI.create(path).getPath().substring(PROJECT_PATH_PREFIX.length());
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
        throw new RecordNotFoundException("API route not found.");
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

    private static boolean isDataPath(String path) {
        String[] roots = {PROJECTS_PATH, "/scenes", "/shots"};
        for (String root : roots) {
            if (path.equals(root) || path.startsWith(root + "/")) {
                return true;
            }
        }
        return false;
    }

    private record ProjectFields(String title, String genre, String synopsis) {
    }
}
