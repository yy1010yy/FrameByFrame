package com.framebyframe.persistence;

import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.storyboard.FilmProject;
import com.framebyframe.storyboard.Scene;
import com.framebyframe.storyboard.Shot;
import com.framebyframe.storyboard.StoryboardData;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.regex.Pattern;

import static java.nio.file.LinkOption.NOFOLLOW_LINKS;
import static java.nio.file.StandardCopyOption.ATOMIC_MOVE;
import static java.nio.file.StandardCopyOption.REPLACE_EXISTING;

public final class FileStore {
    private static final Pattern IMAGE_PATH = Pattern.compile("images/[^/\\\\:*?\"<>|\\p{Cntrl}]+\\.png");

    private final Path dataDirectory;
    private final Path snapshot;

    public FileStore(Path dataDirectory) {
        this.dataDirectory = dataDirectory.toAbsolutePath().normalize();
        this.snapshot = this.dataDirectory.resolve("storyboard.txt");
    }

    public StoryboardData load() throws DataPersistenceException {
        StoryboardData data = new StoryboardData();
        try {
            if (Files.notExists(snapshot)) {
                Files.createDirectories(dataDirectory);
                try (var entries = Files.newDirectoryStream(dataDirectory)) {
                    if (entries.iterator().hasNext()) {
                        throw new IOException("storyboard.txt is missing from a populated data directory.");
                    }
                }
                writeSnapshot(data);
                return data;
            }
            try (var input = Files.newBufferedReader(snapshot)) {
                String line;
                int lineNumber = 0;
                while ((line = input.readLine()) != null) {
                    lineNumber++;
                    try {
                        SnapshotJson.readRecord(line, data);
                    } catch (IOException | IllegalArgumentException invalid) {
                        throw new IOException("Invalid snapshot record on line " + lineNumber + ".", invalid);
                    }
                }
            }
            validate(data);
            return data;
        } catch (IOException | RecordNotFoundException failure) {
            throw new DataPersistenceException("Could not load " + snapshot + ".", failure, true);
        }
    }

    public void save(StoryboardData candidate) throws DataPersistenceException {
        try {
            validate(candidate);
            writeSnapshot(candidate);
        } catch (IOException | RecordNotFoundException failure) {
            throw new DataPersistenceException("Could not save " + snapshot + ".", failure, false);
        }
    }

    public String writeImage(byte[] png) throws DataPersistenceException {
        Path image = null;
        try {
            Path directory = Files.createDirectories(dataDirectory.resolve("images"));
            if (!Files.isDirectory(directory, NOFOLLOW_LINKS)) {
                throw new IOException("Invalid image directory.");
            }
            image = Files.createTempFile(directory, "frame-", ".png");
            Files.write(image, png);
            return "images/" + image.getFileName();
        } catch (IOException failure) {
            if (image != null) {
                try {
                    Files.deleteIfExists(image);
                } catch (IOException cleanupFailure) {
                    failure.addSuppressed(cleanupFailure);
                }
            }
            throw new DataPersistenceException("Could not write storyboard image.", failure, false);
        }
    }

    public byte[] readImage(String relativePath) throws RecordNotFoundException, DataPersistenceException {
        if (relativePath == null || !IMAGE_PATH.matcher(relativePath).matches()
                || !Files.isDirectory(dataDirectory.resolve("images"), NOFOLLOW_LINKS)) {
            throw new RecordNotFoundException("Shot image not found.");
        }
        try (var input = Files.newInputStream(dataDirectory.resolve(relativePath), NOFOLLOW_LINKS)) {
            return input.readAllBytes();
        } catch (NoSuchFileException missing) {
            throw new RecordNotFoundException("Shot image not found.");
        } catch (IOException failure) {
            throw new DataPersistenceException("Could not read storyboard image.", failure, false);
        }
    }

    public void discardImage(String relativePath) throws IOException {
        if (!IMAGE_PATH.matcher(relativePath).matches()
                || !Files.isDirectory(dataDirectory.resolve("images"), NOFOLLOW_LINKS)) {
            throw new IOException("Invalid relative image path.");
        }
        Files.deleteIfExists(dataDirectory.resolve(relativePath));
    }

    private void writeSnapshot(StoryboardData data) throws IOException {
        Path temporary = Files.createTempFile(dataDirectory, "storyboard-", ".tmp");
        try {
            try (var output = Files.newBufferedWriter(temporary)) {
                SnapshotJson.writeRecords(output, data);
            }
            Files.move(temporary, snapshot, ATOMIC_MOVE, REPLACE_EXISTING);
        } catch (IOException failure) {
            try {
                Files.deleteIfExists(temporary);
            } catch (IOException cleanupFailure) {
                failure.addSuppressed(cleanupFailure);
            }
            throw failure;
        }
    }

    private static void validate(StoryboardData data) throws IOException, RecordNotFoundException {
        FilmProject[] projects = data.projects();
        Scene[] scenes = data.scenes();
        Shot[] shots = data.shots();
        String[] ids = new String[projects.length + scenes.length + shots.length];
        int count = 0;
        for (FilmProject project : projects) {
            ids[count++] = project.id;
        }
        for (Scene scene : scenes) {
            ids[count++] = scene.id;
            data.findProject(scene.projectId);
            int expectedNumber = 1;
            for (Shot shot : data.shotsForScene(scene.id)) {
                if (shot.shotNumber != expectedNumber++) {
                    throw new IOException("Shot numbers must be consecutive in scene " + scene.id + ".");
                }
            }
        }
        for (Shot shot : shots) {
            ids[count++] = shot.id;
            data.findScene(shot.sceneId);
            if (shot.imagePath != null && !shot.imagePath.isEmpty()
                    && !IMAGE_PATH.matcher(shot.imagePath).matches()) {
                throw new IOException("Invalid relative image path for shot " + shot.id + ".");
            }
        }
        Arrays.sort(ids);
        for (int i = 0; i < ids.length; i++) {
            if (ids[i].isBlank() || (i > 0 && ids[i].equals(ids[i - 1]))) {
                throw new IOException("Record IDs must be nonblank and unique.");
            }
        }
    }
}
