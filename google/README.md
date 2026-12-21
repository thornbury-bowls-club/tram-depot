# Depot match bookings in the club's Google Calendar

`depot-bookings-to-calendar.gs` is a small Google Apps Script. It runs under the club's
Google account every 15 minutes and copies club competition matches booked in the Tram Depot
into a Google Calendar. Moved matches move, cancelled bookings disappear, and once a match is
played the score is added to its title.

Members already see bookings in the Depot (Home and What's on) straight away. This script is
only for people who look at the Google Calendar itself.

## Set-up (about 10 minutes, on a computer)

1. **Get the calendar ID.** In Google Calendar, open the calendar's **⋮** menu → **Settings and sharing**
   → **Integrate calendar** → copy **Calendar ID** (it ends in `@group.calendar.google.com`).
2. **Get the Depot token.** In Supabase → SQL Editor → New query, run:
   ```sql
   select decrypted_secret from vault.decrypted_secrets where name = 'calendar_feed_token';
   ```
   Copy the long value. Treat it like a password: don't email it or paste it into chat.
3. **Create the script.** Signed in as the club Google account that owns the calendar, go to
   <https://script.google.com> → **New project**. Name it *Tram Depot bookings*.
   Delete what's there and paste the whole of `depot-bookings-to-calendar.gs`.
   Replace `PASTE_CALENDAR_ID_HERE` with the calendar ID (keep the quote marks). Click **Save**.
4. **Save the token.** **Project Settings** (cog, left) → **Script properties** → **Add script property**:
   name `DEPOT_TOKEN`, value: the token from step 2 → **Save script properties**.
5. **Turn it on.** Back in **Editor**, choose `setUpEvery15Minutes` in the function list at the top and
   click **Run**. Google asks for permission: **Review permissions** → choose the club account →
   (if shown) **Advanced** → **Go to Tram Depot bookings** → **Allow**. The script now runs every
   15 minutes; **Executions** (left) shows each run.

To stop it: **Triggers** (clock icon, left) → delete the trigger.
To switch calendars: change `CALENDAR_ID` and save. Events it made in the old calendar stay there;
delete them by hand if needed.
