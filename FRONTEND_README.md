# Frontend archive

This archive contains two Angular applications:

- `clubwie-site` — the single community website for visitors and members (port 4200). Members log in here with email/password or Google, and get "My events", "My profile", registrations, likes, and comments behind the same fixed menu.
- `clubwie-admin` — the separate admin dashboard website (port 4202).

Both apps include source files, configuration, public assets, and the prebuilt `dist` output from the verification build.

## Local run

```powershell
cd clubwie-site
npm install
npx ng serve --port 4200
```

```powershell
cd clubwie-admin
npm install
npx ng serve --port 4202
```

- Community website: http://localhost:4200
- Admin dashboard: http://localhost:4202
- Backend: http://localhost:8080

## Google sign-in

Google sign-in needs a Google OAuth Web Client ID:

1. Set `clubwie-site/src/app/config.ts` → `GOOGLE_CLIENT_ID` to your Web Client ID.
2. Set `GOOGLE_CLIENT_ID` on the backend as well.
3. Add `http://localhost:4200` as an authorized JavaScript origin in Google Cloud Console.

Until configured, the Google buttons show a setup notice and email/password login stays available. Google sign-in grants member access only; admin access stays on the admin dashboard with email/password.

## Deployment

Each app is a separate site:

- Build command: `npm run build`
- Publish directory:
  - `clubwie-site/dist/clubwie-site/browser`
  - `clubwie-admin/dist/clubwie-admin/browser`

Before deployment, update `src/app/config.ts` in both apps with your deployed backend and frontend URLs, and add the deployed community origin to both `CORS_ORIGINS` and Google's authorized JavaScript origins.

## Design notes

- WIE logo and purple accents kept; pastel retro desktop-window theme with moving bubbles and thinner wavy stripes.
- Wording uses **Team** and contact email `wie-fsb@ieee.tn`.
- No emoji decorations; no separate member website; no `SUPER_ADMIN`.
