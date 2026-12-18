/* Guest register viewer for Tram Depot moderators.
   Sign in with the same emailed 6-digit code as The Tram Depot. The database only returns
   rows to moderators, so this page shows nothing to anyone else. */
(function () {
  'use strict';
  var cfg = window.GUEST_CONFIG;
  var app = document.getElementById('app');
  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'tbc-guest-register' }
  });
  var TZ = 'Australia/Melbourne';
  var S = { step: 'email', email: '', err: '', rows: [], from: '', to: '', confirm: null, loading: false, msg: '',
            list: null, upload: null, uploadMsg: '', uploading: false };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ymd = function (d) { return d.toLocaleDateString('en-CA', { timeZone: TZ }); };            // 2026-11-25
  var today = function () { return ymd(new Date()); };
  var addDays = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  var dayLabel = function (s) { return new Date(s + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };

  function render(html) { app.innerHTML = html; }

  /* ---------- Sign in ---------- */
  function signInView() {
    var codeStep = S.step === 'code';
    render('<div class="stack narrow">' +
      '<form class="panel stack" id="signin" novalidate>' +
      (codeStep
        ? '<h1>Check your email</h1><p class="lead">We sent a 6-digit code to <b>' + esc(S.email) + '</b>. It works for 10 minutes.</p>' +
          '<div class="field"><label for="code">6-digit code</label><input type="text" id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>'
        : '<h1>Moderator sign-in</h1><p class="lead">Use the email you use for The Tram Depot. Only Tram Depot moderators can see the register.</p>' +
          '<div class="field"><label for="em">Email</label><input type="email" id="em" autocomplete="email" value="' + esc(S.email) + '"></div>') +
      (S.err ? '<p class="alert" role="alert">' + esc(S.err) + '</p>' : '') +
      '<button class="btn primary">' + (codeStep ? 'Sign in' : 'Send code') + '</button>' +
      (codeStep ? '<button type="button" class="btn link" id="back">Use a different email</button>' : '') +
      '</form></div>');
    var f = document.getElementById('signin');
    (document.getElementById(codeStep ? 'code' : 'em')).focus();
    if (codeStep) document.getElementById('back').onclick = function () { S.step = 'email'; S.err = ''; signInView(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      if (!codeStep) {
        S.email = document.getElementById('em').value.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(S.email)) { S.err = 'Enter your full email address.'; return signInView(); }
        sb.auth.signInWithOtp({ email: S.email, options: { shouldCreateUser: true } }).then(function (r) {
          if (r.error) { S.err = /member list/i.test(r.error.message) ? r.error.message : 'Couldn’t send a code: ' + r.error.message; }
          else { S.err = ''; S.step = 'code'; }
          signInView();
        });
      } else {
        var code = document.getElementById('code').value.trim();
        if (!/^\d{6}$/.test(code)) { S.err = 'Enter the 6 digits from the email.'; return signInView(); }
        sb.auth.verifyOtp({ email: S.email, token: code, type: 'email' }).then(function (r) {
          if (r.error) { S.err = 'That code didn’t work. Check it, or go back and send a new one.'; return signInView(); }
          S.err = ''; start();
        });
      }
    };
  }

  /* ---------- Register ---------- */
  function load() {
    S.loading = true; draw();
    sb.from('guest_visits').select('id, visit_date, guest_name, email, guest_address, opt_in, host_name, host_member_no, host_list_name')
      .gte('visit_date', S.from).lte('visit_date', S.to)
      .order('visit_date', { ascending: false }).order('id', { ascending: false }).limit(5000)
      .then(function (r) {
        S.loading = false;
        if (r.error) { S.msg = 'Couldn’t load the register: ' + r.error.message; S.rows = []; }
        else { S.msg = ''; S.rows = r.data; }
        draw();
      });
  }

  function loadList() {
    sb.from('club_members').select('member_no, is_current, updated_at').limit(10000).then(function (r) {
      if (r.error) { S.list = { error: r.error.message }; return draw(); }
      var latest = r.data.reduce(function (m, x) { return x.updated_at > m ? x.updated_at : m; }, '');
      S.list = { total: r.data.length, current: r.data.filter(function (x) { return x.is_current; }).length, updated: latest };
      draw();
    });
  }

  /* ---------- Member list CSV ---------- */
  function parseCsv(text) {
    text = text.replace(/^\ufeff/, '');
    var first = text.split(/\r?\n/)[0] || '';
    var delim = [',', ';', '\t'].sort(function (a, b) { return first.split(b).length - first.split(a).length; })[0];
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); });
  }

  function parseDate(v) {
    v = (v || '').trim(); var m;
    if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    if ((m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))) {
      var y = m[3].length === 2 ? '20' + m[3] : m[3];
      return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);   // Australian day/month/year
    }
    return null;
  }

  // Works out which columns hold the number, name and status, whatever the export calls them
  function readMemberList(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return { error: 'That file has no member rows.' };
    var h = rows[0].map(function (x) { return x.trim().toLowerCase().replace(/[_]+/g, ' '); });
    var find = function (re, not) { for (var i = 0; i < h.length; i++) if (re.test(h[i]) && !(not && not.test(h[i]))) return i; return -1; };
    var cNo = find(/^(member(ship)?\s*)?(no\.?|number|num|#|id)$|member(ship)?\s*(no|number|id)|bowlslink/);
    var cName = find(/^(full\s*name|name|member\s*name|display\s*name|member)$/);
    var cFirst = find(/first|given|preferred/), cLast = find(/last\s*name|surname|family/);
    var cStatus = find(/status|current|financial|active/);
    var cExpiry = find(/expir|paid\s*to|valid\s*(to|until)|renewal|end\s*date/);
    if (cNo < 0 || (cName < 0 && (cFirst < 0 || cLast < 0))) {
      return { error: 'Couldn\u2019t find a member number column and a name column. The file\u2019s columns are: ' + rows[0].join(', ') +
        '. Rename them to \u201cMember number\u201d and \u201cName\u201d (or \u201cFirst name\u201d and \u201cLast name\u201d) and try again.' };
    }
    var todayS = today(), out = [], skipped = 0, padded = 0, seen = {}, dupes = [];
    rows.slice(1).forEach(function (r) {
      var no = (r[cNo] || '').replace(/[\s#]/g, '').toUpperCase();
      var wasShort = /^\d{1,9}$/.test(no);
      if (wasShort) no = ('0000000000' + no).slice(-10);   // spreadsheets drop leading zeros
      var name = cName >= 0 ? (r[cName] || '') : ((r[cFirst] || '') + ' ' + (r[cLast] || ''));
      name = name.replace(/\s+/g, ' ').trim();
      if (!/^[A-Z0-9-]{1,20}$/.test(no) || !name) { skipped++; return; }
      if (seen[no]) { dupes.push(no); return; }
      seen[no] = 1;
      var cur = true;
      if (cStatus >= 0) cur = /^(y|yes|true|1|current|active|financial|paid|renewed)$/i.test((r[cStatus] || '').trim());
      else if (cExpiry >= 0) { var d = parseDate(r[cExpiry]); cur = !d || d >= todayS; }
      if (wasShort) padded++;
      out.push({ member_no: no, full_name: name.slice(0, 100), is_current: cur });
    });
    if (!out.length) return { error: 'No rows had both a member number and a name.' };
    return {
      rows: out, skipped: skipped, dupes: dupes, padded: padded,
      cols: 'Number: \u201c' + rows[0][cNo] + '\u201d. Name: ' + (cName >= 0 ? '\u201c' + rows[0][cName] + '\u201d' : '\u201c' + rows[0][cFirst] + '\u201d + \u201c' + rows[0][cLast] + '\u201d') +
        '. Current: ' + (cStatus >= 0 ? '\u201c' + rows[0][cStatus] + '\u201d' : cExpiry >= 0 ? 'from \u201c' + rows[0][cExpiry] + '\u201d (not yet passed)' : 'everyone in the file') + '.'
    };
  }

  function listPanel() {
    var L = S.list, U = S.upload, html = '<section class="panel stack noprint" aria-labelledby="list-h"><h2 class="sec" id="list-h">Member list</h2>';
    if (!L) html += '<p class="summary">Loading\u2026</p>';
    else if (L.error) html += '<p class="alert">Couldn\u2019t load the member list: ' + esc(L.error) + '</p>';
    else if (!L.total) html += '<p class="lead">No member list yet. Until you upload one, sign-ins are accepted with any member number, and staff need to check numbers by hand.</p>';
    else html += '<p class="lead"><b>' + L.current + ' current members</b>' + (L.total > L.current ? ' (' + (L.total - L.current) + ' lapsed)' : '') +
      ', uploaded ' + esc(dayLabel(ymd(new Date(L.updated)))) + '. Guests can only sign in with a current member\u2019s number.</p>';
    if (U && U.rows) {
      var cur = U.rows.filter(function (r) { return r.is_current; }).length;
      html += '<div class="panel stack"><p><b>' + U.rows.length + ' members found, ' + cur + ' current.</b> ' + esc(U.cols) + '</p>' +
        (U.padded ? '<p class="hint">' + U.padded + ' number' + (U.padded === 1 ? ' was' : 's were') + ' shorter than 10 digits, so leading zeros were added (spreadsheets often drop them). Check the preview.</p>' : '') +
        (U.skipped ? '<p class="hint">' + U.skipped + ' row' + (U.skipped === 1 ? '' : 's') + ' skipped (no number or name).</p>' : '') +
        (U.dupes.length ? '<p class="hint">Duplicate numbers ignored after the first: ' + esc(U.dupes.slice(0, 10).join(', ')) + (U.dupes.length > 10 ? '\u2026' : '') + '</p>' : '') +
        '<div class="tablewrap"><table><thead><tr><th>Number</th><th>Name</th><th>Current</th></tr></thead><tbody>' +
        U.rows.slice(0, 5).map(function (r) { return '<tr><td>' + esc(r.member_no) + '</td><td>' + esc(r.full_name) + '</td><td>' + (r.is_current ? 'Yes' : 'No') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + (U.rows.length > 5 ? '<p class="hint">First 5 shown.</p>' : '') +
        '<div class="toolbar"><button class="btn small primary" data-a="listsave"' + (S.uploading ? ' disabled' : '') + '>' + (S.uploading ? 'Saving\u2026' : 'Replace the member list') + '</button>' +
        '<button class="btn small" data-a="listcancel">Cancel</button></div></div>';
    } else {
      html += '<div class="toolbar"><label class="btn small" for="listfile">Upload member list (CSV)</label>' +
        '<input type="file" id="listfile" accept=".csv,text/csv,text/plain" class="hp"></div>' +
        '<p class="hint">A CSV with a member number column and a name column (or first and last name). A status column (current, financial, active) or an expiry or paid-to date is used if present; otherwise everyone in the file counts as current. Uploading replaces the whole list.</p>';
    }
    if (S.uploadMsg) html += '<p class="' + (/^Saved/.test(S.uploadMsg) ? 'summary' : 'alert') + '" role="status">' + esc(S.uploadMsg) + '</p>';
    return html + '</section>';
  }

  function draw() {
    var rows = S.rows, optins = rows.filter(function (r) { return r.opt_in; }).length;
    var body = rows.map(function (r, i) {
      var newDay = i === 0 || rows[i - 1].visit_date !== r.visit_date;
      if (S.confirm === r.id) {
        return '<tr><td colspan="5"><div class="confirm">Delete ' + esc(r.guest_name) + '’s sign-in? This can’t be undone.' +
          '<button class="btn small danger" data-a="del" data-id="' + r.id + '">Delete</button><button class="btn small" data-a="nodel">Keep</button></div></td></tr>';
      }
      return '<tr><td class="day">' + (newDay ? esc(dayLabel(r.visit_date)) : '') + '</td>' +
        '<td>' + esc(r.guest_name) + '</td><td class="e">' + esc(r.email || r.guest_address || '') + (r.opt_in ? ' <span class="yes">News</span>' : '') + '</td>' +
        '<td>' + (r.host_member_no ? esc(r.host_name) + '<span class="sub">No. ' + esc(r.host_member_no) +
          (r.host_list_name ? ' \u00b7 \u2713 on list' + (r.host_list_name.toLowerCase() !== (r.host_name || '').toLowerCase() ? ' as ' + esc(r.host_list_name) : '') : ' \u00b7 not checked against list') + '</span>'
          : '<span class="flag">Not recorded</span>') + '</td>' +
        '<td class="noprint"><button class="btn link" data-a="askdel" data-id="' + r.id + '" aria-label="Delete ' + esc(r.guest_name) + '">Delete</button></td></tr>';
    }).join('');
    var range = S.from === S.to ? dayLabel(S.from) : dayLabel(S.from) + ' to ' + dayLabel(S.to);
    render('<div class="stack">' +
      '<div class="toolbar noprint">' +
        '<div class="field"><label for="from">From</label><input type="date" id="from" value="' + S.from + '" max="' + today() + '"></div>' +
        '<div class="field"><label for="to">To</label><input type="date" id="to" value="' + S.to + '" max="' + today() + '"></div>' +
        '<button class="btn small" data-a="range" data-n="0">Today</button>' +
        '<button class="btn small" data-a="range" data-n="6">Last 7 days</button>' +
        '<button class="btn small" data-a="range" data-n="29">Last 30 days</button>' +
      '</div>' +
      '<div class="toolbar noprint">' +
        '<button class="btn small primary" data-a="csv"' + (rows.length ? '' : ' disabled') + '>Download CSV</button>' +
        '<button class="btn small" data-a="csvnews"' + (optins ? '' : ' disabled') + '>Download news sign-ups</button>' +
        '<button class="btn small" data-a="print"' + (rows.length ? '' : ' disabled') + '>Print</button>' +
        '<button class="btn link" data-a="signout">Sign out</button>' +
      '</div>' +
      '<h1>Guest register: ' + esc(range) + '</h1>' +
      '<p class="summary">' + (S.loading ? 'Loading…' : rows.length + ' sign-in' + (rows.length === 1 ? '' : 's') + (optins ? ' · ' + optins + ' asked for club news' : '')) + '</p>' +
      (S.msg ? '<p class="alert" role="alert">' + esc(S.msg) + '</p>' : '') +
      (rows.length
        ? '<div class="tablewrap"><table><thead><tr><th>Date</th><th>Guest</th><th>Email or address</th><th>Host member</th><th class="noprint"></th></tr></thead><tbody>' + body + '</tbody></table></div>'
        : (S.loading ? '' : '<div class="panel"><p class="lead">No guests signed in for these dates.</p></div>')) +
      listPanel() +
      '</div>');
  }

  function csv(rows, cols) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [cols.map(function (c) { return c[0]; }).join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return q(c[1](r)); }).join(','); }));
    return '﻿' + lines.join('\r\n');
  }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.dataset.a;
    if (a === 'range') { S.to = today(); S.from = addDays(S.to, -Number(b.dataset.n)); load(); }
    if (a === 'askdel') { S.confirm = Number(b.dataset.id); draw(); }
    if (a === 'nodel') { S.confirm = null; draw(); }
    if (a === 'del') {
      var id = Number(b.dataset.id);
      sb.from('guest_visits').delete().eq('id', id).then(function (r) {
        S.confirm = null;
        if (r.error) S.msg = 'Couldn’t delete: ' + r.error.message;
        else S.rows = S.rows.filter(function (x) { return x.id !== id; });
        draw();
      });
    }
    if (a === 'csv') download('guest-register_' + S.from + '_to_' + S.to + '.csv', csv(S.rows, [
      ['Date', function (r) { return r.visit_date; }],
      ['Guest name', function (r) { return r.guest_name; }], ['Email', function (r) { return r.email; }],
      ['Home address', function (r) { return r.guest_address; }],
      ['Host member', function (r) { return r.host_name; }], ['Member number', function (r) { return r.host_member_no; }],
      ['Name on member list', function (r) { return r.host_list_name; }],
      ['Club news', function (r) { return r.opt_in ? 'Yes' : ''; }]]));
    if (a === 'csvnews') {
      var seen = {}, list = S.rows.filter(function (r) { if (!r.opt_in || seen[r.email]) return false; seen[r.email] = 1; return true; });
      download('guest-news-signups_' + S.from + '_to_' + S.to + '.csv', csv(list, [
        ['EMAIL', function (r) { return r.email; }], ['FIRSTNAME', function (r) { return r.guest_name.split(' ')[0]; }],
        ['LASTNAME', function (r) { return r.guest_name.split(' ').slice(1).join(' '); }], ['SIGNED_UP', function (r) { return r.visit_date; }]]));
    }
    if (a === 'print') window.print();
    if (a === 'listcancel') { S.upload = null; S.uploadMsg = ''; draw(); }
    if (a === 'listsave' && S.upload && S.upload.rows) {
      S.uploading = true; draw();
      sb.rpc('replace_club_members', { rows: S.upload.rows }).then(function (r) {
        S.uploading = false;
        if (r.error) S.uploadMsg = 'Couldn\u2019t save the member list: ' + r.error.message;
        else { S.uploadMsg = 'Saved ' + r.data + ' members.'; S.upload = null; loadList(); }
        draw();
      });
    }
    if (a === 'signout') sb.auth.signOut().then(function () { S.step = 'email'; S.rows = []; signInView(); });
  });
  app.addEventListener('change', function (e) {
    if (e.target.id === 'listfile' && e.target.files[0]) {
      var fr = new FileReader();
      fr.onload = function () {
        var res = readMemberList(String(fr.result));
        if (res.error) { S.upload = null; S.uploadMsg = res.error; } else { S.upload = res; S.uploadMsg = ''; }
        draw();
      };
      fr.readAsText(e.target.files[0]);
      return;
    }
    if (e.target.id === 'from' || e.target.id === 'to') {
      S.from = document.getElementById('from').value || today();
      S.to = document.getElementById('to').value || today();
      if (S.from > S.to) { var t = S.from; S.from = S.to; S.to = t; }
      load();
    }
  });

  function start() {
    sb.rpc('is_moderator').then(function (r) {
      if (r.error || !r.data) {
        render('<div class="panel stack"><h1>Moderators only</h1><p class="lead">You’re signed in, but the guest register is only open to Tram Depot moderators. Ask the Chairperson if you need access.</p><button class="btn" id="so">Sign out</button></div>');
        document.getElementById('so').onclick = function () { sb.auth.signOut().then(function () { S.step = 'email'; signInView(); }); };
        return;
      }
      S.from = S.to = today();
      load();
      loadList();
    });
  }

  sb.auth.getSession().then(function (r) { if (r.data && r.data.session) start(); else signInView(); });
})();
