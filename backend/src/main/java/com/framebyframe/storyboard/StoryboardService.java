package com.framebyframe.storyboard;

import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.persistence.FileStore;

import java.util.UUID;

public final class StoryboardService {
    private final FileStore files;
    private final DataPersistenceException loadFailure;
    private StoryboardData committed;

    public StoryboardService(FileStore files) {
        this.files = files;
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
                for (Shot shot : candidate.shotsForScene(scene.id)) {
                    candidate.removeShot(shot.id);
                }
                candidate.removeScene(scene.id);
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
