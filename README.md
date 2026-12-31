# Brand Set Go website

The public website, form inbox, visitor analytics and admin panel in one Node.js app. It has no npm dependencies. Data lives in one SQLite file.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22.13 or newer.

```bash
npm start
```

Open http://localhost:3000. The admin panel is at http://localhost:3000/admin. On first start the terminal prints the admin email and a temporary password. Change it in **Settings**.

Run the tests with `npm test`.

## Put it online

Use a host that runs Node or Docker **and keeps a persistent disk**, such as Railway, Render (paid plan with a disk) or a VPS. Vercel, Netlify and GitHub Pages will not work, because they would lose the database.

1. Deploy this repository. A `Dockerfile` is included.
2. Attach a persistent disk or volume at `/data`. It must be writable by user ID 1000 (`node`).
3. Set these variables (see `.env.example`; the app reads them from the host, not from a file):

| Variable | Value |
|---|---|
| `SITE_URL` | `https://www.brandsetgo.in` |
| `NODE_ENV` | `production` |
| `DATA_DIR` | `/data` |
| `ADMIN_EMAIL` | your login email |
| `ADMIN_PASSWORD` | at least 10 characters, used only for the first start |
| `TRUST_PROXY` | `1` behind the host's proxy, `0` if the app faces the internet directly |

4. Point both `www.brandsetgo.in` and `brandsetgo.in` at the host. The app redirects one to the other.
5. In Google Search Console and Bing Webmaster Tools, verify the site (**Settings > Site verification**) and submit `https://www.brandsetgo.in/sitemap.xml`.

**Back up `/data` regularly.** It holds every form response and uploaded picture.

Forgot the password? Run this on the server:

```bash
npm run reset-password -- you@example.com
```

## Where things are

| To change | Go to |
|---|---|
| Testimonials, guides, projects, contact details, starting prices | Admin panel |
| Service descriptions, FAQ, client logos, form fields | `src/content.js` |
| Page layouts | `src/pages.js`, `src/layout.js` |
| Colours and styling | `public/css/site.css` |
| Analytics rules | `src/analytics.js` |

`assets/` holds the original logo files. The website uses the compressed copies in `public/img/`.

## How counting works

- A visitor is counted once per day through an anonymous code that changes daily. No tracking cookies are set and IP addresses are not stored.
- Known bots and logged-in admins are not counted. Ad blockers may hide a few visits.
- Visits and clicks are deleted after 400 days. Form responses stay until you delete them.
