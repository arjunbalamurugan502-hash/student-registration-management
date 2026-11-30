# Student Registration and Management System

Responsive React app with a public registration form and an administrator-only
student directory. Student records include personal information and are never
returned to visitors who are not signed in as the administrator.

## Run locally

Requirements: Node.js 22.13.0 or newer and npm.

```sh
npm install
Copy-Item .env.example .env
```

Set a private `ADMIN_PASSWORD` (at least 16 characters) and a random
`SESSION_SECRET` (at least 32 characters) in `.env`, then run:

```sh
npm run dev
```

Open the Vite URL printed in the terminal. The local API stores records in
`server/data/students.sqlite`. Never commit `.env` or the database file.

## Deploy publicly for free with Cloudflare Pages and D1

Create a Cloudflare account, then authenticate Wrangler in a terminal:

```sh
npx wrangler login
npm run pages:create
npm run d1:create
```

Copy the `database_id` printed by `d1:create` into `wrangler.jsonc`. Apply the
schema and create the database binding:

```sh
npm run migrate:d1:remote
```

In the Cloudflare dashboard, open the Pages project and set these **encrypted
secrets** under Settings → Variables and Secrets:

- `ADMIN_PASSWORD`: a private password with at least 16 characters
- `SESSION_SECRET`: a random secret with at least 32 characters

Do not put either value in source code, GitHub, or this chat. Deploy the site:

```sh
npm run deploy:pages
```

The public `pages.dev` address works on phones and desktops. Public visitors
can submit registrations. Only an administrator with the password can view,
search, edit, or delete student records. Cloudflare's free plan has usage
limits; review the provider's current limits before collecting real data.

For local Cloudflare testing, copy `.dev.vars.example` to `.dev.vars`, set
private values, then run:

```sh
npm run migrate:d1:local
npm run pages:dev
```

## API

- `GET /api/health` — public server check
- `GET /api/auth/session` — check administrator sign-in
- `POST /api/auth/login` and `POST /api/auth/logout`
- `POST /api/students` — public registration
- `GET /api/students` and `GET /api/students/:id` — administrator only
- `PUT /api/students/:id` and `DELETE /api/students/:id` — administrator only

## Tests and build

```sh
npm test
npm run build
```
