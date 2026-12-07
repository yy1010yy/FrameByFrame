package com.framebyframe.storyboard;

import java.util.Objects;

public final class Shot extends ReportEntry {
    public final String id;
    public final String sceneId;
    public final int shotNumber;
    public final String description;
    public final String shotSize;
    public final String cameraAngle;
    public final String cameraMovement;
    public final String frameDescription;
    public final String imagePath;

    public Shot(String id, String sceneId, int shotNumber, String description, String shotSize,
                String cameraAngle, String cameraMovement, String frameDescription, String imagePath) {
        this.id = Objects.requireNonNull(id, "Shot ID");
        this.sceneId = Objects.requireNonNull(sceneId, "Scene ID");
        this.shotNumber = shotNumber;
        this.description = description;
        this.shotSize = shotSize;
        this.cameraAngle = cameraAngle;
        this.cameraMovement = cameraMovement;
        this.frameDescription = frameDescription;
        this.imagePath = imagePath;
    }

    @Override
    public void appendToReport(StringBuilder out) {
        out.append("Shot ").append(shotNumber).append(": ").append(description).append('\n');
        out.append("Shot size: ").append(shotSize).append('\n');
        out.append("Camera angle: ").append(cameraAngle).append('\n');
        out.append("Camera movement: ").append(cameraMovement).append('\n');
        if (frameDescription != null && !frameDescription.isBlank()) {
            out.append("Frame description: ").append(frameDescription).append('\n');
        }
        if (imagePath == null || imagePath.isBlank()) {
            out.append("Image: Pending\n\n");
        } else {
            out.append("Image: ../").append(imagePath).append("\n\n");
        }
    }
}
