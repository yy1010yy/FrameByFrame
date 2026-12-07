package com.framebyframe.storyboard;

import com.framebyframe.exception.RecordNotFoundException;

import java.util.Arrays;
import java.util.Comparator;

public final class StoryboardData {
    private static final int INITIAL_CAPACITY = 4;

    private FilmProject[] projects = new FilmProject[INITIAL_CAPACITY];
    private int projectCount;
    private Scene[] scenes = new Scene[INITIAL_CAPACITY];
    private int sceneCount;
    private Shot[] shots = new Shot[INITIAL_CAPACITY];
    private int shotCount;

    StoryboardData copy() {
        StoryboardData copy = new StoryboardData();
        copy.projects = projects.clone();
        copy.projectCount = projectCount;
        copy.scenes = scenes.clone();
        copy.sceneCount = sceneCount;
        copy.shots = shots.clone();
        copy.shotCount = shotCount;
        return copy;
    }

    public FilmProject[] projects() {
        return Arrays.copyOf(projects, projectCount);
    }

    public Scene[] scenes() {
        return Arrays.copyOf(scenes, sceneCount);
    }

    public Shot[] shots() {
        return Arrays.copyOf(shots, shotCount);
    }

    public void appendProject(FilmProject project) {
        if (projectIndex(project.id) >= 0) {
            throw new IllegalArgumentException("Duplicate project ID: " + project.id);
        }
        if (projectCount == projects.length) {
            projects = Arrays.copyOf(projects, projects.length * 2);
        }
        projects[projectCount] = project;
        projectCount++;
    }

    public void appendScene(Scene scene) {
        if (sceneIndex(scene.id) >= 0) {
            throw new IllegalArgumentException("Duplicate scene ID: " + scene.id);
        }
        if (sceneCount == scenes.length) {
            scenes = Arrays.copyOf(scenes, scenes.length * 2);
        }
        scenes[sceneCount] = scene;
        sceneCount++;
    }

    public void appendShot(Shot shot) {
        if (shotIndex(shot.id) >= 0) {
            throw new IllegalArgumentException("Duplicate shot ID: " + shot.id);
        }
        if (shotCount == shots.length) {
            shots = Arrays.copyOf(shots, shots.length * 2);
        }
        shots[shotCount] = shot;
        shotCount++;
    }

    public FilmProject findProject(String id) throws RecordNotFoundException {
        return projects[requireIndex(projectIndex(id), "Project", id)];
    }

    public Scene findScene(String id) throws RecordNotFoundException {
        return scenes[requireIndex(sceneIndex(id), "Scene", id)];
    }

    public Shot findShot(String id) throws RecordNotFoundException {
        return shots[requireIndex(shotIndex(id), "Shot", id)];
    }

    public void replaceProject(FilmProject project) throws RecordNotFoundException {
        projects[requireIndex(projectIndex(project.id), "Project", project.id)] = project;
    }

    public void replaceScene(Scene scene) throws RecordNotFoundException {
        scenes[requireIndex(sceneIndex(scene.id), "Scene", scene.id)] = scene;
    }

    public void replaceShot(Shot shot) throws RecordNotFoundException {
        shots[requireIndex(shotIndex(shot.id), "Shot", shot.id)] = shot;
    }

    public void removeProject(String id) throws RecordNotFoundException {
        int index = requireIndex(projectIndex(id), "Project", id);
        System.arraycopy(projects, index + 1, projects, index, projectCount - index - 1);
        projectCount--;
        projects[projectCount] = null;
    }

    public void removeScene(String id) throws RecordNotFoundException {
        int index = requireIndex(sceneIndex(id), "Scene", id);
        System.arraycopy(scenes, index + 1, scenes, index, sceneCount - index - 1);
        sceneCount--;
        scenes[sceneCount] = null;
    }

    public void removeShot(String id) throws RecordNotFoundException {
        int index = requireIndex(shotIndex(id), "Shot", id);
        System.arraycopy(shots, index + 1, shots, index, shotCount - index - 1);
        shotCount--;
        shots[shotCount] = null;
    }

    public Scene[] scenesForProject(String projectId) {
        Scene[] matching = new Scene[sceneCount];
        int matchCount = 0;
        for (int i = 0; i < sceneCount; i++) {
            if (scenes[i].projectId.equals(projectId)) {
                matching[matchCount] = scenes[i];
                matchCount++;
            }
        }
        return Arrays.copyOf(matching, matchCount);
    }

    public Shot[] shotsForScene(String sceneId) {
        Shot[] matching = new Shot[shotCount];
        int matchCount = 0;
        for (int i = 0; i < shotCount; i++) {
            if (shots[i].sceneId.equals(sceneId)) {
                matching[matchCount] = shots[i];
                matchCount++;
            }
        }
        Arrays.sort(matching, 0, matchCount, Comparator.comparingInt(shot -> shot.shotNumber));
        return Arrays.copyOf(matching, matchCount);
    }

    private int projectIndex(String id) {
        for (int i = 0; i < projectCount; i++) {
            if (projects[i].id.equals(id)) {
                return i;
            }
        }
        return -1;
    }

    private int sceneIndex(String id) {
        for (int i = 0; i < sceneCount; i++) {
            if (scenes[i].id.equals(id)) {
                return i;
            }
        }
        return -1;
    }

    private int shotIndex(String id) {
        for (int i = 0; i < shotCount; i++) {
            if (shots[i].id.equals(id)) {
                return i;
            }
        }
        return -1;
    }

    private static int requireIndex(int index, String type, String id) throws RecordNotFoundException {
        if (index < 0) {
            throw new RecordNotFoundException(type + " not found: " + id);
        }
        return index;
    }
}
