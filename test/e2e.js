const { chromium } = require('playwright');
const SP = process.argv[2] || '.';  // folder for screenshots and the test photo bowls.jpg
const URL = 'http://127.0.0.1:8765/test/index.html';
(async () => {
  const b = await chromium.launch();
  const errors = [];
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const step = async (name, fn) => { try { await fn(); console.log('PASS', name); } catch (e) { console.log('FAIL', name, '-', e.message.split('\n')[0]); await pg.screenshot({ path: SP + '/shots/fail-' + name.replace(/\W+/g, '_') + '.png', fullPage: true }); } };
  const text = async () => pg.innerText('body');
  const expectText = async (t) => { await pg.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: 4000 }); };

  await pg.goto(URL); await pg.waitForSelector('#em');
  await pg.screenshot({ path: SP + '/shots/01-signin.png' });
  await step('stranger refused', async () => { await pg.fill('#em', 'who@nowhere.com'); await pg.click('form[data-f=email] button'); await expectText("isn't on the member list"); });
  await step('wrong code refused', async () => { await pg.fill('#em', 'alex@example.com'); await pg.click('form[data-f=email] button'); await pg.waitForSelector('#code'); await pg.fill('#code', '111111'); await pg.click('form[data-f=code] button'); await expectText("didn't work"); });
  await step('sign in alex', async () => { await pg.fill('#code', '123456'); await pg.click('form[data-f=code] button'); await expectText('THIS WEEK AT THE CLUB'); await pg.click('.bnav [data-h="#market"]'); await expectText('MARKET'); });
  await pg.screenshot({ path: SP + '/shots/02-browse.png' });
  await step('sold shows ribbon, available count excludes it', async () => { await expectText('SOLD'); const t = await text(); if (!/\b3 available/.test(t)) throw new Error('count: ' + (t.match(/\d+ available/) || [])[0]); });
  await step('unanswered banner', async () => { await expectText('1 question on your listings needs an answer'); });
  await step('answer from My listings', async () => { await pg.click('.todo-banner'); await pg.waitForSelector('.todo input'); await pg.fill('.todo input', 'Yes, plenty left.'); await pg.click('.todo .btn.primary'); await expectText("all caught up"); });
  await step('search + sort', async () => { await pg.click('[data-a=home]'); await pg.fill('#q', 'hensel'); await expectText('Henselite'); const n = await pg.$$eval('.card', (c) => c.length); if (n !== 1) throw new Error('cards ' + n); await pg.fill('#q', ''); await pg.selectOption('#sort', 'high'); });
  await step('ask question on Jo listing', async () => { await pg.click('.card:has-text("Henselite")'); await pg.waitForSelector('#askq'); await pg.fill('#askq', 'Would you take $100?'); await pg.click('form[data-f=ask] button'); await expectText('Would you take $100?'); });
  await step('report listing', async () => { await pg.click('text=Report this listing'); await pg.fill('#rep', 'Test report'); await pg.click('form[data-f=report] button'); await expectText('A moderator will take a look'); });
  await step('new market post with photo', async () => {
    await pg.click('[data-a=home]'); await pg.click('.fab'); await pg.click('[data-s=market]');
    await pg.click('form[data-f=post] .btn.go'); await expectText('Add a title');
    await pg.fill('#f-title', 'Bowls measure set'); await pg.selectOption('#f-cat', 'bowls'); await pg.fill('#f-price', '15'); await pg.fill('#f-desc', 'Barely used.');
    await pg.setInputFiles('#f-photo', SP + '/bowls.jpg'); await pg.waitForSelector('.pslot img', { timeout: 8000 });
    await pg.selectOption('#f-exp', '365');
    await pg.click('form[data-f=post] .btn.go'); await expectText('Your listing is up'); await expectText('Bowls measure set');
    const src = await pg.getAttribute('.gallery .main img', 'src'); if (!src || !src.startsWith('blob:')) throw new Error('no photo shown');
  });
  await pg.screenshot({ path: SP + '/shots/03-detail-own.png', fullPage: true });
  await step('photo sizes', async () => { const m = await pg.evaluate(() => { const l = window.__mock.listings().find((x) => x.title === 'Bowls measure set'); return l.photos.length; }); if (m !== 1) throw new Error('photos ' + m); });
  await step('photo shown whole, opens full screen', async () => { const fitMode = await pg.$eval('.gallery .main img.fg', (e) => getComputedStyle(e).objectFit); if (fitMode !== 'contain') throw new Error('object-fit ' + fitMode); await pg.click('.gallery .main'); await pg.waitForSelector('.viewer img'); await pg.screenshot({ path: SP + '/shots/03b-viewer.png' }); await pg.keyboard.press('Escape'); await pg.waitForSelector('.viewer', { state: 'detached' }); const cardFit = await pg.evaluate(() => { location.hash = '#market'; return true; }); await pg.waitForSelector('.card .thumb img.fg'); const cf = await pg.$eval('.card .thumb img.fg', (e) => getComputedStyle(e).objectFit); if (cf !== 'contain') throw new Error('card ' + cf); await pg.goBack(); await pg.waitForSelector('.gallery .main'); });
  await step('edit listing', async () => { await pg.click('text=Edit'); await pg.fill('#f-title', 'Bowls measure and chalk set'); await pg.click('form[data-f=post] .btn.go'); await expectText('Changes saved'); await expectText('Bowls measure and chalk set'); });
  await step('mark sold', async () => { await pg.click('[data-a=sold]'); await expectText('Marked as sold'); await expectText('This listing comes down on'); });
  await step('extend reactivates', async () => { await pg.evaluate(() => { location.hash = '#mine'; }); await pg.click('.lrow:has-text("chalk set") [data-a=extend]'); await pg.click('[data-a=doextend]'); await expectText('Now showing until'); });
  await step('bowlers post', async () => {
    await pg.click('.btn.go[data-h="#new"]'); await pg.click('[data-s=bowlers]');
    const d = new Date(Date.now() + 4 * 864e5); const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    await pg.fill('#f-title', 'Need 2 for triples'); await pg.selectOption('#f-cat', 'socialbowls'); await pg.fill('#f-date', ds); await pg.fill('#f-time', '17:30'); await pg.fill('#f-spots', '2'); await pg.fill('#f-desc', 'Friday twilight.');
    await pg.click('form[data-f=post] .btn.go'); await expectText('Your listing is up'); await expectText('5:30pm');
  });
  await step('bowlers tab list', async () => { await pg.click('[data-a=home]'); await pg.click('.tab[data-h="#bowlers"]'); await expectText('Need 2 for triples'); await expectText('Need 2'); });
  await pg.screenshot({ path: SP + '/shots/04-bowlers.png' });
  await step('delete listing', async () => { await pg.click('.ecard:has-text("triples")'); await pg.click('[data-a=askdel]'); await pg.click('[data-a=del]'); await expectText('Listing deleted'); });
  await step('deep link #listing works', async () => { const id = await pg.evaluate(() => window.__mock.listings().find((x) => x.title.startsWith('Henselite')).id); await pg.goto(URL + '#listing-' + id); await expectText('Grip or no grip?'); });
  // ---- Round 1 ----
  await step('edit own unanswered question', async () => { await pg.click('.q:has-text("Would you take $100?") [data-a=editq]'); await pg.fill('.q form[data-f=editq] input', 'Would you take $90?'); await pg.click('.q form[data-f=editq] .btn.primary'); await expectText('Question updated'); await expectText('Would you take $90?'); await expectText('(edited)'); });
  await step('answered question cannot be edited, only deleted', async () => { const id = await pg.evaluate(() => window.__mock.listings().find((x) => x.title === 'Esky').id); await pg.goto(URL + '#listing-' + id); await expectText('Yes, pick up any time.'); const q = '.q:has-text("Is it still free?")'; const ed = await pg.$$eval(q + ' [data-a=editq]', (e) => e.length); const del = await pg.$$eval(q + ' [data-a=askdelq]', (e) => e.length); if (ed || !del) throw new Error('edit=' + ed + ' delete=' + del); const back = await pg.evaluate(() => window.__mock.listings().find((x) => x.title.startsWith('Henselite')).id); await pg.goto(URL + '#listing-' + back); await expectText('Would you take $90?'); });
  await step('delete own question asks first', async () => { await pg.click('.q:has-text("$90") [data-a=askdelq]'); await expectText('Delete this question?'); await pg.click('[data-a=delq]'); await expectText('Question deleted'); const gone = await pg.evaluate(() => !document.body.innerText.includes('$90?')); if (!gone) throw new Error('still shown'); });
  await step('seller edits own answer', async () => { const id = await pg.evaluate(() => window.__mock.listings().find((x) => x.title === 'Lemon marmalade').id); await pg.goto(URL + '#listing-' + id); await pg.click('[data-a=edita]'); await pg.fill('form[data-f=edita] input', 'Yes, about five jars left.'); await pg.click('form[data-f=edita] .btn.primary'); await expectText('Answer updated'); await expectText('about five jars left'); await expectText('(edited)'); });
  await step('profile: invalid nickname refused', async () => { await pg.click('[data-h="#profile"]:visible'); await pg.waitForSelector('#f-nick'); await pg.fill('#f-nick', 'x'); await pg.click('form[data-f=nickname] .btn.go'); await expectText('Use 2 to 30 letters'); });
  await step('profile: set nickname shows on posts', async () => { await pg.fill('#f-nick', 'Tiger'); await pg.click('form[data-f=nickname] .btn.go'); await expectText('Tiger (Alex M.)'); const id = await pg.evaluate(() => window.__mock.listings().find((x) => x.title.startsWith('Henselite')).id); await pg.goto(URL + '#listing-' + id); await expectText('Tiger (Alex M.)'); });
  await pg.screenshot({ path: SP + '/shots/r1-listing.png', fullPage: true });
  await step('what\'s on: calendar by day, filters, event, add to calendar', async () => {
    await pg.goto(URL + '#whatson'); await pg.waitForSelector('.agenda .ev'); await expectText('TODAY'); await expectText('Twilight social bowls');
    const all = await pg.$$eval('.agenda .ev', (e) => e.length);
    await pg.click('[data-a=calf][data-k=social]'); const soc = await pg.$$eval('.agenda .ev', (e) => e.map((x) => x.innerText));
    if (!soc.length || soc.some((s) => !/Social/.test(s)) || soc.length >= all) throw new Error('filter ' + soc.length + '/' + all);
    await pg.click('[data-a=calf][data-k=all]'); await pg.click('.ev:has-text("Club closed")'); await expectText('all day');
    await pg.click('[data-h="#whatson"]'); await pg.click('.ev:has-text("Trivia")'); await expectText('6:30pm to 10pm');
    const fs = require('fs'); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-a=addcal]')]);
    const ics = fs.readFileSync(await dl.path(), 'utf8'); if (!/BEGIN:VEVENT[\s\S]*SUMMARY:Trivia night/.test(ics) || !/\r\n/.test(ics)) throw new Error('ics');
    if (await pg.$('.calmod')) throw new Error('member sees moderator panel');
    await pg.goto(URL + '#event-nope'); await expectText("isn't on the calendar any more");
  });
  await step('comps: member sees their match, enters a result once, draw moves on', async () => {
    await pg.click('.bnav [data-h="#comps"]'); await pg.waitForSelector('.compcard'); await expectText('YOUR MATCHES'); await expectText('Semi-finals');
    if (await pg.$('[data-h="#comp-new"]')) throw new Error('member sees New competition');
    await pg.click('.mlist .mrow'); await pg.waitForSelector('form[data-f=result]');
    await pg.fill('#rs-a', '15'); await pg.fill('#rs-b', '15'); await pg.click('form[data-f=result] button'); await expectText("can't end level");
    await pg.fill('#rs-a', '21'); await pg.fill('#rs-b', '18'); await pg.click('form[data-f=result] button'); await expectText('Result saved'); await expectText('21 – 18');
    if (await pg.$('form[data-f=result]')) throw new Error('player can still change the result');
    await pg.click('.back'); await pg.waitForSelector('.bracket'); const fin = await pg.$eval('.rcol:last-child .m', (e) => e.innerText); if (!/Alex M\./.test(fin)) throw new Error('final: ' + fin);
    await pg.click('[data-a=comptab][data-t=dates]'); if (await pg.$('#pb-1')) throw new Error('member can edit dates');
  });
  await step('home: next match, book it, marker needed shows; volunteer to mark another match', async () => {
    await pg.click('.bnav [data-h="#home"]'); await expectText('THIS WEEK AT THE CLUB'); await expectText('MARKERS NEEDED'); await expectText('COME AND WATCH');
    const d = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    await pg.goto(URL + '#comps'); await pg.waitForSelector('.compcard'); await pg.click('.compcard'); await pg.click('[data-a=comptab][data-t=draw]');
    await pg.click('.rcol:first-child .m:has-text("Kerry")'); await pg.waitForSelector('.matchcard'); if (await pg.$('form[data-f=book]')) throw new Error('non-player can book');
    await pg.click('[data-a=volunteer]'); await expectText('Thank you!'); await expectText('(you) are marking');
    await pg.click('[data-a=unmark]'); await expectText('Markers needed again'); await expectText('Marker needed');
    await pg.click('[data-a=volunteer]'); await expectText('(you) are marking');
    await pg.click('.bnav [data-h="#home"]'); await expectText('Every booked match has a marker');
    await pg.click('.bnav [data-h="#whatson"]'); await expectText('Dev P. v Kerry W.');
    await pg.click('.bnav [data-h="#profile"]'); await expectText('My listings'); await expectText('MY PROFILE');
  });
  await step('version shows and opens What\'s new', async () => { await expectText('Version 2.0'); await pg.click('.ver [data-h="#whatsnew"]'); await expectText("WHAT'S NEW"); await expectText('VERSION 1.2'); await expectText("New What's on page"); });
  await step('sign out asks first; cancel keeps you in', async () => { await pg.goto(URL + '#profile'); await pg.click('main [data-a=asksignout]'); await expectText('Sign out of the Depot?'); await pg.click('[data-a=nosignout]'); const stillIn = await pg.$('.band'); if (!stillIn) throw new Error('signed out'); });
  await pg.goto(URL + '#profile'); await pg.waitForSelector('#f-nick'); await pg.screenshot({ path: SP + '/shots/r1-profile.png', fullPage: true });
  await step('sign out', async () => { await pg.goto(URL + '#profile'); await pg.click('main [data-a=asksignout]'); await pg.click('[data-a=signout]'); await pg.waitForSelector('#em'); });
  await step('sign in moderator', async () => { await pg.fill('#em', 'mod@example.com'); await pg.click('form[data-f=email] button'); await pg.fill('#code', '123456'); await pg.click('form[data-f=code] button'); await pg.waitForSelector('.iconbtn[data-h="#mod"]'); });
  await step('no database warning when versions match', async () => { const w = await pg.$('.dbwarn'); if (w) throw new Error('warning shown'); });
  await step('mod sees calendar connection and can update now', async () => {
    await pg.goto(URL + '#whatson'); await pg.waitForSelector('.calmod'); await expectText('TBC Members (TEST)');
    await pg.click('[data-a=calsync]'); await expectText('Asked Google for the latest');
    await pg.evaluate(() => { window.__mockCal = { calendar_status: 'Google refused the calendar address (HTTP 404).' }; });
    await pg.goto(URL + '#mine'); await pg.evaluate(() => { location.hash = '#whatson'; });
  });
  await step('convenor: new competition from a list (random draw with byes)', async () => {
    await pg.goto(URL + '#comp-new'); await pg.waitForSelector('#nc-name'); await pg.fill('#nc-name', 'Club Pairs'); await pg.selectOption('#nc-disc', 'pairs');
    await pg.fill('#nc-text', 'Alex Morgan & Jo Sutherland\nSam Lee & Pat Kelley\nDev P & Kerry W'); await pg.click('[data-a=nccheck]'); await pg.waitForSelector('.drawlist');
    await expectText('Did you mean Pat Kelly?'); const items = await pg.$$eval('.drawlist li', (l) => l.map((x) => x.innerText)); if (items.length !== 2 || !items.some((x) => /Bye/.test(x))) throw new Error('draw ' + items);
    await pg.uncheck('#nc-emails'); await pg.click('[data-a=nccreate]'); await pg.waitForSelector('.bracket'); await expectText('CLUB PAIRS'); await expectText('Emails to players are off');
  });
  await step('convenor: ready-made draw with handicaps; unknown name blocks create', async () => {
    await pg.goto(URL + '#comp-new'); await pg.waitForSelector('#nc-name'); await pg.click('[data-a=ncmode][data-m=import]'); await pg.fill('#nc-name', 'Handicap Singles'); await pg.check('#nc-hc');
    await pg.fill('#nc-text', 'round,match,player_a,player_b,handicap_a,handicap_b\n1,1,Alex Morgan,Sam Lee,4,0\n1,2,Jo Sutherland,BYE,1,\n1,3,Pat Kelly,Nobody Atall,3,6\n1,4,Kerry Wong,Gus Doyle,8,2');
    await pg.click('[data-a=nccheck]'); await expectText('Not found'); if (!(await pg.$eval('[data-a=nccreate]', (b) => b.disabled))) throw new Error('create allowed with unknown name');
    await pg.selectOption('.nrow:has-text("Nobody") select', { label: 'Dev Patel' }); await pg.uncheck('#nc-emails'); await pg.click('[data-a=nccreate]'); await pg.waitForSelector('.bracket');
    const qf = await pg.$eval('.rcol:first-child', (e) => e.innerText); if (!/Alex M\.\)?\s*\(4\)/.test(qf) || !/Bye/.test(qf)) throw new Error('qf ' + JSON.stringify(qf));
  });
  await step('convenor: walkover, correction is logged, play-by extension', async () => {
    await pg.click('.rcol:first-child .m:has-text("Kerry")'); await pg.waitForSelector('#wo'); await pg.selectOption('#wo', { label: 'Gus D.' }); await pg.click('[data-a=walkover]'); await expectText('Walkover to Gus D.');
    await pg.waitForSelector('form[data-f=result]'); await pg.fill('#rs-a', '21'); await pg.fill('#rs-b', '9'); await pg.click('form[data-f=result] button'); await expectText('21 – 9'); await expectText('CHANGES'); await expectText('Walkover to Gus D. → ');
    await pg.click('.back'); await pg.click('.rcol:first-child .m:has-text("Pat K.")'); await pg.waitForSelector('#ext'); await pg.fill('#ext', '2027-03-01'); await pg.click('[data-a=mextend]'); await expectText('Extended');
  });
  await step('convenor: book a match with a marker, assign one, cancel booking', async () => {
    await pg.waitForSelector('form[data-f=book]'); const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
    await pg.fill('#bk-d', d); await pg.fill('#bk-t', '13:00'); await pg.fill('#bk-r', '2'); await pg.click('form[data-f=book] button.primary'); await expectText('Booked. Everyone');
    await expectText('rink 2'); await pg.waitForSelector('#as-m option[value="m-gus"]', { state: 'attached' }); await pg.selectOption('#as-m', 'm-gus'); await pg.click('[data-a=assignmarker]'); await expectText('Gus D.');
    await pg.click('[data-a=bookcancel]'); await expectText('Booking cancelled'); await pg.waitForSelector('form[data-f=book]');
  });
  await step('convenor: handicaps paste list and inline edit', async () => {
    await pg.goto(URL + '#handicaps'); await pg.waitForSelector('.hctable'); await pg.fill('#hcpaste', 'name,handicap\nAlex Morgan,5\nJo Sutherlnd,2\nSam Lee,abc');
    await pg.click('[data-a=hccheck]'); await expectText("isn't a valid handicap"); await pg.click('[data-a=hcapply]'); await expectText('2 handicaps changed');
    const v = await pg.$eval('input[data-hc="m-alex"]', (e) => e.value); if (v !== '5') throw new Error('alex ' + v);
    await pg.fill('input[data-hc="m-sam"]', '3'); await pg.press('input[data-hc="m-sam"]', 'Tab'); await expectText('Handicap saved for Sam Lee');
  });
  await step('convenor: delete a competition asks first', async () => {
    await pg.goto(URL + '#comps'); await pg.click('.compcard:has-text("Club Pairs")'); await pg.click('[data-a=askcompdel]'); await expectText("can't be undone"); await pg.click('[data-a=compdel]'); await expectText('Competition deleted');
    if ((await pg.innerText('body')).includes('CLUB PAIRS')) throw new Error('still listed');
  });
  await step('moderator makes a member a convenor', async () => {
    await pg.goto(URL + '#mod'); await pg.click('[data-t=members]'); await pg.selectOption('select[data-role="m-jo"]', 'convenor'); await expectText('Role changed to convenor');
    const role = await pg.evaluate(() => window.__mock.members.find((m) => m.id === 'm-jo').role); if (role !== 'convenor') throw new Error('role ' + role);
    await pg.click('[data-t=reports]');
  });
  await step('mod reports', async () => { await pg.click('.iconbtn[data-h="#mod"]'); await expectText('Reports (2)'); await expectText('Test report'); await pg.screenshot({ path: SP + '/shots/05-mod.png', fullPage: true }); await pg.click('.lrow:has-text("Esky") [data-a=hide]'); await expectText('Listing hidden'); await pg.click('.lrow:has-text("Esky") [data-a=dismiss]'); await expectText('Report dismissed'); await expectText('Reports (1)'); });
  await step('mod sees and clears a nickname', async () => { await pg.click('.iconbtn[data-h="#mod"]'); await pg.click('[data-t=members]'); await expectText('Nickname: Tiger'); await pg.screenshot({ path: SP + '/shots/r1-members.png', fullPage: true }); await pg.click('[data-a=asknick]'); await pg.click('[data-a=clearmembernick]'); await expectText('Nickname cleared'); const n = await pg.evaluate(() => document.body.innerText.includes('Nickname: Tiger')); if (n) throw new Error('still shown'); });
  await step('mod members add/remove', async () => { await pg.click('[data-t=members]'); await pg.fill('#nm-name', 'Chris Taylor'); await pg.fill('#nm-email', 'chris@example.com'); await pg.click('form[data-f=addmember] button'); await expectText('Chris Taylor added'); await pg.fill('#msearch', 'jo'); await pg.click('[data-a=askrmmember]'); await pg.click('[data-a=rmmember]'); await expectText('Jo Sutherland removed'); await pg.fill('#msearch', ''); });
  await step('mod csv preview/apply', async () => { await pg.fill('#csv', 'Name,Email\n"Taylor, Chris",chris@example.com\nAlex Morgan,alex@example.com\nNew Bowler,newb@example.com'); await pg.click('[data-a=previewcsv]'); await expectText('nothing changed yet'); await pg.click('[data-a=applycsv]'); await expectText('Member list updated.'); });
  await step('mod downloads members and listings CSV', async () => { const fs = require('fs'); for (const k of ['members', 'listings', 'questions']) { const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-a=export][data-t=' + k + ']')]); if (!dl.suggestedFilename().startsWith('tram-depot-' + k + '-')) throw new Error('name ' + dl.suggestedFilename()); const body = fs.readFileSync(await dl.path(), 'utf8'); if (body.charCodeAt(0) !== 0xfeff) throw new Error('no BOM'); const lines = body.trim().split('\r\n'); if (lines.length < 2) throw new Error(k + ' empty'); if (k === 'members' && !body.includes('"Taylor, Chris"')) throw new Error('quoting'); } });
  await pg.screenshot({ path: SP + '/shots/06-members.png', fullPage: true });
  await step('mod hide question', async () => { const id = await pg.evaluate(() => window.__mock.listings().find((x) => x.title.startsWith('Henselite')).id); await pg.goto(URL + '#listing-' + id); await pg.click('[data-a=hideq] >> nth=0'); await expectText('Question hidden'); });
  await step('moderator warned when database is behind', async () => { await pg.goto(URL + '#profile'); await pg.click('main [data-a=asksignout]'); await pg.click('[data-a=signout]'); await pg.evaluate(() => { window.__mockDbVersion = '1.0'; }); await pg.fill('#em', 'mod@example.com'); await pg.click('form[data-f=email] button'); await pg.fill('#code', '123456'); await pg.click('form[data-f=code] button'); await expectText('Database update needed'); await pg.screenshot({ path: SP + '/shots/r1-dbwarn.png' }); await pg.evaluate(() => { window.__mockDbVersion = undefined; }); });
  await step('removed member blocked', async () => { await pg.goto(URL + '#profile'); await pg.click('main [data-a=asksignout]'); await pg.click('[data-a=signout]'); await pg.fill('#em', 'jo@example.com'); await pg.click('form[data-f=email] button'); await expectText("isn't on the member list"); });
  await step('no horizontal scroll', async () => { const w = await pg.evaluate(() => document.documentElement.scrollWidth); if (w > 400) throw new Error('width ' + w); });
  // desktop look
  const p2 = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p2.on('pageerror', (e) => errors.push('pageerror(desktop): ' + e.message));
  await p2.goto(URL); await p2.fill('#em', 'alex@example.com'); await p2.click('form[data-f=email] button'); await p2.fill('#code', '123456'); await p2.click('form[data-f=code] button');
  await p2.waitForSelector('.hgrid'); await p2.screenshot({ path: SP + '/shots/07-desktop.png' });
  await step('desktop header sign-out asks first', async () => { await p2.click('.iconbtn[data-a=asksignout]'); await p2.waitForFunction(() => document.body.innerText.includes('Sign out of the Depot?'), null, { timeout: 4000 }); await p2.click('[data-a=signout]'); await p2.waitForSelector('#em'); });
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await b.close();
})();
