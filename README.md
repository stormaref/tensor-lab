# Tensor Lab

Tensor is the AI and optimization lab at Amirkabir University of Technology. Its website presents the lab’s research, people, and publications. Lab administrators can maintain member profiles and import publications from DBLP.

## Start developing in VS Code

1. Open the **project root** in VS Code so the development tasks can find the Go module in `api/` and the Vue app in `webapp/`.
2. Have Go 1.26, a C compiler for the SQLite driver, and Node.js with npm available on your PATH. Node.js 24 matches the frontend Dockerfile.
3. Install the locked frontend dependencies once from the root with `npm ci --prefix webapp`. Go downloads its modules on the first run.
4. Open the Command Palette (`⇧⌘P` on macOS or `Ctrl+Shift+P` on Windows/Linux). Select **Tasks: Run Task**, then **Start Tensor dev stack**.

The task runs `go run .` in `api/` and `npm run dev` in `webapp/` in separate terminal panes. Open the URL Vite prints. By default the homepage is at [127.0.0.1:5173](http://127.0.0.1:5173/) and the admin panel is at [/admin](http://127.0.0.1:5173/admin). Vite forwards requests under `/api/` to Go at `127.0.0.1:8080`. The [API health endpoint](http://127.0.0.1:8080/healthz) returns HTTP 204 when SQLite responds.

For a Go change, restart **Run Tensor API** using **Tasks: Restart Running Task**. Vite watches frontend edits. To stop development, use **Tasks: Terminate Task** for each service.

Open `/admin` on the local Vite URL to enter the admin panel without typing a key. The dev server supplies the API key for loopback requests. If you override `TENSOR_ADMIN_TOKEN` or `TENSOR_DATA_DIR`, start Go and Vite with the same settings. Production and preview builds use the admin sign-in form.

### Run from a terminal

Run these commands in **two terminals**, each starting at the project root:

```sh
cd api
go run .
```

```sh
cd webapp
npm run dev
```

## Find the code

| Path | Purpose |
| --- | --- |
| `webapp/*.html`, `webapp/src/main.js` | Four page entry points and the Vue application bootstrap. |
| `webapp/src/App.vue`, `webapp/src/components/layout/` | Shared page shell, navigation, footer, brand, and page headings. |
| `webapp/src/views/`, `webapp/src/components/` | Views compose shared member profiles, publication entries, research cards, and admin panels. |
| `webapp/src/services/`, `utils/`, `features/` | HTTP client, DBLP XML parsing, and the interactive landscape. |
| `webapp/src/assets/`, `webapp/public/assets/` | Styles processed by Vite and images served at stable URLs. |
| `webapp/vite.config.mjs` | Vue single-file component compilation, multi-page builds, and the local API proxy. Compose uses Nginx routing. Cloudflare uses Workers Static Assets. |
| `api/main.go` | Starts the HTTP server and connects the Gin router, SQLite store, and DBLP client. |
| `api/internal/httpapi/` | Gin routes, request decoding, and HTTP responses. |
| `api/internal/middleware/` | API security headers, administrator authentication, and browser origin checks. |
| `api/internal/services/members.go`, `api/internal/services/publications.go` | Member operations, DBLP author lookup, and publication imports. |
| `api/internal/services/store.go`, `models.go`, `seed.json` | GORM models, SQLite connection, startup AutoMigrate, and bundled lab records. |
| `api/internal/httpapi/router_test.go`, `api/internal/services/store_test.go` | HTTP and persistence regression tests. |

## Manage members and papers

On first startup the API creates `.data/admin-token` and `.data/tensor.sqlite` under the project root. Paste the key into the admin sign-in form. To supply your own key, set `TENSOR_ADMIN_TOKEN` to a random value of at least 32 characters before starting the API. Keep credentials and database files out of version control.

- **People** lets you edit names, roles, research biographies, portraits, and social links. Current members appear on the homepage and in the directory. Former members appear in the directory. Removing a profile preserves its papers.
- **DBLP import** accepts a DBLP author URL, a PID such as `31/9367`, or an author XML export. If the XML endpoint requests browser verification, the API looks up the same PID through DBLP’s public SPARQL service. Preview the records, select the papers and category, then confirm. The API validates the selection and skips existing publications.
- **Imported papers** lets you assign several categories to a paper and manage the catalogue's categories. A paper appears in every selected section. Removing its last category moves it to Other publications.
- **Manual papers** manages the curated catalogue, including the original lab publications. Add a paper or edit its citation, category, research areas, methods, and summary. Removal requires confirmation.

## Test and debug

Run **Tasks: Run Test Task** in VS Code for the API suite, or run the following in `api/`:

```sh
go test ./...
go vet ./...
```

The tests exercise authentication, profile revisions, legacy data, and duplicate imports using temporary databases. The VS Code Go extension formats Go files on save. To use breakpoints, stop the running API task to free port 8080, then select **Debug Tensor API** in Run and Debug. Go debugging uses Delve.

Run `npm run build` in `webapp/` to compile the production pages into `dist/`. When changing the webapp, check the affected page through Vite and verify both mobile and desktop layouts. Run the shared catalogue contract against both production backends when changing the API. Commit `webapp/package-lock.json` with npm dependency changes and `api/go.sum` with Go dependency changes.

## Production containers

Each service has its own Dockerfile. Nginx serves the frontend and proxies the API over the private Compose network. From the project root:

```sh
mkdir -p -m 700 .data
TENSOR_UID="$(id -u)" TENSOR_GID="$(id -g)" docker compose up --build -d
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Compose binds this port to loopback and mounts `.data/` into the API so rebuilding containers preserves the directory and publications. Set `PORT` to choose another frontend port. Use `docker compose logs -f` to inspect startup and `docker compose down` to stop the stack.

Production Nginx limits requests to admin API routes by client IP (two per second, with bursts of ten). Both containers run as unprivileged users with read-only root filesystems. The web image uses precompiled Vue templates and a runtime-only build; the browser policy permits scripts from the same origin and blocks inline scripts, dynamic evaluation, and framing.

For a public deployment, terminate HTTPS at a trusted reverse proxy in front of the loopback frontend port. Keep the Go listener private. Set `TENSOR_PUBLIC_ORIGIN` for the API to the exact external HTTPS origin (for example `https://tensor.example.edu`) so admin writes validate the browser origin behind TLS termination. Set the admin token through the deployment secret store, and restart the API after rotating it.

## Cloudflare Workers and D1

The hosted site serves the same Vue build and same-origin API as Compose. Set the build-time `SITE_ORIGIN` when publishing on a different hostname so canonical links and social previews point to that deployment. For Compose, pass it with `docker compose build --build-arg SITE_ORIGIN=https://lab.example.edu webapp`. Workers Static Assets serves the four public and admin pages, and `webapp/worker/` handles API requests. D1 persists members, publication edits and imports across deployments. The Go and Worker backends use the same catalogue table names, document format and DBLP query.

Run `npm ci` in `webapp/` before using Wrangler. For a local Cloudflare preview, put a development-only `TENSOR_ADMIN_TOKEN` of at least 32 characters in `webapp/.dev.vars` and run `npm run cf:dev`. Wrangler applies migrations to local D1 and prints the preview URL.

For the configured production database, run `npx wrangler login` and `npm run cf:deploy` from `webapp/`. This builds the site and runs the release tests before applying pending D1 migrations and deploying the Worker. The production admin panel uses the Worker secret `TENSOR_ADMIN_TOKEN`. Set or rotate it with `npx wrangler secret put TENSOR_ADMIN_TOKEN`. A new account needs its own binding, which can be created with `npx wrangler d1 create tensor-lab --binding DB --update-config`.

### Automatic deployment from GitHub

Cloudflare Workers Builds watches `main` and reports its result on the GitHub commit. In **Settings → Builds**, use the repository root (`/`), leave **Build command** empty and set **Deploy command** to `npm ci --prefix webapp && npm run cf:deploy --prefix webapp`.

Run `npm run test:release` in `webapp/` to run the same checks locally. The suite builds Vue, tests the Worker against local D1, and runs the Go suite including the shared catalogue contract on SQLite. To smoke-test the containers on a Docker host, follow **Production containers** above and check `/admin` and `/api/site` through Nginx.

### Move the hosted catalogue to Compose

During cutover, pause admin edits and export the application tables from D1. Run from `webapp/` and choose a fresh private directory for the export:

```sh
umask 077
export_dir="$(mktemp -d)"
npx wrangler d1 export DB --remote --table members --table imported_papers --table paper_categories --output "$export_dir/catalogue.sql"
sqlite3 -bail "$export_dir/tensor.sqlite" < "$export_dir/catalogue.sql"
sqlite3 -bail "$export_dir/tensor.sqlite" 'PRAGMA user_version = 2; PRAGMA integrity_check;'
```

Version 2 tells Go that the initial publications have already been seeded, preserving deletions. On the new Compose host, place the verified database in a fresh `.data/` directory before the first startup, give the API user write access, and follow **Production containers** above. Set the production origin and admin key for the new host. The two deployments have independent storage after the cutover.
