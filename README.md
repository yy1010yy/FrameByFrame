# FrameByFrame

> **AI credentials are required.** We did not commit our API keys, so a fresh clone cannot run the full storyboard generation workflow until you configure your own credentials. The app can still start and open saved projects without them.

| Environment variable | Service | Model and use |
| --- | --- | --- |
| `ILMU_API_KEY` | ILMU’s Gemini-compatible API | `ilmu-mini-v3.3` generates shot breakdowns, scene visual context, and frame descriptions. |
| `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` | Cloudflare Workers AI | `@cf/black-forest-labs/flux-1-schnell` generates storyboard illustrations. |

Copy [`.env.example`](.env.example) to `.env` in the repository root and fill in your credentials, or set the variables in the backend’s process environment. The repository ignores `.env`. Set `ILMU_TEXT_MODEL` if you want to override the default text model.

FrameByFrame is an AI-assisted storyboarding app for filmmakers. Create a project, enter a scene, and review the suggested shots and camera directions. Edit the frame descriptions before generating illustrations, then export the storyboard as a text report with image references.

## Run locally

Install JDK 25, Maven, and Node.js 24 with npm. Start the Java backend from the repository root in PowerShell.

```powershell
cd backend
mvn compile dependency:copy-dependencies
java -cp 'target/classes;target/dependency/*' com.framebyframe.Main
```

On macOS or Linux, use `'target/classes:target/dependency/*'` for the Java classpath. The backend listens at `http://127.0.0.1:8080` and stores projects, images, and exports in `.framebyframe` in your home directory.

Open a second terminal at the repository root and start the React frontend.

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. The frontend forwards `/api` requests to the Java backend.

## Project documentation

- [User workflow](docs/USER_FLOW.md)
- [Technical design](docs/TECHNICAL_DESIGN.md)
- [Code notes](notes/README.md)
