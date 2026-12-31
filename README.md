# Brand Set Go website

The public website, form inbox, visitor analytics and admin panel in one Node.js app. It has no npm dependencies. Data lives in one SQLite file.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22.13 or newer.

```bash
npm start
```

Open http://localhost:3000. The admin panel is at http://localhost:3000/admin. On first start the terminal prints the admin email and a temporary password. Change it in **Settings**.

Run the tests with `npm test`.

## Put it online with Railway

You need a paid Railway plan (Hobby is enough) because the site needs permanent storage.

1. **Create the project.** In Railway choose **New Project**, then deploy from the GitHub repository. In the service settings, set the branch to `claude/eager-archimedes-hi2hdi`. Railway finds the `Dockerfile` by itself. The first deploy stops with "No Railway volume found". That is expected.
2. **Add storage.** Attach a volume to the service with mount path `/data`.
3. **Add variables.** Open **Variables**, then the raw editor, and paste this with your own email and password:

   ```
   SITE_URL=https://www.brandsetgo.in
   ADMIN_EMAIL=you@example.com
   ADMIN_PASSWORD=choose-a-long-password
   RAILWAY_RUN_UID=0
   ```

   `RAILWAY_RUN_UID=0` lets the app claim the volume. The app then drops root access straight away.
4. **Set the health check** path to `/healthz` in the deploy settings. Keep the service at one replica.
5. **Deploy,** then generate a Railway domain under **Networking**. Open it and test every form and `/admin`.
6. **Move the domain.** Add `www.brandsetgo.in` and `brandsetgo.in` as custom domains. Railway shows the DNS records to create, a CNAME and a TXT for each. Leave email (MX) records alone. The bare domain needs a DNS provider that supports CNAME flattening or ALIAS records, such as Cloudflare. Remove the domain from Netlify only when Railway shows both as verified.
7. **Tell search engines.** Verify the site in Google Search Console and Bing Webmaster Tools (**Admin > Settings > Site verification**) and submit `https://www.brandsetgo.in/sitemap.xml`.

After the first login, delete `ADMIN_PASSWORD` from the variables. It is only read when no admin exists.

## Other hosts

Any host that runs Docker with a persistent disk works. Mount the disk at `/data`, set `SITE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and see `.env.example` for the rest. Vercel, Netlify and GitHub Pages will not work, because they would lose the database.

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
