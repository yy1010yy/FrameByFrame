# EnvironmentConfigCheck.java

This standalone check takes one argument, an existing temporary parent directory, and verifies local environment-file lookup without using real credentials or external providers.

- `main(args)` creates an isolated temporary repository marker and `.env`, then checks process-variable precedence, root-file discovery from a nested backend working directory, quoted values, optional `export`, inline comments and missing settings. It deletes only the files and empty directories it created.
- `check(condition, description)` fails the check with an `AssertionError` if a configuration expectation is not met.
- The fixture values are dummy strings written under the system temporary directory; they are never printed or copied into the repository.
