/* The Tram Depot · Thornbury Bowls Club members' hub
   Screens and interactions. Data comes from window.DepotDB (db.js). */
(function () {
  'use strict';
  const db = window.DepotDB;
  const DAY = 864e5;
  const CREST = 'assets/crest.webp', SCRIPT = 'assets/script.webp';
  const CONTACT = (window.DEPOT_CONFIG && window.DEPOT_CONFIG.contactEmail) || 'chairperson@thornburybowls.com.au';
  const VER = window.DEPOT_VERSION || { version: '?', date: '', db: null, notes: [] };

  /* ---------- icons and placeholder artwork ---------- */
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.3 0 4 1.3 4.6 4"/></svg>',
    glass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10l-1 9a4 4 0 0 1-8 0z"/><path d="M12 16v5M8 21h8M7.5 8h9"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M12 9.5v.01M12 12.5v.01" stroke-linecap="round" stroke-width="2.6"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    signout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>'
  };
  const ART = {
    bowls: '<svg viewBox="0 0 64 64"><circle cx="30" cy="34" r="20" fill="currentColor"/><circle cx="30" cy="34" r="12" fill="none" stroke="var(--surface)" stroke-width="2" opacity=".55"/><circle cx="30" cy="34" r="5" fill="none" stroke="var(--surface)" stroke-width="2" opacity=".55"/><circle cx="52" cy="14" r="5" fill="var(--surface)" stroke="currentColor" stroke-width="2"/></svg>',
    food: '<svg viewBox="0 0 64 64"><rect x="18" y="10" width="28" height="9" rx="2" fill="currentColor"/><path d="M16 22h32v28a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6z" fill="currentColor" opacity=".8"/><rect x="22" y="32" width="20" height="12" rx="2" fill="var(--surface)" opacity=".7"/></svg>',
    furniture: '<svg viewBox="0 0 64 64" fill="currentColor"><rect x="16" y="10" width="32" height="24" rx="4" opacity=".8"/><rect x="12" y="32" width="40" height="8" rx="3"/><rect x="15" y="40" width="5" height="16" rx="2"/><rect x="44" y="40" width="5" height="16" rx="2"/></svg>',
    craft: '<svg viewBox="0 0 64 64"><circle cx="28" cy="36" r="18" fill="currentColor"/><path d="M14 30c8 2 20 0 28-6M12 40c10 1 22-2 32-10M18 50c8-2 16-6 22-12" stroke="var(--surface)" stroke-width="2" fill="none" opacity=".6"/><path d="M40 8l16 40" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    services: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M40 10a12 12 0 0 0-13 16L12 41a5 5 0 0 0 7 7l15-15a12 12 0 0 0 16-13l-7 7-7-2-2-7z"/></svg>',
    other: '<svg viewBox="0 0 64 64"><path d="M10 22l22-10 22 10v24L32 56 10 46z" fill="currentColor" opacity=".8"/><path d="M10 22l22 10 22-10M32 32v24" stroke="var(--surface)" stroke-width="2.5" fill="none" opacity=".7"/></svg>',
    social: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M14 8h18l-2 18a7 7 0 0 1-14 0z" opacity=".8"/><rect x="21.5" y="32" width="3" height="16"/><rect x="15" y="48" width="16" height="3" rx="1.5"/><path d="M36 14h16l-2 22a6 6 0 0 1-12 0z"/><rect x="42.5" y="41" width="3" height="10"/><rect x="37" y="51" width="14" height="3" rx="1.5"/></svg>',
    bowlers: '<svg viewBox="0 0 64 64" fill="currentColor"><circle cx="22" cy="18" r="7"/><path d="M10 50c1-12 6-18 12-18s11 6 12 18z" opacity=".8"/><circle cx="44" cy="22" r="6"/><path d="M33 52c1-10 5-15 11-15s10 5 11 15z" opacity=".65"/></svg>'
  };
  const ARTCOL = { bowls: ['#dfe6f5', '#1d3370'], food: ['#fde9d6', '#b9590e'], furniture: ['#ece5db', '#6e5233'], craft: ['#f5e1ea', '#9b3b63'], services: ['#dff0ea', '#1f6b55'], other: ['#e9eaee', '#545b6e'], social: ['#fde9d6', '#b9590e'], bowlers: ['#dfe6f5', '#1d3370'] };

  /* ---------- the club's structure ---------- */
  const SECTIONS = [
    { id: 'market', name: 'Marketplace', short: 'Market', blurb: 'Sell, give away or ask for an item or service', icon: 'tag' },
    { id: 'bowlers', name: 'Bowlers wanted', short: 'Bowlers', blurb: 'Find players for social bowls or a tournament', icon: 'people' },
    { id: 'social', name: 'Social', blurb: 'Share a non-bowling social event', icon: 'glass' }
  ];
  const CATS = {
    market: [['bowls', 'Bowls gear'], ['food', 'Food and produce'], ['furniture', 'Furniture'], ['craft', 'Craft'], ['services', 'Services'], ['other', 'Other']],
    bowlers: [['socialbowls', 'Social bowls'], ['tournament', 'Tournament']],
    social: [['social', 'Social']]
  };
  const SORTS = {
    market: [['newest', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['ending', 'Ending soon']],
    bowlers: [['soonest', 'Soonest event'], ['newest', 'Newest posted']],
    social: [['soonest', 'Soonest event'], ['newest', 'Newest posted']]
  };
  const EXPIRY = [['7', '7 days'], ['14', '14 days'], ['30', '30 days'], ['60', '60 days'], ['182', '6 months'], ['365', '12 months']];
  const POSITIONS = ['Any', 'Lead', 'Second', 'Third', 'Skip'];
  const SOLD_DAYS = 3;
  const secName = (id) => (SECTIONS.find((s) => s.id === id) || {}).name || '';
  const catName = (c) => (Object.values(CATS).flat().find((x) => x[0] === c) || [0, c])[1];
  const artFor = (l) => (l.section === 'market' ? l.category : l.section === 'social' ? 'social' : 'bowlers');

  /* ---------- state ---------- */
  const S = {
    booting: true, me: null, view: 'signin', tab: 'market',
    filters: { market: { type: 'all', cat: 'all' }, bowlers: { cat: 'all' }, social: { cat: 'all' } },
    q: '', sort: {}, detail: null, photoIdx: 0, form: null, errs: {}, confirm: null, extend: null,
    signStep: 'email', signEmail: '', signErr: '', busy: false, reporting: null, reported: null,
    modTab: 'reports', csv: '', csvMsg: '', csvRows: null, csvPreview: null, nm: { name: '', email: '' }, nmErr: '', ms: '', rmConfirm: null,
    listings: [], urls: {}, members: [], reports: [], loadErr: '', dbVersion: undefined,
    events: null, eventsAt: 0, calInfo: {}, calFilter: 'all', calDays: 42, evId: null,
    bookEdit: null, comps: null, compsAt: 0, compId: null, matchId: null, compTab: 'draw', compEdit: null, mlog: null, dir: null, nc: null, hq: '', hcText: '', hcPreview: null
  };
  try { S.sort = JSON.parse(localStorage.getItem('depot-sort') || '{}') || {}; } catch (e) { S.sort = {}; }
  try { S.signEmail = localStorage.getItem('depot-email') || ''; } catch (e) { /* private mode */ }
  const sortFor = (t) => S.sort[t] || SORTS[t][0][0];

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fd = (d) => DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()];
  const ft = (d) => { let h = d.getHours(); const m = d.getMinutes(); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ap; };
  const ago = (d) => { const s = (Date.now() - d) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' hr ago'; const n = Math.round(s / 86400); return n === 1 ? 'yesterday' : n + ' days ago'; };
  const daysLeft = (l) => Math.ceil((l.expires - Date.now()) / DAY);
  const isExpired = (l) => l.expires < Date.now();
  const live = (l) => l.status === 'active' && !isExpired(l);
  const soldUntil = (l) => new Date(l.soldAt.getTime() + SOLD_DAYS * DAY);
  const recentlySold = (l) => l.status === 'sold' && l.soldAt && soldUntil(l) > Date.now();
  const visible = (l) => live(l) || recentlySold(l);
  const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const priceText = (l) => l.priceType === 'free' ? 'Free' : l.priceType === 'offers' ? (l.type === 'wanted' ? 'Offers' : 'Ask / offers') : (l.type === 'wanted' ? 'Up to $' : '$') + money(l.price);
  const priceVal = (l) => l.priceType === 'free' ? 0 : l.priceType === 'offers' ? Infinity : Number(l.price);
  const shortOf = (name) => { const p = String(name || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[p.length - 1][0].toUpperCase() + '.' : (p[0] || 'Member'); };
  const NICK_OK = /^[A-Za-zÀ-ÿ0-9' .-]{2,30}$/;
  const isMod = () => !!(S.me && S.me.role === 'moderator');
  const mine = (l) => !!(S.me && l.sellerId === S.me.id);
  const endOfDayIn = (days) => { const d = new Date(Date.now() + days * DAY); d.setHours(23, 59, 0, 0); return d; };
  const toAnswer = () => S.listings.filter((l) => mine(l) && l.status !== 'hidden').flatMap((l) => l.questions.filter((q) => !q.answer && !q.hidden).map((q) => ({ l, q })));
  const listingById = (id) => S.listings.find((x) => x.id === id);

  /* Photos are always shown whole (never trimmed), on a blurred copy of themselves that fills the frame. */
  const fit = (u) => '<span class="fit"><img class="bg" src="' + u + '" alt="" aria-hidden="true"><img class="fg" src="' + u + '" alt="" loading="lazy"></span>';
  function img(p, l, useThumb) {
    if (p && p.src) return fit(p.src);
    if (p && p.path) {
      const url = S.urls[useThumb ? p.thumb : p.path] || S.urls[p.thumb] || S.urls[p.path];
      if (url) return fit(esc(url));
    }
    const a = artFor(l || { section: 'market', category: 'other' }), c = ARTCOL[a] || ARTCOL.other;
    return '<div class="ph" style="background:' + c[0] + ';color:' + c[1] + '" role="img" aria-label="' + (p ? 'Photo loading' : 'No photo') + '">' + (ART[a] || ART.other) + '</div>';
  }

  let toastT;
  function toast(msg, ding, isErr) {
    clearTimeout(toastT);
    const old = document.querySelector('.toast'); if (old) old.remove();
    const t = document.createElement('div');
    t.className = 'toast' + (isErr ? ' err' : '');
    t.setAttribute('role', isErr ? 'alert' : 'status');
    t.innerHTML = (ding ? '<em>Ding ding</em>' : '') + esc(msg);
    document.body.appendChild(t);
    toastT = setTimeout(() => t.remove(), isErr ? 6000 : 3500);
  }
  const fail = (e) => { console.error(e); toast((e && e.message) || 'Something went wrong. Try again.', false, true); };

  /* ---------- data loading ---------- */
  async function loadEvents() {
    try {
      const [ev, info] = await Promise.all([db.clubEvents(), db.calendarInfo()]);
      S.events = ev; S.calInfo = info || {}; S.eventsAt = Date.now();
    } catch (e) { if (!S.events) S.events = []; fail(e); }
  }
  async function refresh() {
    S.listings = await db.listings();
    await loadPhotoLinks();
    if (isMod() && S.view === 'mod') await loadModData();
  }
  async function loadPhotoLinks() {
    const paths = [];
    S.listings.forEach((l) => l.photos.forEach((p) => paths.push(p.thumb)));
    const d = S.detail && listingById(S.detail);
    if (d) d.photos.forEach((p) => paths.push(p.path));
    try { S.urls = Object.assign({}, S.urls, await db.signUrls(paths)); } catch (e) { console.warn(e); }
  }
  async function loadModData() {
    const [reports, members] = await Promise.all([db.reports(), db.members()]);
    S.reports = reports; S.members = members;
  }
  async function act(fn, okMsg, ding) {
    if (S.busy) return;
    S.busy = true; render();
    try {
      await fn();
      await refresh();
      if (okMsg) toast(okMsg, ding);
    } catch (e) { fail(e); }
    finally { S.busy = false; render(); }
  }

  /* ---------- routing (#listing-<id>, #mine, #mod, #new, #post, #market …) ---------- */
  function nav(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  async function route() {
    if (!S.me || !S.me.active) return render();
    const h = location.hash.replace(/^#/, '');
    S.confirm = null; S.extend = null; S.errs = {}; S.rmConfirm = null;
    S.askSignout = false; S.editQ = null; S.delQ = null; S.editA = null; S.nickConfirm = null; S.nickErr = '';
    if (h.startsWith('listing-')) {
      S.detail = h.slice(8); S.view = 'detail'; S.photoIdx = 0; S.viewer = null; S.reporting = null; S.reported = null;
      if (!listingById(S.detail)) { try { await refresh(); } catch (e) { fail(e); } }
      await loadPhotoLinks();
    } else if (h.startsWith('edit-')) {
      const l = listingById(h.slice(5));
      if (l && (mine(l) || isMod())) { S.form = newForm(null, l); S.view = 'form'; } else { S.view = 'browse'; }
    } else if (h === 'mine') S.view = 'mine';
    else if (h === 'profile') S.view = 'profile';
    else if (h === 'whatsnew') S.view = 'whatsnew';
    else if (h === 'comps' || h === 'handicaps' || h.startsWith('comp-') || h.startsWith('match-')) {
      if (h === 'comps') S.view = 'comps';
      else if (h === 'comp-new') { S.view = 'compnew'; if (!S.nc) S.nc = newCompState(); if (isConv() && !S.dir) { render(); await loadDir(); } }
      else if (h === 'handicaps') { S.view = 'handicaps'; S.hcPreview = null; if (isConv()) { render(); await loadDir(); } }
      else if (h.startsWith('comp-')) { if (S.compId !== h.slice(5)) S.compTab = 'draw'; S.view = 'comp'; S.compId = h.slice(5); S.compEdit = null; }
      else { S.view = 'match'; S.matchId = h.slice(6); S.mlog = null; S.bookEdit = null; if (isConv() && !S.dir) await loadDir(); }
      if (!S.comps) render();
      await loadComps();
      if (S.view === 'match' && isConv()) { try { S.mlog = await db.compLog(S.matchId); } catch (e) { S.mlog = null; } }
    }
    else if (h === 'whatson' || h.startsWith('event-')) {
      S.view = h === 'whatson' ? 'calendar' : 'event'; S.evId = h === 'whatson' ? null : h.slice(6);
      if (!S.events || Date.now() - S.eventsAt > 5 * 60e3) { render(); await Promise.all([loadEvents(), loadComps()]); } else await loadComps();
    }
    else if (h === 'mod' && isMod()) { S.view = 'mod'; try { await loadModData(); } catch (e) { fail(e); } }
    else if (h === 'new') S.view = 'choose';
    else if (h === 'post' && S.form) S.view = 'form';
    else if (h === '' || h === 'home') {
      S.view = 'home';
      if (!S.comps || !S.events) render();
      await Promise.all([loadComps(), (!S.events || Date.now() - S.eventsAt > 5 * 60e3) ? loadEvents() : null]);
    }
    else { if (SECTIONS.some((s) => s.id === h)) S.tab = h; S.view = 'browse'; }
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ---------- views ---------- */
  function header() {
    const counts = Object.fromEntries(SECTIONS.map((s) => [s.id, S.listings.filter((l) => l.section === s.id && live(l)).length]));
    const ta = toAnswer().length;
    return '<header class="band"><div class="wrap">' +
      '<div class="band-top">' +
      '<button class="brand" data-a="nav" data-h="#home" aria-label="The Tram Depot home"><img class="crest" src="' + CREST + '" alt="Thornbury Bowls Club crest"><span style="min-width:0"><span class="sign">The Tram Depot</span><span class="sign-sub">Thornbury Bowls Club</span></span></button>' +
      '<div class="who">' +
      (isMod() ? '<button class="iconbtn ' + (S.view === 'mod' ? 'on' : '') + '" data-a="nav" data-h="#mod">' + ICON.shield + '<span class="lbl">Moderate</span>' + (S.reports.length ? '<span class="badge">' + S.reports.length + '</span>' : '') + '</button>' : '') +
      '<button class="iconbtn navdup ' + (S.view === 'mine' ? 'on' : '') + '" data-a="nav" data-h="#mine" aria-label="My listings' + (ta ? ', ' + ta + ' questions to answer' : '') + '">' + ICON.list + '<span class="lbl">My listings</span>' + (ta ? '<span class="badge">' + ta + '</span>' : '') + '</button>' +
      '<button class="iconbtn navdup ' + (S.view === 'profile' ? 'on' : '') + '" data-a="nav" data-h="#profile" aria-label="My profile" title="My profile">' + ICON.user + '<span class="lbl">Profile</span></button>' +
      '<button class="iconbtn" data-a="asksignout" aria-label="Sign out" title="Sign out">' + ICON.signout + '</button>' +
      '</div></div>' + signoutBar() + dbBanner() +
      (S.view === 'browse' || S.view === 'calendar' || S.view === 'home' || COMPV.includes(S.view) ? '<nav class="tabs' + (S.view === 'browse' ? '' : ' hubonly') + '" role="tablist" aria-label="Sections"><button class="tab hub" role="tab" aria-selected="' + (S.view === 'home') + '" data-a="nav" data-h="#home">Home</button>' + SECTIONS.map((s) => '<button class="tab" role="tab" aria-selected="' + (S.view === 'browse' && S.tab === s.id) + '" data-a="nav" data-h="#' + s.id + '"><span class="tl">' + s.name + '</span><span class="ts">' + (s.short || s.name) + '</span><span class="n">' + counts[s.id] + '</span></button>').join('') +
        '<button class="tab hub" role="tab" aria-selected="' + (S.view === 'calendar') + '" data-a="nav" data-h="#whatson">What\'s on</button><button class="tab hub" role="tab" aria-selected="' + COMPV.includes(S.view) + '" data-a="nav" data-h="#comps">Comps</button></nav>' : '') +
      '</div></header>';
  }
  const COMPV = ['comps', 'comp', 'match', 'compnew', 'handicaps'];
  function bottomNav() {
    const ta = toAnswer().length, v = S.view;
    const items = [['#home', 'Home', 'home', v === 'home'], ['#whatson', 'What\'s on', 'cal', v === 'calendar' || v === 'event'], ['#comps', 'Comps', 'trophy', COMPV.includes(v)],
      ['#' + S.tab, 'Market', 'tag', v === 'browse' || v === 'detail' || v === 'choose' || v === 'form'], ['#profile', 'Me', 'user', v === 'profile' || v === 'whatsnew' || v === 'mine' || v === 'mod', ta]];
    return '<nav class="bnav" aria-label="Main">' + items.map((x) => '<button data-a="nav" data-h="' + x[0] + '"' + (x[3] ? ' aria-current="page"' : '') + '>' + ICON[x[2]] + '<span>' + x[1] + '</span>' + (x[4] ? '<span class="badge">' + x[4] + '</span>' : '') + '</button>').join('') + '</nav>';
  }
  const signoutBar = () => S.askSignout
    ? '<div class="signout-bar" role="alert"><span>Sign out of the Depot? You\'ll need a new email code to sign back in.</span><span class="erow"><button class="btn small primary" data-a="signout" id="so-yes">Sign out</button><button class="btn small" data-a="nosignout">Cancel</button></span></div>'
    : '';
  const fdate = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
  const versionLine = () => '<div class="wrap"><p class="ver"><button class="btn link" data-a="nav" data-h="#whatsnew">Version ' + esc(VER.version) + (VER.date ? ' · ' + fdate(VER.date) : '') + '</button></p></div>';
  const dbBanner = () => (isMod() && S.dbVersion !== undefined && VER.db && S.dbVersion !== VER.db)
    ? '<div class="dbwarn" role="alert"><b>Database update needed.</b> This version of the website (' + esc(VER.version) + ') needs database version ' + esc(VER.db) + ', but the database is ' + (S.dbVersion ? 'version ' + esc(S.dbVersion) : 'an older version') + '. Run the latest <code>supabase/01_setup.sql</code> in the Supabase SQL Editor. Only moderators see this.</div>'
    : '';
  const footer = () => '<div class="foot"><img src="' + SCRIPT + '" alt="Thornbury Bowls Club"></div><p class="note" style="text-align:center;margin:6px 0 0">Questions about the Depot? Email <span class="sel">' + esc(CONTACT) + '</span></p>';

  function browseView() {
    const t = S.tab, f = S.filters[t], q = S.q.trim().toLowerCase();
    let items = S.listings.filter((l) => l.section === t && visible(l));
    if (t === 'market' && f.type !== 'all') items = items.filter((l) => l.type === f.type);
    if (f.cat !== 'all') items = items.filter((l) => l.category === f.cat);
    if (q) items = items.filter((l) => (l.title + ' ' + l.desc + ' ' + catName(l.category) + ' ' + l.where).toLowerCase().includes(q));
    const s = sortFor(t);
    const pv = (l) => { const v = priceVal(l); return v === Infinity ? -1 : v; };
    items.sort((a, b) => (recentlySold(a) - recentlySold(b)) || (
      s === 'newest' ? b.created - a.created :
      s === 'low' ? (priceVal(a) - priceVal(b)) || (b.created - a.created) :
      s === 'high' ? (pv(b) - pv(a)) || (b.created - a.created) :
      s === 'ending' ? a.expires - b.expires :
      a.eventAt - b.eventAt));
    const cats = CATS[t];
    const ta = toAnswer().length;
    const tools = '<div class="tools">' +
      '<div class="searchrow"><div class="search">' + ICON.search + '<input type="text" id="q" placeholder="Search ' + secName(t).toLowerCase() + '" value="' + esc(S.q) + '" aria-label="Search listings"></div>' +
      '<div class="sortbox"><label for="sort">Sort</label><select id="sort">' + SORTS[t].map((o) => '<option value="' + o[0] + '"' + (o[0] === s ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div></div>' +
      (t === 'market' ? '<div class="filterrow"><div class="seg" role="group" aria-label="Listing type">' + [['all', 'All'], ['sale', 'For sale'], ['wanted', 'Wanted']].map((o) => '<button aria-pressed="' + (f.type === o[0]) + '" data-a="type" data-t="' + o[0] + '">' + o[1] + '</button>').join('') + '</div><span class="count">' + items.filter(live).length + ' available</span></div>' : '') +
      (cats.length > 1 ? '<div class="chips" role="group" aria-label="Category">' + [['all', 'All']].concat(cats).map((c) => '<button class="chip" aria-pressed="' + (f.cat === c[0]) + '" data-a="cat" data-c="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' : '') +
      '</div>';
    let body;
    const filtered = q || f.cat !== 'all' || (f.type && f.type !== 'all');
    if (!items.length) body = '<div class="empty"><b>' + (filtered ? 'No listings match' : 'Be the first to post here') + '</b><span>' + (filtered ? 'Try another search or category.' : 'Tap "New post" to add one.') + '</span></div>';
    else if (t === 'market') body = '<div class="grid">' + items.map(card).join('') + '</div>';
    else body = '<div class="elist">' + items.map(ecard).join('') + '</div>';
    return '<main><div class="wrap">' +
      (ta ? '<button class="todo-banner" data-a="nav" data-h="#mine">' + ICON.chat + '<span>' + (ta === 1 ? '1 question' : ta + ' questions') + ' on your listings ' + (ta === 1 ? 'needs' : 'need') + ' an answer</span><span class="chev">' + ICON.chev + '</span></button>' : '') +
      tools + body + footer() + '</div></main>' +
      '<button class="btn go fab" data-a="nav" data-h="#new">' + ICON.plus + 'New post</button>';
  }
  function card(l) {
    const sold = recentlySold(l);
    return '<button class="card ' + (sold ? 'sold' : '') + '" data-a="open" data-id="' + l.id + '"><span class="thumb">' + img(l.photos[0], l, true) +
      (l.type === 'wanted' ? '<span class="tag wanted">Wanted</span>' : '') + (sold ? '<span class="ribbon">' + (l.type === 'wanted' ? 'Found' : 'Sold') + '</span>' : '') + '</span>' +
      '<span class="card-b"><span class="price">' + priceText(l) + '</span><span class="card-t">' + esc(l.title) + '</span><span class="meta">' + (sold ? (l.type === 'wanted' ? 'Found ' : 'Sold ') + ago(l.soldAt) : catName(l.category) + ' · ' + ago(l.created)) + '</span></span></button>';
  }
  function ecard(l) {
    const d = l.eventAt;
    return '<button class="ecard" data-a="open" data-id="' + l.id + '"><span class="datebox"><span class="d">' + DOW[d.getDay()] + '</span><span class="n">' + d.getDate() + '</span><span class="m">' + MON[d.getMonth()] + '</span></span>' +
      '<span class="card-b" style="padding:0"><span class="card-t">' + esc(l.title) + '</span>' +
      '<span class="erow"><span class="meta">' + ft(d) + (l.where ? ' · ' + esc(l.where) : '') + '</span></span>' +
      '<span class="erow">' + (l.section === 'bowlers' ? '<span class="tag">' + catName(l.category) + '</span>' : '') + (l.spots ? '<span class="tag warn">Need ' + esc(l.spots) + '</span>' : '') + (l.section === 'bowlers' && l.position !== 'Any' ? '<span class="tag">' + esc(l.position) + '</span>' : '') + '<span class="meta">Posted by ' + esc(l.sellerName) + '</span></span></span></button>';
  }

  function detailView() {
    const l = listingById(S.detail);
    if (!l) return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to browsing</button><div class="empty panel"><b>This listing is no longer available</b><span>It may have sold, expired or been removed.</span></div></div></main>';
    const own = mine(l), mod = isMod(), ev = l.section !== 'market';
    const pics = l.photos.length ? l.photos : [null];
    const pi = Math.min(S.photoIdx, pics.length - 1);
    const stat = l.status === 'hidden' ? '<span class="tag bad">Hidden by moderator</span>' : l.status === 'sold' ? '<span class="tag sold">' + (l.type === 'wanted' ? 'Found' : 'Sold') + '</span>' : isExpired(l) ? '<span class="tag bad">Expired</span>' : '';
    const facts = ev
      ? '<dl class="facts"><dt>When</dt><dd>' + fd(l.eventAt) + ', ' + ft(l.eventAt) + '</dd>' + (l.where ? '<dt>Where</dt><dd>' + esc(l.where) + '</dd>' : '') +
        (l.section === 'bowlers' ? '<dt>Type</dt><dd>' + catName(l.category) + '</dd>' + (l.spots ? '<dt>Spots</dt><dd>' + esc(l.spots) + ' needed</dd>' : '') + '<dt>Position</dt><dd>' + esc(l.position) + '</dd>' : '') + '</dl>'
      : '<dl class="facts"><dt>Category</dt><dd>' + catName(l.category) + '</dd><dt>Type</dt><dd>' + (l.type === 'wanted' ? 'Wanted' : 'For sale') + '</dd></dl>';
    const conf = S.confirm && S.confirm.id === l.id;
    const busy = S.busy ? ' disabled' : '';
    const ownerBar = own ? '<div class="owner-bar"><button class="btn small" data-a="nav" data-h="#edit-' + l.id + '">Edit</button>' + (l.section === 'market' && l.status === 'active' && !isExpired(l) ? '<button class="btn small" data-a="sold" data-id="' + l.id + '"' + busy + '>Mark as ' + (l.type === 'wanted' ? 'found' : 'sold') + '</button>' : '') + '<button class="btn small danger" data-a="askdel" data-id="' + l.id + '">Delete</button></div>' : '';
    const modBar = mod && !own ? '<div class="owner-bar"><span class="tag">Moderator</span><button class="btn small" data-a="hide" data-id="' + l.id + '"' + busy + '>' + (l.status === 'hidden' ? 'Restore listing' : 'Hide listing') + '</button><button class="btn small danger" data-a="askdel" data-id="' + l.id + '">Delete</button></div>' : '';
    const qs = l.questions.slice().sort((a, b) => own ? ((!!a.answer || a.hidden) - (!!b.answer || b.hidden)) : 0);
    const shown = l.questions.filter((q) => !q.hidden).length;
    const canAsk = !own && live(l);
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to ' + secName(l.section) + '</button>' +
      '<div class="detail">' +
      '<div class="gallery">' + (pics[pi] ? '<button class="main" data-a="viewer" aria-label="Open photo ' + (pi + 1) + ' full screen">' + img(pics[pi], l, false) + '<span class="zoom" aria-hidden="true">' + ICON.expand + '</span></button>' : '<div class="main">' + img(null, l, false) + '</div>') + (pics.length > 1 ? '<div class="thumbs">' + pics.map((p, i) => '<button aria-pressed="' + (i === pi) + '" data-a="photo" data-i="' + i + '" aria-label="Photo ' + (i + 1) + '">' + img(p, l, true) + '</button>').join('') + '</div>' : '') + '</div>' +
      '<div class="stack">' +
      '<div class="stack" style="gap:8px"><div class="erow">' + (l.type === 'wanted' ? '<span class="tag wanted">Wanted</span>' : '') + stat + '</div>' +
      '<h1 class="d-title">' + esc(l.title) + '</h1>' + (ev ? '' : '<div class="d-price">' + priceText(l) + '</div>') +
      '<div class="meta">Posted by <b>' + esc(l.sellerName) + '</b> · ' + ago(l.created) + (recentlySold(l) ? '' : ' · ' + (isExpired(l) ? 'expired' : (ev ? 'comes down ' : 'expires ') + fd(l.expires))) + '</div></div>' +
      (recentlySold(l) ? '<div class="soldnote">' + (l.type === 'wanted' ? 'Found' : 'Sold') + ' ' + ago(l.soldAt) + '. This listing comes down on ' + fd(soldUntil(l)) + '.</div>' : '') +
      facts + '<p class="desc" style="margin:0">' + esc(l.desc) + '</p>' + ownerBar + modBar +
      (conf ? '<div class="confirm" role="alert">Delete this listing for good?<button class="btn small danger" data-a="del" data-id="' + l.id + '"' + busy + '>Delete</button><button class="btn small" data-a="nodel">Keep it</button></div>' : '') +
      '<section class="qa panel" aria-labelledby="qa-h"><h2 id="qa-h">Questions <span class="meta" style="font-family:var(--font-body);letter-spacing:0;text-transform:none">(' + shown + ')</span></h2>' +
      (qs.length ? qs.map((q) => {
        const needs = own && !q.answer && !q.hidden;
        const asker = !!(S.me && q.by === S.me.id);
        const canEditQ = asker && !q.answer && !q.hidden;
        const qText = S.editQ === q.id && canEditQ
          ? '<form class="ask" data-f="editq" data-q="' + q.id + '"><div class="row"><input type="text" id="eq-' + q.id + '" maxlength="300" value="' + esc(q.text) + '" aria-label="Edit your question"><button class="btn small primary"' + busy + '>Save</button><button type="button" class="btn small" data-a="noeditq">Cancel</button></div></form>'
          : '<div class="qt">' + esc(q.text) + '</div>';
        const answer = q.answer
          ? (own && S.editA === q.id
            ? '<form class="ask" data-f="edita" data-q="' + q.id + '"><div class="row"><input type="text" id="ea-' + q.id + '" maxlength="1000" value="' + esc(q.answer) + '" aria-label="Edit your answer"><button class="btn small primary"' + busy + '>Save</button><button type="button" class="btn small" data-a="noedita">Cancel</button></div><div><button type="button" class="btn link" data-a="rmanswer" data-id="' + q.id + '"' + busy + '>Remove answer</button></div></form>'
            : '<div class="a"><b>' + esc(l.sellerName) + ':</b> ' + esc(q.answer) + (q.editedA ? ' <span class="edited">(edited)</span>' : '') + '</div>')
          : own ? '<form class="ask" data-f="answer" data-l="' + l.id + '" data-q="' + q.id + '"><div class="row"><input type="text" id="ans-' + q.id + '" maxlength="1000" placeholder="Write your answer" aria-label="Answer"><button class="btn small primary"' + busy + '>Answer</button></div></form>' : '<div class="note">Waiting for an answer</div>';
        const acts = [];
        if (canEditQ && S.editQ !== q.id) acts.push('<button class="btn link" data-a="editq" data-id="' + q.id + '">Edit question</button>');
        if (asker || mod) acts.push('<button class="btn link" data-a="askdelq" data-id="' + q.id + '">Delete question</button>');
        if (own && q.answer && S.editA !== q.id) acts.push('<button class="btn link" data-a="edita" data-id="' + q.id + '">Edit answer</button>');
        if (mod) acts.push('<button class="btn link" data-a="hideq" data-id="' + q.id + '" data-h="' + (q.hidden ? 0 : 1) + '">' + (q.hidden ? 'Show question' : 'Hide question') + '</button>');
        return '<div class="q ' + (q.hidden ? 'hidden' : '') + ' ' + (needs ? 'needs' : '') + '">' + (needs ? '<span class="flag">Needs your answer</span>' : '') +
          qText + '<div class="meta">' + esc(q.byName) + ' · ' + ago(q.at) + (q.editedQ ? ' · (edited)' : '') + (q.hidden ? ' · hidden by moderator' : '') + '</div>' +
          answer +
          (acts.length ? '<div class="qacts">' + acts.join('') + '</div>' : '') +
          (S.delQ === q.id ? '<div class="confirm" role="alert">Delete this question?' + (q.answer ? ' Its answer will be deleted too.' : '') + '<button class="btn small danger" data-a="delq" data-id="' + q.id + '"' + busy + '>Delete</button><button class="btn small" data-a="nodelq">Keep it</button></div>' : '') +
          '</div>';
      }).join('') : '<p class="note" style="margin:8px 0 0">No questions yet.</p>') +
      (canAsk ? '<form class="ask" data-f="ask"><label for="askq" class="note">Questions and answers are visible to all members. ' + esc(l.sellerName) + ' gets an email when you ask.</label><div class="row"><input type="text" id="askq" placeholder="Is it still available?" maxlength="300"><button class="btn primary"' + busy + '>Ask</button></div>' + (S.errs.ask ? '<span class="err">' + S.errs.ask + '</span>' : '') + '</form>' : '') +
      '</section>' +
      (!own ? (S.reported === l.id ? '<p class="note">Thanks. A moderator will take a look.</p>' : S.reporting === l.id ? '<form class="ask panel" data-f="report"><label for="rep" style="font-weight:700">Why are you reporting this?</label><input type="text" id="rep" maxlength="300" placeholder="Already sold, wrong section, inappropriate"><div class="row"><button class="btn small primary"' + busy + '>Send report</button><button type="button" class="btn small" data-a="noreport">Cancel</button></div></form>' : '<div><button class="btn link" data-a="report">Report this listing</button></div>') : '') +
      '</div></div></div></main>';
  }

  function chooseView() {
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Cancel</button>' +
      '<div class="page-h"><div><h1>New post</h1><p>What are you posting?</p></div></div>' +
      '<div class="choose">' + SECTIONS.map((s) => '<button class="choice" data-a="pick" data-s="' + s.id + '"><span class="ic">' + ICON[s.icon] + '</span><span><b>' + s.name + '</b><span>' + s.blurb + '</span></span><span class="chev">' + ICON.chev + '</span></button>').join('') + '</div></div></main>';
  }

  function newForm(section, l) {
    if (l) {
      const d = l.eventAt;
      const pad = (n) => String(n).padStart(2, '0');
      return {
        id: l.id, section: l.section, type: l.type, title: l.title, category: l.category, priceType: l.priceType || 'amount', price: l.price || '', desc: l.desc,
        photos: l.photos.map((p) => Object.assign({}, p)), removed: [], exp: '', expires: l.expires, status: l.status,
        date: d ? d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) : '', time: d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '',
        spots: l.spots, position: l.position, where: l.where
      };
    }
    return { section, type: 'sale', title: '', category: section === 'social' ? 'social' : '', priceType: 'amount', price: '', desc: '', photos: [], removed: [], exp: '30', date: '', time: '', spots: '', position: 'Any', where: '' };
  }

  function formView() {
    const f = S.form, e = S.errs, sec = SECTIONS.find((s) => s.id === f.section), ev = f.section !== 'market', edit = !!f.id;
    const err = (k) => e[k] ? '<span class="err" id="err-' + k + '">' + e[k] + '</span>' : '';
    const cats = CATS[f.section];
    const today = new Date(); const pad = (n) => String(n).padStart(2, '0');
    const minDate = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    return '<main><div class="wrap"><button class="back" data-a="' + (edit ? 'backdetail' : 'nav') + '" data-h="#new">' + ICON.back + (edit ? 'Back to listing' : 'Choose a different section') + '</button>' +
      '<div class="page-h"><div><h1>' + (edit ? 'Edit listing' : sec.name) + '</h1><p>' + (edit ? sec.name : sec.blurb) + '</p></div></div>' +
      '<form class="form panel" data-f="post" novalidate>' +
      (f.section === 'market' ? '<div class="field"><span class="lbl">Type</span><div class="radios">' + [['sale', 'For sale'], ['wanted', 'Wanted']].map((o) => '<label><input type="radio" name="type" value="' + o[0] + '"' + (f.type === o[0] ? ' checked' : '') + '>' + o[1] + '</label>').join('') + '</div></div>' : '') +
      '<div class="field"><label for="f-title">Title</label><input type="text" id="f-title" maxlength="80" value="' + esc(f.title) + '" placeholder="' + (ev ? (f.section === 'social' ? 'Trivia night team, The Croxton' : 'Need 2 for triples, Friday twilight') : (f.type === 'wanted' ? 'Size 2 bowls for a new bowler' : 'Henselite bowls, size 3')) + '">' + err('title') + '</div>' +
      (cats.length > 1 ? '<div class="field"><label for="f-cat">Category</label><select id="f-cat"><option value="">Choose a category</option>' + cats.map((c) => '<option value="' + c[0] + '"' + (f.category === c[0] ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select>' + err('category') + '</div>' : '') +
      (f.section === 'market' ? '<div class="field"><span class="lbl">Price</span><div class="radios">' + [['amount', f.type === 'wanted' ? 'Up to an amount' : 'Set a price'], ['free', 'Free'], ['offers', f.type === 'wanted' ? 'Offers' : 'Ask / offers']].map((o) => '<label><input type="radio" name="ptype" value="' + o[0] + '"' + (f.priceType === o[0] ? ' checked' : '') + '>' + o[1] + '</label>').join('') + '</div>' +
        (f.priceType === 'amount' ? '<div style="max-width:200px"><label for="f-price" class="note">Amount in dollars</label><input type="number" id="f-price" min="1" max="99999" step="1" inputmode="numeric" value="' + esc(f.price) + '" placeholder="40"></div>' : '') + err('price') + '</div>' : '') +
      (ev ? '<div class="two"><div class="field"><label for="f-date">Event date</label><input type="date" id="f-date" min="' + minDate + '" value="' + esc(f.date) + '">' + err('date') + '</div><div class="field"><label for="f-time">Start time</label><input type="time" id="f-time" value="' + esc(f.time) + '"></div></div>' : '') +
      (f.section === 'bowlers' ? '<div class="two"><div class="field"><label for="f-spots">Spots needed <span class="note">(optional)</span></label><input type="number" id="f-spots" min="1" max="12" value="' + esc(f.spots) + '" placeholder="2">' + err('spots') + '</div><div class="field"><label for="f-pos">Position <span class="note">(optional)</span></label><select id="f-pos">' + POSITIONS.map((p) => '<option' + (f.position === p ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></div></div>' : '') +
      (f.section === 'social' ? '<div class="field"><label for="f-where">Where <span class="note">(optional)</span></label><input type="text" id="f-where" maxlength="100" value="' + esc(f.where) + '" placeholder="Clubhouse"></div>' : '') +
      '<div class="field"><label for="f-desc">Description</label><textarea id="f-desc" maxlength="1500" placeholder="' + (ev ? 'Format, who it suits, anything to bring' : 'Condition, size, where to pick up') + '">' + esc(f.desc) + '</textarea>' + err('desc') + '</div>' +
      '<div class="field"><span class="lbl">Photos <span class="note">(' + (ev ? 'optional, ' : '') + 'up to 4)</span></span>' +
      '<div class="photos">' + f.photos.map((p, i) => '<div class="pslot">' + img(p, { section: f.section, category: f.category || 'other' }, true) + '<button type="button" data-a="rmphoto" data-i="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></div>').join('') +
      (f.photos.length < 4 ? '<label class="padd">' + ICON.camera + (S.photoBusy ? 'Adding…' : 'Add photo') + '<input type="file" id="f-photo" accept="image/*" multiple></label>' : '') + '</div>' +
      '<span class="hint">Photos are resized automatically, so phone photos are fine.</span></div>' +
      (ev ? '<p class="note" style="margin:0">This post comes down automatically the day after the event.</p>' :
        '<div class="field" style="max-width:300px"><label for="f-exp">' + (edit ? 'Extend from today by' : 'Show listing for') + '</label><select id="f-exp">' + (edit ? '<option value="">Keep current expiry (' + fd(f.expires) + ')</option>' : '') + EXPIRY.map((o) => '<option value="' + o[0] + '"' + (f.exp === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><span class="hint">You can extend it any time from My listings.</span></div>') +
      '<div class="erow" style="gap:10px"><button class="btn go"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? (edit ? 'Saving…' : 'Posting…') : (edit ? 'Save changes' : 'Post listing')) + '</button><button type="button" class="btn" data-a="' + (edit ? 'backdetail' : 'home') + '">Cancel</button></div>' +
      (Object.keys(e).length ? '<span class="err" role="alert">Check the highlighted fields above.</span>' : '') +
      '</form></div></main>';
  }

  function mineView() {
    const list = S.listings.filter(mine).sort((a, b) => b.created - a.created);
    const busy = S.busy ? ' disabled' : '';
    const status = (l) => l.status === 'hidden' ? '<span class="tag bad">Hidden by moderator</span>' : l.status === 'sold' ? '<span class="tag sold">' + (l.type === 'wanted' ? 'Found' : 'Sold') + '</span><span class="meta">' + (recentlySold(l) ? 'showing until ' + fd(soldUntil(l)) : 'no longer showing') + '</span>' : isExpired(l) ? '<span class="tag bad">Expired</span>' : daysLeft(l) <= 3 ? '<span class="tag warn">Ends in ' + daysLeft(l) + ' day' + (daysLeft(l) === 1 ? '' : 's') + '</span>' : '<span class="tag ok">Active</span>';
    const ta = toAnswer();
    const todo = ta.length ? '<section class="todo" aria-labelledby="todo-h"><h2 class="sec-h" id="todo-h" style="display:flex;align-items:center;gap:8px">Questions to answer <span class="badge">' + ta.length + '</span></h2><p class="note" style="margin:0 0 4px">Answers show on the listing for all members.</p>' +
      ta.map(({ l, q }) => '<div class="q"><button class="btn link" style="padding:0;min-height:0;justify-self:start;color:var(--orange-ink);font-weight:700" data-a="open" data-id="' + l.id + '">' + esc(l.title) + '</button><div class="qt">' + esc(q.text) + '</div><div class="meta">' + esc(q.byName) + ' · ' + ago(q.at) + '</div>' +
        '<form class="ask" data-f="answer" data-l="' + l.id + '" data-q="' + q.id + '" style="margin-top:2px"><div class="row"><input type="text" id="ans-' + q.id + '" maxlength="1000" placeholder="Write your answer" aria-label="Answer to: ' + esc(q.text) + '"><button class="btn small primary"' + busy + '>Answer</button></div></form></div>').join('') + '</section>' : '';
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to browsing</button>' +
      '<div class="page-h"><div><h1>My listings</h1><p>Signed in as ' + esc(S.me.name) + '. Listings are deleted 30 days after they expire.</p></div><button class="btn go" data-a="nav" data-h="#new">' + ICON.plus + 'New post</button></div>' + todo +
      (list.length ? '<div class="rows">' + list.map((l) => {
        const open = l.questions.filter((q) => !q.answer && !q.hidden).length;
        return '<div class="lrow"><button class="tn" data-a="open" data-id="' + l.id + '" aria-label="Open ' + esc(l.title) + '">' + img(l.photos[0], l, true) + '</button>' +
          '<div style="min-width:0"><div class="erow">' + status(l) + (open ? '<span class="tag warn">' + open + ' to answer</span>' : '') + '<span class="meta">' + secName(l.section) + (l.section === 'market' ? ' · ' + catName(l.category) : '') + '</span></div>' +
          '<div class="card-t" style="margin-top:4px">' + esc(l.title) + '</div>' +
          '<div class="meta">' + (l.section === 'market' ? priceText(l) + ' · ' : '') + l.questions.length + ' question' + (l.questions.length === 1 ? '' : 's') + ' · ' + (isExpired(l) ? 'expired ' : (l.section === 'market' ? 'expires ' : 'comes down ')) + fd(l.expires) + '</div>' +
          '<div class="acts"><button class="btn small" data-a="nav" data-h="#edit-' + l.id + '">Edit</button>' + (l.section === 'market' ? '<button class="btn small" data-a="extend" data-id="' + l.id + '">Extend</button>' : '') + (l.section === 'market' && l.status === 'active' && !isExpired(l) ? '<button class="btn small" data-a="sold" data-id="' + l.id + '"' + busy + '>Mark as ' + (l.type === 'wanted' ? 'found' : 'sold') + '</button>' : '') + '<button class="btn small danger" data-a="askdel" data-id="' + l.id + '">Delete</button></div>' +
          (S.extend === l.id ? '<div class="extend"><label for="ext-sel" class="note">Extend from today by</label><select id="ext-sel">' + EXPIRY.map((o) => '<option value="' + o[0] + '"' + (o[0] === '30' ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><button class="btn small primary" data-a="doextend" data-id="' + l.id + '"' + busy + '>Extend</button><button class="btn small" data-a="noextend">Cancel</button></div>' : '') +
          (S.confirm && S.confirm.id === l.id ? '<div class="confirm" style="margin-top:8px" role="alert">Delete for good?<button class="btn small danger" data-a="del" data-id="' + l.id + '"' + busy + '>Delete</button><button class="btn small" data-a="nodel">Keep it</button></div>' : '') +
          '</div></div>';
      }).join('') + '</div>' : '<div class="empty panel"><b>You haven\'t posted anything yet</b><span>Sell, give away or find something, or round up some bowlers.</span><button class="btn go" data-a="nav" data-h="#new">' + ICON.plus + 'New post</button></div>') +
      '</div></main>';
  }

  function modView() {
    const t = S.modTab, busy = S.busy ? ' disabled' : '';
    const byListing = {};
    S.reports.forEach((r) => { (byListing[r.listingId] = byListing[r.listingId] || []).push(r); });
    const reportedIds = Object.keys(byListing);
    let body = '';
    if (t === 'reports') {
      body = reportedIds.length ? '<div class="rows">' + reportedIds.map((id) => {
        const l = listingById(id); const rs = byListing[id];
        if (!l) return '';
        return '<div class="lrow"><button class="tn" data-a="open" data-id="' + l.id + '" aria-label="Open listing">' + img(l.photos[0], l, true) + '</button><div style="min-width:0">' +
          '<div class="card-t">' + esc(l.title) + '</div><div class="meta">Posted by ' + esc(l.sellerName) + ' · ' + (l.status === 'hidden' ? 'hidden' : 'visible') + '</div>' +
          rs.map((r) => '<div class="q" style="padding-block:8px"><div>"' + esc(r.reason) + '"</div><div class="meta">Reported by ' + esc(r.byName) + ' · ' + ago(r.at) + '</div></div>').join('') +
          '<div class="acts"><button class="btn small" data-a="hide" data-id="' + l.id + '"' + busy + '>' + (l.status === 'hidden' ? 'Restore' : 'Hide') + '</button><button class="btn small" data-a="dismiss" data-id="' + l.id + '"' + busy + '>Dismiss report</button><button class="btn small danger" data-a="askdel" data-id="' + l.id + '">Delete</button></div>' +
          (S.confirm && S.confirm.id === l.id ? '<div class="confirm" style="margin-top:8px">Delete for good?<button class="btn small danger" data-a="del" data-id="' + l.id + '"' + busy + '>Delete</button><button class="btn small" data-a="nodel">Keep it</button></div>' : '') +
          '</div></div>';
      }).join('') + '</div>' : '<div class="empty panel"><b>No open reports</b><span>Listings members report show up here.</span></div>';
    }
    if (t === 'all') {
      const all = S.listings.slice().sort((a, b) => b.created - a.created);
      body = all.length ? '<div class="tablewrap"><table><thead><tr><th>Listing</th><th>Section</th><th>Posted by</th><th>Status</th><th>Ends</th><th></th></tr></thead><tbody>' + all.map((l) => '<tr><td><button class="btn link" style="color:var(--ink);text-decoration:none;font-weight:700" data-a="open" data-id="' + l.id + '">' + esc(l.title.length > 38 ? l.title.slice(0, 36) + '…' : l.title) + '</button></td><td>' + secName(l.section) + '</td><td>' + esc(l.sellerName) + '</td><td>' + (l.status === 'hidden' ? '<span class="tag bad">Hidden</span>' : l.status === 'sold' ? '<span class="tag sold">Sold</span>' : isExpired(l) ? '<span class="tag bad">Expired</span>' : '<span class="tag ok">Active</span>') + '</td><td>' + fd(l.expires) + '</td><td><button class="btn small" data-a="hide" data-id="' + l.id + '"' + busy + '>' + (l.status === 'hidden' ? 'Restore' : 'Hide') + '</button></td></tr>').join('') + '</tbody></table></div>'
        : '<div class="empty panel"><b>No listings yet</b><span>Every listing, including hidden and expired ones, shows here.</span></div>';
    }
    if (t === 'members') {
      const counts = {}; S.listings.forEach((l) => { counts[l.sellerId] = (counts[l.sellerId] || 0) + 1; });
      const ms = S.ms.trim().toLowerCase();
      const rows = S.members.filter((m) => !ms || (m.name + ' ' + m.email).toLowerCase().includes(ms));
      const activeCount = S.members.filter((m) => m.active).length;
      const pv = S.csvPreview;
      body = '<div class="stack">' +
        '<div class="panel stack" style="gap:10px"><h2 class="sec-h">Add a member</h2>' +
        '<form class="two" data-f="addmember" novalidate style="align-items:end"><div class="field"><label for="nm-name">Name</label><input type="text" id="nm-name" maxlength="100" value="' + esc(S.nm.name) + '" placeholder="Chris Taylor"></div><div class="field"><label for="nm-email">Email</label><input type="email" id="nm-email" value="' + esc(S.nm.email) + '" placeholder="chris@example.com"></div><div><button class="btn primary"' + busy + '>Add member</button></div></form>' +
        (S.nmErr ? '<span class="err" role="alert">' + S.nmErr + '</span>' : '') + '<p class="note" style="margin:0">They can sign in straight away with that email. No invitation is sent, so let them know.</p></div>' +
        '<div class="filterrow"><div class="search" style="flex:1 1 240px">' + ICON.search + '<input type="text" id="msearch" placeholder="Find a member by name or email" value="' + esc(S.ms) + '" aria-label="Find a member"></div><span class="count">' + activeCount + ' active member' + (activeCount === 1 ? '' : 's') + '</span></div>' +
        '<div class="tablewrap"><table class="mtable"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Listings</th><th></th></tr></thead><tbody>' +
        rows.map((m) => S.rmConfirm === m.id
          ? '<tr><td colspan="5" style="white-space:normal"><div class="confirm">Remove ' + esc(m.name) + '? They won\'t be able to sign in. Their listings stay up until they expire.<button class="btn small danger" data-a="rmmember" data-id="' + m.id + '"' + busy + '>Remove</button><button class="btn small" data-a="normmember">Cancel</button></div></td></tr>'
          : S.nickConfirm === m.id
          ? '<tr><td colspan="5" style="white-space:normal"><div class="confirm">Clear ' + esc(m.name) + '\'s nickname "' + esc(m.nickname) + '"? Their posts will show their usual name.<button class="btn small danger" data-a="clearmembernick" data-id="' + m.id + '"' + busy + '>Clear nickname</button><button class="btn small" data-a="nonick">Cancel</button></div></td></tr>'
          : '<tr><td>' + esc(m.name) + (m.nickname ? '<div class="note">Nickname: ' + esc(m.nickname) + '</div>' : '') + '</td><td>' + esc(m.email) + '</td><td>' + (m.role === 'moderator' ? '<span class="tag warn">Moderator</span>' : m.role === 'convenor' && m.active ? '<span class="tag">Convenor</span>' : !m.active ? '<span class="tag bad">Removed</span>' : '<span class="tag ok">Member</span>') + '</td><td>' + (counts[m.id] || 0) + '</td><td><span class="erow"><select class="rolesel" data-role="' + m.id + '" aria-label="Role for ' + esc(m.name) + '"' + (m.active ? '' : ' disabled') + '>' + [['member', 'Member'], ['convenor', 'Convenor'], ['moderator', 'Moderator']].map((r) => '<option value="' + r[0] + '"' + (m.role === r[0] ? ' selected' : '') + '>' + r[1] + '</option>').join('') + '</select>' + (m.nickname ? '<button class="btn small" data-a="asknick" data-id="' + m.id + '">Clear nickname</button>' : '') + (m.role === 'moderator' ? '' : !m.active ? '<button class="btn small" data-a="restoremember" data-id="' + m.id + '"' + busy + '>Restore</button>' : '<button class="btn small danger" data-a="askrmmember" data-id="' + m.id + '">Remove</button>') + '</span></td></tr>').join('') +
        (rows.length ? '' : '<tr><td colspan="5" style="white-space:normal" class="note">No members match.</td></tr>') +
        '</tbody></table></div>' +
        '<div class="panel stack" style="gap:10px"><h2 class="sec-h">Bulk update from a CSV</h2><p class="note" style="margin:0">For the yearly membership update. Paste or upload a CSV with each member\'s name and email. Members not in the file lose access (moderators are never removed). You\'ll see a preview before anything changes.</p>' +
        '<textarea id="csv" placeholder="name,email&#10;Chris Taylor,chris@example.com" style="font-family:ui-monospace,monospace;font-size:14px">' + esc(S.csv) + '</textarea>' +
        '<div class="erow" style="gap:8px"><label class="btn small">Choose CSV file<input type="file" id="csvfile" accept=".csv,text/csv,text/plain" style="position:absolute;width:1px;height:1px;opacity:0"></label><button class="btn small primary" data-a="previewcsv"' + busy + '>Preview changes</button></div>' +
        (S.csvMsg ? '<div class="err" role="alert">' + esc(S.csvMsg) + '</div>' : '') +
        (pv ? '<div class="soldnote" role="status" style="font-weight:400"><b>' + (pv.applied ? 'Member list updated.' : 'Preview, nothing changed yet.') + '</b><br>' + pv.valid_rows + ' members in the file' + (pv.skipped_rows ? ' (' + pv.skipped_rows + ' rows skipped: missing name or email)' : '') + '. ' + pv['new'] + ' new, ' + pv.restored + ' restored, ' + pv.renamed + ' renamed, ' + pv.removed + ' ' + (pv.applied ? 'removed' : 'would be removed') + '.' +
          (pv.removed ? '<br><span class="note">' + (pv.applied ? 'Removed' : 'Would lose access') + ': ' + esc(pv.removed_names.slice(0, 30).join(', ')) + (pv.removed_names.length > 30 ? ' and ' + (pv.removed_names.length - 30) + ' more' : '') + '</span>' : '') +
          (pv.applied ? '' : '<div class="erow" style="gap:8px;margin-top:10px"><button class="btn small primary" data-a="applycsv"' + busy + '>Apply these changes</button><button class="btn small" data-a="cancelcsv">Cancel</button></div>') + '</div>' : '') +
        '</div></div>';
    }
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to browsing</button>' +
      '<div class="page-h"><div><h1>Moderation</h1><p>Hide or remove listings and questions, and keep the member list current.</p></div></div>' +
      '<div class="mtabs seg" role="group" aria-label="Moderation views" style="display:inline-flex">' + [['reports', 'Reports (' + reportedIds.length + ')'], ['all', 'All listings'], ['members', 'Members']].map((o) => '<button aria-pressed="' + (t === o[0]) + '" data-a="modtab" data-t="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>' +
      body +
      '<div class="panel stack export" style="gap:10px;margin-top:22px"><h2 class="sec-h">Download a copy</h2><p class="note" style="margin:0">Spreadsheet files (CSV) of everything in the Depot, for a quick backup before a big change such as the yearly member update. They hold members\' emails, so keep them private.</p>' +
      '<div class="erow" style="gap:8px"><button class="btn small" data-a="export" data-t="members">Members</button><button class="btn small" data-a="export" data-t="listings">Listings</button><button class="btn small" data-a="export" data-t="questions">Questions and answers</button></div></div>' +
      '</div></main>';
  }

  /* ---------- club competitions ---------- */
  const isConv = () => !!(S.me && (S.me.role === 'convenor' || S.me.role === 'moderator'));
  const DISC = { singles: 'Singles', pairs: 'Pairs', triples: 'Triples', fours: 'Fours' };
  const TEAM = { singles: 1, pairs: 2, triples: 3, fours: 4 };
  const todayIso = () => { const p = mp(new Date()); return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); };
  const isoAdd = (iso, days) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const pbLabel = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  const daysTo = (iso) => Math.round((new Date(iso + 'T12:00:00Z') - new Date(todayIso() + 'T12:00:00Z')) / 864e5);
  const compById = (id) => (S.comps || []).find((c) => c.id === id);
  const matchById = (id) => { for (const c of S.comps || []) { const m = c.matches.find((x) => x.id === id); if (m) return { c, m }; } return null; };
  const entryOf = (c, id) => c.entries.find((e) => e.id === id);
  const playBy = (c, m) => m.playBy || ((c.roundList.find((r) => r.no === m.round) || {}).playBy || '');
  const roundName = (c, r) => (c.roundList.find((x) => x.no === r) || { name: 'Round ' + r }).name;
  const isMine = (c, entryId) => { const e = entryOf(c, entryId); return !!(e && S.me && e.playerIds.includes(S.me.id)); };
  const hcText = (h) => h == null ? '' : '<span class="hc" title="Handicap">(' + h + ')</span>';
  function entryHTML(c, id, withHc) {
    const e = entryOf(c, id);
    if (!e) return '<span class="tbd">To be decided</span>';
    return e.names.map((n, i) => esc(n) + (withHc !== false ? hcText(e.handicaps[i]) : '')).join(' <span class="amp">&amp;</span> ');
  }
  const entryText = (c, id) => { const e = entryOf(c, id); return e ? e.names.join(' & ') : 'To be decided'; };
  function mStatus(c, m) {
    if (m.bye) return { k: 'bye', t: 'Bye' };
    if (m.winner) return { k: 'done', t: m.walkover ? 'Walkover' : 'Played' };
    if (!m.a || !m.b) return { k: 'wait', t: 'Waiting for earlier match' };
    const pb = playBy(c, m);
    if (pb && daysTo(pb) < 0) return { k: 'over', t: 'Overdue · play by ' + pbLabel(pb) };
    return { k: 'open', t: pb ? 'Play by ' + pbLabel(pb) : 'Not played yet' };
  }
  const statusTag = (s) => '<span class="tag ' + ({ done: 'ok', over: 'bad', open: 'warn', bye: '', wait: '' }[s.k]) + '">' + esc(s.t) + '</span>';
  function compProgress(c) {
    const real = c.matches.filter((m) => !m.bye);
    const done = real.filter((m) => m.winner).length;
    const open = c.matches.filter((m) => !m.winner && !m.bye);
    const cur = open.length ? Math.min.apply(null, open.map((m) => m.round)) : c.rounds;
    return { done, total: real.length, cur };
  }
  async function loadComps(force) {
    if (!force && S.comps && Date.now() - S.compsAt < 60e3) return;
    try { S.comps = await db.comps(); S.compsAt = Date.now(); } catch (e) { if (!S.comps) S.comps = []; fail(e); }
  }
  async function loadDir() { try { S.dir = await db.memberDirectory(); } catch (e) { S.dir = []; fail(e); } }
  async function compAct(fn, okMsg) {
    if (S.busy) return false;
    S.busy = true; render();
    let ok = false;
    try { await fn(); await loadComps(true); if (okMsg) toast(okMsg); ok = true; } catch (e) { fail(e); }
    finally { S.busy = false; render(); }
    return ok;
  }

  function compCard(c) {
    const p = compProgress(c), pct = p.total ? Math.round(p.done / p.total * 100) : 0;
    const youIn = c.entries.some((e) => S.me && e.playerIds.includes(S.me.id));
    const rp = (c.roundList.find((r) => r.no === p.cur) || {}).playBy;
    return '<button class="panel compcard" data-a="nav" data-h="#comp-' + c.id + '">' +
      '<span class="erow" style="gap:6px"><span class="tag">' + DISC[c.discipline] + '</span>' + (c.handicapped ? '<span class="tag">Handicap</span>' : '') + (youIn ? '<span class="tag warn">You\'re in</span>' : '') + (c.status === 'finished' ? '<span class="tag ok">Finished</span>' : '') + '</span>' +
      '<span class="cc-name">' + esc(c.name) + '</span>' +
      (c.status === 'finished'
        ? '<span>Winner: <b>' + esc(entryText(c, c.winner)) + '</b></span>'
        : '<span><b>' + esc(roundName(c, p.cur)) + '</b>' + (rp ? ' · play by ' + pbLabel(rp) : '') + '</span><span class="bar" aria-label="' + pct + '% of matches played"><span style="width:' + pct + '%"></span></span><span class="meta">' + p.done + ' of ' + p.total + ' matches played · ' + c.entries.length + ' entries</span>') +
      '</button>';
  }
  function myMatchRows() {
    const out = [];
    (S.comps || []).filter((c) => c.status === 'running').forEach((c) => c.matches.forEach((m) => {
      if (m.winner || m.bye || !(isMine(c, m.a) || isMine(c, m.b))) return;
      const opp = isMine(c, m.a) ? m.b : m.a, st = mStatus(c, m);
      out.push('<button class="mrow" data-a="nav" data-h="#match-' + m.id + '"><span><b>' + esc(c.name) + '</b> · ' + esc(roundName(c, m.round)) + '<br><span class="meta">v ' + (opp ? esc(entryText(c, opp)) : 'winner of an earlier match') + '</span></span>' + statusTag(st) + '</button>');
    }));
    return out;
  }
  function overdueRows() {
    const out = [];
    (S.comps || []).filter((c) => c.status === 'running').forEach((c) => c.matches.forEach((m) => {
      if (mStatus(c, m).k !== 'over') return;
      out.push('<button class="mrow" data-a="nav" data-h="#match-' + m.id + '"><span><b>' + esc(entryText(c, m.a)) + ' v ' + esc(entryText(c, m.b)) + '</b><br><span class="meta">' + esc(c.name) + ' · ' + esc(roundName(c, m.round)) + '</span></span><span class="tag bad">' + (-daysTo(playBy(c, m))) + ' days over</span></button>');
    }));
    return out;
  }
  function compsView() {
    if (!S.comps) return '<main><div class="wrap"><div class="empty panel"><b>Loading competitions…</b></div></div></main>';
    const running = S.comps.filter((c) => c.status === 'running'), done = S.comps.filter((c) => c.status === 'finished');
    const mine = myMatchRows(), over = isConv() ? overdueRows() : [];
    return '<main><div class="wrap">' +
      '<div class="page-h"><div><h1>Club competitions</h1><p>Draws, play-by dates and results.</p></div>' +
      (isConv() ? '<div class="erow" style="gap:8px"><button class="btn small" data-a="nav" data-h="#handicaps">Handicaps</button><button class="btn small primary" data-a="nav" data-h="#comp-new">' + ICON.plus + 'New competition</button></div>' : '') + '</div>' +
      (mine.length ? '<section class="stack" style="gap:8px;margin-bottom:22px"><h2 class="sec-h">Your matches</h2><div class="panel mlist">' + mine.join('') + '</div></section>' : '') +
      (over.length ? '<section class="stack" style="gap:8px;margin-bottom:22px"><h2 class="sec-h">Overdue matches</h2><div class="panel mlist">' + over.join('') + '</div><p class="note" style="margin:0">Only convenors see this. Open a match to extend its play-by date or award a walkover.</p></section>' : '') +
      (markersNeeded().length ? '<section class="stack" style="gap:8px;margin-bottom:22px"><h2 class="sec-h">Markers needed</h2><div class="panel mlist">' + markersNeeded().map(markerRow).join('') + '</div></section>' : '') +
      '<section class="stack" style="gap:8px"><h2 class="sec-h">In progress</h2>' + (running.length ? '<div class="compgrid">' + running.map(compCard).join('') + '</div>' : '<div class="empty panel"><b>No competitions running</b>' + (isConv() ? '<span>Set one up with New competition.</span>' : '<span>Draws appear here once the convenor sets them up.</span>') + '</div>') + '</section>' +
      (done.length ? '<section class="stack" style="gap:8px;margin-top:22px"><h2 class="sec-h">Finished</h2><div class="compgrid">' + done.map(compCard).join('') + '</div></section>' : '') +
      '</div></main>';
  }

  function matchBox(c, m) {
    const s = m.winner && !m.bye, wa = m.winner && m.winner === m.a, me = isMine(c, m.a) || isMine(c, m.b), st = mStatus(c, m);
    const side = (id, sc, win) => '<span class="p' + (s ? (win ? ' win' : ' lose') : '') + '"><span class="pn">' + entryHTML(c, id) + '</span><b>' + (s && !m.walkover && sc != null ? sc : '') + '</b></span>';
    return '<button class="m' + (me ? ' me' : '') + '" data-a="nav" data-h="#match-' + m.id + '">' + side(m.a, m.scoreA, wa) +
      (m.bye ? '<span class="p bye"><span class="pn">Bye</span></span>' : side(m.b, m.scoreB, m.winner && !wa)) +
      '<span class="st st-' + st.k + '">' + esc(st.k === 'done' && m.walkover ? 'Walkover' : st.t) + '</span></button>';
  }
  function compView() {
    const c = compById(S.compId);
    const back = '<button class="back" data-a="nav" data-h="#comps">' + ICON.back + 'All competitions</button>';
    if (!c) return '<main><div class="wrap">' + back + '<div class="empty panel"><b>' + (S.comps ? 'That competition isn\'t here any more' : 'Loading…') + '</b></div></div></main>';
    const t = S.compTab, p = compProgress(c), busy = S.busy ? ' disabled' : '';
    let body = '';
    if (t === 'draw') {
      body = '<div class="draw" tabindex="0" aria-label="The draw. Scrolls sideways."><div class="bracket" style="grid-template-columns:repeat(' + c.rounds + ',minmax(200px,1fr));min-width:' + (c.rounds * 214) + 'px">' +
        c.roundList.map((r) => '<div class="rcol"><h3>' + esc(r.name) + (r.playBy ? '<small>Play by ' + pbLabel(r.playBy) + '</small>' : '') + '</h3>' + c.matches.filter((m) => m.round === r.no).map((m) => matchBox(c, m)).join('') + '</div>').join('') +
        '</div></div><p class="note">' + (c.handicapped || c.entries.some((e) => e.handicaps.some((h) => h != null)) ? 'Handicaps are in brackets. ' : '') + 'Tap a match for details. Your matches are outlined in orange.</p>';
    } else if (t === 'matches') {
      body = c.roundList.map((r) => '<section class="stack" style="gap:6px;margin-bottom:16px"><h3 class="rh">' + esc(r.name) + (r.playBy ? ' <span class="meta">· play by ' + pbLabel(r.playBy) + '</span>' : '') + '</h3><div class="panel mlist">' +
        c.matches.filter((m) => m.round === r.no).map((m) => '<button class="mrow" data-a="nav" data-h="#match-' + m.id + '"><span>' + entryHTML(c, m.a) + ' <span class="meta">v</span> ' + (m.bye ? 'Bye' : entryHTML(c, m.b)) +
          (m.winner && !m.bye ? '<br><span class="meta">' + (m.walkover ? 'Walkover to ' + esc(entryText(c, m.winner)) : esc(m.scoreA + ' – ' + m.scoreB)) + '</span>' : '') + '</span>' + statusTag(mStatus(c, m)) + '</button>').join('') + '</div></section>').join('');
    } else {
      body = '<div class="panel stack" style="gap:12px"><p class="note" style="margin:0">Each round must be played by its date. Players are emailed when their match is drawn, 7 days before and 2 days before.</p>' +
        c.roundList.map((r) => '<div class="pbrow"><span><b>' + esc(r.name) + '</b><br><span class="meta">' + (r.no < p.cur ? 'Finished' : r.no === p.cur && c.status === 'running' ? 'In progress' : c.status === 'finished' ? 'Finished' : 'Not started') + '</span></span>' +
          (isConv() ? '<span class="erow" style="gap:6px"><input type="date" id="pb-' + r.no + '" value="' + esc(r.playBy) + '" aria-label="Play by date for ' + esc(r.name) + '"><button class="btn small" data-a="savepb" data-r="' + r.no + '"' + busy + '>Save</button></span>' : '<span class="tag' + (r.no === p.cur ? ' warn' : '') + '">' + (r.playBy ? 'Play by ' + pbLabel(r.playBy) : 'No date yet') + '</span>') + '</div>').join('') +
        (isConv() ? '<div class="erow" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><span>Set every round</span><select id="pbweeks" aria-label="Weeks between rounds"><option value="1">1 week</option><option value="2" selected>2 weeks</option><option value="3">3 weeks</option><option value="4">4 weeks</option></select><span>apart, starting from the first round\'s date</span><button class="btn small" data-a="pbspread"' + busy + '>Apply</button></div>' : '') + '</div>';
    }
    const ed = S.compEdit;
    return '<main><div class="wrap">' + back +
      '<div class="page-h"><div><h1>' + esc(c.name) + '</h1><p>' + DISC[c.discipline] + ' knockout · ' + c.entries.length + ' entries' + (c.season ? ' · ' + esc(c.season) : '') + (c.status === 'running' ? ' · ' + esc(roundName(c, p.cur)) + ' · ' + p.done + ' of ' + p.total + ' played' : '') + '</p></div>' +
      (isConv() ? '<div class="erow" style="gap:8px"><button class="btn small" data-a="compedit">Edit</button><button class="btn small danger" data-a="askcompdel">Delete</button></div>' : '') + '</div>' +
      (S.confirm && S.confirm.id === c.id ? '<div class="confirm" style="margin-bottom:12px">Delete ' + esc(c.name) + ' and all its results? This can\'t be undone.<button class="btn small danger" data-a="compdel"' + busy + '>Delete</button><button class="btn small" data-a="nodel">Keep it</button></div>' : '') +
      (ed ? '<form class="panel stack" data-f="compedit" style="gap:10px;margin-bottom:14px"><div class="field"><label for="ce-name">Name</label><input type="text" id="ce-name" maxlength="80" value="' + esc(ed.name) + '"></div><div class="field"><label for="ce-notes">Notes for players <span class="opt">(optional)</span></label><textarea id="ce-notes" maxlength="1000">' + esc(ed.notes) + '</textarea></div><label class="check"><input type="checkbox" id="ce-emails"' + (ed.emailsOn ? ' checked' : '') + '> Email players about their matches</label><div class="erow" style="gap:8px"><button class="btn small primary"' + busy + '>Save</button><button type="button" class="btn small" data-a="compeditcancel">Cancel</button></div></form>' : '') +
      (c.status === 'finished' ? '<div class="soldnote winnote" role="status">🏆 <b>Winner: ' + esc(entryText(c, c.winner)) + '</b><br>Runner-up: ' + esc(entryText(c, c.runnerUp)) + '</div>' : '') +
      (c.notes ? '<p class="compnotes">' + linkify(c.notes) + '</p>' : '') +
      (isConv() && !c.emailsOn ? '<p class="note">Emails to players are off for this competition.</p>' : '') +
      '<div class="ctabs seg" role="tablist" aria-label="Competition views">' + [['draw', 'Draw'], ['matches', 'Matches'], ['dates', 'Play-by dates']].map((x) => '<button role="tab" aria-selected="' + (t === x[0]) + '" aria-pressed="' + (t === x[0]) + '" data-a="comptab" data-t="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      body + '</div></main>';
  }

  function matchView() {
    const f = matchById(S.matchId);
    if (!f) return '<main><div class="wrap"><button class="back" data-a="nav" data-h="#comps">' + ICON.back + 'All competitions</button><div class="empty panel"><b>' + (S.comps ? 'That match isn\'t here any more' : 'Loading…') + '</b></div></div></main>';
    const c = f.c, m = f.m, st = mStatus(c, m), mine = isMine(c, m.a) || isMine(c, m.b), conv = isConv(), busy = S.busy ? ' disabled' : '';
    const side = (id) => { const e = entryOf(c, id); if (!e) return '<span class="pl tbd">To be decided</span>'; return '<span class="pl">' + e.names.map((n, i) => '<span>' + esc(n) + (e.handicaps[i] != null ? '<small>Handicap ' + e.handicaps[i] + '</small>' : '') + '</span>').join('') + '</span>'; };
    const canEnter = !m.bye && m.a && m.b && ((mine && !m.winner) || conv);
    const pb = playBy(c, m);
    let form = '';
    if (canEnter) {
      form = '<form class="panel stack" data-f="result" style="gap:12px"><h2 class="sec-h">' + (m.winner ? 'Correct the result' : 'Enter the result') + '</h2>' +
        (m.winner ? '<p class="note" style="margin:0">Both sides are emailed about the change, and it\'s logged.</p>' : '<p class="note" style="margin:0">Enter the final score. ' + (conv ? '' : 'Once saved it\'s final; only the convenor can change it, so check it first.') + '</p>') +
        '<div class="two"><div class="field"><label for="rs-a">' + esc(entryText(c, m.a)) + '</label><input type="number" inputmode="numeric" min="0" max="999" id="rs-a" value="' + (m.scoreA != null ? m.scoreA : '') + '"></div>' +
        '<div class="field"><label for="rs-b">' + esc(entryText(c, m.b)) + '</label><input type="number" inputmode="numeric" min="0" max="999" id="rs-b" value="' + (m.scoreB != null ? m.scoreB : '') + '"></div></div>' +
        (S.errs.result ? '<span class="err" role="alert">' + esc(S.errs.result) + '</span>' : '') +
        '<div class="erow"><button class="btn primary"' + busy + '>' + (m.winner ? 'Save correction' : 'Save result') + '</button></div></form>' +
        (conv ? '<div class="panel stack" style="gap:10px"><h2 class="sec-h">Walkover</h2><p class="note" style="margin:0">If a match can\'t be played, choose who goes through. No score is recorded.</p><div class="erow" style="gap:8px"><select id="wo" aria-label="Who goes through"><option value="' + m.a + '">' + esc(entryText(c, m.a)) + '</option><option value="' + m.b + '">' + esc(entryText(c, m.b)) + '</option></select><button class="btn small" data-a="walkover"' + busy + '>Award walkover</button></div></div>' : '');
    }
    const ext = conv && !m.winner && !m.bye ? '<div class="panel stack" style="gap:10px"><h2 class="sec-h">Play-by date for this match</h2><p class="note" style="margin:0">The round is due ' + esc(pbLabel((c.roundList.find((r) => r.no === m.round) || {}).playBy) || 'with no date set') + '. Give this match more time if needed.</p><div class="erow" style="gap:8px"><input type="date" id="ext" value="' + esc(m.playBy) + '" aria-label="Play by date for this match"><button class="btn small" data-a="mextend"' + busy + '>Save</button>' + (m.playBy ? '<button class="btn small" data-a="munextend"' + busy + '>Use the round\'s date</button>' : '') + '</div></div>' : '';
    const log = conv && S.mlog && S.mlog.length ? '<div class="panel stack" style="gap:6px"><h2 class="sec-h">Changes</h2>' + S.mlog.map((l) => '<p class="note" style="margin:0"><b>' + esc(l.by) + '</b>, ' + esc(ago(l.at)) + ': ' + esc(l.before) + ' → ' + esc(l.after) + '</p>').join('') + '</div>' : '';
    return '<main><div class="wrap" style="max-width:760px"><button class="back" data-a="nav" data-h="#comp-' + c.id + '">' + ICON.back + esc(c.name) + '</button>' +
      '<article class="panel stack matchcard"><span class="erow" style="gap:6px"><span class="tag">' + esc(roundName(c, m.round)) + '</span>' + statusTag(st) + (m.playBy && !m.winner ? '<span class="tag">Extended</span>' : '') + '</span>' +
      '<div class="vs">' + side(m.a) + '<span class="x">v</span>' + (m.bye ? '<span class="pl">Bye</span>' : side(m.b)) + '</div>' +
      (m.winner && !m.bye ? '<p class="score">' + (m.walkover ? 'Walkover to ' + esc(entryText(c, m.winner)) : esc(m.scoreA + ' – ' + m.scoreB)) + '</p><p class="note" style="text-align:center;margin:0">' + esc(entryText(c, m.winner)) + ' ' + (m.round === c.rounds ? 'won the final' : 'go' + (entryOf(c, m.winner).names.length > 1 ? '' : 'es') + ' through to the ' + esc(roundName(c, m.round + 1).toLowerCase())) + (m.resultBy ? '. Entered by ' + esc(m.resultBy) : '') + (m.resultBy && /\.$/.test(m.resultBy) ? '' : '.') + '</p>' : '') +
      (m.bye ? '<p class="note" style="text-align:center;margin:0">' + esc(entryText(c, m.a)) + ' go' + (entryOf(c, m.a).names.length > 1 ? '' : 'es') + ' straight through.</p>' : '') +
      (!m.winner && !m.bye && m.a && m.b && mine && pb && !m.bookedAt ? '<p class="note" style="text-align:center;margin:0">Arrange a time with your opponent' + (pb ? ' and play by <b>' + pbLabel(pb) + '</b>' : '') + '. Either of you can enter the result.</p>' : '') +
      ((!m.a || !m.b) && !m.bye ? '<p class="note" style="text-align:center;margin:0">Waiting for an earlier match.</p>' : '') +
      '</article>' + bookingHTML(c, m) + form + ext + log + '</div></main>';
  }

  /* --- names typed or pasted by a convenor → members --- */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  function lev(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  function matchName(raw) {
    const q = norm(raw), dir = (S.dir || []).filter((m) => m.active);
    if (!q) return { status: 'none', id: '' };
    const keys = (m) => { const parts = norm(m.name).split(' '), first = parts[0], last = parts[parts.length - 1]; return [norm(m.name), norm(m.short), norm(m.nickname), first + ' ' + last, last + ' ' + first, first + ' ' + last[0], norm(m.short).replace(/ \(.*$/, '')].filter(Boolean); };
    const exact = dir.filter((m) => keys(m).includes(q));
    if (exact.length === 1) return { status: 'ok', id: exact[0].id };
    if (exact.length > 1) return { status: 'maybe', id: exact[0].id, why: 'More than one member matches' };
    let best = null, bd = 99;
    dir.forEach((m) => { keys(m).forEach((k) => { const d = lev(q, k); if (d < bd) { bd = d; best = m; } }); });
    if (best && bd <= Math.max(2, Math.floor(q.length / 5))) return { status: 'maybe', id: best.id, why: 'Did you mean ' + best.name + '?' };
    return { status: 'none', id: '' };
  }
  const memberOptions = (sel) => '<option value="">Choose a member…</option>' + (S.dir || []).filter((m) => m.active).map((m) => '<option value="' + m.id + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(m.name) + (m.nickname ? ' (' + esc(m.nickname) + ')' : '') + '</option>').join('');
  const splitTeam = (s) => s.split(/\s*(?:&|\+|\/| and )\s*/i).map((x) => x.trim()).filter(Boolean);
  function csvCells(line) {
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',' || ch === '\t' || ch === ';') { cells.push(cur.trim()); cur = ''; } else cur += ch; }
    cells.push(cur.trim()); return cells;
  }

  /* entry list or ready-made draw → { entries: [{players:[{raw,status,id,why}], hc:[]}], pairs: [[i|null, i|null]] or null } */
  function parseEntrants(text, mode) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const mk = (raw, hc) => { const players = splitTeam(raw).map((r) => Object.assign({ raw: r }, matchName(r))); return { raw, players, hc: hc || [] }; };
    if (mode !== 'import') return { entries: lines.map((l) => mk(l.replace(/^\d+[.)]\s*/, ''))), pairs: null };
    const rows = lines.map(csvCells).filter((c) => /^\d+$/.test(c[0] || '') && c.length >= 4 && (c[0] === '1'));
    const entries = [], pairs = [];
    rows.sort((a, b) => Number(a[1]) - Number(b[1])).forEach((c) => {
      const side = (name, hc) => { if (!name || /^bye$/i.test(name)) return null; const hcs = String(hc || '').split(/\s*[&/+]\s*/).map((x) => /^-?\d+$/.test(x) ? Number(x) : null); entries.push(mk(name, hcs.some((x) => x != null) ? hcs : [])); return entries.length - 1; };
      pairs.push([side(c[2], c[4]), side(c[3], c[5])]);
    });
    return { entries, pairs };
  }
  function makeDraw(n, mode) {
    let order = Array.from({ length: n }, (_, i) => i);
    if (mode === 'random') for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let size = 2; while (size < n) size *= 2;
    const np = size / 2, byes = size - n, pairs = [];
    let k = 0;
    for (let i = 0; i < np; i++) {
      const isBye = Math.floor((i + 1) * byes / np) > Math.floor(i * byes / np);
      if (isBye) pairs.push([order[k++], null]); else { pairs.push([order[k], order[k + 1]]); k += 2; }
    }
    return pairs;
  }
  function newCompState() {
    const first = isoAdd(todayIso(), 14);
    return { name: '', discipline: 'singles', season: '', handicapped: false, emailsOn: true, notes: '', mode: 'random', text: '', first, weeks: 2, parsed: null, pairs: null, err: '' };
  }
  function ncCheck() {
    const n = S.nc, parsed = parseEntrants(n.text, n.mode);
    n.parsed = parsed; n.err = '';
    if (!parsed.entries.length) { n.err = n.mode === 'import' ? 'No first-round matches found. Each line should be: round,match,player A,player B (round 1 only).' : 'Add at least two entries, one per line.'; n.pairs = null; return; }
    if (n.mode === 'import') {
      const np = parsed.pairs.length;
      if (np & (np - 1)) { n.err = 'The draw has ' + np + ' first-round matches. A knockout needs 1, 2, 4, 8, 16, 32 or 64 (use BYE for byes).'; n.pairs = null; return; }
      n.pairs = parsed.pairs;
    } else n.pairs = parsed.entries.length >= 2 ? makeDraw(parsed.entries.length, n.mode) : null;
  }
  function ncProblems() {
    const n = S.nc, out = [];
    if (!n.parsed) return ['Check the names first.'];
    if (n.name.trim().length < 2) out.push('Give the competition a name.');
    const team = TEAM[n.discipline], seen = {};
    n.parsed.entries.forEach((e, i) => {
      if (e.players.length !== team) out.push('Line ' + (i + 1) + ' (' + e.raw + ') needs ' + team + ' player' + (team > 1 ? 's' : '') + ' for ' + DISC[n.discipline].toLowerCase() + '.');
      e.players.forEach((p) => { if (!p.id) out.push('Choose a member for "' + p.raw + '".'); else if (seen[p.id]) out.push((S.dir.find((m) => m.id === p.id) || {}).name + ' is entered twice.'); else seen[p.id] = 1; });
    });
    if (n.parsed.entries.length < 2) out.push('A competition needs at least two entries.');
    if (!n.pairs) out.push('The draw isn\'t ready.');
    return out;
  }
  const dirName = (id) => { const m = (S.dir || []).find((x) => x.id === id); return m ? m.short : '?'; };
  function ncRead() {
    const n = S.nc; if (!n) return;
    const v = (id) => document.getElementById(id);
    if (v('nc-name')) n.name = v('nc-name').value;
    if (v('nc-disc')) n.discipline = v('nc-disc').value;
    if (v('nc-season')) n.season = v('nc-season').value;
    if (v('nc-hc')) n.handicapped = v('nc-hc').checked;
    if (v('nc-notes')) n.notes = v('nc-notes').value;
    if (v('nc-text')) n.text = v('nc-text').value;
    if (v('nc-first')) n.first = v('nc-first').value || n.first;
    if (v('nc-weeks')) n.weeks = Number(v('nc-weeks').value) || 2;
    if (v('nc-emails')) n.emailsOn = v('nc-emails').checked;
  }
  function compNewView() {
    if (!isConv()) return '<main><div class="wrap"><div class="empty panel"><b>Only convenors and moderators can set up competitions.</b></div></div></main>';
    if (!S.dir) return '<main><div class="wrap"><div class="empty panel"><b>Loading members…</b></div></div></main>';
    const n = S.nc, busy = S.busy ? ' disabled' : '', team = TEAM[n.discipline];
    const rounds = n.pairs ? Math.round(Math.log2(n.pairs.length)) + 1 : 0;
    const roundsNames = Array.from({ length: rounds }, (_, i) => ({ 0: 'Final', 1: 'Semi-finals', 2: 'Quarter-finals' }[rounds - 1 - i] || 'Round ' + (i + 1)));
    const lineRows = n.parsed ? n.parsed.entries.map((e, i) => '<div class="nrow"><span class="nnum">' + (i + 1) + '</span><span class="nplayers">' + e.players.map((p, j) =>
      '<span class="np"><span class="nraw">' + esc(p.raw) + ' ' + (p.status === 'ok' ? '<span class="okc">✓</span>' : p.status === 'maybe' ? '<span class="wc">? ' + esc(p.why || '') + '</span>' : '<span class="bc">Not found</span>') + '</span>' +
      '<select data-np="' + i + ':' + j + '" aria-label="Member for ' + esc(p.raw) + '">' + memberOptions(p.id) + '</select></span>').join('') +
      (e.players.length !== team ? '<span class="bc">Needs ' + team + ' player' + (team > 1 ? 's' : '') + '</span>' : '') + '</span></div>').join('') : '';
    const drawRows = n.pairs ? n.pairs.map((pr, i) => '<li>' + pr.map((x) => x == null ? '<i>Bye</i>' : esc(n.parsed.entries[x].players.map((p) => p.id ? dirName(p.id) : p.raw).join(' & '))).join(' <span class="meta">v</span> ') + '</li>').join('') : '';
    const probs = n.parsed ? ncProblems() : [];
    return '<main><div class="wrap" style="max-width:860px"><button class="back" data-a="nav" data-h="#comps">' + ICON.back + 'All competitions</button>' +
      '<div class="page-h"><div><h1>New competition</h1><p>Knockout. Set it up, check the names and the draw, then create it.</p></div></div>' +
      '<div class="panel stack" style="gap:14px">' +
      '<div class="two"><div class="field"><label for="nc-name">Name</label><input type="text" id="nc-name" maxlength="80" placeholder="Club Singles Championship" value="' + esc(n.name) + '"></div>' +
      '<div class="field"><label for="nc-disc">Type</label><select id="nc-disc">' + Object.keys(DISC).map((k) => '<option value="' + k + '"' + (n.discipline === k ? ' selected' : '') + '>' + DISC[k] + '</option>').join('') + '</select></div></div>' +
      '<div class="two"><div class="field"><label for="nc-season">Season <span class="opt">(optional)</span></label><input type="text" id="nc-season" maxlength="20" placeholder="2026/27" value="' + esc(n.season) + '"></div>' +
      '<div class="field" style="align-self:end"><label class="check"><input type="checkbox" id="nc-hc"' + (n.handicapped ? ' checked' : '') + '> Handicap event</label></div></div>' +
      '<div class="field"><label for="nc-notes">Notes for players <span class="opt">(optional)</span></label><textarea id="nc-notes" maxlength="1000" placeholder="Rules, dress, who to contact…">' + esc(n.notes) + '</textarea></div>' +
      '</div>' +
      '<div class="panel stack" style="gap:12px;margin-top:16px"><h2 class="sec-h">Entries and draw</h2>' +
      '<div class="seg" role="group" aria-label="How is the draw made?" style="display:inline-flex;flex-wrap:wrap">' + [['random', 'Random draw'], ['order', 'In the order listed'], ['import', 'I already have the draw']].map((x) => '<button aria-pressed="' + (n.mode === x[0]) + '" data-a="ncmode" data-m="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      (n.mode === 'import'
        ? '<p class="note" style="margin:0">Paste the first round, one match per line: <code>round,match,player A,player B,handicap A,handicap B</code> (handicaps optional; team players joined with <code>&amp;</code>; <code>BYE</code> for a bye). From a spreadsheet, copy the columns and paste. A photo of a written draw can be turned into this with Claude.</p>'
        : '<p class="note" style="margin:0">One entry per line. ' + (team > 1 ? 'Join team players with <code>&amp;</code>, for example <code>Alex Morgan &amp; Jo Sutherland</code>. ' : '') + 'Full names, short names (Jo S.) or nicknames all work. ' + (n.mode === 'order' ? 'Line 1 plays line 2, line 3 plays line 4, and so on; byes go to the first lines.' : 'The Depot draws it at random; byes are spread through the draw.') + '</p>') +
      '<textarea id="nc-text" style="min-height:170px;font-family:ui-monospace,monospace;font-size:14px" placeholder="' + (n.mode === 'import' ? 'round,match,player_a,player_b&#10;1,1,Alex Morgan,Sam Lee&#10;1,2,Jo Sutherland,BYE' : 'Alex Morgan&#10;Jo Sutherland&#10;Sam Lee') + '">' + esc(n.text) + '</textarea>' +
      '<div class="erow" style="gap:8px"><label class="btn small">Choose CSV file<input type="file" id="nc-file" accept=".csv,text/csv,text/plain" style="position:absolute;width:1px;height:1px;opacity:0"></label><button class="btn small primary" data-a="nccheck">Check names and draw</button></div>' +
      (n.err ? '<div class="err" role="alert">' + esc(n.err) + '</div>' : '') +
      (n.parsed && n.parsed.entries.length ? '<div class="nlist">' + lineRows + '</div>' : '') +
      '</div>' +
      (n.pairs ? '<div class="panel stack" style="gap:10px;margin-top:16px"><h2 class="sec-h">First round</h2><ol class="drawlist">' + drawRows + '</ol>' + (n.mode === 'random' ? '<div><button class="btn small" data-a="ncshuffle">Draw again</button></div>' : '') +
        '<h2 class="sec-h" style="margin-top:6px">Play-by dates</h2><div class="erow" style="gap:8px"><label for="nc-first">First round by</label><input type="date" id="nc-first" value="' + esc(n.first) + '"><span>then every</span><select id="nc-weeks">' + [1, 2, 3, 4].map((w) => '<option value="' + w + '"' + (n.weeks === w ? ' selected' : '') + '>' + w + ' week' + (w > 1 ? 's' : '') + '</option>').join('') + '</select></div>' +
        '<p class="note" style="margin:0">' + roundsNames.map((r, i) => esc(r) + ': ' + pbLabel(isoAdd(n.first, i * 7 * n.weeks))).join(' · ') + '. You can change these later.</p>' +
        '<label class="check"><input type="checkbox" id="nc-emails"' + (n.emailsOn ? ' checked' : '') + '> Email players when their match is drawn, and before play-by dates</label><p class="note" style="margin:-6px 0 0">Untick this for a practice or test competition.</p>' +
        (probs.length ? '<ul class="probs">' + probs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        '<div><button class="btn primary" data-a="nccreate"' + (probs.length ? ' disabled' : '') + busy + '>Create competition</button></div></div>' : '') +
      '</div></main>';
  }

  /* --- handicaps (convenors) --- */
  function handicapsView() {
    if (!isConv()) return '<main><div class="wrap"><div class="empty panel"><b>Only convenors and moderators can change handicaps.</b></div></div></main>';
    if (!S.dir) return '<main><div class="wrap"><div class="empty panel"><b>Loading members…</b></div></div></main>';
    const q = norm(S.hq), rows = S.dir.filter((m) => m.active && (!q || norm(m.name + ' ' + m.nickname).includes(q))), busy = S.busy ? ' disabled' : '';
    const hp = S.hcPreview;
    return '<main><div class="wrap" style="max-width:860px"><button class="back" data-a="nav" data-h="#comps">' + ICON.back + 'Competitions</button>' +
      '<div class="page-h"><div><h1>Handicaps</h1><p>Each player\'s current handicap. New draws copy it, so a draw already under way keeps the handicaps it started with.</p></div></div>' +
      '<div class="filterrow"><div class="search" style="flex:1 1 240px">' + ICON.search + '<input type="text" id="hq" placeholder="Find a member" value="' + esc(S.hq) + '" aria-label="Find a member"></div><span class="count">' + S.dir.filter((m) => m.active && m.handicap != null).length + ' with a handicap</span></div>' +
      '<div class="tablewrap"><table class="hctable"><thead><tr><th>Member</th><th>Handicap</th><th>Last changed</th></tr></thead><tbody>' +
      rows.map((m) => '<tr><td>' + esc(m.name) + (m.nickname ? '<div class="note">' + esc(m.nickname) + '</div>' : '') + '</td><td><input class="hin" type="number" inputmode="numeric" min="-20" max="50" step="1" value="' + (m.handicap == null ? '' : m.handicap) + '" data-hc="' + m.id + '" aria-label="Handicap for ' + esc(m.name) + '"></td><td class="note">' + (m.hcAt ? esc(ago(m.hcAt)) + (m.hcBy ? ', ' + esc(m.hcBy) : '') : '') + '</td></tr>').join('') +
      (rows.length ? '' : '<tr><td colspan="3" class="note">No members match.</td></tr>') + '</tbody></table></div><p class="note">Changes save as soon as you leave the box. Leave it empty for no handicap.</p>' +
      '<div class="panel stack" style="gap:10px;margin-top:18px"><h2 class="sec-h">Paste a list</h2><p class="note" style="margin:0">One per line: <code>name,handicap</code>. Copy two columns from a spreadsheet and paste. You\'ll see every change before it\'s saved.</p>' +
      '<textarea id="hcpaste" style="font-family:ui-monospace,monospace;font-size:14px" placeholder="Alex Morgan,4&#10;Jo Sutherland,1">' + esc(S.hcText) + '</textarea><div class="erow" style="gap:8px"><label class="btn small">Choose CSV file<input type="file" id="hcfile" accept=".csv,text/csv,text/plain" style="position:absolute;width:1px;height:1px;opacity:0"></label><button class="btn small primary" data-a="hccheck">Check the list</button></div>' +
      (hp ? '<div class="nlist">' + hp.map((r, i) => '<div class="nrow"><span class="nnum">' + (i + 1) + '</span><span class="np"><span class="nraw">' + esc(r.raw) + ' → <b>' + (r.ok ? esc(r.hc == null ? 'no handicap' : String(r.hc)) : '<span class="bc">' + esc(r.hcRaw) + ' isn\'t a valid handicap</span>') + '</b> ' + (r.status === 'ok' ? '<span class="okc">✓</span>' : r.status === 'maybe' ? '<span class="wc">? Check the member</span>' : '<span class="bc">Not found</span>') + '</span><select data-hp="' + i + '" aria-label="Member for ' + esc(r.raw) + '">' + memberOptions(r.id) + '</select></span></div>').join('') + '</div>' +
        '<div class="erow" style="gap:8px"><button class="btn small primary" data-a="hcapply"' + busy + '>Save ' + hp.filter((r) => r.id && r.ok).length + ' handicaps</button><span class="note">Rows without a member or a valid number are skipped.</span></div>' : '') +
      '</div></div></main>';
  }

  /* ---------- Home: this week at the club ---------- */
  const COMP_HOURS = 3;
  function bookedMatches() {
    const out = [];
    (S.comps || []).forEach((c) => c.matches.forEach((m) => { if (m.bookedAt && !m.bye) out.push({ c, m }); }));
    return out.sort((a, b) => a.m.bookedAt - b.m.bookedAt);
  }
  const matchTitle = (c, m) => c.name + ' ' + roundName(c, m.round).replace('Quarter-finals', 'QF').replace('Semi-finals', 'SF') + ': ' + entryText(c, m.a) + ' v ' + entryText(c, m.b);
  function matchEvents() {
    return bookedMatches().map(({ c, m }) => ({ id: 'm-' + m.id, matchId: m.id, uid: 'match-' + m.id, start: m.bookedAt, end: new Date(m.bookedAt.getTime() + COMP_HOURS * 36e5), allDay: false,
      title: matchTitle(c, m), where: m.rink ? 'Rink ' + m.rink : '', kind: 'comp', details: m.winner ? 'Result: ' + (m.walkover ? 'walkover' : m.scoreA + ' – ' + m.scoreB) : 'Club competition. Come and watch!' }));
  }
  const allEvents = () => (S.events || []).concat(matchEvents()).sort((a, b) => a.start - b.start);
  function markersNeeded() {
    const now = Date.now();
    return bookedMatches().filter(({ m }) => m.markerNeeded && !m.markerId && !m.winner && m.bookedAt.getTime() > now - 36e5);
  }
  function markerRow(x) {
    const { c, m } = x, mine = isMine(c, m.a) || isMine(c, m.b);
    return '<div class="mrow"><span><b>' + esc(entryText(c, m.a)) + ' v ' + esc(entryText(c, m.b)) + '</b><br><span class="meta">' + esc(whenShort(m)) + ' · ' + esc(c.name) + '</span></span>' +
      (mine ? '<button class="btn small" data-a="nav" data-h="#match-' + m.id + '">Your match</button>' : '<button class="btn small go" data-a="volunteer" data-id="' + m.id + '"' + (S.busy ? ' disabled' : '') + '>I can mark</button>') + '</div>';
  }
  const whenShort = (m) => dlabel(m.bookedAt) + ', ' + tlabel(m.bookedAt) + (m.rink ? ', rink ' + m.rink : '');
  function myNextMatch() {
    let best = null;
    (S.comps || []).filter((c) => c.status === 'running').forEach((c) => c.matches.forEach((m) => {
      if (m.winner || m.bye || !(isMine(c, m.a) || isMine(c, m.b))) return;
      const key = m.bookedAt ? m.bookedAt.getTime() : new Date((playBy(c, m) || '2999-01-01') + 'T23:00:00').getTime() + (m.a && m.b ? 0 : 1e12);
      if (!best || key < best.key) best = { c, m, key };
    }));
    return best;
  }
  function homeView() {
    const nm = myNextMatch(), ta = toAnswer().length, now = Date.now(), week = now + 7 * 864e5;
    const evs = allEvents().filter((e) => e.end.getTime() > now && e.start.getTime() < week).slice(0, 6);
    const watch = bookedMatches().filter(({ m }) => !m.winner && m.bookedAt.getTime() > now - COMP_HOURS * 36e5 && m.bookedAt.getTime() < now + 14 * 864e5).slice(0, 5);
    const mk = markersNeeded().slice(0, 5);
    const fresh = S.listings.filter((l) => live(l)).sort((a, b) => b.created - a.created).slice(0, 3);
    let hero = '';
    if (nm) {
      const { c, m } = nm, opp = isMine(c, m.a) ? m.b : m.a, pb = playBy(c, m);
      hero = '<section class="hero" aria-label="Your next match"><h2>Your next match</h2><div class="mine"><span class="hmeta">' + esc(c.name) + ' · ' + esc(roundName(c, m.round)) + '</span>' +
        '<span class="big">v ' + (opp ? esc(entryText(c, opp)) : 'the winner of an earlier match') + '</span>' +
        (m.bookedAt ? '<span>Booked <b>' + esc(whenShort(m)) + '</b>' + (m.markerNeeded ? (m.markerName ? ' · marker ' + esc(m.markerName) : ' · <b>marker still needed</b>') : '') + '</span>'
          : (opp ? '<span>' + (pb ? '<b>Play by ' + pbLabel(pb) + '</b> · ' + (daysTo(pb) >= 0 ? daysTo(pb) + ' day' + (daysTo(pb) === 1 ? '' : 's') + ' left' : 'overdue') + ' · ' : '') + 'not booked yet</span>' : '<span>Waiting for an earlier match.</span>')) +
        '<div class="erow" style="gap:8px"><button class="btn go" data-a="nav" data-h="#match-' + m.id + '">' + (m.bookedAt || !opp ? 'View match' : 'Book a time') + '</button><button class="btn ghost" data-a="nav" data-h="#comp-' + c.id + '">See the draw</button></div></div></section>';
    }
    const sec = (title, link, linkLabel, body) => '<section class="hsec"><h2 class="sec-h hrow"><span>' + title + '</span>' + (link ? '<button class="btn link" data-a="nav" data-h="' + link + '">' + linkLabel + '</button>' : '') + '</h2><div class="panel hpanel">' + body + '</div></section>';
    return '<main><div class="wrap">' +
      '<div class="page-h"><div><h1>This week at the club</h1><p>' + esc(dlabel(new Date())) + '. What\'s on, and what needs you.</p></div></div>' +
      (ta ? '<button class="todo-banner" data-a="nav" data-h="#mine">' + ICON.chat + '<span>' + (ta === 1 ? '1 question' : ta + ' questions') + ' on your listings ' + (ta === 1 ? 'needs' : 'need') + ' an answer</span><span class="chev">' + ICON.chev + '</span></button>' : '') +
      hero +
      '<div class="hgrid">' +
      sec('What\'s on', '#whatson', 'Calendar', evs.length ? evs.map((e) => evRow(e, true)).join('') : '<p class="note" style="margin:8px 0">Nothing on the calendar for the next 7 days.</p>') +
      sec('Come and watch', '#comps', 'Comps', watch.length ? watch.map(({ c, m }) => '<button class="ev" data-a="nav" data-h="#match-' + m.id + '"><span class="ev-t">' + tlabel(m.bookedAt) + '<small>' + dlabel(m.bookedAt) + '</small></span><span class="ev-b"><span class="ev-title">' + esc(entryText(c, m.a)) + ' v ' + esc(entryText(c, m.b)) + '</span><span class="meta">' + esc(c.name) + ' · ' + esc(roundName(c, m.round)) + (m.rink ? ' · rink ' + esc(m.rink) : '') + '</span></span></button>').join('') : '<p class="note" style="margin:8px 0">No competition matches booked in the next two weeks.</p>') +
      sec('Markers needed', '', '', mk.length ? mk.map(markerRow).join('') : '<p class="note" style="margin:8px 0">Every booked match has a marker. Thanks, everyone.</p>') +
      sec('New in the marketplace', '#market', 'Browse', fresh.length ? fresh.map((l) => '<button class="li" data-a="open" data-id="' + l.id + '"><span class="tn">' + img(l.photos[0], l, true) + '</span><span><b>' + esc(l.title) + '</b><br><span class="meta">' + esc(secName(l.section)) + ' · ' + esc(ago(l.created)) + '</span></span><span class="lp">' + (l.section === 'market' ? esc(priceText(l)) : '') + '</span></button>').join('') : '<p class="note" style="margin:8px 0">No listings yet.</p>') +
      '</div></div></main>';
  }
  /* booking and marker panels on the match page */
  function bookingHTML(c, m) {
    if (m.bye || m.winner || !m.a || !m.b) {
      return m.bookedAt && !m.bye ? '<div class="panel stack" style="gap:6px"><h2 class="sec-h">When</h2><p style="margin:0">' + esc(whenShort(m)) + '</p>' + (m.markerName ? '<p class="note" style="margin:0">Marked by ' + esc(m.markerName) + '</p>' : '') + '</div>' : '';
    }
    const mine = isMine(c, m.a) || isMine(c, m.b), conv = isConv(), can = mine || conv, busy = S.busy ? ' disabled' : '';
    const pb = playBy(c, m), editing = S.bookEdit === m.id || (!m.bookedAt && can);
    let h = '<div class="panel stack" style="gap:12px"><h2 class="sec-h">' + (m.bookedAt ? 'Booked' : 'Book a time') + '</h2>';
    if (m.bookedAt && !(editing && can)) {
      h += '<p class="when">' + esc(dlabel(m.bookedAt)) + ', ' + esc(tlabel(m.bookedAt)) + (m.rink ? ' · rink ' + esc(m.rink) : '') + '</p>' +
        '<p class="note" style="margin:0">Booked by ' + esc((m.bookedBy || 'a player').replace(/\.$/, '')) + '. Members can see it on Home and What\'s on, so come and watch.</p>' +
        '<div class="erow" style="gap:8px"><button class="btn small" data-a="matchics">' + ICON.plus + 'Add to my calendar</button>' + (can ? '<button class="btn small" data-a="bookedit">Change</button><button class="btn small" data-a="bookcancel"' + busy + '>Cancel booking</button>' : '') + '</div>';
    } else if (can) {
      const d = m.bookedAt ? mp(m.bookedAt) : null;
      const dv = d ? d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0') : '';
      const tv = d ? String(d.h).padStart(2, '0') + ':' + String(d.mi).padStart(2, '0') : '';
      h += '<p class="note" style="margin:0">Agree a time with ' + (isMine(c, m.a) ? esc(entryText(c, m.b)) : isMine(c, m.b) ? esc(entryText(c, m.a)) : 'both sides') + ', then book it here. ' + (pb ? 'It needs to be on or before <b>' + pbLabel(pb) + '</b>. ' : '') + 'Everyone in the match is emailed.</p>' +
        '<form class="stack" data-f="book" style="gap:10px"><div class="three"><div class="field"><label for="bk-d">Date</label><input type="date" id="bk-d" value="' + dv + '" min="' + todayIso() + '"' + (pb && !conv ? ' max="' + pb + '"' : '') + '></div>' +
        '<div class="field"><label for="bk-t">Time</label><input type="time" id="bk-t" step="900" value="' + (tv || '10:00') + '"></div>' +
        '<div class="field"><label for="bk-r">Rink <span class="opt">(optional)</span></label><input type="text" id="bk-r" maxlength="20" value="' + esc(m.rink) + '" placeholder="3"></div></div>' +
        '<label class="check"><input type="checkbox" id="bk-m"' + (m.markerNeeded || !m.bookedAt ? ' checked' : '') + '> We need a marker</label>' +
        (S.errs.book ? '<span class="err" role="alert">' + esc(S.errs.book) + '</span>' : '') +
        '<div class="erow" style="gap:8px"><button class="btn primary"' + busy + '>' + (m.bookedAt ? 'Save changes' : 'Book it') + '</button>' + (m.bookedAt ? '<button type="button" class="btn" data-a="bookeditcancel">Cancel</button>' : '') + '</div></form>';
    } else {
      h += '<p class="note" style="margin:0">Not booked yet' + (pb ? '. It needs to be played by ' + pbLabel(pb) : '') + '.</p>';
    }
    h += '</div>';
    if (m.bookedAt) h += markerHTML(c, m, mine, conv);
    return h;
  }
  function markerHTML(c, m, mine, conv) {
    const busy = S.busy ? ' disabled' : '', meMarker = S.me && m.markerId === S.me.id;
    let h = '<div class="panel stack" style="gap:10px"><h2 class="sec-h">Marker</h2>';
    if (m.markerId) {
      h += '<p style="margin:0"><b>' + esc(m.markerName) + '</b> ' + (meMarker ? '(you) are' : 'is') + ' marking this match.</p>';
      if (meMarker || conv) h += '<div class="erow" style="gap:8px"><button class="btn small" data-a="unmark"' + busy + '>' + (meMarker ? 'I can\'t mark any more' : 'Remove marker') + '</button></div>';
    } else if (m.markerNeeded) {
      h += '<p style="margin:0"><span class="tag warn">Marker needed</span></p>';
      if (!mine) h += '<p class="note" style="margin:0">Can you help? You\'ll get a reminder the day before.</p><div class="erow"><button class="btn go" data-a="volunteer" data-id="' + m.id + '"' + busy + '>I can mark</button></div>';
      else h += '<p class="note" style="margin:0">It\'s listed under Markers needed on Home for other members to offer. You\'ll get an email when someone does.</p><div class="erow"><button class="btn small" data-a="nomarker"' + busy + '>We don\'t need a marker</button></div>';
    } else {
      h += '<p class="note" style="margin:0">No marker requested.</p>' + (mine || conv ? '<div class="erow"><button class="btn small" data-a="askmarker"' + busy + '>Request a marker</button></div>' : '');
    }
    if (conv) h += '<div class="erow" style="gap:8px;border-top:1px solid var(--line);padding-top:10px"><select id="as-m" aria-label="Assign a marker">' + memberOptions('') + '</select><button class="btn small" data-a="assignmarker"' + busy + '>Assign</button></div>' + (S.dir ? '' : '<p class="note" style="margin:0">Loading members…</p>');
    return h + '</div>';
  }

  /* ---------- club calendar ---------- */
  const TZ = 'Australia/Melbourne';
  const KINDS = [['bowls', 'Bowls'], ['social', 'Social'], ['club', 'Club'], ['comp', 'Comp']];
  const kindName = (k) => (KINDS.find((x) => x[0] === k) || KINDS[2])[1];
  const mfmt = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
  const mp = (d) => { const o = {}; mfmt.formatToParts(d).forEach((x) => { o[x.type] = x.value; }); return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, dow: o.weekday.slice(0, 3) }; };
  const dkey = (d) => { const p = mp(d); return p.y * 10000 + p.m * 100 + p.d; };
  const dlabel = (d, withDow) => { const p = mp(d); return (withDow === false ? '' : p.dow + ' ') + p.d + ' ' + MON[p.m - 1]; };
  const tlabel = (d) => { const p = mp(d); return (p.h % 12 || 12) + (p.mi ? ':' + String(p.mi).padStart(2, '0') : '') + (p.h < 12 ? 'am' : 'pm'); };
  const lastDay = (e) => new Date(e.end.getTime() - 1);   // all-day ends are exclusive
  function whenText(e) {
    if (e.allDay) {
      const a = dlabel(e.start), b = dlabel(lastDay(e));
      return (a === b ? a : a + ' to ' + b) + ' · all day';
    }
    const same = dkey(e.start) === dkey(e.end);
    return dlabel(e.start) + ', ' + tlabel(e.start) + (e.end > e.start ? (same ? ' to ' + tlabel(e.end) : ' to ' + dlabel(e.end) + ', ' + tlabel(e.end)) : '');
  }
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  function calStatus() {
    const i = S.calInfo || {};
    if (!i.calendar_synced_at) return 'The club calendar isn\'t connected yet.';
    return 'From the club calendar · updated ' + ago(new Date(i.calendar_synced_at));
  }
  function evRow(e, withDay) {
    const t = e.allDay ? 'All day' : tlabel(e.start), k = dkey(e.start), today = dkey(new Date());
    const day = withDay ? (k <= today ? 'Today' : k === dkey(new Date(Date.now() + 864e5)) ? 'Tomorrow' : dlabel(e.start)) : '';
    return '<button class="ev" data-a="nav" data-h="' + (e.matchId ? '#match-' + esc(e.matchId) : '#event-' + esc(e.id)) + '"><span class="ev-t">' + t + (withDay ? '<small>' + day + '</small>' : e.allDay && dkey(e.start) !== dkey(lastDay(e)) ? '<small>to ' + dlabel(lastDay(e), false) + '</small>' : '') + '</span>' +
      '<span class="ev-b"><span class="ev-title"><i class="kdot k-' + esc(e.kind) + '" aria-hidden="true"></i>' + esc(e.title) + '</span><span class="meta">' + (e.where ? esc(e.where.split(',')[0]) + ' · ' : '') + kindName(e.kind) + '</span></span></button>';
  }
  function calendarView() {
    if (!S.events) return '<main><div class="wrap"><div class="empty panel"><b>Loading what\'s on…</b></div></div></main>';
    const f = S.calFilter, nowT = Date.now(), today = dkey(new Date());
    const upto = nowT + S.calDays * 864e5;
    const list = allEvents().filter((e) => e.end.getTime() > nowT && (f === 'all' || e.kind === f));
    const shown = list.filter((e) => e.start.getTime() <= upto);
    const groups = new Map();
    shown.forEach((e) => { const k = Math.max(dkey(e.start), today); if (!groups.has(k)) groups.set(k, { d: e.start.getTime() < nowT ? new Date() : e.start, items: [] }); groups.get(k).items.push(e); });
    const tomorrow = dkey(new Date(nowT + 864e5));
    const body = shown.length ? Array.from(groups.entries()).sort((a, b) => a[0] - b[0]).map(([k, g]) =>
      '<section class="day' + (k === today ? ' today' : '') + '"><h2>' + (k === today ? 'Today · ' : k === tomorrow ? 'Tomorrow · ' : '') + dlabel(g.d) + '</h2>' + g.items.map((e) => evRow(e)).join('') + '</section>').join('')
      : '<div class="empty"><b>' + (S.events.length ? 'Nothing coming up' + (f === 'all' ? '' : ' in ' + kindName(f)) : 'No events yet') + '</b><span>' + (S.events.length ? 'Try another filter.' : 'Events on the club calendar will show here.') + '</span></div>';
    const more = list.length > shown.length;
    const i = S.calInfo || {}, okStatus = !i.calendar_status || i.calendar_status === 'ok';
    return '<main><div class="wrap">' +
      '<div class="page-h"><div><h1>What\'s on</h1><p>' + esc(calStatus()) + '</p></div></div>' +
      '<div class="chips" role="group" aria-label="Show" style="margin-bottom:14px">' + [['all', 'All']].concat(KINDS).map((k) => '<button class="chip" data-a="calf" data-k="' + k[0] + '" aria-pressed="' + (f === k[0]) + '">' + (k[0] !== 'all' ? '<i class="kdot k-' + k[0] + '" aria-hidden="true"></i>' : '') + k[1] + '</button>').join('') + '</div>' +
      '<div class="panel agenda">' + body + '</div>' +
      (more ? '<div style="text-align:center;margin-top:14px"><button class="btn" data-a="calmore">Show more</button></div>' : '') +
      (isMod() ? '<div class="panel stack calmod" style="gap:8px;margin-top:22px"><h2 class="sec-h">Calendar connection</h2>' +
        '<p class="note" style="margin:0">' + (i.calendar_name ? 'Reading <b>' + esc(i.calendar_name) + '</b>' : 'No calendar read yet') + (i.calendar_count ? ' · ' + esc(i.calendar_count) + ' events' : '') + (i.calendar_synced_at ? ' · last read ' + esc(ago(new Date(i.calendar_synced_at))) : '') + '. It updates every 30 minutes. Only moderators see this.</p>' +
        (okStatus ? '' : '<div class="dbwarn" role="alert" style="margin:0"><b>Problem:</b> ' + esc(i.calendar_status) + '</div>') +
        '<div class="erow"><button class="btn small" data-a="calsync"' + (S.busy ? ' disabled' : '') + '>Update now</button></div></div>' : '') +
      '</div></main>';
  }
  function eventView() {
    const e = (S.events || []).find((x) => x.id === S.evId);
    const back = '<button class="back" data-a="nav" data-h="#whatson">' + ICON.back + 'Back to What\'s on</button>';
    if (!e) return '<main><div class="wrap">' + back + '<div class="empty panel"><b>' + (S.events ? 'That event isn\'t on the calendar any more' : 'Loading…') + '</b></div></div></main>';
    return '<main><div class="wrap" style="max-width:720px">' + back +
      '<article class="panel stack evd"><span class="row" style="display:flex;gap:8px"><span class="tag"><i class="kdot k-' + esc(e.kind) + '" aria-hidden="true"></i>' + kindName(e.kind) + '</span></span>' +
      '<h1 class="d-title">' + esc(e.title) + '</h1>' +
      '<dl class="facts"><dt>When</dt><dd>' + esc(whenText(e)) + '</dd>' + (e.where ? '<dt>Where</dt><dd>' + esc(e.where) + ' <a class="maplink" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.where) + '" target="_blank" rel="noopener">Map</a></dd>' : '') + '</dl>' +
      (e.details ? '<p class="evdesc">' + linkify(e.details) + '</p>' : '') +
      '<div class="erow"><button class="btn primary" data-a="addcal">' + ICON.plus + 'Add to my calendar</button></div></article></div></main>';
  }
  function addToCalendar(e) {
    const ic = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const z = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const dd = (d) => { const p = mp(d); return p.y + String(p.m).padStart(2, '0') + String(p.d).padStart(2, '0'); };
    const fold = (l) => { const out = []; while (l.length > 74) { out.push(l.slice(0, 74)); l = ' ' + l.slice(74); } out.push(l); return out.join('\r\n'); };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thornbury Bowls Club//The Tram Depot//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + e.uid.replace(/@.*/, '') + '-' + z(e.start) + '@depot.thornburybowls.com.au', 'DTSTAMP:' + z(new Date()),
      e.allDay ? 'DTSTART;VALUE=DATE:' + dd(e.start) : 'DTSTART:' + z(e.start),
      e.allDay ? 'DTEND;VALUE=DATE:' + dd(e.end) : 'DTEND:' + z(e.end > e.start ? e.end : new Date(e.start.getTime() + 36e5)),
      'SUMMARY:' + ic(e.title)].concat(e.where ? ['LOCATION:' + ic(e.where)] : [], e.details ? ['DESCRIPTION:' + ic(e.details)] : [], ['END:VEVENT', 'END:VCALENDAR']);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
    a.download = e.title.replace(/[^A-Za-z0-9 -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Calendar file downloaded. Open it to add the event.');
  }

  function profileView() {
    const me = S.me, busy = S.busy ? ' disabled' : '';
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to browsing</button>' +
      '<div class="page-h"><div><h1>Me</h1><p>Your profile, listings and tools.</p></div></div>' +
      '<div class="panel melinks" style="max-width:640px;margin-bottom:16px">' +
        '<button class="mrow" data-a="nav" data-h="#mine"><span>' + ICON.list + ' <b>My listings</b></span>' + (toAnswer().length ? '<span class="tag warn">' + toAnswer().length + ' to answer</span>' : '<span class="chev">' + ICON.chev + '</span>') + '</button>' +
        (isMod() ? '<button class="mrow" data-a="nav" data-h="#mod"><span>' + ICON.shield + ' <b>Moderation</b></span>' + (S.reports.length ? '<span class="tag bad">' + S.reports.length + ' report' + (S.reports.length === 1 ? '' : 's') + '</span>' : '<span class="chev">' + ICON.chev + '</span>') + '</button>' : '') +
        (isConv() ? '<button class="mrow" data-a="nav" data-h="#handicaps"><span>' + ICON.trophy + ' <b>Handicaps</b></span><span class="chev">' + ICON.chev + '</span></button><button class="mrow" data-a="nav" data-h="#comp-new"><span>' + ICON.plus + ' <b>New competition</b></span><span class="chev">' + ICON.chev + '</span></button>' : '') +
      '</div>' +
      '<h2 class="sec-h" style="margin:0 0 8px">My profile</h2>' +
      '<div class="panel stack" style="max-width:640px">' +
      '<dl class="facts"><dt>Name</dt><dd>' + esc(me.name) + '</dd><dt>Email</dt><dd style="overflow-wrap:anywhere">' + esc(me.email) + '</dd><dt>Shown as</dt><dd>' + esc(me.short) + '</dd></dl>' +
      '<form class="stack" style="gap:10px" data-f="nickname" novalidate>' +
      '<div class="field"><label for="f-nick">Nickname <span class="note">(optional)</span></label>' +
      '<input type="text" id="f-nick" maxlength="30" value="' + esc(me.nickname) + '" placeholder="Tiger" autocomplete="nickname">' +
      '<span class="hint">Shown next to your name on your listings and questions, for example "Tiger (' + esc(shortOf(me.name)) + ')". 2 to 30 letters, numbers, spaces, hyphens, full stops or apostrophes.</span>' +
      (S.nickErr ? '<span class="err" role="alert">' + esc(S.nickErr) + '</span>' : '') + '</div>' +
      '<div class="erow" style="gap:10px"><button class="btn go"' + busy + '>Save nickname</button>' + (me.nickname ? '<button type="button" class="btn" data-a="clearnick"' + busy + '>Remove nickname</button>' : '') + '</div>' +
      '</form>' +
      '<p class="note" style="margin:0">Your full name and email are only seen by the Depot\'s moderators. To change them, contact <span class="sel">' + esc(CONTACT) + '</span>.</p>' +
      '</div>' +
      '<div style="margin-top:16px"><button class="btn" data-a="asksignout">' + ICON.signout + 'Sign out</button></div>' +
      '</div></main>';
  }

  function whatsNewView() {
    return '<main><div class="wrap"><button class="back" data-a="home">' + ICON.back + 'Back to browsing</button>' +
      '<div class="page-h"><div><h1>What\'s new</h1><p>Changes to the Depot, newest first.</p></div></div>' +
      '<div class="stack" style="max-width:640px">' + (VER.notes || []).map((n) =>
        '<section class="panel"><h2 class="sec-h" style="margin:0 0 6px">Version ' + esc(n.version) + '</h2><p class="meta" style="margin:0 0 8px">' + esc(fdate(n.date)) + '</p><ul class="notes">' + n.items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul></section>').join('') +
      '</div></div></main>';
  }

  function signinView() {
    const step = S.signStep, busy = S.busy ? ' disabled' : '';
    return '<div class="signin"><div class="wrap"><div class="sbox">' +
      '<div class="slogo"><img class="c" src="' + CREST + '" alt="Thornbury Bowls Club crest"><div><span class="sign">The Tram Depot</span><span class="sign-sub" style="font-size:14px">Thornbury Bowls Club</span></div></div>' +
      '<div class="scard">' +
      (step === 'email'
        ? '<h1>Sign in with your email</h1><p>Use the email address the club has on file. We\'ll send you a 6-digit code. No password needed.</p>' +
          '<form class="stack" style="gap:10px" data-f="email" novalidate><label for="em" style="font-weight:700">Email</label><input type="email" id="em" autocomplete="email" inputmode="email" value="' + esc(S.signEmail) + '" placeholder="name@example.com">' + (S.signErr ? '<span class="err" role="alert">' + esc(S.signErr) + '</span>' : '') + '<button class="btn primary"' + busy + '>' + (S.busy ? 'Sending…' : 'Send code') + '</button></form>' +
          '<p class="note">For Thornbury Bowls Club members only. Not on the list, or changed your email? Contact <span class="sel">' + esc(CONTACT) + '</span>.</p>'
        : '<h1>Check your email</h1><p>We sent a code to <b style="color:var(--ink)">' + esc(S.signEmail) + '</b>. It works for 10 minutes. Check your junk folder if it hasn\'t arrived.</p>' +
          '<form class="stack" style="gap:10px" data-f="code" novalidate><label for="code" style="font-weight:700">6-digit code</label><input type="text" id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······">' + (S.signErr ? '<span class="err" role="alert">' + esc(S.signErr) + '</span>' : '') + '<button class="btn primary"' + busy + '>' + (S.busy ? 'Signing in…' : 'Sign in') + '</button></form>' +
          '<p class="note">You\'ll stay signed in on this device.</p>' +
          '<div class="erow"><button class="btn link" data-a="changeemail">Use a different email</button><button class="btn link" data-a="resend"' + busy + '>Send a new code</button></div>') +
      '</div><img class="scriptlogo" src="' + SCRIPT + '" alt="Thornbury Bowls Club"><p class="ver on-navy">Version ' + esc(VER.version) + '</p></div></div></div>';
  }

  function notMemberView() {
    return '<div class="signin"><div class="wrap"><div class="sbox">' +
      '<div class="slogo"><img class="c" src="' + CREST + '" alt="Thornbury Bowls Club crest"><div><span class="sign">The Tram Depot</span><span class="sign-sub" style="font-size:14px">Thornbury Bowls Club</span></div></div>' +
      '<div class="scard"><h1>Your membership isn\'t active on the Depot</h1><p><b style="color:var(--ink)">' + esc(S.me.email) + '</b> isn\'t on the current member list. If you\'ve renewed or changed your email, contact <span class="sel">' + esc(CONTACT) + '</span> and they can update it.</p><button class="btn primary" data-a="signout">Sign out</button></div></div></div></div>';
  }

  function loadingView(msg) {
    return '<div class="signin"><div class="wrap"><div class="sbox" style="justify-items:center;text-align:center"><img src="' + CREST + '" alt="" style="width:84px"><span class="sign">The Tram Depot</span><p style="color:var(--on-navy-muted);margin:0">' + esc(msg || 'Loading the depot…') + '</p></div></div></div>';
  }

  function viewerHTML() {
    const l = S.view === 'detail' && S.viewer != null && listingById(S.detail);
    if (!l || !l.photos.length) return '';
    const n = l.photos.length, i = Math.min(S.viewer, n - 1), p = l.photos[i];
    const u = p.src || S.urls[p.path] || S.urls[p.thumb];
    return '<div class="viewer" data-a="vclose" role="dialog" aria-modal="true" aria-label="Photo ' + (i + 1) + ' of ' + n + '">' +
      (u ? '<img src="' + esc(u) + '" alt="' + esc(l.title) + ', photo ' + (i + 1) + ' of ' + n + '">' : '') +
      '<button class="vbtn vclose" data-a="vclose" aria-label="Close">' + ICON.close + '</button>' +
      (n > 1 ? '<button class="vbtn vprev" data-a="vstep" data-d="-1" aria-label="Previous photo">' + ICON.back + '</button><button class="vbtn vnext" data-a="vstep" data-d="1" aria-label="Next photo">' + ICON.back + '</button><span class="vcount">' + (i + 1) + ' / ' + n + '</span>' : '') +
      '</div>';
  }
  function viewerStep(d) {
    const l = listingById(S.detail); if (!l || S.viewer == null) return;
    const n = l.photos.length; S.viewer = (S.viewer + d + n) % n; S.photoIdx = S.viewer; render();
  }
  function closeViewer() {
    if (S.viewer == null) return;
    S.viewer = null; render();
    const m = document.querySelector('.gallery .main'); if (m && m.focus) m.focus();
  }
  document.addEventListener('keydown', (e) => {
    if (S.viewer == null) return;
    if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
    else if (e.key === 'ArrowRight') viewerStep(1);
    else if (e.key === 'ArrowLeft') viewerStep(-1);
    else if (e.key === 'Tab') { const bs = Array.from(document.querySelectorAll('.viewer button')); if (!bs.length) return; const i = bs.indexOf(document.activeElement); e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
  });
  let swipeX = null;
  document.addEventListener('touchstart', (e) => { swipeX = S.viewer != null && e.target.closest('.viewer') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (swipeX == null) return;
    const dx = e.changedTouches[0].clientX - swipeX; swipeX = null;
    if (Math.abs(dx) > 50) viewerStep(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* Moderator export: CSV files that open cleanly in Excel and Google Sheets (UTF-8 with BOM, CRLF). */
  const cell = (v) => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
  const stamp = (d) => d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
  function exportCsv(kind) {
    let head, rows;
    if (kind === 'members') {
      const counts = {}; S.listings.forEach((x) => { counts[x.sellerId] = (counts[x.sellerId] || 0) + 1; });
      head = ['Name', 'Nickname', 'Shown as', 'Email', 'Role', 'Status', 'Listings'];
      rows = S.members.map((m) => [m.name, m.nickname, m.short, m.email, m.role === 'moderator' ? 'Moderator' : 'Member', m.active ? 'Active' : 'Removed', counts[m.id] || 0]);
    } else if (kind === 'listings') {
      head = ['Title', 'Section', 'Category', 'Type', 'Price', 'Status', 'Posted by', 'Posted', 'Expires', 'Sold or found', 'Event date', 'Where', 'Description', 'Photos', 'Questions'];
      rows = S.listings.slice().sort((a, b) => b.created - a.created).map((x) => [x.title, secName(x.section), catName(x.category), x.section === 'market' ? (x.type === 'wanted' ? 'Wanted' : 'For sale') : '', x.section === 'market' ? priceText(x) : '', x.status === 'active' && isExpired(x) ? 'expired' : x.status, x.sellerName, stamp(x.created), stamp(x.expires), stamp(x.soldAt), stamp(x.eventAt), x.where, x.desc, x.photos.length, x.questions.length]);
    } else {
      head = ['Listing', 'Asked by', 'Question', 'Asked', 'Answer', 'Answered', 'Hidden by moderator'];
      rows = [];
      S.listings.forEach((x) => x.questions.forEach((q) => rows.push([x.title, q.byName, q.text, stamp(q.at), q.answer, stamp(q.answeredAt), q.hidden ? 'Yes' : ''])));
    }
    const csv = '\ufeff' + [head].concat(rows).map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'tram-depot-' + kind + '-' + stamp(new Date()).slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Downloaded ' + rows.length + ' ' + kind);
  }

  function render() {
    const app = document.getElementById('app');
    if (S.booting) { app.innerHTML = loadingView(); return; }
    if (S.loadErr) { app.innerHTML = '<div class="signin"><div class="wrap"><div class="sbox"><div class="scard"><h1>The Depot couldn\'t load</h1><p>' + esc(S.loadErr) + '</p><button class="btn primary" data-a="reload">Try again</button></div></div></div></div>'; return; }
    if (!S.me) { app.innerHTML = signinView(); return; }
    if (!S.me.active) { app.innerHTML = notMemberView(); return; }
    const v = { browse: browseView, detail: detailView, choose: chooseView, form: formView, mine: mineView, mod: modView, profile: profileView, whatsnew: whatsNewView, calendar: calendarView, event: eventView, home: homeView, comps: compsView, comp: compView, match: matchView, compnew: compNewView, handicaps: handicapsView }[S.view] || browseView;
    const active = document.activeElement && document.activeElement.id;
    const pos = active && document.activeElement.selectionStart;
    app.innerHTML = header() + v() + versionLine() + viewerHTML() + bottomNav();
    document.body.classList.toggle('noscroll', S.viewer != null && S.view === 'detail');
    if (active && (active === 'q' || active === 'msearch' || active === 'hq')) {
      const el = document.getElementById(active);
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* number inputs */ } }
    }
  }

  /* ---------- forms ---------- */
  function readForm() {
    const f = S.form; if (!f) return;
    const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    const set = (k, id) => { const x = v(id); if (x !== null) f[k] = x; };
    set('title', 'f-title'); set('desc', 'f-desc'); set('category', 'f-cat'); set('price', 'f-price'); set('exp', 'f-exp');
    set('date', 'f-date'); set('time', 'f-time'); set('spots', 'f-spots'); set('where', 'f-where'); set('position', 'f-pos');
    const t = document.querySelector('input[name=type]:checked'); if (t) f.type = t.value;
    const p = document.querySelector('input[name=ptype]:checked'); if (p) f.priceType = p.value;
  }
  function validate() {
    const f = S.form, e = {};
    if (!f.title.trim()) e.title = 'Add a title so members know what it is.';
    if (f.section !== 'social' && !f.category) e.category = 'Choose a category.';
    if (f.section === 'market' && f.priceType === 'amount' && !(Number(f.price) > 0 && Number(f.price) < 100000)) e.price = 'Enter a dollar amount, or choose Free or Ask / offers.';
    if (f.section !== 'market') {
      if (!f.date) e.date = 'Add the event date.';
      else if (new Date(f.date + 'T23:59') < new Date()) e.date = 'Choose a date that hasn\'t passed yet.';
    }
    if (f.section === 'bowlers' && f.spots && !(Number(f.spots) >= 1 && Number(f.spots) <= 12)) e.spots = 'Enter a number from 1 to 12, or leave it blank.';
    if (!f.desc.trim()) e.desc = 'Add a short description.';
    return e;
  }
  function rowFromForm(f) {
    const row = { title: f.title.trim(), description: f.desc.trim(), category: f.section === 'social' ? 'social' : f.category };
    if (f.section === 'market') {
      Object.assign(row, { type: f.type, price_type: f.priceType, price: f.priceType === 'amount' ? Math.round(Number(f.price) * 100) / 100 : null });
    } else {
      Object.assign(row, {
        type: 'sale', price_type: null, price: null,
        event_at: new Date(f.date + 'T' + (f.time || '10:00')).toISOString(),
        spots: f.section === 'bowlers' && f.spots ? Number(f.spots) : null,
        position: f.section === 'bowlers' ? (f.position || 'Any') : null,
        location: f.section === 'social' ? (f.where.trim() || null) : null
      });
    }
    return row;
  }
  async function save() {
    const f = S.form;
    const row = rowFromForm(f);
    const files = f.photos.filter((p) => p.full);
    if (f.id) {
      if (f.section === 'market' && f.exp) {
        row.expires_at = endOfDayIn(Number(f.exp)).toISOString();
        if (f.status === 'sold') row.status = 'active';
      }
      await db.updateListing(f.id, row, {
        removePhotoIds: f.removed, files, memberId: S.me.id,
        keptPositions: f.photos.filter((p) => p.id).map((p) => p.position)
      });
      return f.id;
    }
    row.section = f.section;
    if (f.section === 'market') row.expires_at = endOfDayIn(Number(f.exp || 30)).toISOString();
    return await db.createListing(row, files, S.me.id);
  }

  /* photos: resized in the browser before upload (full ~1200px, thumbnail ~480px) */
  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => res({ im, url });
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file couldn\'t be read as a photo.')); };
      im.src = url;
    });
  }
  function toJpeg(im, max, quality) {
    return new Promise((res) => {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => res(b), 'image/jpeg', quality);
    });
  }
  async function preparePhoto(file) {
    const { im, url } = await loadImage(file);
    let full = await toJpeg(im, 1200, 0.8);
    if (full && full.size > 900 * 1024) full = await toJpeg(im, 1000, 0.65);
    const thumb = await toJpeg(im, 480, 0.75);
    if (!full || !thumb) throw new Error('That photo couldn\'t be prepared. Try a different one.');
    return { src: url, full, thumb };
  }

  function parseCsv(text) {
    const rows = [];
    text.split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const cells = []; let cur = '', q = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
        else if (ch === '"') q = true; else if (ch === ',' || ch === ';' || ch === '\t') { cells.push(cur.trim()); cur = ''; } else cur += ch;
      }
      cells.push(cur.trim());
      const ei = cells.findIndex((c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c));
      if (ei < 0) return;
      const name = cells.filter((c, i) => i !== ei && c && !/@/.test(c)).join(' ').replace(/\s+/g, ' ').trim();
      rows.push({ name, email: cells[ei].toLowerCase() });
    });
    return rows;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.id, l = id && listingById(id);
    switch (a) {
      case 'home': nav('#' + S.tab); break;
      case 'nav': nav(b.dataset.h); break;
      case 'calf': S.calFilter = b.dataset.k; render(); break;
      case 'comptab': S.compTab = b.dataset.t; render(); break;
      case 'volunteer': await compAct(() => db.compVolunteer(id), 'Thank you! The players have been told you\'ll mark.'); break;
      case 'unmark': await compAct(() => db.compWithdrawMarker(S.matchId), 'Done. The match is listed under Markers needed again.'); break;
      case 'nomarker': { const f = matchById(S.matchId); if (f) await compAct(() => db.compMarkerNeeded(S.matchId, false), 'Marker request removed'); } break;
      case 'askmarker': { const f = matchById(S.matchId); if (f) await compAct(() => db.compMarkerNeeded(S.matchId, true), 'Marker requested. Members will see it on Home.'); } break;
      case 'assignmarker': { const v = (document.getElementById('as-m') || {}).value; if (!v) { toast('Choose a member first.', false, true); break; } await compAct(() => db.compAssignMarker(S.matchId, v), 'Marker assigned. Everyone involved has been emailed.'); } break;
      case 'bookedit': S.bookEdit = S.matchId; S.errs.book = ''; render(); break;
      case 'bookeditcancel': S.bookEdit = null; S.errs.book = ''; render(); break;
      case 'bookcancel': if (await compAct(() => db.compBook(S.matchId, null, null, false), 'Booking cancelled. Everyone in the match has been emailed.')) S.bookEdit = null; break;
      case 'matchics': { const ev = matchEvents().find((x) => x.matchId === S.matchId); if (ev) addToCalendar(ev); } break;
      case 'compedit': { const c = compById(S.compId); if (c) { S.compEdit = { name: c.name, notes: c.notes, emailsOn: c.emailsOn }; render(); } } break;
      case 'compeditcancel': S.compEdit = null; render(); break;
      case 'askcompdel': S.confirm = { id: S.compId }; render(); break;
      case 'compdel': if (await compAct(() => db.compDelete(S.compId), 'Competition deleted')) { S.confirm = null; nav('#comps'); } break;
      case 'savepb': { const r = Number(b.dataset.r), v = (document.getElementById('pb-' + r) || {}).value || ''; await compAct(() => db.compSetPlayBy(S.compId, r, v), 'Play-by date saved'); } break;
      case 'pbspread': {
        const c = compById(S.compId), first = (document.getElementById('pb-1') || {}).value, w = Number((document.getElementById('pbweeks') || {}).value || 2);
        if (!c || !first) { toast('Set the first round\'s date first.', false, true); break; }
        await compAct(async () => { for (const r of c.roundList) await db.compSetPlayBy(c.id, r.no, isoAdd(first, (r.no - 1) * 7 * w)); }, 'Play-by dates saved');
      } break;
      case 'walkover': { const v = document.getElementById('wo').value; if (await compAct(() => db.compResult(S.matchId, null, null, v), 'Walkover recorded')) { try { S.mlog = await db.compLog(S.matchId); } catch (err) { /* ignore */ } render(); } } break;
      case 'mextend': { const v = document.getElementById('ext').value; if (!v) { toast('Choose a date first.', false, true); break; } await compAct(() => db.compExtend(S.matchId, v), 'Play-by date for this match saved'); } break;
      case 'munextend': await compAct(() => db.compExtend(S.matchId, null), 'This match now uses the round\'s date'); break;
      case 'ncmode': ncRead(); S.nc.mode = b.dataset.m; S.nc.parsed = null; S.nc.pairs = null; S.nc.err = ''; render(); break;
      case 'nccheck': ncRead(); ncCheck(); render(); break;
      case 'ncshuffle': ncRead(); S.nc.pairs = makeDraw(S.nc.parsed.entries.length, 'random'); render(); break;
      case 'nccreate': {
        ncRead(); const n = S.nc, probs = ncProblems();
        if (probs.length) { toast(probs[0], false, true); render(); break; }
        const team = TEAM[n.discipline], rounds = Math.round(Math.log2(n.pairs.length)) + 1;
        const payload = { name: n.name.trim(), discipline: n.discipline, season: n.season.trim(), handicapped: n.handicapped, notes: n.notes.trim(), emails_on: n.emailsOn,
          play_by: Array.from({ length: rounds }, (_, i) => isoAdd(n.first, i * 7 * n.weeks)),
          entries: n.parsed.entries.map((e) => Object.assign({ player_ids: e.players.map((p) => p.id) }, e.hc.length === team ? { handicaps: e.hc } : {})),
          draw: n.pairs };
        let id = null;
        if (await compAct(async () => { id = await db.compCreate(payload); }, 'Competition created')) { S.nc = null; nav('#comp-' + id); }
      } break;
      case 'hccheck': {
        const ta = document.getElementById('hcpaste'); if (ta) S.hcText = ta.value;
        S.hcPreview = S.hcText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map(csvCells).filter((c) => c[0] && !/^name$/i.test(c[0])).map((c) => {
          const m = matchName(c[0]), hcRaw = (c[1] || '').trim();
          const ok = hcRaw === '' || (/^-?\d{1,2}$/.test(hcRaw) && Number(hcRaw) >= -20 && Number(hcRaw) <= 50);
          return { raw: c[0], status: m.status, id: m.id, hcRaw, hc: hcRaw === '' ? null : Number(hcRaw), ok };
        });
        if (!S.hcPreview.length) { S.hcPreview = null; toast('Nothing to check. Paste lines like: Alex Morgan,4', false, true); }
        render();
      } break;
      case 'hcapply': {
        const list = (S.hcPreview || []).filter((r) => r.id && r.ok).map((r) => ({ id: r.id, handicap: r.hc }));
        if (!list.length) { toast('No rows to save.', false, true); break; }
        S.busy = true; render();
        try { const n = await db.setHandicaps(list); await loadDir(); S.hcPreview = null; S.hcText = ''; toast(n + ' handicap' + (n === 1 ? '' : 's') + ' changed'); } catch (err) { fail(err); }
        S.busy = false; render();
      } break;

      case 'calmore': S.calDays += 60; render(); break;
      case 'addcal': { const ev = (S.events || []).find((x) => x.id === S.evId); if (ev) addToCalendar(ev); } break;
      case 'calsync': await act(() => db.calendarSyncNow(), 'Asked Google for the latest. Changes show within a couple of minutes.'); break;
      case 'reload': location.reload(); break;
      case 'type': S.filters.market.type = b.dataset.t; render(); break;
      case 'cat': S.filters[S.tab].cat = b.dataset.c; render(); break;
      case 'open': nav('#listing-' + id); break;
      case 'photo': S.photoIdx = Number(b.dataset.i); render(); break;
      case 'viewer': S.viewer = S.photoIdx; render(); { const c = document.querySelector('.viewer .vclose'); if (c) c.focus(); } break;
      case 'vstep': viewerStep(Number(b.dataset.d)); break;
      case 'vclose': closeViewer(); break;
      case 'export': exportCsv(b.dataset.t); break;
      case 'pick': S.form = newForm(b.dataset.s); nav('#post'); break;
      case 'backdetail': S.form ? nav('#listing-' + S.form.id) : nav('#mine'); break;
      case 'rmphoto': { readForm(); const p = S.form.photos.splice(Number(b.dataset.i), 1)[0]; if (p && p.id) S.form.removed.push(p.id); if (p && p.src) URL.revokeObjectURL(p.src); render(); break; }
      case 'sold': act(() => db.setListing(id, { status: 'sold' }), (l && l.type === 'wanted' ? 'Marked as found.' : 'Marked as sold.') + ' It shows that way for ' + SOLD_DAYS + ' days, then comes down.'); break;
      case 'askdel': S.confirm = { id }; S.extend = null; render(); break;
      case 'nodel': S.confirm = null; render(); break;
      case 'del': {
        const wasDetail = S.view === 'detail', other = l && !mine(l);
        await act(async () => { await db.deleteListing(id); S.confirm = null; }, 'Listing deleted');
        if (wasDetail && !listingById(id)) nav(other && isMod() ? '#mod' : '#mine');
        break;
      }
      case 'extend': S.extend = id; S.confirm = null; render(); break;
      case 'noextend': S.extend = null; render(); break;
      case 'doextend': {
        const n = Number(document.getElementById('ext-sel').value);
        const until = endOfDayIn(n);
        act(async () => { await db.setListing(id, Object.assign({ expires_at: until.toISOString() }, l && l.status === 'sold' ? { status: 'active' } : {})); S.extend = null; }, 'Now showing until ' + fd(until));
        break;
      }
      case 'hide': { const hid = l.status === 'hidden'; act(() => db.setListing(id, { status: hid ? 'active' : 'hidden' }), hid ? 'Listing restored' : 'Listing hidden from members'); break; }
      case 'hideq': { const h = b.dataset.h === '1'; act(() => db.hideQuestion(id, h), h ? 'Question hidden' : 'Question shown'); break; }
      case 'dismiss': act(() => db.dismissReports(id), 'Report dismissed'); break;
      case 'report': S.reporting = S.detail; render(); { const r = document.getElementById('rep'); if (r) r.focus(); } break;
      case 'noreport': S.reporting = null; render(); break;
      case 'modtab': S.modTab = b.dataset.t; S.confirm = null; render(); break;
      case 'askrmmember': S.rmConfirm = id; render(); break;
      case 'normmember': S.rmConfirm = null; render(); break;
      case 'rmmember': { const m = S.members.find((x) => x.id === id); act(async () => { await db.updateMember(id, { active: false }); S.rmConfirm = null; }, m.name + ' removed. They can no longer sign in.'); break; }
      case 'restoremember': { const m = S.members.find((x) => x.id === id); act(() => db.updateMember(id, { active: true }), m.name + ' can sign in again'); break; }
      case 'previewcsv': {
        S.csv = document.getElementById('csv').value; S.csvPreview = null;
        const rows = parseCsv(S.csv);
        if (!rows.length) { S.csvMsg = 'No members found. Each line needs a name and an email address.'; render(); break; }
        S.csvMsg = ''; S.csvRows = rows;
        act(async () => { S.csvPreview = await db.importMembers(rows, false); });
        break;
      }
      case 'applycsv': act(async () => { S.csvPreview = await db.importMembers(S.csvRows, true); S.csv = ''; }, 'Member list updated'); break;
      case 'cancelcsv': S.csvPreview = null; render(); break;
      case 'changeemail': S.signStep = 'email'; S.signErr = ''; render(); break;
      case 'resend':
        S.busy = true; S.signErr = ''; render();
        try { await db.sendCode(S.signEmail); toast('New code sent'); } catch (err) { S.signErr = err.message; }
        S.busy = false; render(); break;
      case 'asksignout': S.askSignout = true; render(); window.scrollTo(0, 0); { const y = document.getElementById('so-yes'); if (y) y.focus(); } break;
      case 'nosignout': S.askSignout = false; render(); break;
      case 'signout': S.askSignout = false; await db.signOut(); signedOut(); break;
      case 'editq': S.editQ = id; S.delQ = null; render(); { const el = document.getElementById('eq-' + id); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } } break;
      case 'noeditq': S.editQ = null; render(); break;
      case 'askdelq': S.delQ = id; S.editQ = null; render(); break;
      case 'nodelq': S.delQ = null; render(); break;
      case 'delq': act(async () => { await db.deleteQuestion(id); S.delQ = null; }, 'Question deleted'); break;
      case 'edita': S.editA = id; render(); { const el = document.getElementById('ea-' + id); if (el) el.focus(); } break;
      case 'noedita': S.editA = null; render(); break;
      case 'rmanswer': act(async () => { await db.removeAnswer(id); S.editA = null; }, 'Answer removed'); break;
      case 'clearnick': act(async () => { await db.setMyNickname(''); S.me = await db.me(); S.nickErr = ''; }, 'Nickname removed'); break;
      case 'asknick': S.nickConfirm = id; render(); break;
      case 'nonick': S.nickConfirm = null; render(); break;
      case 'clearmembernick': act(async () => { await db.updateMember(id, { nickname: null }); S.nickConfirm = null; if (S.me && S.me.id === id) S.me = await db.me(); }, 'Nickname cleared'); break;
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('form[data-f]'); if (!f) return;
    e.preventDefault();
    if (S.busy) return;
    const k = f.dataset.f;
    if (k === 'book') {
      const dv = document.getElementById('bk-d').value, tv = document.getElementById('bk-t').value;
      if (!dv || !tv) { S.errs.book = 'Choose a date and a time.'; render(); return; }
      const at = new Date(dv + 'T' + tv + ':00');
      if (isNaN(at)) { S.errs.book = 'That date or time isn\'t valid.'; render(); return; }
      S.errs.book = '';
      const rink = document.getElementById('bk-r').value.trim(), need = document.getElementById('bk-m').checked;
      if (await compAct(() => db.compBook(S.matchId, at, rink, need), 'Booked. Everyone in the match has been emailed.')) { S.bookEdit = null; render(); }
      return;
    }
    if (k === 'result') {
      const ra = document.getElementById('rs-a').value.trim(), rb = document.getElementById('rs-b').value.trim();
      if (!/^\d{1,3}$/.test(ra) || !/^\d{1,3}$/.test(rb)) { S.errs.result = 'Enter both scores as whole numbers.'; render(); return; }
      if (ra === rb) { S.errs.result = 'A knockout match can\'t end level. Check the scores.'; render(); return; }
      S.errs.result = '';
      if (await compAct(() => db.compResult(S.matchId, Number(ra), Number(rb)), 'Result saved')) { if (isConv()) { try { S.mlog = await db.compLog(S.matchId); } catch (err) { /* ignore */ } render(); } }
      return;
    }
    if (k === 'compedit') {
      const nm = document.getElementById('ce-name').value.trim();
      if (nm.length < 2) { toast('Give the competition a name.', false, true); return; }
      const notes = document.getElementById('ce-notes').value.trim(), emailsOn = document.getElementById('ce-emails').checked;
      if (await compAct(() => db.compUpdate(S.compId, nm, notes, emailsOn), 'Saved')) { S.compEdit = null; render(); }
      return;
    }
    if (k === 'email') {
      const em = document.getElementById('em').value.trim().toLowerCase();
      S.signEmail = em;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { S.signErr = 'Enter your full email address.'; render(); return; }
      try { localStorage.setItem('depot-email', em); } catch (err) { /* private mode */ }
      S.busy = true; S.signErr = ''; render();
      try { await db.sendCode(em); S.signStep = 'code'; } catch (err) { S.signErr = err.message; }
      S.busy = false; render();
      const next = document.getElementById(S.signStep === 'code' ? 'code' : 'em'); if (next) next.focus();
      return;
    }
    if (k === 'code') {
      const c = document.getElementById('code').value.replace(/\D/g, '');
      if (c.length !== 6) { S.signErr = 'Enter the 6 digits from the email.'; render(); return; }
      S.busy = true; S.signErr = ''; render();
      try { await db.verifyCode(S.signEmail, c); S.busy = false; await signedIn(); }
      catch (err) { S.busy = false; S.signErr = err.message; render(); }
      return;
    }
    if (k === 'ask') {
      const t = document.getElementById('askq').value.trim();
      if (!t) { S.errs = { ask: 'Type a question first.' }; render(); return; }
      S.errs = {};
      const l = listingById(S.detail);
      act(() => db.ask(S.detail, t), l.sellerName + ' will get an email about your question');
      return;
    }
    if (k === 'answer') {
      const t = document.getElementById('ans-' + f.dataset.q).value.trim();
      if (!t) return;
      await act(() => db.answer(f.dataset.q, t));
      const left = toAnswer().length;
      toast(left ? 'Answer posted. ' + left + ' still to answer.' : 'Answer posted. You\'re all caught up.');
      return;
    }
    if (k === 'editq') {
      const t = document.getElementById('eq-' + f.dataset.q).value.trim();
      if (!t) { toast('Type your question, or delete it instead.', false, true); return; }
      act(async () => { await db.editQuestion(f.dataset.q, t); S.editQ = null; }, 'Question updated');
      return;
    }
    if (k === 'edita') {
      const t = document.getElementById('ea-' + f.dataset.q).value.trim();
      if (!t) { toast('Type your answer, or tap "Remove answer".', false, true); return; }
      act(async () => { await db.answer(f.dataset.q, t); S.editA = null; }, 'Answer updated');
      return;
    }
    if (k === 'nickname') {
      const v = document.getElementById('f-nick').value.replace(/\s+/g, ' ').trim();
      if (v && !NICK_OK.test(v)) { S.nickErr = 'Use 2 to 30 letters, numbers, spaces, hyphens, full stops or apostrophes.'; render(); return; }
      S.nickErr = '';
      await act(async () => { await db.setMyNickname(v); S.me = await db.me(); }, v ? 'Saved. Your posts now show "' + v + ' (' + shortOf(S.me.name) + ')".' : 'Nickname removed');
      return;
    }
    if (k === 'report') {
      const t = document.getElementById('rep').value.trim() || 'No reason given';
      const id = S.detail;
      act(async () => { await db.report(id, t); S.reporting = null; S.reported = id; });
      return;
    }
    if (k === 'addmember') {
      const name = document.getElementById('nm-name').value.trim(), email = document.getElementById('nm-email').value.trim().toLowerCase();
      S.nm = { name, email };
      const ex = S.members.find((m) => m.email === email);
      if (!name) S.nmErr = 'Enter the member\'s name.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) S.nmErr = 'Enter a full email address.';
      else if (ex && ex.active) S.nmErr = 'That email is already on the list (' + ex.name + ').';
      else {
        S.nmErr = '';
        await act(async () => { if (ex) await db.updateMember(ex.id, { active: true, name }); else await db.addMember(name, email); S.nm = { name: '', email: '' }; }, name + ' added. They can sign in now.');
        return;
      }
      render(); return;
    }
    if (k === 'post') {
      readForm();
      S.errs = validate();
      if (Object.keys(S.errs).length) {
        render();
        const first = document.querySelector('.err'); if (first) first.scrollIntoView({ block: 'center' });
        return;
      }
      const editing = !!S.form.id;
      S.busy = true; render();
      try {
        const id = await save();
        S.busy = false;
        await refresh();
        S.form = null;
        nav('#listing-' + id);
        toast(editing ? 'Changes saved' : 'Your listing is up', !editing);
      } catch (err) { S.busy = false; render(); fail(err); }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') { S.q = e.target.value; render(); }
    if (e.target.id === 'msearch') { S.ms = e.target.value; render(); }
    if (e.target.id === 'hq') { S.hq = e.target.value; render(); }
    if (e.target.id === 'hcpaste') S.hcText = e.target.value;
    if (S.nc && /^nc-(name|season|notes|text)$/.test(e.target.id)) ncRead();
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.np) { ncRead(); const [i, j] = t.dataset.np.split(':').map(Number); const pl = S.nc.parsed.entries[i].players[j]; pl.id = t.value; pl.status = t.value ? 'ok' : 'none'; render(); return; }
    if (t.dataset.hp) { const r = S.hcPreview[Number(t.dataset.hp)]; r.id = t.value; r.status = t.value ? 'ok' : 'none'; render(); return; }
    if (S.nc && /^nc-(disc|first|weeks|emails|hc)$/.test(t.id)) { ncRead(); render(); return; }
    if (t.dataset.role) {
      const id = t.dataset.role, role = t.value;
      await act(async () => { await db.updateMember(id, { role }); await loadModData(); }, 'Role changed to ' + role);
      return;
    }
    if (t.dataset.hc) {
      const v = t.value.trim();
      if (v !== '' && !(/^-?\d{1,2}$/.test(v) && Number(v) >= -20 && Number(v) <= 50)) { toast('Handicaps are whole numbers from -20 to 50.', false, true); return; }
      const m = (S.dir || []).find((x) => x.id === t.dataset.hc), hv = v === '' ? null : Number(v);
      if (m && m.handicap === hv) return;
      try { await db.setHandicaps([{ id: t.dataset.hc, handicap: hv }]); if (m) { m.handicap = hv; m.hcAt = new Date(); m.hcBy = S.me.short || ''; } toast('Handicap saved for ' + (m ? m.name : 'member')); } catch (err) { fail(err); }
      return;
    }
    if ((t.id === 'nc-file' || t.id === 'hcfile') && t.files[0]) {
      const r = new FileReader();
      r.onload = () => { if (t.id === 'nc-file') { ncRead(); S.nc.text = String(r.result); S.nc.parsed = null; S.nc.pairs = null; } else { S.hcText = String(r.result); S.hcPreview = null; } render(); };
      r.readAsText(t.files[0]);
      return;
    }

    if (t.id === 'sort') { S.sort[S.tab] = t.value; try { localStorage.setItem('depot-sort', JSON.stringify(S.sort)); } catch (err) { /* ignore */ } render(); }
    if (t.name === 'type' || t.name === 'ptype') { readForm(); render(); }
    if (t.id === 'f-photo') {
      readForm();
      const files = Array.from(t.files || []).slice(0, 4 - S.form.photos.length);
      S.photoBusy = true; render();
      for (const file of files) {
        try { S.form.photos.push(await preparePhoto(file)); } catch (err) { toast(err.message, false, true); }
      }
      S.photoBusy = false; render();
    }
    if (t.id === 'csvfile' && t.files[0]) {
      const r = new FileReader();
      r.onload = () => { S.csv = String(r.result); S.csvMsg = ''; S.csvPreview = null; render(); };
      r.readAsText(t.files[0]);
    }
  });

  /* ---------- sign-in lifecycle ---------- */
  async function signedIn() {
    S.booting = true; render();
    try {
      S.me = await db.me();
      if (S.me && S.me.active) {
        await refresh();
        if (isMod()) { try { await loadModData(); } catch (e) { console.warn(e); } try { S.dbVersion = await db.dbVersion(); } catch (e) { S.dbVersion = null; } }
      }
      S.loadErr = '';
    } catch (e) {
      console.error(e);
      S.loadErr = e.message || 'Something went wrong.';
    }
    S.booting = false;
    S.signStep = 'email'; S.signErr = '';
    if (S.me && S.me.active) await route(); else render();
  }
  function signedOut() {
    Object.assign(S, { me: null, listings: [], urls: {}, members: [], reports: [], comps: null, dir: null, nc: null, events: null, view: 'signin', signStep: 'email', signErr: '', form: null, busy: false, loadErr: '' });
    render();
    window.scrollTo(0, 0);
  }

  async function boot() {
    render();
    try {
      db.onAuth((event) => { if (event === 'SIGNED_OUT' && S.me) signedOut(); });
      const s = await db.session();
      if (s) { await signedIn(); return; }
    } catch (e) { console.warn(e); }
    S.booting = false; render();
  }
  boot();
})();
