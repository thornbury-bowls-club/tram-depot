/* The Tram Depot · version and release notes.
   Numbers are major.minor.fix (see CHANGELOG.md, "How versions work"). For each release:
   bump `version` and `date`, add a `notes` entry, and set `db` to the database script version
   this site needs. `db` only changes when supabase/01_setup.sql changes. Tag as depot-vX.Y(.Z). */
window.DEPOT_VERSION = {
  version: '2.0',
  date: '2026-12-21',
  db: '2.0',
  notes: [
    { version: '2.0', date: '2026-12-21', items: [
      'The Tram Depot is now the club\'s members\' hub, not just a marketplace. A new Home page shows what\'s on this week, your next match, matches to come and watch, markers needed and new listings.',
      'New What\'s on page: club events from the club calendar, by day, with filters for Bowls, Social, Club and Comp. Tap an event for details and to add it to your own calendar.',
      'New Comps page: club competition draws, progress, play-by dates and results. Your own matches are at the top; enter the result once it\'s played.',
      'Book the time and rink you\'ve agreed for a competition match. Everyone in the match is emailed, and it shows on Home and What\'s on.',
      'Need a marker? Tick the box when you book. Other members see it under Markers needed and tap "I can mark"; they get a reminder the day before.',
      'On phones, a new bar along the bottom takes you to Home, What\'s on, Comps, Market and Me. My listings is on the Me page.',
      'Convenors set up competitions (from a list of names or a ready-made draw), keep handicaps, set play-by dates, and award walkovers or correct results.'
    ] },
    { version: '1.2', date: '2026-12-12', items: [
      'Photos are never cut off. You always see the whole photo, with a soft blurred background filling any space around it.',
      'Tap the photo on a listing to see it full screen. Swipe or use the arrows to see the other photos.',
      'Moderators can download members, listings, and questions and answers as spreadsheet files.'
    ] },
    { version: '1.1', date: '2026-12-04', items: [
      'Signing out now asks first. On phones, Sign out is on your My profile page.',
      'New My profile page, where you can add a nickname. It shows on your posts as, for example, "Monty (Paul M.)".',
      'Edit your question until it is answered, or delete it at any time.',
      'Sellers can edit or remove their answers. Edited questions and answers show "(edited)".',
      'The version number now shows at the bottom of the page.'
    ] },
    { version: '1.0', date: '2026-11-29', items: [
      'The Tram Depot launches at depot.thornburybowls.com.au: Marketplace, Bowlers wanted and Social, with questions and answers, photos and email alerts.'
    ] }
  ]
};
