package com.framebyframe.storyboard;

import java.util.Objects;

public final class FilmProject extends ReportEntry {
    public final String id;
    public final String title;
    public final String genre;
    public final String synopsis;

    public FilmProject(String id, String title, String genre, String synopsis) {
        this.id = Objects.requireNonNull(id, "Project ID");
        this.title = title;
        this.genre = genre;
        this.synopsis = synopsis;
    }

    @Override
    public void appendToReport(StringBuilder out) {
        out.append("Project: ").append(title).append('\n');
        out.append("Genre: ").append(genre).append('\n');
        out.append("Synopsis: ").append(synopsis).append("\n\n");
    }
}
