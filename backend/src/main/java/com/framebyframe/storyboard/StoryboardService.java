package com.framebyframe.storyboard;

import com.framebyframe.ai.AiClient;
import com.framebyframe.exception.AIServiceException;
import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.persistence.FileStore;

import java.io.IOException;
import java.util.UUID;

public final class StoryboardService {
    private final FileStore files;
    private final AiClient ai;
    private final DataPersistenceException loadFailure;
    private StoryboardData committed;

    public StoryboardService(FileStore files) {
        this(files, new AiClient());
    }

    public StoryboardService(FileStore files, AiClient ai) {
        this.files = files;
        this.ai = ai;
        DataPersistenceException failure = null;
        try {
            committed = files.load();
        } catch (DataPersistenceException error) {
            failure = error;
        }
        loadFailure = failure;
    }

    public void requireAvailable() throws DataPersistenceException {
        if (loadFailure != null) {
            throw loadFailure;
        }
    }

    public synchronized StoryboardData snapshot() throws DataPersistenceException {
        requireAvailable();
        return committed.copy();
    }

    public synchronized FilmProject[] listProjects() throws DataPersistenceException {
        requireAvailable();
        return committed.projects();
    }

    public synchronized FilmProject getProject(String id)
            throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        return committed.findProject(id);
    }

    public FilmProject createProject(String title, String genre, String synopsis) throws DataPersistenceException,
            InvalidInputException, InvalidStoryboardException, RecordNotFoundException {
        validateProjectFields(title, genre, synopsis);
        return mutate(candidate -> {
            FilmProject project = new FilmProject(UUID.randomUUID().toString(), title, genre, synopsis);
            candidate.appendProject(project);
            return project;
        });
    }

    public FilmProject updateProject(String id, String title, String genre, String synopsis)
            throws DataPersistenceException, InvalidInputException, InvalidStoryboardException, RecordNotFoundException {
        validateProjectFields(title, genre, synopsis);
        return mutate(candidate -> {
            FilmProject project = new FilmProject(id, title, genre, synopsis);
            candidate.replaceProject(project);
            return project;
        });
    }

    public void deleteProject(String id) throws DataPersistenceException, InvalidInputException,
            InvalidStoryboardException, RecordNotFoundException {
        mutate(candidate -> {
            candidate.removeProject(id);
            for (Scene scene : candidate.scenesForProject(id)) {
                removeSceneWithShots(candidate, scene.id);
            }
            return null;
        });
    }

    private static void validateProjectFields(String title, String genre, String synopsis)
            throws InvalidInputException {
        if (title == null || title.isBlank()) {
            throw new InvalidInputException("Project title must not be blank.");
        }
        if (genre == null || synopsis == null) {
            throw new InvalidInputException("Project genre and synopsis are required.");
        }
    }

    public synchronized Scene[] listScenes(String projectId)
            throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        committed.findProject(projectId);
        return committed.scenesForProject(projectId);
    }

    public synchronized Scene getScene(String id) throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        return committed.findScene(id);
    }

    public Scene createScene(String projectId, String title, String description, String location,
                             String timeOfDay, String dialogue) throws DataPersistenceException,
            InvalidInputException, InvalidStoryboardException, RecordNotFoundException {
        validateSceneFields(title, description, location, timeOfDay);
        return mutate(candidate -> {
            FilmProject project = candidate.findProject(projectId);
            Scene scene = new Scene(UUID.randomUUID().toString(), project.id, title, description, location,
                    timeOfDay, dialogue, null);
            candidate.appendScene(scene);
            return scene;
        });
    }

    public Scene updateScene(String id, String title, String description, String location, String timeOfDay,
                             String dialogue) throws DataPersistenceException, InvalidInputException,
            InvalidStoryboardException, RecordNotFoundException {
        validateSceneFields(title, description, location, timeOfDay);
        return mutate(candidate -> {
            Scene current = candidate.findScene(id);
            Scene scene = new Scene(current.id, current.projectId, title, description, location,
                    timeOfDay, dialogue, current.visualContext);
            candidate.replaceScene(scene);
            return scene;
        });
    }

    public void deleteScene(String id) throws DataPersistenceException, InvalidInputException,
            InvalidStoryboardException, RecordNotFoundException {
        mutate(candidate -> {
            removeSceneWithShots(candidate, id);
            return null;
        });
    }

    private static void removeSceneWithShots(StoryboardData candidate, String sceneId)
            throws RecordNotFoundException {
        candidate.removeScene(sceneId);
        for (Shot shot : candidate.shotsForScene(sceneId)) {
            candidate.removeShot(shot.id);
        }
    }

    private static void validateSceneFields(String title, String description, String location, String timeOfDay)
            throws InvalidInputException {
        if (title == null || title.isBlank()) {
            throw new InvalidInputException("Scene title must not be blank.");
        }
        if (description == null || location == null || timeOfDay == null) {
            throw new InvalidInputException("Scene description, location and time of day are required.");
        }
    }

    public synchronized Shot[] listShots(String sceneId) throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        committed.findScene(sceneId);
        return committed.shotsForScene(sceneId);
    }

    public synchronized Shot[] generateBreakdown(String sceneId) throws DataPersistenceException,
            RecordNotFoundException, InvalidInputException, InvalidStoryboardException, AIServiceException {
        requireAvailable();
        Scene scene = committed.findScene(sceneId);
        if (scene.description == null || scene.description.isBlank()) {
            throw new InvalidStoryboardException("Save a scene description before generating a shot breakdown.");
        }
        if (committed.shotsForScene(sceneId).length != 0) {
            throw new InvalidStoryboardException("This scene already has a shot plan.");
        }
        var suggestions = StoryboardGeneration.readBreakdown(ai.generateText(StoryboardGeneration.breakdownPrompt(scene)));
        return mutate(candidate -> {
            Shot[] shots = new Shot[suggestions.length];
            for (int i = 0; i < shots.length; i++) {
                var suggestion = suggestions[i];
                shots[i] = new Shot(UUID.randomUUID().toString(), sceneId, i + 1, suggestion.description(),
                        suggestion.shotSize(), suggestion.cameraAngle(), suggestion.cameraMovement(), null, null);
                candidate.appendShot(shots[i]);
            }
            return shots;
        });
    }

    public synchronized Scene generateContext(String sceneId) throws DataPersistenceException, RecordNotFoundException,
            InvalidInputException, InvalidStoryboardException, AIServiceException {
        requireAvailable();
        Scene scene = committed.findScene(sceneId);
        Shot[] shots = committed.shotsForScene(sceneId);
        if (shots.length == 0) {
            throw new InvalidStoryboardException("Save a shot plan before generating shared visual context.");
        }
        String context = ai.generateText(StoryboardGeneration.contextPrompt(scene, shots)).strip();
        Scene updated = new Scene(scene.id, scene.projectId, scene.title, scene.description, scene.location,
                scene.timeOfDay, scene.dialogue, context);
        return mutate(candidate -> {
            candidate.replaceScene(updated);
            return updated;
        });
    }

    public synchronized Shot generateDescription(String shotId) throws DataPersistenceException,
            RecordNotFoundException, InvalidInputException, InvalidStoryboardException, AIServiceException {
        requireAvailable();
        Shot shot = committed.findShot(shotId);
        Scene scene = committed.findScene(shot.sceneId);
        if (scene.visualContext == null || scene.visualContext.isBlank()) {
            throw new InvalidStoryboardException("Save scene context before generating a frame description.");
        }
        String description = ai.generateText(StoryboardGeneration.descriptionPrompt(scene, shot)).strip();
        return updateShot(shotId, new ShotChanges(null, null, null, null, description));
    }

    public synchronized Shot generateImage(String shotId) throws DataPersistenceException, RecordNotFoundException,
            InvalidInputException, InvalidStoryboardException, AIServiceException {
        requireAvailable();
        Shot shot = committed.findShot(shotId);
        Scene scene = committed.findScene(shot.sceneId);
        if (scene.visualContext == null || scene.visualContext.isBlank()
                || shot.frameDescription == null || shot.frameDescription.isBlank()) {
            throw new InvalidStoryboardException("Save scene context and a frame description before generating an image.");
        }
        String prompt = """
                Create one still storyboard frame.
                Frame description: %s
                Shot size: %s
                Camera angle: %s
                Camera movement: %s
                Shared visual context: %s
                """.formatted(shot.frameDescription, shot.shotSize, shot.cameraAngle, shot.cameraMovement,
                scene.visualContext).strip();
        if (prompt.codePointCount(0, prompt.length()) > AiClient.MAX_IMAGE_PROMPT) {
            throw new InvalidInputException("Shorten the frame description so the combined image prompt fits "
                    + "within " + AiClient.MAX_IMAGE_PROMPT + " characters.");
        }

        String imagePath = files.writeImage(ai.generateImage(prompt));
        Shot illustrated = new Shot(shot.id, shot.sceneId, shot.shotNumber, shot.description, shot.shotSize,
                shot.cameraAngle, shot.cameraMovement, shot.frameDescription, imagePath);
        try {
            return mutate(candidate -> {
                candidate.replaceShot(illustrated);
                return illustrated;
            });
        } catch (DataPersistenceException | RecordNotFoundException | InvalidInputException
                 | InvalidStoryboardException failure) {
            try {
                files.discardImage(imagePath);
            } catch (IOException cleanupFailure) {
                failure.addSuppressed(cleanupFailure);
            }
            throw failure;
        }
    }

    public synchronized byte[] readImage(String shotId) throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        return files.readImage(committed.findShot(shotId).imagePath);
    }

    public synchronized String exportScene(String sceneId) throws DataPersistenceException, RecordNotFoundException {
        requireAvailable();
        Scene scene = committed.findScene(sceneId);
        Shot[] shots = committed.shotsForScene(sceneId);
        ReportEntry[] entries = new ReportEntry[shots.length + 2];
        int entryCount = 0;
        entries[entryCount++] = committed.findProject(scene.projectId);
        entries[entryCount++] = scene;
        for (Shot shot : shots) {
            if (shot.imagePath != null && !files.hasImage(shot.imagePath)) {
                shot = new Shot(shot.id, shot.sceneId, shot.shotNumber, shot.description, shot.shotSize,
                        shot.cameraAngle, shot.cameraMovement, shot.frameDescription, null);
            }
            entries[entryCount++] = shot;
        }

        StringBuilder report = new StringBuilder();
        for (int i = 0; i < entryCount; i++) {
            ReportEntry entry = entries[i];
            entry.appendToReport(report);
        }
        return files.writeReport(sceneId, report.toString());
    }

    public Shot updateShot(String id, ShotChanges changes) throws DataPersistenceException, InvalidInputException,
            InvalidStoryboardException, RecordNotFoundException {
        changes.validate();
        return mutate(candidate -> {
            Shot current = candidate.findShot(id);
            Shot updated = new Shot(current.id, current.sceneId, current.shotNumber,
                    suppliedOrCurrent(changes.description(), current.description),
                    suppliedOrCurrent(changes.shotSize(), current.shotSize),
                    suppliedOrCurrent(changes.cameraAngle(), current.cameraAngle),
                    suppliedOrCurrent(changes.cameraMovement(), current.cameraMovement),
                    suppliedOrCurrent(changes.frameDescription(), current.frameDescription), current.imagePath);
            candidate.replaceShot(updated);
            return updated;
        });
    }

    public void deleteShot(String id) throws DataPersistenceException, InvalidInputException,
            InvalidStoryboardException, RecordNotFoundException {
        mutate(candidate -> {
            Shot deleted = candidate.findShot(id);
            candidate.removeShot(id);
            for (Shot shot : candidate.shotsForScene(deleted.sceneId)) {
                if (shot.shotNumber > deleted.shotNumber) {
                    candidate.replaceShot(new Shot(shot.id, shot.sceneId, shot.shotNumber - 1, shot.description,
                            shot.shotSize, shot.cameraAngle, shot.cameraMovement, shot.frameDescription, shot.imagePath));
                }
            }
            return null;
        });
    }

    private static String suppliedOrCurrent(String supplied, String current) {
        return supplied == null ? current : supplied;
    }

    public record ShotChanges(String description, String shotSize, String cameraAngle, String cameraMovement,
                              String frameDescription) {
        private void validate() throws InvalidInputException {
            if (description == null && shotSize == null && cameraAngle == null && cameraMovement == null
                    && frameDescription == null) {
                throw new InvalidInputException("Supply at least one editable shot field.");
            }
            String[] requiredText = {description, shotSize, cameraAngle, cameraMovement};
            for (String value : requiredText) {
                if (value != null && value.isBlank()) {
                    throw new InvalidInputException("Shot description and camera choices must not be blank.");
                }
            }
        }
    }

    public synchronized <T> T mutate(Mutation<T> mutation) throws DataPersistenceException,
            RecordNotFoundException, InvalidInputException, InvalidStoryboardException {
        requireAvailable();
        StoryboardData candidate = committed.copy();
        T result = mutation.apply(candidate);
        StoryboardData next = candidate.copy();
        files.save(next);
        committed = next;
        return result;
    }

    @FunctionalInterface
    public interface Mutation<T> {
        // Edit the candidate during this call and return the result of the change.
        T apply(StoryboardData candidate)
                throws RecordNotFoundException, InvalidInputException, InvalidStoryboardException;
    }
}
