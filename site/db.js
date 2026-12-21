/* The Tram Depot · data layer
   Everything that talks to Supabase lives here, so app.js only deals with plain objects.
   Security is enforced by the database rules; this file just asks nicely. */
(function () {
  'use strict';
  const cfg = window.DEPOT_CONFIG;
  let sb = null;
  const client = () => {
    if (!sb) {
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'tram-depot-auth' }
      });
    }
    return sb;
  };
  const photos = () => client().storage.from('photos');

  /* ---------- errors in plain English ---------- */
  function friendly(e) {
    const raw = (e && (e.message || e.error_description || e.msg)) || String(e || '');
    let msg;
    if (/member list/i.test(raw)) msg = raw;
    else if (/rate limit|security purposes|only request this|too many/i.test(raw)) msg = 'Too many attempts. Wait a minute, then try again.';
    else if (/token.*(expired|invalid)|otp.*(expired|invalid)|invalid.*(token|otp)/i.test(raw)) msg = "That code didn't work. Check it's from the latest email, or send a new code.";
    else if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) msg = "Couldn't reach the Depot. Check your internet connection and try again.";
    else if (/row-level security|permission denied|not authorized|jwt/i.test(raw)) msg = "You don't have permission to do that. Try signing out and in again.";
    else if (/payload too large|exceeded the maximum allowed size/i.test(raw)) msg = 'That photo is too large. Try a different one.';
    else if (/mime type|invalid_mime/i.test(raw)) msg = 'That file type is not supported. Use a JPG or PNG photo.';
    else if (raw.length && raw.length < 120 && !/violates|constraint|syntax|relation|column|null value/i.test(raw)) msg = raw;
    else msg = 'Something went wrong. Try again in a moment.';
    const err = new Error(msg);
    err.raw = raw;
    return err;
  }
  const check = ({ data, error }) => { if (error) throw friendly(error); return data; };
  async function run(promise) {
    try { return check(await promise); }
    catch (e) { if (e.raw !== undefined) throw e; throw friendly(e); }
  }

  /* ---------- shape conversion ---------- */
  const LISTING_SELECT =
    'id,seller_id,seller_name,section,category,type,price_type,price,title,description,event_at,spots,position,location,' +
    'status,sold_at,expires_at,created_at,' +
    'photos(id,path,thumb_path,position),' +
    'questions(id,asker_id,asker_name,body,answer,answered_at,hidden,created_at,body_edited_at,answer_edited_at)';

  const toListing = (r) => ({
    id: r.id,
    sellerId: r.seller_id,
    sellerName: r.seller_name,
    section: r.section,
    category: r.category,
    type: r.type,
    priceType: r.price_type,
    price: r.price == null ? null : Number(r.price),
    title: r.title,
    desc: r.description,
    eventAt: r.event_at ? new Date(r.event_at) : null,
    spots: r.spots == null ? '' : String(r.spots),
    position: r.position || 'Any',
    where: r.location || '',
    status: r.status,
    soldAt: r.sold_at ? new Date(r.sold_at) : null,
    expires: new Date(r.expires_at),
    created: new Date(r.created_at),
    photos: (r.photos || []).slice().sort((a, b) => a.position - b.position)
      .map((p) => ({ id: p.id, path: p.path, thumb: p.thumb_path, position: p.position })),
    questions: (r.questions || []).slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map((q) => ({
        id: q.id, by: q.asker_id, byName: q.asker_name, text: q.body,
        at: new Date(q.created_at), answer: q.answer || '', answeredAt: q.answered_at ? new Date(q.answered_at) : null,
        hidden: !!q.hidden, editedQ: !!q.body_edited_at, editedA: !!q.answer_edited_at
      }))
  });

  const toComp = (c) => ({
    id: c.id, name: c.name, discipline: c.discipline, handicapped: c.handicapped, season: c.season || '', notes: c.notes || '',
    rounds: c.rounds, status: c.status, emailsOn: c.emails_on, winner: c.winner, runnerUp: c.runner_up, created: new Date(c.created_at),
    entries: (c.comp_entries || []).map((e) => ({ id: e.id, playerIds: e.player_ids || [], names: e.names || [], handicaps: e.handicaps || [], seed: e.seed })).sort((a, b) => a.seed - b.seed),
    roundList: (c.comp_rounds || []).map((r) => ({ no: r.round_no, name: r.name, playBy: r.play_by || '' })).sort((a, b) => a.no - b.no),
    matches: (c.comp_matches || []).map((m) => ({ id: m.id, round: m.round_no, no: m.match_no, a: m.entry_a, b: m.entry_b, bye: m.bye, winner: m.winner,
      scoreA: m.score_a, scoreB: m.score_b, walkover: m.walkover, playBy: m.play_by || '', resultBy: m.result_by_name || '', resultAt: m.result_at ? new Date(m.result_at) : null,
      bookedAt: m.booked_at ? new Date(m.booked_at) : null, rink: m.rink || '', bookedBy: m.booked_by_name || '', markerNeeded: !!m.marker_needed, markerId: m.marker_id || null, markerName: m.marker_name || '' }))
      .sort((a, b) => a.round - b.round || a.no - b.no)
  });

  const toMember = (m) => ({
    id: m.id, email: m.email, name: m.full_name, short: m.display_name, nickname: m.nickname || '', role: m.role, active: m.active
  });

  /* ---------- signed photo links (members-only bucket) ---------- */
  const urlCache = new Map();
  async function signUrls(paths) {
    const now = Date.now();
    const need = [...new Set(paths.filter(Boolean))].filter((p) => !(urlCache.get(p) && urlCache.get(p).exp > now));
    for (let i = 0; i < need.length; i += 100) {
      const chunk = need.slice(i, i + 100);
      const { data, error } = await photos().createSignedUrls(chunk, 3600);
      if (error) { console.warn('Photo links failed', error); continue; }
      (data || []).forEach((d) => { if (d && d.signedUrl && d.path) urlCache.set(d.path, { url: d.signedUrl, exp: now + 50 * 60e3 }); });
    }
    const out = {};
    paths.forEach((p) => { const c = urlCache.get(p); if (c) out[p] = c.url; });
    return out;
  }

  async function addPhotos(listingId, memberId, files, usedPositions) {
    const used = new Set(usedPositions || []);
    let pos = 0;
    for (const f of files) {
      while (used.has(pos)) pos++;
      if (pos > 3) break;
      const key = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      const base = memberId + '/' + listingId + '/' + key;
      await run(photos().upload(base + '.jpg', f.full, { contentType: 'image/jpeg', cacheControl: '86400', upsert: false }));
      await run(photos().upload(base + '_t.jpg', f.thumb, { contentType: 'image/jpeg', cacheControl: '86400', upsert: false }));
      await run(client().from('photos').insert({ listing_id: listingId, path: base + '.jpg', thumb_path: base + '_t.jpg', position: pos }));
      used.add(pos);
    }
  }

  async function updateOne(table, id, patch) {
    const rows = await run(client().from(table).update(patch).eq('id', id).select('id'));
    if (!rows || !rows.length) throw new Error("That couldn't be changed. It may have been removed, or you don't have permission.");
  }

  /* ---------- public interface ---------- */
  window.DepotDB = {
    async session() { const { data } = await client().auth.getSession(); return data.session; },
    onAuth(cb) { client().auth.onAuthStateChange((event, session) => cb(event, session)); },
    async sendCode(email) { await run(client().auth.signInWithOtp({ email, options: { shouldCreateUser: true } })); },
    async verifyCode(email, token) { await run(client().auth.verifyOtp({ email, token, type: 'email' })); },
    async signOut() { try { await client().auth.signOut(); } catch (e) { console.warn(e); } },

    async me() {
      const s = await this.session();
      if (!s || !s.user || !s.user.email) return null;
      const rows = await run(client().from('members').select('id,email,full_name,display_name,nickname,role,active')
        .eq('email', s.user.email.toLowerCase()).limit(1));
      return rows && rows[0] ? toMember(rows[0]) : { email: s.user.email.toLowerCase(), active: false, missing: true };
    },

    /* Club calendar (read-only copy of the members' Google calendar, refreshed every 30 minutes) */
    async clubEvents() {
      const since = new Date(Date.now() - 864e5).toISOString();
      const rows = await run(client().from('club_events').select('id,uid,starts_at,ends_at,all_day,title,details,location,kind')
        .gte('ends_at', since).order('starts_at').limit(2000));
      return rows.map((r) => ({ id: String(r.id), uid: r.uid, start: new Date(r.starts_at), end: new Date(r.ends_at), allDay: r.all_day,
        title: r.title, details: r.details || '', where: r.location || '', kind: r.kind }));
    },
    async calendarInfo() {
      const { data, error } = await client().from('app_settings').select('key,value').like('key', 'calendar_%');
      if (error) return {};
      return Object.fromEntries((data || []).map((r) => [r.key, r.value]));
    },
    async calendarSyncNow() { await run(client().rpc('calendar_sync_now')); },

    /* Club competitions. Reading is direct; every change goes through a database function that checks permission. */
    async comps() {
      const rows = await run(client().from('comps').select(
        'id,name,discipline,handicapped,season,notes,rounds,status,emails_on,winner,runner_up,created_at,' +
        'comp_entries(id,player_ids,names,handicaps,seed),comp_rounds(round_no,name,play_by),' +
        'comp_matches(id,round_no,match_no,entry_a,entry_b,bye,winner,score_a,score_b,walkover,play_by,result_by_name,result_at,booked_at,rink,booked_by_name,marker_needed,marker_id,marker_name)')
        .order('created_at', { ascending: false }));
      return rows.map(toComp);
    },
    async compLog(matchId) {
      const { data, error } = await client().from('comp_result_log').select('changed_by,changed_at,before,after').eq('match_id', matchId).order('changed_at');
      return error ? [] : data.map((r) => ({ by: r.changed_by, at: new Date(r.changed_at), before: r.before, after: r.after }));
    },
    async memberDirectory() {
      const rows = await run(client().rpc('member_directory'));
      return rows.map((m) => ({ id: m.id, name: m.full_name, short: m.display_name, nickname: m.nickname || '', handicap: m.handicap, hcAt: m.handicap_updated_at ? new Date(m.handicap_updated_at) : null, hcBy: m.handicap_updated_by || '', active: m.active }));
    },
    async setHandicaps(list) { return run(client().rpc('set_handicaps', { p_list: list })); },
    async compCreate(p) { return run(client().rpc('comp_create', { p })); },
    async compResult(matchId, a, b, walkover) { await run(client().rpc('comp_record_result', { p_match: matchId, p_score_a: a, p_score_b: b, p_walkover: walkover || null })); },
    async compSetPlayBy(compId, round, date) { await run(client().rpc('comp_set_play_by', { p_comp: compId, p_round: round, p_date: date || null })); },
    async compExtend(matchId, date) { await run(client().rpc('comp_extend_match', { p_match: matchId, p_date: date || null })); },
    async compUpdate(compId, name, notes, emailsOn) { await run(client().rpc('comp_update', { p_comp: compId, p_name: name, p_notes: notes, p_emails_on: emailsOn })); },
    async compDelete(compId) { await run(client().rpc('comp_delete', { p_comp: compId })); },
    async compBook(matchId, at, rink, needMarker) { await run(client().rpc('comp_book_match', { p_match: matchId, p_at: at ? at.toISOString() : null, p_rink: rink || null, p_need_marker: !!needMarker })); },
    async compMarkerNeeded(matchId, need) { await run(client().rpc('comp_set_marker_needed', { p_match: matchId, p_need: !!need })); },
    async compVolunteer(matchId) { await run(client().rpc('comp_volunteer_marker', { p_match: matchId })); },
    async compWithdrawMarker(matchId) { await run(client().rpc('comp_withdraw_marker', { p_match: matchId })); },
    async compAssignMarker(matchId, memberId) { await run(client().rpc('comp_assign_marker', { p_match: matchId, p_member: memberId })); },

    async dbVersion() {
      try {
        const { data, error } = await client().from('app_settings').select('value').eq('key', 'db_version').limit(1);
        if (error) return null;
        return data && data[0] ? data[0].value : null;
      } catch (e) { return null; }
    },

    async listings() {
      const rows = await run(client().from('listings').select(LISTING_SELECT).order('created_at', { ascending: false }).limit(1000));
      return rows.map(toListing);
    },
    signUrls,

    async createListing(row, files, memberId) {
      const created = await run(client().from('listings').insert(row).select('id').single());
      if (files && files.length) await addPhotos(created.id, memberId, files, []);
      return created.id;
    },
    async updateListing(id, patch, opts) {
      opts = opts || {};
      if (patch && Object.keys(patch).length) await updateOne('listings', id, patch);
      if (opts.removePhotoIds && opts.removePhotoIds.length) {
        await run(client().from('photos').delete().in('id', opts.removePhotoIds));
      }
      if (opts.files && opts.files.length) await addPhotos(id, opts.memberId, opts.files, opts.keptPositions || []);
    },
    async setListing(id, patch) { await updateOne('listings', id, patch); },
    async deleteListing(id) {
      const rows = await run(client().from('listings').delete().eq('id', id).select('id'));
      if (!rows || !rows.length) throw new Error("That listing couldn't be deleted. It may already be gone.");
    },

    async ask(listingId, text) { await run(client().from('questions').insert({ listing_id: listingId, body: text })); },
    async answer(questionId, text) { await updateOne('questions', questionId, { answer: text }); },
    async removeAnswer(questionId) { await updateOne('questions', questionId, { answer: null }); },
    async editQuestion(questionId, text) { await updateOne('questions', questionId, { body: text }); },
    async deleteQuestion(questionId) {
      const rows = await run(client().from('questions').delete().eq('id', questionId).select('id'));
      if (!rows || !rows.length) throw new Error("That question couldn't be deleted. It may already be gone.");
    },
    async setMyNickname(nickname) { return await run(client().rpc('set_my_nickname', { p_nickname: nickname })); },
    async hideQuestion(questionId, hidden) { await updateOne('questions', questionId, { hidden }); },
    async report(listingId, reason) { await run(client().from('reports').insert({ listing_id: listingId, reason })); },

    /* moderators only (the database refuses everyone else) */
    async reports() {
      const rows = await run(client().from('reports').select('id,listing_id,reason,created_at,members(full_name)')
        .is('resolved_at', null).order('created_at', { ascending: false }));
      return rows.map((r) => ({ id: r.id, listingId: r.listing_id, reason: r.reason, at: new Date(r.created_at), byName: r.members ? r.members.full_name : 'A member' }));
    },
    async dismissReports(listingId) {
      await run(client().from('reports').update({ resolved_at: new Date().toISOString() }).eq('listing_id', listingId).is('resolved_at', null));
    },
    async members() {
      const rows = await run(client().from('members').select('id,email,full_name,display_name,nickname,role,active').order('full_name'));
      return rows.map(toMember);
    },
    async addMember(name, email) {
      await run(client().from('members').insert({ full_name: name, email }));
    },
    async updateMember(id, patch) {
      const p = {};
      if ('active' in patch) p.active = patch.active;
      if ('name' in patch) p.full_name = patch.name;
      if ('nickname' in patch) p.nickname = patch.nickname;
      if ('role' in patch) p.role = patch.role;
      await updateOne('members', id, p);
    },
    async importMembers(rows, apply) {
      return await run(client().rpc('member_import', { p_rows: rows, p_apply: !!apply }));
    }
  };
})();
