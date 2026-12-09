package com.framebyframe.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/** Focused local check for .env lookup and process-environment precedence. */
public final class EnvironmentConfigCheck {
    private EnvironmentConfigCheck() {
    }

    public static void main(String[] args) throws IOException {
        Path temporaryRoot = Files.createTempDirectory(Path.of(args[0]), "dotenv-check-");
        Path gitMarker = Files.createDirectory(temporaryRoot.resolve(".git"));
        Path backendTarget = Files.createDirectories(temporaryRoot.resolve("backend").resolve("target"));
        Path envFile = temporaryRoot.resolve(".env");
        try {
            Files.writeString(envFile, """
                    # provider settings stay local
                    ILMU_API_KEY=from-file
                    CLOUDFLARE_ACCOUNT_ID='account-id'
                    export CLOUDFLARE_API_TOKEN="token-from-file"
                    ILMU_TEXT_MODEL=custom-model # optional comment
                    malformed line
                    """);

            check("from-process".equals(EnvironmentConfig.value("ILMU_API_KEY",
                    Map.of("ILMU_API_KEY", "from-process"), backendTarget)), "process environment takes precedence");
            check("account-id".equals(EnvironmentConfig.value("CLOUDFLARE_ACCOUNT_ID", Map.of(), backendTarget)),
                    "quoted root .env value is loaded from a nested working directory");
            check("token-from-file".equals(EnvironmentConfig.value("CLOUDFLARE_API_TOKEN",
                    Map.of("CLOUDFLARE_API_TOKEN", ""), backendTarget)), "blank process value falls back to .env");
            check("custom-model".equals(EnvironmentConfig.value("ILMU_TEXT_MODEL", Map.of(), backendTarget)),
                    "unquoted value ignores an inline comment");
            check(EnvironmentConfig.value("MISSING_SETTING", Map.of(), backendTarget) == null,
                    "missing setting stays absent");
            System.out.println("PASS: process environment precedence and root .env fallback.");
        } finally {
            Files.deleteIfExists(envFile);
            Files.deleteIfExists(backendTarget);
            Files.deleteIfExists(backendTarget.getParent());
            Files.deleteIfExists(gitMarker);
            Files.deleteIfExists(temporaryRoot);
        }
    }

    private static void check(boolean condition, String description) {
        if (!condition) {
            throw new AssertionError(description);
        }
    }
}
