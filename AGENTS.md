# Repository Guidelines

## Project Structure & Module Organization

nodecast-tv is a Node.js/Express IPTV web app with a static frontend. Server code lives in `server/`: `index.js` wires middleware and routes, `routes/` contains API endpoints, `services/` contains parsing, sync, transcoding, and cache logic, and `db/` contains SQLite access. Frontend assets live in `public/`: `index.html` and `login.html`, page controllers in `public/js/pages/`, shared UI components in `public/js/components/`, API/auth helpers in `public/js/`, styles in `public/css/`, and images/screenshots in `public/img/`. Runtime state is stored under `data/`; transcoding output uses `transcode-cache/`.

## Build, Test, and Development Commands

- `npm install`: install runtime dependencies.
- `npm run dev`: start `server/index.js` with Node watch mode for local development.
- `npm start`: run the app without watch mode, suitable for production-like checks.
- `docker-compose up -d`: build and run the containerized app using the included compose file.

The app defaults to `http://localhost:3000`; set `PORT` to override it.

## Coding Style & Naming Conventions

Use CommonJS on the server (`require`, `module.exports`) and plain browser JavaScript on the frontend. Match the existing style: 4-space indentation, semicolons, single quotes for strings, and `async`/`await` for asynchronous flows. Use PascalCase for frontend classes and page/component files, such as `VideoPlayer.js` and `Settings.js`. Use camelCase for functions, variables, route handlers, and service filenames.

## Testing Guidelines

There is currently no configured automated test runner or coverage target. Before submitting changes, run `npm run dev` or `npm start` and manually verify affected routes or UI flows in the browser. For backend changes, exercise the relevant `/api/...` endpoints. For playback, transcoding, or source sync changes, verify with representative M3U/Xtream inputs and note any FFmpeg/ffprobe assumptions.

## Commit & Pull Request Guidelines

Recent history uses short Conventional Commit-style subjects, especially `fix:` and `chore:` (for example, `fix: copy stream url bug`). Keep commit subjects imperative and scoped to the behavioral change. Pull requests should include a concise description, manual verification steps, linked issues when applicable, and screenshots or screen recordings for visible UI changes. Mention any configuration, Docker, database, or migration impact.

## Security & Configuration Tips

Do not commit real IPTV credentials, JWT secrets, OIDC client secrets, generated database files, or transient transcode output. Configure secrets through `.env` or Docker environment variables. When changing proxy, remux, or transcoding behavior, preserve CORS handling and avoid logging stream URLs or credentials.
