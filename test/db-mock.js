/* Test stand-in for site/db.js. Same interface, in-memory data, simple permission rules.
   Used only by test/index.html for local testing; never deployed. */
(function () {
  const DAY = 864e5, now = () => Date.now();
  const uid = () => Math.random().toString(16).slice(2, 10) + '-' + Math.random().toString(16).slice(2, 6);
  const short = (n) => { const p = n.trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[p.length - 1][0].toUpperCase() + '.' : p[0]; };
  const members = [
    { id: 'm-mod', email: 'mod@example.com', name: 'Depot Moderator', role: 'moderator', active: true },
    { id: 'm-alex', email: 'alex@example.com', name: 'Alex Morgan', role: 'member', active: true },
    { id: 'm-jo', email: 'jo@example.com', name: 'Jo Sutherland', role: 'member', active: true },
    { id: 'm-gone', email: 'gone@example.com', name: 'Gone Person', role: 'member', active: false },
    { id: 'm-conv', email: 'conv@example.com', name: 'Connie Venor', role: 'convenor', active: true, handicap: 6 },
    { id: 'm-sam', email: 'sam@example.com', name: 'Sam Lee', role: 'member', active: true, handicap: 0 },
    { id: 'm-pat', email: 'pat@example.com', name: 'Pat Kelly', role: 'member', active: true, handicap: 3 },
    { id: 'm-dev', email: 'dev@example.com', name: 'Dev Patel', role: 'member', active: true, handicap: 6 },
    { id: 'm-kerry', email: 'kerry@example.com', name: 'Kerry Wong', role: 'member', active: true, handicap: 8 },
    { id: 'm-gus', email: 'gus@example.com', name: 'Gus Doyle', role: 'member', active: true, handicap: 2 }
  ];
  members.forEach((m) => { if (m.handicap === undefined) m.handicap = null; });
  members.find((m) => m.id === 'm-alex').handicap = 4;
  members.find((m) => m.id === 'm-jo').handicap = 1;
  const label = (m) => m.nickname ? m.nickname + ' (' + short(m.name) + ')' : short(m.name);
  const relabel = (m) => { m.short = label(m); comps.forEach((c) => c.entries.forEach((e) => { e.names = e.playerIds.map((pid) => byId(pid).short); })); listings.forEach((l) => { if (l.seller_id === m.id) l.seller_name = m.short; l.questions.forEach((q) => { if (q.asker_id === m.id) q.asker_name = m.short; }); }); };
  members.forEach((m) => { m.nickname = m.nickname || ''; m.short = label(m); });
  const byId = (id) => members.find((m) => m.id === id);
  let listings = [], reports = [], comps = [], compLog = [];
  const isConv = () => !!(me() && (me().role === 'convenor' || me().role === 'moderator'));
  const roundName = (r, n) => ({ 0: 'Final', 1: 'Semi-finals', 2: 'Quarter-finals' }[n - r] || 'Round ' + r);
  const label2 = (c, id) => { const e = c.entries.find((x) => x.id === id); return e ? e.names.join(' & ') : ''; };
  function advance(c, m) {
    if (!m.winner) return;
    if (m.round === c.rounds) { c.status = 'finished'; c.winner = m.winner; c.runnerUp = m.winner === m.a ? m.b : m.a; return; }
    const n = c.matches.find((x) => x.round === m.round + 1 && x.no === Math.ceil(m.no / 2));
    if (m.no % 2) n.a = m.winner; else n.b = m.winner;
  }
  function compCreate(p) {
    if (!isConv()) throw new Error('Only convenors and moderators can set up competitions.');
    const team = { singles: 1, pairs: 2, triples: 3, fours: 4 }[p.discipline];
    const np = (p.draw || []).length;
    if (!np || (np & (np - 1))) throw new Error('The first round must have 1, 2, 4, 8, 16, 32 or 64 matches.');
    const rounds = Math.round(Math.log2(np)) + 1, seen = new Set();
    const c = { id: uid(), name: p.name.trim(), discipline: p.discipline, handicapped: !!p.handicapped, season: p.season || '', notes: p.notes || '', rounds, status: 'running', emailsOn: p.emails_on !== false, winner: null, runnerUp: null, created: new Date(), entries: [], roundList: [], matches: [] };
    p.entries.forEach((e, i) => {
      if (e.player_ids.length !== team) throw new Error('Entry ' + (i + 1) + ' needs ' + team + ' player' + (team > 1 ? 's' : '') + '.');
      e.player_ids.forEach((pid) => { if (seen.has(pid)) throw new Error('A player is entered more than once (entry ' + (i + 1) + ').'); seen.add(pid); });
      c.entries.push({ id: uid(), playerIds: e.player_ids.slice(), names: e.player_ids.map((pid) => byId(pid).short), handicaps: e.handicaps && e.handicaps.length === team ? e.handicaps.slice() : e.player_ids.map((pid) => byId(pid).handicap), seed: i + 1 });
    });
    for (let r = 1; r <= rounds; r++) {
      c.roundList.push({ no: r, name: roundName(r, rounds), playBy: (p.play_by || [])[r - 1] || '' });
      for (let k = 1; k <= np / Math.pow(2, r - 1); k++) c.matches.push({ id: uid(), round: r, no: k, a: null, b: null, bye: false, winner: null, scoreA: null, scoreB: null, walkover: false, playBy: '', resultBy: '', resultAt: null, bookedAt: null, rink: '', bookedBy: '', markerNeeded: false, markerId: null, markerName: '' });
    }
    p.draw.forEach((pair, i) => {
      const m = c.matches.find((x) => x.round === 1 && x.no === i + 1), a = pair[0], b = pair[1];
      if (a == null && b == null) throw new Error('Match ' + (i + 1) + ' in the first round has no players.');
      m.a = c.entries[a == null ? b : a].id; m.b = a == null || b == null ? null : c.entries[b].id; m.bye = a == null || b == null;
    });
    c.matches.filter((m) => m.round === 1 && m.bye).forEach((m) => { m.winner = m.a; m.resultBy = 'Bye'; advance(c, m); });
    comps.unshift(c); window.__mockEmails = (window.__mockEmails || 0) + (c.emailsOn ? c.matches.filter((m) => m.round === 1 && !m.bye).length * 2 : 0);
    return c.id;
  }
  function compResult(mid, sa, sb, wo) {
    const c = comps.find((x) => x.matches.some((m) => m.id === mid)), m = c && c.matches.find((x) => x.id === mid);
    if (!m) throw new Error('That match no longer exists.');
    if (!m.a || !m.b) throw new Error('Both sides need to be known before a result can be entered.');
    const mine = c.entries.filter((e) => e.id === m.a || e.id === m.b).some((e) => e.playerIds.includes(me().id));
    if (!isConv() && !mine) throw new Error('Only the players or a convenor can enter this result.');
    if (m.winner && !isConv()) throw new Error("A result is already in. If it's wrong, ask the convenor to correct it.");
    let win;
    if (wo) { if (!isConv()) throw new Error('Only a convenor can award a walkover.'); win = wo; sa = sb = null; }
    else { if (sa == null || sb == null || sa < 0 || sb < 0) throw new Error('Enter both scores as whole numbers.'); if (sa === sb) throw new Error("A knockout match can't end level. Check the scores."); win = sa > sb ? m.a : m.b; }
    const old = m.winner;
    if (old && old !== win) {
      const n = c.matches.find((x) => x.round === m.round + 1 && x.no === Math.ceil(m.no / 2));
      if (n && n.winner) throw new Error('The next-round match has already been played. Correct that result first.');
      if (n) { if (n.a === old) n.a = null; if (n.b === old) n.b = null; }
      if (m.round === c.rounds) { c.status = 'running'; c.winner = c.runnerUp = null; }
    }
    const txt = (w, a, b, o) => o ? 'Walkover to ' + label2(c, w) : label2(c, m.a) + ' ' + a + ', ' + label2(c, m.b) + ' ' + b;
    if (old) compLog.push({ matchId: m.id, by: me().short, at: new Date(), before: txt(old, m.scoreA, m.scoreB, m.walkover), after: txt(win, sa, sb, !!wo) });
    Object.assign(m, { winner: win, scoreA: sa, scoreB: sb, walkover: !!wo, resultBy: me().short, resultAt: new Date() });
    if (old !== win) advance(c, m);
  }
  const cloneComp = (c) => JSON.parse(JSON.stringify(c), (k, v) => (k === 'created' || k === 'resultAt' || k === 'bookedAt') && v ? new Date(v) : v);
  const findM = (mid) => { for (const c of comps) { const m = c.matches.find((x) => x.id === mid); if (m) return { c, m }; } throw new Error('That match no longer exists.'); };
  const plays = (c, m, pid) => c.entries.filter((e) => e.id === m.a || e.id === m.b).some((e) => e.playerIds.includes(pid));
  function compBook(mid, at, rink, need) {
    const { c, m } = findM(mid);
    if (!isConv() && !plays(c, m, me().id)) throw new Error('Only the players or a convenor can book this match.');
    if (!m.a || !m.b || m.bye) throw new Error('Both sides need to be known before the match can be booked.');
    if (m.winner) throw new Error('This match has already been played.');
    if (at) {
      if (at < new Date(Date.now() - 36e5)) throw new Error('That time has already passed.');
      const due = m.playBy || c.roundList.find((r) => r.no === m.round).playBy;
      if (due && at.toISOString().slice(0, 10) > due && !isConv()) throw new Error("That's after the play-by date. Choose an earlier day, or ask the convenor for an extension.");
    }
    const keep = !!need && !!at;
    Object.assign(m, { bookedAt: at, rink: rink || '', bookedBy: at ? me().short : '', markerNeeded: keep, markerId: keep ? m.markerId : null, markerName: keep ? m.markerName : '' });
    window.__mockEmails = (window.__mockEmails || 0) + 1;
  }
  const blobs = {};
  const L = (o) => { const l = Object.assign({ id: uid(), type: 'sale', price_type: null, price: null, event_at: null, spots: null, position: null, location: null, status: 'active', sold_at: null, created_at: new Date(now() - DAY).toISOString(), photos: [], questions: [] }, o); l.seller_name = byId(l.seller_id).short; listings.push(l); return l; };
  L({ seller_id: 'm-jo', section: 'market', category: 'bowls', title: 'Henselite bowls, size 3', description: 'Set of four, light wear.', price_type: 'amount', price: 120, expires_at: new Date(now() + 20 * DAY).toISOString(),
      questions: [{ id: uid(), asker_id: 'm-alex', asker_name: 'Alex M.', body: 'Grip or no grip?', answer: null, answered_at: null, hidden: false, created_at: new Date(now() - 3600e3).toISOString() }] });
  L({ seller_id: 'm-alex', section: 'market', category: 'food', title: 'Lemon marmalade', description: 'Ten jars.', price_type: 'free', expires_at: new Date(now() + 2 * DAY).toISOString(),
      questions: [{ id: uid(), asker_id: 'm-jo', asker_name: 'Jo S.', body: 'Still got some?', answer: null, answered_at: null, hidden: false, created_at: new Date(now() - 7200e3).toISOString() }] });
  L({ seller_id: 'm-jo', section: 'bowlers', category: 'tournament', title: 'Skip wanted, Darebin Fours', description: 'Entry paid.', event_at: new Date(now() + 9 * DAY).toISOString(), expires_at: new Date(now() + 10 * DAY).toISOString(), spots: 1, position: 'Skip' });
  L({ seller_id: 'm-jo', section: 'market', category: 'furniture', title: 'Old chairs (sold)', description: 'Gone.', price_type: 'amount', price: 30, status: 'sold', sold_at: new Date(now() - DAY).toISOString(), expires_at: new Date(now() + 9 * DAY).toISOString() });
  const rep = L({ seller_id: 'm-jo', section: 'market', category: 'other', title: 'Esky', description: 'Free esky.', price_type: 'free', expires_at: new Date(now() + 5 * DAY).toISOString(),
      questions: [{ id: uid(), asker_id: 'm-alex', asker_name: 'Alex M.', body: 'Is it still free?', answer: 'Yes, pick up any time.', answered_at: null, hidden: false, created_at: new Date(now() - 5400e3).toISOString() }] });
  reports.push({ id: uid(), listing_id: rep.id, reporter_id: 'm-alex', reason: 'Already gone', created_at: new Date().toISOString(), resolved_at: null });

  /* club calendar: times are Melbourne wall-clock, built from today's date */
  const melb = (dayOffset, h, m) => {
    const p = {}; new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(now() + dayOffset * DAY)).forEach((x) => { p[x.type] = x.value; });
    const guess = Date.UTC(+p.year, +p.month - 1, +p.day, h, m) - 11 * 36e5;   // AEDT; good enough for tests
    return new Date(guess);
  };
  const calEvents = () => {
    const out = [], E = (id, d, h, m, mins, title, kind, where, details, allDayDays) => out.push(allDayDays
      ? { id, uid: id, start: melb(d, 0, 0), end: melb(d + allDayDays, 0, 0), allDay: true, title, kind, where: where || '', details: details || '' }
      : { id, uid: id, start: melb(d, h, m), end: new Date(melb(d, h, m).getTime() + mins * 60e3), allDay: false, title, kind, where: where || '', details: details || '' });
    for (let w = 0; w < 10; w++) E('tw' + w, 1 + w * 7, 17, 30, 180, 'Twilight social bowls', 'bowls', 'Top green', 'Casual game, all welcome.\nBowls available to borrow.');
    E('triv', 2, 18, 30, 210, 'Trivia night', 'social', 'Clubhouse', 'Teams of up to six, $5 a head. Details at https://thornburybowls.com.au');
    E('wb', 4, 9, 30, 150, 'Working bee', 'club', 'Meet at the shed', '');
    E('close', 10, 0, 0, 0, 'Club closed', 'club', '', 'Back on the greens on the 4th.', 3);
    out.push({ id: 'pen', uid: 'pen', start: new Date(now() - 30 * 60e3), end: new Date(now() + 3 * 36e5), allDay: false, title: 'Pennant v Northcote', kind: 'comp', where: 'Both greens', details: '' });   // on right now, so always 'Today'
    E('untag', 20, 10, 0, 60, 'Committee meeting', 'club', 'Clubhouse', '');
    return out.sort((a, b) => a.start - b.start);
  };

  let session = null;
  try { session = JSON.parse(localStorage.getItem('mock-session')); } catch (e) {}
  const me = () => session && members.find((m) => m.email === session.email && m.active);
  const isMod = () => !!(me() && me().role === 'moderator');
  const need = () => { if (!me()) throw new Error("You don't have permission to do that. Try signing out and in again."); };
  const visibleTo = (l) => { const m = me(); if (!m) return false; if (l.seller_id === m.id || m.role === 'moderator') return true; if (l.status === 'active' && new Date(l.expires_at) > now()) return true; return l.status === 'sold' && new Date(l.sold_at) > now() - 3 * DAY; };
  const toL = (r) => ({ id: r.id, sellerId: r.seller_id, sellerName: r.seller_name, section: r.section, category: r.category, type: r.type, priceType: r.price_type, price: r.price, title: r.title, desc: r.description, eventAt: r.event_at ? new Date(r.event_at) : null, spots: r.spots == null ? '' : String(r.spots), position: r.position || 'Any', where: r.location || '', status: r.status, soldAt: r.sold_at ? new Date(r.sold_at) : null, expires: new Date(r.expires_at), created: new Date(r.created_at),
    photos: r.photos.slice().sort((a, b) => a.position - b.position).map((p) => ({ id: p.id, path: p.path, thumb: p.thumb_path, position: p.position })),
    questions: r.questions.filter((q) => !q.hidden || isMod() || r.seller_id === me().id).map((q) => ({ id: q.id, by: q.asker_id, byName: q.asker_name, text: q.body, at: new Date(q.created_at), answer: q.answer || '', answeredAt: null, hidden: q.hidden, editedQ: !!q.body_edited, editedA: !!q.answer_edited })) });
  const delay = () => new Promise((r) => setTimeout(r, 30));
  const own = (id) => { const l = listings.find((x) => x.id === id); if (!l || !(l.seller_id === me().id || isMod())) throw new Error("That couldn't be changed. It may have been removed, or you don't have permission."); return l; };
  const applyTrigger = (l, patch) => {
    if ('status' in patch) { if (!isMod() && (patch.status === 'hidden') !== (l.status === 'hidden')) throw new Error('Only a moderator can hide or restore a listing.'); }
    Object.assign(l, patch);
    if (l.status === 'sold' && !l.sold_at) l.sold_at = new Date().toISOString();
    if (l.status !== 'sold') l.sold_at = null;
    if (l.section !== 'market' && l.event_at) { const d = new Date(l.event_at); d.setDate(d.getDate() + 2); d.setHours(0, 0, 0, 0); l.expires_at = d.toISOString(); }
    if (l.section === 'market' && new Date(l.expires_at) > now() + 366 * DAY) throw new Error('A listing can run for at most 12 months.');
  };
  window.__mock = { members, listings: () => listings, reports: () => reports, emails: [] };

  /* a running club singles: 6 entries (2 byes), one quarter-final played */
  (function seedComp() {
    const saved = session; session = { email: 'mod@example.com' };
    const ids = ['m-alex', 'm-jo', 'm-sam', 'm-pat', 'm-dev', 'm-kerry'];
    const iso = (d) => new Date(now() + d * DAY).toISOString().slice(0, 10);
    compCreate({ name: 'Club Singles Championship', discipline: 'singles', handicapped: true, season: '2026/27', emails_on: false, play_by: [iso(5), iso(19), iso(33)],
      entries: ids.map((id) => ({ player_ids: [id] })), draw: [[0, null], [1, 2], [3, null], [4, 5]] });
    const c = comps[0]; const qf2 = c.matches.find((m) => m.round === 1 && m.no === 2);
    compResult(qf2.id, 21, 17);
    const qf4 = c.matches.find((m) => m.round === 1 && m.no === 4);
    const at = new Date(now() + 2 * DAY); at.setHours(10, 0, 0, 0);
    compBook(qf4.id, at, '3', true);
    session = saved;
  })();

  window.DepotDB = {
    async session() { return session; },
    onAuth() {},
    async sendCode(email) { await delay(); const m = members.find((x) => x.email === email && x.active); if (!m) throw new Error("That email isn't on the member list. Check the spelling, or ask the club to update your details."); window.__mock.emails.push(email); },
    async verifyCode(email, token) { await delay(); if (token !== '123456') throw new Error("That code didn't work. Check it's from the latest email, or send a new code."); session = { email }; localStorage.setItem('mock-session', JSON.stringify(session)); },
    async signOut() { session = null; localStorage.removeItem('mock-session'); },
    async me() { if (!session) return null; const m = members.find((x) => x.email === session.email); return m ? Object.assign({}, m) : { email: session.email, active: false }; },
    async dbVersion() { return window.__mockDbVersion !== undefined ? window.__mockDbVersion : '2.0'; },
    async comps() { await delay(); need(); return comps.map(cloneComp); },
    async compLog(mid) { return compLog.filter((l) => l.matchId === mid).map((l) => Object.assign({}, l)); },
    async memberDirectory() { await delay(); if (!isConv()) throw new Error('Only convenors and moderators can do that.'); return members.map((m) => ({ id: m.id, name: m.name, short: m.short, nickname: m.nickname || '', handicap: m.handicap, hcAt: null, hcBy: '', active: m.active })); },
    async setHandicaps(list) { await delay(); if (!isConv()) throw new Error('Only convenors and moderators can change handicaps.'); let n = 0; list.forEach((r) => { const m = byId(r.id); if (m && m.handicap !== r.handicap) { m.handicap = r.handicap; n++; } }); return n; },
    async compCreate(p) { await delay(); return compCreate(JSON.parse(JSON.stringify(p))); },
    async compResult(mid, a, b, wo) { await delay(); compResult(mid, a, b, wo); },
    async compSetPlayBy(cid, r, d) { await delay(); if (!isConv()) throw new Error('no'); comps.find((c) => c.id === cid).roundList.find((x) => x.no === r).playBy = d || ''; },
    async compExtend(mid, d) { await delay(); if (!isConv()) throw new Error('no'); comps.forEach((c) => c.matches.forEach((m) => { if (m.id === mid) m.playBy = d || ''; })); },
    async compUpdate(cid, name, notes, emailsOn) { await delay(); if (!isConv()) throw new Error('no'); Object.assign(comps.find((c) => c.id === cid), { name, notes, emailsOn }); },
    async compDelete(cid) { await delay(); if (!isConv()) throw new Error('no'); comps = comps.filter((c) => c.id !== cid); },
    async compBook(mid, at, rink, need) { await delay(); compBook(mid, at, rink, need); },
    async compMarkerNeeded(mid, need) { await delay(); const { m } = findM(mid); compBook(mid, m.bookedAt, m.rink, need); },
    async compVolunteer(mid) { await delay(); const { c, m } = findM(mid); if (!m.markerNeeded || !m.bookedAt || m.winner) throw new Error("This match doesn't need a marker any more."); if (m.markerId) throw new Error('Someone has already offered to mark this match. Thanks anyway!'); if (plays(c, m, me().id)) throw new Error("You're playing in this match, so you can't mark it."); m.markerId = me().id; m.markerName = me().short; },
    async compWithdrawMarker(mid) { await delay(); const { m } = findM(mid); if (m.markerId !== me().id && !isConv()) throw new Error('Only the marker or a convenor can do that.'); m.markerId = null; m.markerName = ''; },
    async compAssignMarker(mid, pid) { await delay(); if (!isConv()) throw new Error('no'); const { c, m } = findM(mid); if (plays(c, m, pid)) throw new Error('That member is playing in this match.'); m.markerNeeded = true; m.markerId = pid; m.markerName = byId(pid).short; },
    async clubEvents() { await delay(); need(); return calEvents().map((e) => Object.assign({}, e)); },
    async calendarInfo() { need(); return Object.assign({ calendar_name: 'TBC Members (TEST)', calendar_status: 'ok', calendar_count: String(calEvents().length), calendar_synced_at: new Date(Date.now() - 12 * 60e3).toISOString() }, window.__mockCal || {}); },
    async calendarSyncNow() { await delay(); if (!isMod()) throw new Error('Only moderators can do that'); window.__mockSynced = (window.__mockSynced || 0) + 1; },
    async listings() { await delay(); need(); return listings.filter(visibleTo).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(toL); },
    async signUrls(paths) { const o = {}; paths.forEach((p) => { if (blobs[p]) o[p] = blobs[p]; }); return o; },
    async createListing(row, files) {
      await delay(); need();
      const l = { id: uid(), seller_id: me().id, seller_name: me().short, status: 'active', sold_at: null, created_at: new Date().toISOString(), photos: [], questions: [], type: 'sale', price_type: null, price: null, event_at: null, spots: null, position: null, location: null, expires_at: row.expires_at };
      applyTrigger(l, row); listings.push(l);
      (files || []).slice(0, 4).forEach((f, i) => { const p = me().id + '/' + l.id + '/' + uid(); blobs[p + '.jpg'] = URL.createObjectURL(f.full); blobs[p + '_t.jpg'] = URL.createObjectURL(f.thumb); l.photos.push({ id: uid(), path: p + '.jpg', thumb_path: p + '_t.jpg', position: i }); });
      return l.id;
    },
    async updateListing(id, patch, opts) {
      await delay(); const l = own(id); const p = Object.assign({}, patch); delete p.section; applyTrigger(l, p);
      opts = opts || {};
      l.photos = l.photos.filter((x) => !(opts.removePhotoIds || []).includes(x.id));
      const used = new Set(opts.keptPositions || []); let pos = 0;
      (opts.files || []).forEach((f) => { while (used.has(pos)) pos++; if (pos > 3) return; const pth = me().id + '/' + l.id + '/' + uid(); blobs[pth + '.jpg'] = URL.createObjectURL(f.full); blobs[pth + '_t.jpg'] = URL.createObjectURL(f.thumb); l.photos.push({ id: uid(), path: pth + '.jpg', thumb_path: pth + '_t.jpg', position: pos }); used.add(pos); });
    },
    async setListing(id, patch) { await delay(); applyTrigger(own(id), patch); },
    async deleteListing(id) { await delay(); own(id); listings = listings.filter((x) => x.id !== id); },
    async ask(listingId, text) { await delay(); need(); const l = listings.find((x) => x.id === listingId); if (!l || l.seller_id === me().id || l.status !== 'active') throw new Error("You don't have permission to do that. Try signing out and in again."); l.questions.push({ id: uid(), asker_id: me().id, asker_name: me().short, body: text, answer: null, hidden: false, created_at: new Date().toISOString() }); window.__mock.emails.push('question:' + l.seller_id); },
    async answer(qid, text) { await delay(); const l = listings.find((x) => x.questions.some((q) => q.id === qid)); if (!l || l.seller_id !== me().id) throw new Error("That couldn't be changed. It may have been removed, or you don't have permission."); const q = l.questions.find((x) => x.id === qid); if (q.answer && q.answer !== text) q.answer_edited = true; q.answer = text; },
    async removeAnswer(qid) { await delay(); const l = listings.find((x) => x.questions.some((q) => q.id === qid)); if (!l || l.seller_id !== me().id) throw new Error('no'); const q = l.questions.find((x) => x.id === qid); q.answer = null; q.answer_edited = false; },
    async editQuestion(qid, text) { await delay(); const l = listings.find((x) => x.questions.some((q) => q.id === qid)); const q = l && l.questions.find((x) => x.id === qid); if (!q || q.asker_id !== me().id) throw new Error("That couldn't be changed. It may have been removed, or you don't have permission."); if (q.answer) throw new Error("This question has been answered, so it can't be edited. You can delete it instead."); q.body = text; q.body_edited = true; },
    async deleteQuestion(qid) { await delay(); const l = listings.find((x) => x.questions.some((q) => q.id === qid)); const q = l && l.questions.find((x) => x.id === qid); if (!q || !(q.asker_id === me().id || isMod())) throw new Error("That question couldn't be deleted. It may already be gone."); l.questions = l.questions.filter((x) => x.id !== qid); },
    async setMyNickname(n) { await delay(); need(); const v = String(n || '').replace(/\s+/g, ' ').trim(); if (v && !/^[A-Za-zÀ-ÿ0-9' .-]{2,30}$/.test(v)) throw new Error('Nicknames can be 2 to 30 characters: letters, numbers, spaces, hyphens, full stops or apostrophes.'); const m = me(); m.nickname = v; relabel(m); return m.short; },
    async hideQuestion(qid, hidden) { await delay(); if (!isMod()) throw new Error('no'); listings.forEach((l) => l.questions.forEach((q) => { if (q.id === qid) q.hidden = hidden; })); },
    async report(listingId, reason) { await delay(); need(); reports.push({ id: uid(), listing_id: listingId, reporter_id: me().id, reason, created_at: new Date().toISOString(), resolved_at: null }); },
    async reports() { if (!isMod()) throw new Error("You don't have permission to do that."); return reports.filter((r) => !r.resolved_at).map((r) => ({ id: r.id, listingId: r.listing_id, reason: r.reason, at: new Date(r.created_at), byName: byId(r.reporter_id).name })); },
    async dismissReports(listingId) { reports.forEach((r) => { if (r.listing_id === listingId) r.resolved_at = new Date().toISOString(); }); },
    async members() { if (!isMod()) throw new Error("You don't have permission to do that."); return members.map((m) => Object.assign({}, m)); },
    async addMember(name, email) { if (!isMod()) throw new Error('no'); members.push({ id: uid(), email, name, short: short(name), role: 'member', active: true }); },
    async updateMember(id, patch) { if (!isMod()) throw new Error('no'); const m = byId(id); if ('active' in patch) m.active = patch.active; if ('name' in patch) m.name = patch.name; if ('nickname' in patch) m.nickname = patch.nickname || ''; if ('role' in patch) { if (m.role === 'moderator' && patch.role !== 'moderator' && members.filter((x) => x.role === 'moderator' && x.active).length < 2) throw new Error('The Depot needs at least one active moderator.'); m.role = patch.role; } relabel(m); },
    async importMembers(rows, apply) {
      if (!isMod()) throw new Error('Only a moderator can update the member list.');
      const emails = new Set(rows.map((r) => r.email));
      const res = { valid_rows: rows.length, skipped_rows: 0, new: rows.filter((r) => !members.some((m) => m.email === r.email)).length, restored: rows.filter((r) => members.some((m) => m.email === r.email && !m.active)).length, renamed: 0,
        removed: members.filter((m) => m.active && m.role !== 'moderator' && !emails.has(m.email)).length, removed_names: members.filter((m) => m.active && m.role !== 'moderator' && !emails.has(m.email)).map((m) => m.name), applied: !!apply };
      if (apply) { rows.forEach((r) => { const m = members.find((x) => x.email === r.email); if (m) { m.active = true; m.name = r.name; } else members.push({ id: uid(), email: r.email, name: r.name, short: short(r.name), role: 'member', active: true }); }); members.forEach((m) => { if (m.role !== 'moderator' && !emails.has(m.email)) m.active = false; }); }
      return res;
    }
  };
})();
