# The Tram Depot

Thornbury Bowls Club Marketplace: a members-only site for buying, selling, giving away,
finding bowlers and sharing social events.

## What's in here

| Folder | What it is |
| --- | --- |
| `site/` | The Tram Depot website (depot.thornburybowls.com.au). `version.js` holds the version number and "What's new" notes. |
| `guest/` | The Guest Register website (guests.thornburybowls.com.au), a separate app sharing the same database. |
| `supabase/` | Database scripts, run by hand in the Supabase SQL Editor. `01_setup.sql` is safe to re-run. |
| `test/` | Automated browser tests that run the site against a pretend database (`db-mock.js`). |
| `email/` | The launch email and its images. |
| `poster/` | The Guest Register QR poster. |
| `.github/workflows/` | The twice-weekly keep-awake job. |
| `CHANGELOG.md` | What changed in each release, and how version numbers work. |

## How it fits together

| Part | Where | Notes |
| --- | --- | --- |
| Website | `site/` → Cloudflare Pages | Plain HTML, CSS and JavaScript. No build step. |
| Database, sign-in, photos | Supabase project `tram-depot` (Sydney) | Set up with the scripts in `supabase/` |
| Emails | Brevo (club account) | Sign-in codes via SMTP; alerts and reminders via the Brevo API |
| Keep-awake ping | `.github/workflows/keepalive.yml` | Twice a week, so the free Supabase plan never pauses |

All accounts belong to chairperson@thornburybowls.com.au.

## Putting the site online (Cloudflare Pages)

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Choose the GitHub account `thornbury-bowls-club` and the repository `tram-depot`.
3. Build settings:
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `site`
4. **Save and Deploy**. The site appears at `https://tram-depot.pages.dev` (or similar).
5. If the address differs, update `site_url` in Supabase so email links point to the right place:
   ```sql
   update public.app_settings set value = 'https://YOUR-ADDRESS.pages.dev' where key = 'site_url';
   ```
   and add the same address in Supabase → **Authentication → URL Configuration → Site URL**.

Every change merged into `main` goes live automatically within a minute or two.

## Changing things

- **Public settings** (Supabase address and public key, contact email): `site/config.js`
- **Screens and behaviour**: `site/app.js`; **talking to Supabase**: `site/db.js`; **look**: `site/styles.css`
- **Database rules**: `supabase/01_setup.sql` (safe to re-run in the Supabase SQL Editor)

## Testing locally

`test/index.html` runs the site against an in-memory stand-in database (`test/db-mock.js`),
with sample members alex@example.com, jo@example.com and mod@example.com (code `123456`).
Serve the repository folder (for example `python3 -m http.server`) and open `/test/index.html`.
`test/e2e.js` is a Playwright click-through of the main member and moderator journeys.

## Guest register (guest sign-in by QR code)

A separate small site for club guests, required by the Liquor Control Reform Act 1998 (Vic)
(Schedule 1 item (h)) and the club's rules. Version 2 (Dec 2026) follows the club's legal advice:
each sign-in records the guest's **name**, their **email or home address**, the **visit date**, and the
**host member's name and member number**, with the member's **tick** confirming the guest is with them.
An optional "keep me posted" tick signs the guest up for club news. The time of day is not stored.
Sign-ins older than 13 months are deleted each night, so records are always kept for at least 12 months.

| Part | Where | Notes |
| --- | --- | --- |
| Guest page | `guest/` → Cloudflare Pages project `thornbury-guests` → `https://guests.thornburybowls.com.au` | Phones scan the poster. The bar tablet uses **`/tablet`**: it remembers nothing and clears itself after each guest |
| Register page | `guest/register.html` | Moderators view, print, download or delete sign-ins, and upload the member list |
| Database | Same Supabase project: `guest_visits`, `club_members` | Set up or upgrade with `supabase/04_guest_register.sql` (safe to run again) |
| Poster | `poster/guest-signin-poster.pdf` | A4. Rebuild with `python3 poster/build_poster.py <address>` |
| Paper register | `poster/paper-guest-register.pdf` | A4 landscape, same columns, for guests without a phone or when the internet is down. Rebuild with `python3 poster/build_paper_register.py` |

Who can do what: anyone with the link can **add** a sign-in; nobody can read sign-ins or the member
list from the public page. Tram Depot **moderators** can read and delete sign-ins and replace the
member list on `register.html` (same emailed 6-digit code as the Depot).

**Member numbers.** Once a member list is uploaded, a sign-in is only accepted if the host member
number is on it and current. Until then, any number is accepted and bar staff check numbers by hand.
The register shows whether each number matched the list, and the name the list has for it.
To update the list: `register.html` → **Member list** → **Upload member list (CSV)** → check the preview →
**Replace the member list**. The CSV needs a member number column and a name column (or first and last
name). A status column (current, financial, active) or an expiry or paid-to date is used if present;
otherwise everyone in the file counts as current. Upload a fresh list whenever memberships change,
and at least after each renewal deadline.

### Setting it up

1. **Database.** Supabase → SQL Editor → New query → paste `supabase/04_guest_register.sql` → Run.
   Run it again after any re-run of `01_setup.sql`.
2. **Website.** Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** →
   `thornbury-bowls-club` / `tram-depot`. Project name **`thornbury-guests`**, production branch `main`,
   framework preset **None**, build command *(empty)*, build output directory **`guest`** → Save and Deploy.
3. **Club web address.** In Cloudflare → `thornbury-guests` → **Custom domains** → add
   `guests.thornburybowls.com.au`. Then in cPanel → **Zone Editor** → `thornburybowls.com.au` → add a
   **CNAME** record: name `guests`, value `thornbury-guests.pages.dev`. Wait for Cloudflare to show **Active**.
4. **Member list.** Upload it on `register.html` (see above).
5. **Test** on a phone: scan the poster and sign in as a guest of a real member number; then check the
   entry on `register.html` and delete it.
6. **Bar tablet.** Open `https://guests.thornburybowls.com.au/tablet`, add it to the home screen, and lock
   the tablet to that app (iPad: **Guided Access**; Android: **App pinning**).
7. **Print** the poster and the paper register.

### Settings

- **Club-news sign-ups straight into Brevo.** In Brevo create a contact list (e.g. "Guests – club news")
  and note its ID. Then run:
  `update public.app_settings set value = 'LIST_ID' where key = 'brevo_guest_list_id';`
  Guests who tick the box are added to that list as they sign in. Until then, use
  **Download news sign-ups** on the register page and import the CSV into Brevo.
- **Keeping records longer.** Sign-ins are deleted after 13 months. If police or an inspector ask you to keep
  them longer, stop the deletion straight away with
  `update public.app_settings set value = '' where key = 'guest_keep_months';`
  (set it back to `'13'` afterwards).
