# EnvironmentConfig.java

`EnvironmentConfig` resolves provider configuration without logging credential values.

- `value(name)` prefers a nonblank operating-system process environment variable and otherwise reads the setting from the repository-root `.env`. The process environment remains the deployment configuration source; `.env` is a local development fallback.
- `value(name, processEnvironment, workingDirectory)` is a package-private deterministic entry point used by the focused configuration check. It applies the same precedence to supplied test inputs.
- `loadLocalFile(workingDirectory)` reads UTF-8 key/value assignments from `.env` and returns an empty map when the file is absent or unreadable.
- `repositoryRoot(workingDirectory)` walks upward to the first `.git` marker so launches from the repository root, `backend`, or a nested build directory find the same local file. If no repository marker exists, it checks only the supplied working directory.
- `parseLine(rawLine, values)` accepts blank/comment lines, optional `export`, valid variable names, quoted values, and trailing comments after unquoted values. Later assignments replace earlier ones. It does not expand variables or process multiline values.
- The class never prints configuration content. The root `.env` is ignored by Git; `.env.example` remains a blank template.
