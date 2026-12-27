# Case Research Club

Website for Case Research Club at Bangladesh University of Professionals: events, people, member-written case studies,
and a casebank with AI question answering and practice feedback.

Live: https://case-research-club.vercel.app. The content there is currently sample content.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local   # set BETTER_AUTH_SECRET to 32+ random characters, and ADMIN_EMAILS
npm run dev                  # http://localhost:3218
```

Without `DATABASE_URL`, the site uses an embedded Postgres in `.data` and fills it with sample content. Verification emails are
printed in the terminal. Without `GEMINI_API_KEY`, Ask shows matching material and Practice saves answers without feedback.

## Deploy

Set the variables in `.env.example` on the host, using a hosted Postgres database. On Vercel, `vercel-build` applies database
migrations. Then run `npm run bootstrap` once with `DATABASE_URL`, `ADMIN_EMAILS` and `SITE_URL` set, to add sample content and
create the admin accounts. Sign-up stays closed in production until email is configured.

## Find your way around

- `SITEMAP.md`: pages and who can see them
- `db/schema.ts`: data model. After a change, run `npm run db:generate`
- `lib/session.ts`: access checks. Every server action must call `requireAction`
- `lib/ai/config.ts`: AI model and monthly limits

## Credits and rights

Some components are adapted from [React Bits](https://github.com/DavidHDev/react-bits), under its own licence, and are credited in the
source. Metropolis and Montserrat are open fonts. The Case Research Club name, logo and brand belong to the club.
No open-source licence has been chosen for this repository yet.
