package com.framebyframe.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

/** Resolves provider settings from the process environment and local development .env file. */
public final class EnvironmentConfig {
    private static final Pattern VARIABLE_NAME = Pattern.compile("[A-Za-z_][A-Za-z0-9_]*");

    private EnvironmentConfig() {
    }

    /** Returns a non-blank process environment value first, then the repository-root .env value. */
    public static String value(String name) {
        String processValue = System.getenv(name);
        if (processValue != null && !processValue.isBlank()) {
            return processValue;
        }
        return loadLocalFile(Path.of(System.getProperty("user.dir"))).get(name);
    }

    static String value(String name, Map<String, String> processEnvironment, Path workingDirectory) {
        String processValue = processEnvironment.get(name);
        if (processValue != null && !processValue.isBlank()) {
            return processValue;
        }
        return loadLocalFile(workingDirectory).get(name);
    }

    private static Map<String, String> loadLocalFile(Path workingDirectory) {
        Path root = repositoryRoot(workingDirectory);
        Path envFile = root.resolve(".env");
        if (!Files.isRegularFile(envFile)) {
            return Map.of();
        }

        Map<String, String> values = new HashMap<>();
        try {
            for (String rawLine : Files.readAllLines(envFile, StandardCharsets.UTF_8)) {
                parseLine(rawLine, values);
            }
        } catch (IOException | SecurityException unavailable) {
            return Map.of();
        }
        return values;
    }

    private static Path repositoryRoot(Path workingDirectory) {
        Path start = workingDirectory.toAbsolutePath().normalize();
        for (Path current = start; current != null; current = current.getParent()) {
            if (Files.exists(current.resolve(".git"))) {
                return current;
            }
        }
        return start;
    }

    private static void parseLine(String rawLine, Map<String, String> values) {
        String line = rawLine.strip();
        if (line.startsWith("\uFEFF")) {
            line = line.substring(1).stripLeading();
        }
        if (line.isEmpty() || line.startsWith("#")) {
            return;
        }
        if (line.startsWith("export ")) {
            line = line.substring("export ".length()).stripLeading();
        }

        int separator = line.indexOf('=');
        if (separator <= 0) {
            return;
        }
        String name = line.substring(0, separator).strip();
        if (!VARIABLE_NAME.matcher(name).matches()) {
            return;
        }

        String value = line.substring(separator + 1).strip();
        if (value.length() >= 2 && isMatchingQuote(value.charAt(0), value.charAt(value.length() - 1))) {
            value = value.substring(1, value.length() - 1);
        } else {
            int comment = value.indexOf(" #");
            if (comment >= 0) {
                value = value.substring(0, comment).stripTrailing();
            }
        }
        values.put(name, value);
    }

    private static boolean isMatchingQuote(char first, char last) {
        return (first == '\'' && last == '\'') || (first == '"' && last == '"');
    }
}
