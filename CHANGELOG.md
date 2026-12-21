# Changelog

Changes to The Tram Depot, newest first. Version numbers also show at the bottom of every page,
and on the site's "What's new" page (`site/version.js`).

## How versions work
- **Numbers are major.minor.fix.** A new set of features goes up a minor number (1.1 → 1.2).
  A small fix with no new features adds a fix number (1.2 → 1.2.1). A major number (2.0) is only
  for a big redesign, or a change members must act on.
- **Each app has its own numbers and tags.** This repository holds two apps. Depot releases are
  tagged `depot-v1.1`, `depot-v1.2` …; Guest Register releases `guest-v1.0` ….
- **The database has its own version.** `supabase/01_setup.sql` records `db_version`, which only
  changes when the database script changes. `site/version.js` states the database version each
  website version needs, and moderators see a warning if they don't match. Each release below says
  whether the database script must be re-run.

## 2.0 · in progress (preview only)
- **What's on**: the club calendar in the Depot. Events from the members' Google calendar by day,
  with Bowls / Social / Club / Comp filters, event details with a map link, and "Add to my calendar".
  Repeating events, moved or deleted repeats, all-day and multi-day events, and daylight saving are handled.
- The database reads the calendar's secret iCal address every 30 minutes (`club_events`). Event type
  comes from a tag in the description (`#bowls`, `#social`, `#club`, `#comp`; `#hide` keeps an event off).
  Moderators see the connection status and an **Update now** button.
- **Comps**: club knockout competitions (singles, pairs, triples, fours). Draw as a bracket, progress,
  play-by dates per round, results. "Your matches" at the top for each member.
  - A player enters their own match result once (final); a convenor can correct it (logged, players emailed)
    or award a walkover. Winners move on automatically; the final shows the winner and runner-up.
  - Convenors set up a competition from a list of names (random draw or in order, byes spread) or a
    ready-made draw pasted from a spreadsheet (`round,match,player_a,player_b,handicap_a,handicap_b`).
    Names are matched to members (full name, short name, nickname, near-misses) before anything is saved.
  - Handicaps page: inline edit or paste `name,handicap`. Draws keep the handicaps they started with.
  - Emails: when a match is drawn, 7 days and 2 days before its play-by date (daily job), and on corrections.
    Each competition can have emails switched off (for practice or test competitions).
  - New **convenor** role, set by moderators on the Members page. Moderators can do everything a convenor can.
- **Home**: "This week at the club": your next match (book it, play-by countdown), What's on this week,
  Come and watch (booked matches), Markers needed, New in the marketplace.
- **Match bookings**: a player or convenor books the agreed date, time and rink (not after the play-by date
  unless a convenor); everyone in the match is emailed about bookings, changes and cancellations.
  Booked matches appear on Home and What's on, with "Add to my calendar".
- **Markers**: tick "We need a marker" when booking (or request later). Any other member taps "I can mark";
  the marker can withdraw; convenors can assign or remove one. Emails to the players and marker, and a
  reminder to the marker the day before.
- **Google Calendar (optional)**: `google/depot-bookings-to-calendar.gs`, a Google Apps Script that copies
  bookings into the club's Google Calendar every 15 minutes (set-up in `google/README.md`). It reads
  `comp_bookings_feed` with a private token; the Depot's own calendar sync skips those events (`#depot`).
- The logo now reads "Thornbury Bowls Club" (no longer "Marketplace"); the Depot is the members' hub.
- Phones: bottom navigation bar (Home, What's on, Comps, Market, Me); My listings moved to the Me page.
- **Database:** re-run `supabase/01_setup.sql` (database version 2.0), then save the calendar's secret
  address with `supabase/03_secrets.sql`.

## 1.2 · 12 December 2026
- Photos are shown whole everywhere (browse cards, listing page, My listings, posting), on a
  blurred copy of the photo that fills the frame, so nothing is cut off. (#22)
- Tap the listing photo for a full-screen view: swipe or arrows between photos, Esc or tap to close. (#22)
- Moderation page: **Download a copy** of members, listings, and questions and answers as CSV files
  that open in Excel and Google Sheets. (#28)
- README: "What's in here" guide to the repository.
- **Database:** no change (database version stays 1.1). No need to re-run the script.
- Tag: `depot-v1.2`.

## 1.1 · 4 December 2026
- Signing out asks first. On phones, Sign out is on the My profile page.
- New My profile page with an optional nickname, shown on posts as "Monty (Paul M.)".
  Name and nickname changes update the member's existing listings and questions.
- Askers can edit a question until it's answered and delete it any time; sellers can edit or
  remove answers. Edits show "(edited)" and don't send new alert emails.
- Moderators see and can clear nicknames, and can delete any question.
- Version number at the bottom of every page, with a "What's new" page.
- Database script records its version (`db_version` = 1.1); moderators are warned if the
  website and database don't match.
- **Database:** re-run `supabase/01_setup.sql` before releasing (database version 1.1).
- Tag: `depot-v1.1`.

## 1.0 · 29 November 2026
- Launch at depot.thornburybowls.com.au: Marketplace, Bowlers wanted and Social; photos;
  public questions and answers with email alerts; My listings; moderation and member management;
  expiry reminders and clean-up; report alerts to moderators.
- Tag: `depot-v1.0` (the "Merge pull request #3" commit).
