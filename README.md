# IEEE WIE Bizerte — Community Platform

One shared Spring Boot backend and PostgreSQL database powering two websites:

| Folder | App | Local port |
| --- | --- | --- |
| `clubwie-backend/` | Spring Boot REST API (Java 17, Maven, Spring Security, JPA) | 8080 |
| `clubwie-site/` | Single community website for visitors and members | 4200 |
| `clubwie-admin/` | Separate admin dashboard | 4202 |

Members use the same community website: the fixed menu unlocks **My events**, **My profile**,
event registration, likes and comments after login. There is no separate member website and no
`SUPER_ADMIN` role — only `ADMIN`, with team roles (`PRESIDENT`, `VICE PRESIDENT`, `SECRETARY`,
`TREASURER`, `BOARD`, `MEMBER`) editable from the admin dashboard as they change each mandate year.

## Features

- Public home, events (with fees in TND), actualities, and Team contact page (`wie-fsb@ieee.tn`).
- Join us / member login with **email + password** or **Google account** (Google Identity Services).
- Event registration with deadline enforcement; members can only register/unregister themselves.
- Finished events automatically become actualities that members can like and comment on.
- Admin dashboard for events, actualities, comment moderation, member roles, and admin accounts.
- Retro pastel "Digi Cutie" theme: WIE logo, deep purple accents, moving bubbles, thin wavy stripes,
  and no emoji decorations.

## Quick start (local)

Requirements: Java 17+, Node.js 20+, PostgreSQL.

### 1. Backend

```powershell
cd clubwie-backend
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:DB_URL = "jdbc:postgresql://localhost:5432/clubwie"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "your-password"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "a-strong-password"
$env:CORS_ORIGINS = "http://localhost:4200,http://localhost:4202"
$env:GOOGLE_CLIENT_ID = "your-web-client-id.apps.googleusercontent.com"   # optional
.\mvnw.cmd spring-boot:run
```

The initial admin account is seeded only when the admin table is empty and both
`ADMIN_EMAIL` and `ADMIN_PASSWORD` are set.

### 2. Community website

```powershell
cd clubwie-site
npm install
npx ng serve --port 4200
```

### 3. Admin dashboard

```powershell
cd clubwie-admin
npm install
npx ng serve --port 4202
```

## Verification

```powershell
# Backend (in-memory H2 test profile; no PostgreSQL needed)
cd clubwie-backend
.\mvnw.cmd test                 # 12 tests, all passing
.\mvnw.cmd -DskipTests package  # builds target/ClubWie-0.0.1-SNAPSHOT.jar

# Frontends
cd ../clubwie-site && npm install && npm run build
cd ../clubwie-admin && npm install && npm run build
```

## Google sign-in setup

1. In Google Cloud Console, create an **OAuth 2.0 Client ID** of type **Web application**.
2. Add `http://localhost:4200` as an authorized JavaScript origin
   (plus the deployed community origin later).
3. Set `GOOGLE_CLIENT_ID` on the backend and in `clubwie-site/src/app/config.ts`.
4. Restart the backend and reload the community site.

Until configured, the Google buttons show a setup notice and email/password login works normally.
Google sign-in verifies the ID token on the server and grants `ROLE_MEMBER` only; admin access
remains email/password on port 4202.

## Deployment on Render

Render has no native Java runtime, so the backend includes `clubwie-backend/Dockerfile`
(multi-stage Maven + Java 17 build). Create a Render Postgres database, a Docker Web Service
with Root Directory `clubwie-backend`, and two Static Sites with Root Directory `clubwie-site`
and `clubwie-admin` (publish `dist/clubwie-site/browser` and `dist/clubwie-admin/browser`,
plus a `/*` → `/index.html` rewrite for Angular routing).

- `server.port=${PORT:8080}` makes the backend bind to Render's `PORT` automatically.
- Set `DB_URL`, `DB_USER`, `DB_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGINS`, and
  optionally `GOOGLE_CLIENT_ID` in the backend environment; never commit real credentials.
- Update `src/app/config.ts` in both Angular apps with the deployed backend and community URLs,
  then push so Render rebuilds both static sites.
- More details: `FRONTEND_README.md` and `clubwie-backend/BACKEND_README.md`.
