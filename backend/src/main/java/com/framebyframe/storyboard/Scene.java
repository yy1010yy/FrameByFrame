package com.framebyframe.storyboard;

import java.util.Objects;

public final class Scene extends ReportEntry {
    public final String id;
    public final String projectId;
    public final String title;
    public final String description;
    public final String location;
    public final String timeOfDay;
    public final String dialogue;
    public final String visualContext;

    public Scene(String id, String projectId, String title, String description, String location,
                 String timeOfDay, String dialogue, String visualContext) {
        this.id = Objects.requireNonNull(id, "Scene ID");
        this.projectId = Objects.requireNonNull(projectId, "Project ID");
        this.title = title;
        this.description = description;
        this.location = location;
        this.timeOfDay = timeOfDay;
        this.dialogue = dialogue;
        this.visualContext = visualContext;
    }

    @Override
    public void appendToReport(StringBuilder out) {
        out.append("Scene: ").append(title).append('\n');
        out.append("Location: ").append(location).append('\n');
        out.append("Time of day: ").append(timeOfDay).append('\n');
        out.append("Action: ").append(description).append('\n');
        if (dialogue != null && !dialogue.isBlank()) {
            out.append("Dialogue: ").append(dialogue).append('\n');
        }
        out.append('\n');
    }
}
