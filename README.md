# bali-street-info

A map of road closures in Sanur, Bali. People can report a closed road, see current closures on a map, and confirm whether a reported road is still closed or has reopened.

The project has two parts:

| Part | Folder | Stack |
| --- | --- | --- |
| Web app | `web/` | React 19, TypeScript, Vite, Tailwind CSS, Leaflet |
| Backend | `supabase/` | Supabase (PostgreSQL 17 + PostGIS), SQL migrations, pgTAP tests |

The web app talks to the database only through Supabase RPC functions (`supabase.rpc(...)`), which are defined in `supabase/migrations/`.

---

## 1. Prerequisites

Install these before you start:

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | 20.19+ or 22.12+ | Required by Vite. npm comes with it. |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | any recent | Must be **running**: the local Supabase stack runs in Docker. |
| [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) | 3.8+ (project-local) | Installed by `npm install`; a separate global install is not required. |

Check that everything is installed:

```bash
node -v
npm -v
docker info
```

---

## 2. Install

Run every command below from the **repository root** (the folder that contains this README) unless a step says otherwise.

### 2.1 Clone the repository

```bash
git clone git@github.com:mogin-net/bali-street-info.git
cd bali-street-info
```

### 2.2 Install the npm dependencies

The root `package.json` is an npm workspace, so one install covers the `web` package too:

```bash
npm install
npm exec -- supabase --version
```

### 2.3 Start the local Supabase stack

Make sure Docker Desktop is running, then:

```bash
npm exec -- supabase start
```

The first run downloads the Docker images, so it can take several minutes. It also applies every migration in `supabase/migrations/` and loads the seed data in `supabase/seed/` (the Bali street network from OpenStreetMap). You do not need to import any street data yourself.

When it finishes, the CLI prints the local URLs and keys. You can show them again at any time with:

```bash
npm exec -- supabase status
```

The local services use these ports:

| Service | URL |
| --- | --- |
| API | http://127.0.0.1:54321 |
| Database | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |
| Studio (database UI) | http://127.0.0.1:54323 |

### 2.4 Create the web app's environment file

Copy the example file:

```bash
# macOS / Linux / Git Bash
cp web/.env.example web/.env.local
```

```powershell
# Windows PowerShell
Copy-Item web/.env.example web/.env.local
```

Then open `web/.env.local` and set the values from `npm exec -- supabase status`:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<the "Publishable" key (older CLI versions call it "anon key")>
```

Use the publishable/anon key only. Never put the secret or `service_role` key in the web app: every `VITE_` variable is bundled into the browser code.

`.env.local` is ignored by git, so your keys stay on your machine.

---

## 3. Run the app

With Supabase running (step 2.3), start the Vite dev server:

```bash
npm run dev -w web
```

Open **http://127.0.0.1:5173** in your browser.

| Page | URL |
| --- | --- |
| Home (map of closures) | `/` |
| Report details (opens over the map) | `/detail/:reportId` |
| Report a closed road | `/report` |

The dev server uses a fixed port (`strictPort`). If port 5173 is already in use, stop the other process first.

### Stop everything

Stop the dev server with `Ctrl+C`, then stop Supabase:

```bash
npm exec -- supabase stop
```

Your local data is kept. The next `npm exec -- supabase start` is much faster.

---

## 4. Run the tests

### Web app tests (Vitest)

These are unit tests for the services, i18n and components. They mock Supabase, so they do **not** need the database to be running.

```bash
npm test -w web              # run once
npm run test:watch -w web    # re-run on every file change
```

### Database tests (pgTAP)

These run the SQL tests in `supabase/tests/` against the local database. Supabase must be running.

```bash
npm exec -- supabase test db
```

Every test runs inside a transaction that is rolled back, so the tests do not change your local data.

---

## 5. Other useful commands

### Web app

All web commands run from the repository root with `-w web`:

```bash
npm run build -w web         # type-check and build for production into web/dist
npm run preview -w web       # serve the production build locally
npm run lint -w web          # run ESLint
npm run typecheck -w web     # run the TypeScript compiler only
npm install <package> -w web # add a dependency to the web app
```

### Database

```bash
npm exec -- supabase status               # show local URLs and keys
npm exec -- supabase migration new <name> # create a migration in supabase/migrations/
npm exec -- supabase migration up         # apply migrations that have not run yet
npm exec -- supabase db reset             # rebuild the database and reload the seed
npm exec -- supabase stop                 # stop the local Supabase containers
```

After `npm exec -- supabase db reset` the anonymous users are deleted too. The web app notices its old session is no longer valid and signs in again on its own, so you only need to refresh the page.

---

## 6. Project structure

```text
bali-street-info/
├── package.json                 # npm workspace root
├── supabase/
│   ├── config.toml              # local Supabase configuration (ports, seed path, ...)
│   ├── migrations/              # database schema and RPC functions, applied in order
│   ├── seed/                    # Bali street data from OpenStreetMap (ODbL)
│   └── tests/                   # pgTAP database tests (npm exec -- supabase test db)
└── web/
    ├── .env.example             # template for web/.env.local
    ├── vite.config.ts           # Vite and Vitest configuration
    └── src/
        ├── App.tsx              # routes
        ├── lib/supabase.ts      # Supabase client
        ├── services/            # all calls to the database (RPC functions)
        ├── i18n/                # Indonesian (default) and English translations
        ├── pages/
        │   ├── home/            # map with the current closures
        │   ├── detailInfo/      # report details and the "still closed / reopened" vote
        │   ├── report/          # loads data for the report page
        │   └── about/           # "About this page" popup
        ├── components/
        │   ├── report/          # report page layout
        │   │   ├── reportLayout.tsx       # main layout: combines head, reportList and reportPopUp
        │   │   ├── head.tsx               # header: back button and page description
        │   │   ├── reportList.tsx         # report form: road location, category, ...
        │   │   ├── mapPreview.tsx         # preview of the selected location
        │   │   └── partials/reportPopUp.tsx # popup for picking the closure's start and end on the map
        │   └── ui/              # shared UI components (shadcn/ui)
        └── test/                # shared test setup
```

---

## 7. Troubleshooting

| Problem | Fix |
| --- | --- |
| `npm exec -- supabase start` cannot pull `postgrest:v17.1` | Run `npm install` again; the project requires CLI 3.8+, which uses the published `v17.1-middleware` image. Avoid an older global `supabase` command by using `npm exec`. |
| `npm exec -- supabase start` fails with a Docker error | Start Docker Desktop and wait until it says it is running, then try again. |
| `npm exec -- supabase start` says a port is already allocated | Another Supabase project is using the same ports. Stop it with `npm exec -- supabase stop --project-id <other-project>` or change the ports in `supabase/config.toml`. |
| The map loads but shows no data, or the browser console shows `Invalid API key` | Check `web/.env.local`: the URL and key must match `npm exec -- supabase status`. Restart `npm run dev -w web` after you change it. |
| `Port 5173 is already in use` | Stop the other process that uses port 5173. |
| You changed a migration but the database did not change | Run `npm exec -- supabase db reset` to rebuild the local database from all migrations. |
