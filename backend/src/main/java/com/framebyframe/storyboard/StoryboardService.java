package com.framebyframe.storyboard;

import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.persistence.FileStore;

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
