# Backend

Spring Boot 4.1 / Java 17 REST API for the IEEE WIE Bizerte community.

## Tests

`.\mvnw.cmd test` runs a self-contained test suite using an in-memory H2 database
(`src/test/resources/application-test.properties`, PostgreSQL compatibility mode).
No local PostgreSQL instance is required to run the tests, and no database is reset or dropped.

Verified result: `BUILD SUCCESS` — `Tests run: 12, Failures: 0, Errors: 0, Skipped: 0`
(context load, Google ID token verification, public endpoints, join/login, RBAC,
event fees and registration rules, actuality comments/likes, closed-event archival).

`.\mvnw.cmd -DskipTests package` produces `target/ClubWie-0.0.1-SNAPSHOT.jar`.

## Run locally

Requirements: Java 17+ and PostgreSQL.

If `java -version` does not show Java 17+, set `JAVA_HOME` to a Java 17+ installation before running Maven or the JAR.

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/clubwie"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "your-password"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "a-strong-password"
$env:CORS_ORIGINS = "http://localhost:4200,http://localhost:4202"
$env:GOOGLE_CLIENT_ID = "your-web-client-id.apps.googleusercontent.com"

java -jar .\target\ClubWie-0.0.1-SNAPSHOT.jar
```

The seeded admin is created only when the admin table is empty AND both `ADMIN_EMAIL`
and `ADMIN_PASSWORD` are set. There are no default admin credentials in source control.

## Backend changes in this delivery

- Only one admin level exists: `ADMIN`. No `SUPER_ADMIN` was introduced.
- Added actualities API: `GET/POST/PUT/DELETE /api/actualities`.
- Added member-self endpoints: `GET /member/me`, `GET /member/me/events`, `PUT /member/me`.
- Security rules distinguish admin, member, and public endpoints.
- Members can only unregister themselves from events; admins can unregister any member.
- CORS defaults to the two local frontend origins: `http://localhost:4200` and `http://localhost:4202`.

## Changes in this update

- Events have a `fee` (TND, 0 or empty = free).
- Closed events become actualities: every minute a scheduled job copies each event whose date has passed
  into an actuality (category "Event") and flags the event as archived, so deleting the actuality never brings it back.
- Likes and comments on actualities: `POST /api/actualities/{id}/like` (toggle), `GET/POST /api/actualities/{id}/comments`,
  `DELETE /api/actualities/{id}/comments/{commentId}` (author or admin). Reading is public, writing needs a member or admin login.
- Event registration now requires a login; members can only register themselves.
- New tables are created by `ddl-auto=update`: `actuality_comment`, `actuality_like`, plus new columns on `event` and `actuality`.

## Google sign-in for members

- Normal email/password Basic login still works: `GET /member/me` with `Authorization: Basic ...` and `POST /member/login`.
- New endpoint: `POST /member/google` with `{ "idToken": "<Google ID token>" }`.
  - Verifies the ID token with Google's tokeninfo endpoint and checks `aud` against `GOOGLE_CLIENT_ID`, `iss`, `email_verified`, and `exp`.
  - Returns the existing member for a verified email, or creates a new `MEMBER` profile with a random unusable password.
  - Returns HTTP 503 with a clear error if `GOOGLE_CLIENT_ID` is not configured.
- Member endpoints also accept `Authorization: Bearer <Google ID token>` (verified by `GoogleAuthFilter`).
- Google authentication always grants `ROLE_MEMBER` only; it never grants admin access.
- Google ID tokens expire after about one hour; the user signs in with Google again when expired.
- Configure `GOOGLE_CLIENT_ID` in the backend environment and in `clubwie-site/src/app/config.ts`, and register `http://localhost:4200` as an authorized JavaScript origin in Google Cloud Console.
