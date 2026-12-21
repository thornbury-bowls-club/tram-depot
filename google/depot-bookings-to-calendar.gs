/**
 * The Tram Depot → club Google Calendar
 *
 * Copies club competition matches booked in the Tram Depot into a Google
 * Calendar, and keeps them up to date: moved matches move, cancelled
 * bookings disappear, and results are added to the title once played.
 *
 * Runs under the club's Google account (script.google.com), every
 * 15 minutes. Set-up steps: google/README.md in the tram-depot repository.
 *
 * The Depot ignores these events when it reads the calendar back (they
 * carry the #depot tag), because it already shows its own bookings.
 */

const SUPABASE_URL = 'https://voaezublshumlcszutgo.supabase.co';
const PUBLIC_KEY = 'sb_publishable_LCfkMLrqQzvT_arXIlZi8w_yTD9lD3C';  // the Depot's public key (not a secret)
const CALENDAR_ID = 'PASTE_CALENDAR_ID_HERE';  // Google Calendar → the calendar's Settings → Integrate calendar → Calendar ID
const TAG = 'depotMatch';

function syncDepotBookings() {
  const token = PropertiesService.getScriptProperties().getProperty('DEPOT_TOKEN');
  if (!token) throw new Error('Add the DEPOT_TOKEN script property first (Project Settings → Script properties).');
  if (CALENDAR_ID.indexOf('PASTE_') === 0) throw new Error('Paste the calendar ID into CALENDAR_ID at the top of the script.');

  const res = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/comp_bookings_feed', {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: PUBLIC_KEY, Authorization: 'Bearer ' + PUBLIC_KEY },
    payload: JSON.stringify({ p_token: token }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('The Depot answered ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  }
  const items = JSON.parse(res.getContentText());

  const cal = CalendarApp.getCalendarById(CALENDAR_ID);
  if (!cal) throw new Error('Calendar not found. Check CALENDAR_ID, and that this Google account can edit that calendar.');

  // Events this script made before, found by their hidden tag
  const from = new Date(Date.now() - 13 * 864e5), to = new Date(Date.now() + 400 * 864e5);
  const existing = {};
  cal.getEvents(from, to).forEach(function (ev) {
    const id = ev.getTag(TAG);
    if (id) existing[id] = ev;
  });

  const seen = {};
  let made = 0, changed = 0, removed = 0;
  items.forEach(function (it) {
    seen[it.id] = true;
    const start = new Date(it.start), end = new Date(it.end);
    const title = it.result ? it.title + ' (' + it.result + ')' : it.title;
    let ev = existing[it.id];
    if (!ev) {
      ev = cal.createEvent(title, start, end, { location: it.location, description: it.description });
      ev.setTag(TAG, it.id);
      made++;
      return;
    }
    let did = false;
    if (ev.getTitle() !== title) { ev.setTitle(title); did = true; }
    if (ev.getStartTime().getTime() !== start.getTime() || ev.getEndTime().getTime() !== end.getTime()) { ev.setTime(start, end); did = true; }
    if (ev.getLocation() !== it.location) { ev.setLocation(it.location); did = true; }
    if (ev.getDescription() !== it.description) { ev.setDescription(it.description); did = true; }
    if (did) changed++;
  });
  Object.keys(existing).forEach(function (id) {
    if (!seen[id]) { existing[id].deleteEvent(); removed++; }
  });
  console.log('Depot bookings: ' + items.length + ' in the Depot; ' + made + ' added, ' + changed + ' updated, ' + removed + ' removed.');
}

/** Run once: makes syncDepotBookings run every 15 minutes. */
function setUpEvery15Minutes() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'syncDepotBookings') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('syncDepotBookings').timeBased().everyMinutes(15).create();
  syncDepotBookings();
}
