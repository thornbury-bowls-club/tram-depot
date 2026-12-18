/* Guest sign-in: validates the form and adds one row to the guest register.
   Talks to Supabase's REST API directly (no library) so it loads fast on a weak signal.

   Two modes:
   • Phone (default): the guest's own phone. Remembers the guest's own details for next time.
   • Tablet (/tablet, or ?mode=tablet): a shared tablet at the bar. Remembers nothing,
     clears itself after each sign-in and after two minutes left half-filled. */
(function () {
  'use strict';
  var cfg = window.GUEST_CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var TABLET = params.get('mode') === 'tablet' || /\/tablet\/?$/.test(location.pathname);
  var STORE = 'tbc-guest';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var DONE_SECONDS = 20, IDLE_SECONDS = 120;

  var form = $('guest-form'), btn = $('submit');
  var f = {
    name: $('name'), email: $('email'), address: $('address'), optin: $('optin'),
    hostName: $('host-name'), hostNo: $('host-no'), hostOk: $('host-ok')
  };
  var useAddress = false, lastHost = null, timers = { done: null, idle: null, tick: null };

  $('contact').href = 'mailto:' + cfg.contactEmail;
  $('contact').textContent = cfg.contactEmail;

  if (TABLET) {
    document.body.classList.add('tablet');
    document.title = 'Guest sign-in (bar tablet) · Thornbury Bowls Club';
    // Stop the browser suggesting the last guest's details
    form.setAttribute('autocomplete', 'off');
    [f.name, f.email, f.address].forEach(function (el) { el.setAttribute('autocomplete', 'off'); });
  } else {
    // Returning guest on their own phone: fill in their own details from last time
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (saved && saved.name) {
        f.name.value = saved.name;
        f.email.value = saved.email || '';
        f.address.value = saved.address || '';
        if (!saved.email && saved.address) setContactMode(true);
      }
    } catch (e) { /* storage unavailable: ignore */ }
  }

  /* ---------- Email or address ---------- */
  function setContactMode(addr) {
    useAddress = addr;
    $('email-field').hidden = addr;
    $('address-field').hidden = !addr;
    $('optin-wrap').hidden = addr;
    if (addr) f.optin.checked = false;
    showErr(f.email, 'email-err', ''); showErr(f.address, 'address-err', '');
  }
  $('use-address').addEventListener('click', function () { setContactMode(true); f.address.focus(); });
  $('use-email').addEventListener('click', function () { setContactMode(false); f.email.focus(); });

  /* ---------- Validation ---------- */
  function showErr(input, errId, msg) {
    var el = $(errId);
    el.textContent = msg || '';
    el.hidden = !msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function alertMsg(msg) { var a = $('form-alert'); a.textContent = msg || ''; a.hidden = !msg; if (msg) a.scrollIntoView({ block: 'center' }); }
  var clean = function (s) { return s.replace(/\s+/g, ' ').trim(); };

  function validate() {
    var d = {
      name: clean(f.name.value),
      email: useAddress ? '' : f.email.value.trim(),
      address: useAddress ? clean(f.address.value) : '',
      hostName: clean(f.hostName.value),
      hostNo: f.hostNo.value.replace(/[\s#]/g, '').toUpperCase(),
      hostOk: f.hostOk.checked
    };
    d.optin = !useAddress && !!d.email && f.optin.checked;
    var bad = [];
    function check(cond, input, errId, msg) { showErr(input, errId, cond ? '' : msg); if (!cond) bad.push(input); }

    check(d.name.length >= 2, f.name, 'name-err', 'Please enter your name.');
    if (useAddress) {
      check(d.address.length >= 5, f.address, 'address-err', 'Please enter your home address (street, suburb and postcode).');
    } else if (!d.email) {
      check(false, f.email, 'email-err', 'Please enter your email, or tap \u201cNo email?\u201d to give your home address.');
    } else {
      check(EMAIL_RE.test(d.email), f.email, 'email-err', 'That email doesn\u2019t look right. Please check it.');
    }
    check(d.hostName.length >= 2, f.hostName, 'host-name-err', 'Please enter your host member\u2019s name.');
    check(/^\d{10}$/.test(d.hostNo), f.hostNo, 'host-no-err', d.hostNo ? 'Member numbers have 10 digits. Please check it.' : 'Please enter their member number.');
    check(d.hostOk, f.hostOk, 'host-ok-err', 'Your host member needs to tick this box.');
    return bad.length ? { bad: bad } : d;
  }

  function friendlyError(status, body) {
    var msg = (body && (body.message || body.msg)) || '';
    if (/^GUEST:\s*/.test(msg)) return msg.replace(/^GUEST:\s*/, '');
    if (status === 0) return 'We couldn\u2019t reach the register. Check your phone has signal or Wi-Fi and try again. If it still won\u2019t work, please ask at the bar.';
    return 'Something went wrong saving your sign-in. Please try again, or ask at the bar.';
  }

  function save(d) {
    return fetch(cfg.supabaseUrl + '/rest/v1/guest_visits', {
      method: 'POST',
      headers: { 'apikey': cfg.supabaseKey, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify({
        guest_name: d.name, email: d.email || null, guest_address: d.address || null, opt_in: d.optin,
        host_name: d.hostName, host_member_no: d.hostNo, host_confirmed: d.hostOk
      })
    }).then(function (res) {
      if (res.ok) return;
      return res.json().catch(function () { return {}; }).then(function (b) { throw new Error(friendlyError(res.status, b)); });
    }, function () { throw new Error(friendlyError(0)); });
  }

  /* ---------- Screens ---------- */
  function clearTimers() { Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); clearInterval(timers[k]); timers[k] = null; }); }

  function showDone(d) {
    var now = new Date();
    lastHost = { name: d.hostName, no: d.hostNo };
    $('done-name').textContent = d.name;
    $('done-host').textContent = 'Guest of ' + d.hostName + ' (member ' + d.hostNo + ')';
    $('done-when').textContent = now.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      + ' \u00b7 ' + now.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
    $('done-news').hidden = !d.optin;
    $('another-host').textContent = d.hostName.split(' ')[0];
    $('form-view').hidden = true;
    $('done-view').hidden = false;
    window.scrollTo(0, 0);
    $('done-view').focus();

    if (TABLET) {
      $('new-host').hidden = false;
      var left = DONE_SECONDS, cd = $('countdown');
      cd.hidden = false;
      var paint = function () { cd.textContent = 'This screen clears for the next guest in ' + left + ' second' + (left === 1 ? '' : 's') + '.'; };
      paint();
      timers.tick = setInterval(function () { left -= 1; if (left <= 0) { resetForm(false); } else paint(); }, 1000);
    }
  }

  function resetForm(keepHost) {
    clearTimers();
    form.reset();
    ['name', 'email', 'address', 'hostName', 'hostNo'].forEach(function (k) { f[k].value = ''; });
    if (keepHost && lastHost) { f.hostName.value = lastHost.name; f.hostNo.value = lastHost.no; }
    else lastHost = null;
    setContactMode(false);
    [[f.name, 'name-err'], [f.hostName, 'host-name-err'], [f.hostNo, 'host-no-err'], [f.hostOk, 'host-ok-err']]
      .forEach(function (p) { showErr(p[0], p[1], ''); });
    alertMsg('');
    $('countdown').hidden = true;
    $('done-view').hidden = true;
    $('form-view').hidden = false;
    window.scrollTo(0, 0);
    if (!TABLET || keepHost) f.name.focus();
  }

  /* ---------- Events ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alertMsg('');
    var d = validate();
    if (d.bad) { d.bad[0].focus(); return; }
    if ($('website').value) { showDone(d); return; }   // bot: pretend it worked, save nothing

    btn.disabled = true; btn.textContent = 'Signing in\u2026';
    save(d).then(function () {
      if (!TABLET) {
        try { localStorage.setItem(STORE, JSON.stringify({ name: d.name, email: d.email, address: d.address })); } catch (err) { /* ignore */ }
      }
      showDone(d);
    }).catch(function (err) {
      alertMsg(err.message);
    }).then(function () {
      btn.disabled = false; btn.textContent = 'Sign in';
    });
  });

  // Clear an error as soon as the person fixes it
  [f.name, f.email, f.address, f.hostName, f.hostNo].forEach(function (el) {
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validate(); });
  });
  [f.optin, f.hostOk].forEach(function (el) {
    el.addEventListener('change', function () { if (document.querySelector('[aria-invalid=true]')) validate(); });
  });

  $('another').addEventListener('click', function () { resetForm(true); });
  $('new-host').addEventListener('click', function () { resetForm(false); });

  // Tablet: clear a half-finished form after two minutes without a touch
  if (TABLET) {
    var bump = function () {
      clearTimeout(timers.idle);
      if (!$('form-view').hidden) {
        timers.idle = setTimeout(function () {
          var any = ['name', 'email', 'address', 'hostName', 'hostNo'].some(function (k) { return f[k].value; }) || f.hostOk.checked || f.optin.checked;
          if (any) resetForm(false);
        }, IDLE_SECONDS * 1000);
      }
    };
    ['input', 'click', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, bump, { passive: true }); });
  }
})();
