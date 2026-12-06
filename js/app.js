/* Sermon Notes Hub – static single-page app (HTML + Tailwind + vanilla JS)
 * All data lives in localStorage. Login is for demo/testing only – a real
 * deployment needs a server-side account system.
 */
(() => {
  'use strict';

  /* ---------------------------------------------------------------- storage */
  const KEY = 'sn_db_v1', SKEY = 'sn_session_v1', MKEY = 'sn_member_v1';
  const PASS_MARK = 70;
  const VERSIONS = ['NIV', 'ESV', 'KJV', 'NKJV', 'NLT', 'CSB', 'NASB'];
  let db, memo = {};

  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return memo[k] ?? null; } },
    set(k, v) { memo[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable: keep in memory */ } },
    del(k) { delete memo[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  function load() {
    db = ls.get(KEY);
    if (!db || !Array.isArray(db.users)) { db = window.SN_SEED(); save(); }
    db.settings = db.settings || { bibleVersion: 'NIV' };
  }
  const save = () => ls.set(KEY, db);
  const member = () => ls.get(MKEY) || { name: '', attemptIds: [], notes: {}, studied: {} };
  const saveMember = m => ls.set(MKEY, m);

  /* ---------------------------------------------------------------- helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = () => $('#app');
  const uid = (p = '') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const fmtDate = d => { if (!d) return ''; const [y, m, day] = d.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, day).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const nowStamp = () => { const d = new Date(); return `${today()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`; };
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pastorOf = s => db.users.find(u => u.id === s.pastorId) || { name: 'Unknown pastor', church: '' };
  const sermonById = id => db.sermons.find(s => s.id === id);
  const currentUser = () => { const s = ls.get(SKEY); return s && db.users.find(u => u.id === s.userId) || null; };
  const isAdmin = u => u && u.role === 'admin';
  const canEdit = (u, s) => u && (isAdmin(u) || s.pastorId === u.id);
  const shareUrl = hash => location.href.split('#')[0] + '#' + hash;

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 2600);
  }
  function confirmBox(message, okLabel = 'Confirm') {
    return new Promise(res => {
      const m = $('#modal');
      m.innerHTML = `<div class="card p-6 max-w-md w-full fade-in" role="dialog" aria-modal="true">
        <p class="text-lg mb-5">${esc(message)}</p>
        <div class="flex justify-end gap-2"><button class="btn-ghost" data-r="0">Cancel</button><button class="btn-accent" data-r="1">${esc(okLabel)}</button></div></div>`;
      m.classList.remove('hidden'); m.classList.add('flex');
      m.onclick = e => { const b = e.target.closest('[data-r]'); if (!b && e.target !== m) return; m.classList.add('hidden'); m.classList.remove('flex'); res(b ? b.dataset.r === '1' : false); };
      $('[data-r="1"]', m).focus();
    });
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Link copied'); }
    catch (e) { window.prompt ? window.prompt('Copy this link:', text) : toast(text); }
  }
  // Deterministic random (so a sermon's quiz is stable for everyone)
  function rng(seedStr) { let h = 2166136261; for (const c of seedStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
  function shuffle(arr, r) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------------------------------------------------------- Bible links */
  const bv = () => db.settings.bibleVersion || 'NIV';
  function parseRef(ref) {
    const m = String(ref).trim().match(/^(.+?)\s+(\d+)(?::(\d+))?/);
    return m ? { book: m[1], chap: m[2], verse: m[3] } : null;
  }
  function hubBook(book) {
    const b = book.toLowerCase().trim();
    if (b === 'psalm' || b === 'psalms') return 'psalms';
    if (b.startsWith('song')) return 'songs';
    return b.replace(/\s+/g, '_');
  }
  const links = {
    read: ref => `https://www.biblegateway.com/passage/?search=${enc(ref)}&version=${bv()}`,
    commentary: ref => { const p = parseRef(ref); if (!p) return links.read(ref); return p.verse ? `https://biblehub.com/commentaries/${hubBook(p.book)}/${p.chap}-${p.verse}.htm` : `https://biblehub.com/${hubBook(p.book)}/${p.chap}.htm`; },
    original: ref => `https://www.blueletterbible.org/search/preSearch.cfm?Criteria=${enc(ref)}&t=KJV`,
    topicVerses: t => `https://www.biblegateway.com/quicksearch/?quicksearch=${enc(t)}&version=${bv()}`,
    topicArticles: t => `https://www.google.com/search?q=${enc('site:gotquestions.org ' + t)}`,
    topicVideo: t => `https://www.youtube.com/@bibleproject/search?query=${enc(t)}`
  };
  const vlink = ref => `<a class="verse" href="${links.read(ref)}" target="_blank" rel="noopener">${esc(ref)}</a>`;
  const allVerses = s => [...new Set([s.mainText, ...s.points.map(p => p.verse), ...(s.extraVerses || [])].filter(Boolean))];

  /* ------------------------------------------------------ notes generation */
  function notes(s) {
    const topic = s.topic || s.title;
    return {
      overview: s.summary || `This message explores ${topic.toLowerCase()} from ${s.mainText}, in ${s.points.length} key points, with Scripture to read and questions to help you put it into practice.`,
      reflect: p => p.verse ? `Read ${p.verse}. How does this passage change the way you think and live this week?` : `Where do you see this point at work in your own life?`,
      discussion: [
        `What stood out to you most about ${topic.toLowerCase()} in this message?`,
        `Read ${s.mainText} together. What does this passage reveal about God’s character?`,
        ...s.points.slice(0, 2).map(p => `How could you live out “${p.title.replace(/[.!]$/, '')}” this week?`),
        `Who is one person you could encourage with what you learned?`
      ],
      application: s.application || `Choose one key point from this message and put it into practice this week. Write down one specific action in your notes below.`,
      prayer: s.prayer || `Lord, thank You for speaking through ${s.mainText}. Help me to understand and live out what I have learned about ${topic.toLowerCase()}. Shape my heart, my words and my actions this week. In Jesus’ name, amen.`
    };
  }
  // Fill-in-the-blank: hide the longest word of a key point (tap to reveal)
  function blanked(title) {
    const words = title.split(' ');
    let idx = 0; words.forEach((w, i) => { if (w.replace(/\W/g, '').length > words[idx].replace(/\W/g, '').length) idx = i; });
    return words.map((w, i) => i === idx ? `<span class="blank hidden-word" title="Tap to reveal" role="button" tabindex="0">${esc(w)}</span>` : esc(w)).join(' ');
  }

  /* ------------------------------------------------------- quiz generation */
  const VERSE_POOL = ['Genesis 1:1', 'Psalm 23:1', 'Proverbs 3:5-6', 'Isaiah 40:31', 'Jeremiah 29:11', 'Micah 6:8', 'John 14:6', 'Romans 8:28', 'Galatians 5:22-23', 'Philippians 4:13', 'Hebrews 12:1-2', '1 John 4:19', 'Joshua 1:9', 'Lamentations 3:22-23'];
  const TOPIC_POOL = ['Stewardship and giving', 'The end times', 'Spiritual gifts', 'Church history', 'Fasting', 'Marriage and family', 'Creation', 'Worship'];
  const FALSE_POINTS = ['God’s love depends on our performance', 'Prayer is only for emergencies', 'Faith never requires action', 'Wealth is proof of God’s favor', 'Attending church alone makes us righteous', 'Doubt disqualifies us from God’s family'];

  function buildQuiz(s) {
    const r = rng(s.id + (s.updatedAt || s.createdAt || ''));
    const qs = [];
    const mine = allVerses(s).map(v => v.toLowerCase());
    const pick = (pool, n, exclude) => shuffle(pool.filter(x => !exclude.includes(String(x).toLowerCase())), r).slice(0, n);
    const add = (q, correct, distractors, explain) => {
      const opts = shuffle([correct, ...distractors.slice(0, 3)], r);
      qs.push({ q, options: opts, answer: opts.indexOf(correct), explain });
    };
    const topic = s.topic || s.title;
    const otherTopics = db.sermons.filter(x => x.id !== s.id && x.topic).map(x => x.topic);
    add('What was the main topic of this sermon?', topic, pick([...new Set([...otherTopics, ...TOPIC_POOL])], 3, [topic.toLowerCase()]), `The sermon “${s.title}” focused on ${topic}.`);
    if (s.mainText) add('Which passage was the main Bible text?', s.mainText, pick(VERSE_POOL, 3, mine), `The main text was ${s.mainText}.`);
    s.points.slice(0, 6).forEach(p => {
      if (!p.verse) return;
      const others = allVerses(s).filter(v => v !== p.verse && v !== s.mainText);
      const d = [...shuffle(others, r).slice(0, 1), ...pick(VERSE_POOL, 3, mine)].slice(0, 3);
      add(`Which Scripture supported the point “${p.title}”?`, p.verse, d, `“${p.title}” was supported by ${p.verse}.`);
    });
    if (s.points.length) {
      const kp = s.points[Math.floor(r() * s.points.length)].title;
      add('Which of these was one of the sermon’s key points?', kp, pick(FALSE_POINTS, 3, []), `“${kp}” was one of the key points.`);
    }
    (s.quiz || []).forEach(c => {
      if (!c.q || !c.options || c.options.filter(Boolean).length < 2) return;
      const correct = c.options[c.answer];
      add(c.q, correct, c.options.filter((o, i) => o && i !== c.answer), `The correct answer is “${correct}”.`);
    });
    return qs;
  }

  /* ------------------------------------------------------------------ PDF */
  function pdfLib() {
    if (!window.jspdf) { toast('PDF library did not load – check your internet connection.'); return null; }
    return window.jspdf.jsPDF;
  }
  const clean = t => String(t ?? '').replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ–—‘’“”…•]/g, '');

  function notesPdf(s, includeMine) {
    const JsPDF = pdfLib(); if (!JsPDF) return;
    const d = new JsPDF({ unit: 'pt', format: 'letter' });
    const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), M = 56;
    const n = notes(s), p = pastorOf(s);
    let y = M;
    const need = h => { if (y + h > H - M) { d.addPage(); y = M; } };
    const text = (t, o = {}) => {
      const { size = 11, style = 'normal', color = [29, 35, 33], gap = 6, indent = 0, font = 'helvetica' } = o;
      d.setFont(font, style); d.setFontSize(size); d.setTextColor(...color);
      d.splitTextToSize(clean(t), W - 2 * M - indent).forEach(line => { need(size * 1.4); d.text(line, M + indent, y + size); y += size * 1.4; });
      y += gap;
    };
    const heading = t => { need(40); y += 8; d.setDrawColor(47, 93, 80); d.setLineWidth(1.2); d.line(M, y, M + 36, y); y += 8; text(t, { size: 15, style: 'bold', color: [47, 93, 80], gap: 4, font: 'times' }); };
    const link = (label, url, indent = 0) => { need(15); d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(47, 93, 80); d.textWithLink(clean(label), M + indent, y + 10, { url }); y += 15; };

    // Header band
    d.setFillColor(47, 93, 80); d.rect(0, 0, W, 8, 'F');
    text('SERMON NOTES', { size: 9, style: 'bold', color: [184, 90, 50], gap: 2 });
    text(s.title, { size: 24, style: 'bold', font: 'times', gap: 2 });
    text(`${p.name}${p.church ? ' · ' + p.church : ''} · ${fmtDate(s.date)}${s.series ? ' · Series: ' + s.series : ''}`, { size: 10, color: [100, 100, 100], gap: 2 });
    text(`Main text: ${s.mainText}   ·   Topic: ${s.topic}`, { size: 10, style: 'bold', gap: 10 });

    heading('Overview'); text(n.overview);
    heading('Key points');
    s.points.forEach((pt, i) => {
      need(60);
      text(`${i + 1}. ${pt.title}`, { size: 12.5, style: 'bold', gap: 2 });
      if (pt.verse) link(`${pt.verse} – read on Bible Gateway (${bv()})`, links.read(pt.verse), 14);
      if (pt.explanation) text(pt.explanation, { indent: 14, gap: 3 });
      text('Reflect: ' + n.reflect(pt), { indent: 14, style: 'italic', size: 10.5, color: [90, 90, 90], gap: 8 });
    });
    if (s.background) { heading('Background & deeper explanation'); text(s.background); }
    heading('Scripture references');
    allVerses(s).forEach(v => { link(`${v} – read`, links.read(v)); link(`commentary`, links.commentary(v), 14); });
    heading('Go deeper on “' + s.topic + '”');
    link(`Verses about ${s.topic} (Bible Gateway)`, links.topicVerses(s.topic));
    link(`Articles about ${s.topic} (GotQuestions)`, links.topicArticles(s.topic));
    (s.links || []).forEach(l => link(l.label || l.url, l.url));
    heading('Discussion questions'); n.discussion.forEach((q, i) => text(`${i + 1}. ${q}`, { gap: 3 }));
    heading('Apply it this week'); text(n.application);
    heading('Prayer'); text(n.prayer, { style: 'italic' });
    const mine = member().notes[s.id];
    heading('My notes');
    if (includeMine && mine) text(mine);
    else { for (let i = 0; i < 6; i++) { need(24); y += 22; d.setDrawColor(200); d.setLineWidth(.5); d.line(M, y, W - M, y); } y += 10; }
    text(`Take the quiz online: ${shareUrl('quiz-' + s.id)}`, { size: 9, color: [120, 120, 120] });

    const pages = d.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { d.setPage(i); d.setFontSize(8.5); d.setTextColor(150); d.setFont('helvetica', 'normal'); d.text(clean(`${s.title} · page ${i} of ${pages}`), W / 2, H - 28, { align: 'center' }); }
    d.save(`sermon-notes-${slug(s.title)}.pdf`);
  }

  function certificatePdf(a) {
    const JsPDF = pdfLib(); if (!JsPDF) return;
    const s = sermonById(a.sermonId) || { title: 'Sermon study', mainText: '' }, p = s.pastorId ? pastorOf(s) : { name: '', church: '' };
    const d = new JsPDF({ unit: 'pt', format: 'letter', orientation: 'landscape' });
    const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight();
    d.setFillColor(247, 245, 240); d.rect(0, 0, W, H, 'F');
    d.setDrawColor(47, 93, 80); d.setLineWidth(6); d.rect(24, 24, W - 48, H - 48);
    d.setDrawColor(184, 90, 50); d.setLineWidth(1); d.rect(38, 38, W - 76, H - 76);
    // cross emblem
    d.setDrawColor(47, 93, 80); d.setLineWidth(4); d.line(W / 2, 70, W / 2, 112); d.line(W / 2 - 14, 83, W / 2 + 14, 83);
    const c = (t, y, size, style = 'normal', font = 'helvetica', color = [29, 35, 33]) => { d.setFont(font, style); d.setFontSize(size); d.setTextColor(...color); d.text(clean(t), W / 2, y, { align: 'center', maxWidth: W - 160 }); };
    c('CERTIFICATE OF COMPLETION', 150, 13, 'bold', 'helvetica', [184, 90, 50]);
    c('This certifies that', 190, 14, 'italic', 'times', [90, 90, 90]);
    c(a.name, 245, 42, 'bolditalic', 'times', [47, 93, 80]);
    d.setDrawColor(184, 90, 50); d.setLineWidth(.8); d.line(W / 2 - 180, 260, W / 2 + 180, 260);
    c('has studied the sermon notes and successfully completed the quiz for', 292, 13, 'normal');
    c(`“${s.title}”`, 328, 24, 'bold', 'times');
    c(`${s.mainText ? s.mainText + '  ·  ' : ''}Score: ${a.pct}% (${a.score} of ${a.total})`, 358, 12, 'normal', 'helvetica', [90, 90, 90]);
    c(`Awarded ${fmtDate(a.date)}`, 400, 12);
    if (p.name) c(`${p.name}${p.church ? ', ' + p.church : ''}`, 420, 12, 'bold');
    c(`Certificate ID: ${a.id.toUpperCase()}  ·  Verify at ${shareUrl('verify')}`, H - 58, 8.5, 'normal', 'helvetica', [140, 140, 140]);
    d.save(`certificate-${slug(a.name)}-${slug(s.title)}.pdf`);
  }

  /* ----------------------------------------------------------------- nav */
  function renderNav() {
    const u = currentUser(), h = location.hash.slice(1) || 'home';
    const item = (href, label, active) => `<a href="#${href}" class="no-underline rounded-md px-3 py-2 ${active ? 'bg-white/20' : 'hover:bg-white/10'}">${label}</a>`;
    $('#nav').innerHTML = [
      item('sermons', 'Sermons', /^(sermons|sermon-|quiz-)/.test(h)),
      item('progress', 'My progress', /^(progress|cert-)/.test(h)),
      u ? item('admin', isAdmin(u) ? 'Admin dashboard' : 'Pastor dashboard', /^(admin|new|edit-)/.test(h)) : item('login', 'Pastor login', h === 'login' || h === 'signup'),
      u ? `<button id="logout" class="rounded-md px-3 py-2 hover:bg-white/10 cursor-pointer">Log out</button>` : ''
    ].join('');
    const lo = $('#logout'); if (lo) lo.onclick = () => { ls.del(SKEY); toast('Logged out'); location.hash = 'home'; renderNav(); };
  }

  /* --------------------------------------------------------------- views */
  const sermonCard = s => {
    const m = member(), best = db.attempts.filter(a => a.sermonId === s.id && m.attemptIds.includes(a.id)).reduce((b, a) => Math.max(b, a.pct), -1);
    return `<article class="card p-5 flex flex-col fade-in">
      <div class="flex flex-wrap gap-1.5 mb-3"><span class="chip bg-brand-soft text-brand">${esc(s.topic)}</span>${s.series ? `<span class="chip bg-stone-100 text-stone-600">${esc(s.series)}</span>` : ''}${m.studied[s.id] ? '<span class="chip bg-clay-soft text-clay">Studied</span>' : ''}${best >= PASS_MARK ? `<span class="chip bg-brand text-white">Certified ${best}%</span>` : ''}</div>
      <h3 class="text-2xl font-bold leading-tight mb-1"><a href="#sermon-${s.id}" class="no-underline hover:text-brand">${esc(s.title)}</a></h3>
      <p class="text-sm text-stone-500 mb-3">${esc(pastorOf(s).name)} · ${fmtDate(s.date)}</p>
      <p class="text-stone-700 text-[15px] mb-4 line-clamp-3">${esc(notes(s).overview)}</p>
      <p class="text-sm mb-4">Main text: ${vlink(s.mainText)} · ${s.points.length} key points</p>
      <div class="mt-auto flex flex-wrap gap-2"><a href="#sermon-${s.id}" class="btn-primary btn-sm no-underline">Read notes</a><a href="#quiz-${s.id}" class="btn-ghost btn-sm no-underline">Take quiz</a></div>
    </article>`;
  };
  const published = () => db.sermons.filter(s => s.published).sort((a, b) => b.date.localeCompare(a.date));

  function viewHome() {
    const list = published(), latest = list[0];
    const certs = db.attempts.filter(a => a.passed).length;
    app().innerHTML = `
    <section class="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-8 items-center mb-12 fade-in">
      <div>
        <h1 class="text-5xl sm:text-6xl font-bold leading-[1.02] mb-4 text-balance">Take Sabbath’s message into the whole week.</h1>
        <p>"Your word is a lamp to my feet, and a light for my path." — Psalm 119:105</p>

<p>        <br/>
<ul>
<li>Your pastor posts sermon notes here to help you understand each message better.</li>
<li>Read the sermon notes.</li>
<li>Learn more about the topic.</li>
<li>Take a short quiz to see what you learned.</li>
</ul>
<hr/>
Score 70% or higher on the quiz to earn a certificate.
<br/>
"Give diligence to present yourself approved by God, a workman who doesn't need to be ashamed, properly handling the Word of Truth." — 2 Timothy 2:15.</p>
        <div class="flex flex-wrap gap-3"><a href="#sermons" class="btn-primary no-underline">Browse sermon notes</a>${latest ? `<a href="#quiz-${latest.id}" class="btn-ghost no-underline">Quiz on the latest sermon</a>` : ''}</div>
        <dl class="flex flex-wrap gap-8 mt-8 text-sm"><div><dt class="text-stone-500">Sermons</dt><dd class="font-display text-3xl font-bold">${list.length}</dd></div><div><dt class="text-stone-500">Quizzes taken</dt><dd class="font-display text-3xl font-bold">${db.attempts.length}</dd></div><div><dt class="text-stone-500">Certificates earned</dt><dd class="font-display text-3xl font-bold">${certs}</dd></div></dl>
      </div>
      ${latest ? `<div class="relative"><div class="absolute -inset-3 rotate-2 rounded-3xl bg-clay/15"></div><div class="relative card p-7 border-brand/20">
        <p class="text-sm font-semibold text-clay mb-2">Latest message · ${fmtDate(latest.date)}</p>
        <h2 class="text-3xl font-bold mb-2">${esc(latest.title)}</h2><p class="text-stone-600 mb-4">${esc(pastorOf(latest).name)} · ${vlink(latest.mainText)}</p>
        <ol class="space-y-2.5 mb-5">${latest.points.map((p, i) => `<li class="flex gap-3"><span class="flex-none w-7 h-7 rounded-full bg-brand text-white grid place-items-center text-sm font-bold">${i + 1}</span><span><span class="font-semibold">${esc(p.title)}</span>${p.verse ? ` <span class="text-sm">· ${vlink(p.verse)}</span>` : ''}</span></li>`).join('')}</ol>
        <a href="#sermon-${latest.id}" class="btn-primary w-full no-underline">Open the notes</a></div></div>` : ''}
    </section>
    <section class="grid md:grid-cols-3 gap-4 mb-12">
      ${[['Read & reflect', 'Structured notes with each key point, its Scripture, reflection questions and space for your own notes.'], ['Go deeper', 'Every verse links to the full text, commentary and original-language tools, plus topic articles and background.'], ['Check & celebrate', `A short quiz checks understanding. Score ${PASS_MARK}%+ and download a certificate as a PDF.`]].map(([t, d]) => `<div class="card p-5"><h3 class="text-xl font-bold mb-1">${t}</h3><p class="text-stone-600 text-[15px]">${d}</p></div>`).join('')}
    </section>
    <section><div class="flex items-end justify-between mb-4"><h2 class="text-3xl font-bold">Recent sermons</h2><a href="#sermons" class="text-brand font-semibold">See all</a></div>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">${list.slice(0, 3).map(sermonCard).join('') || '<p>No sermons yet.</p>'}</div></section>`;
  }

  function viewSermons() {
    const list = published();
    const series = [...new Set(list.map(s => s.series).filter(Boolean))];
    const pastors = [...new Set(list.map(s => s.pastorId))].map(id => db.users.find(u => u.id === id)).filter(Boolean);
    app().innerHTML = `<h1 class="text-4xl font-bold mb-1">Sermon notes</h1><p class="text-stone-600 mb-6">Pick a message to read the notes and take the quiz.</p>
      <div class="card p-4 mb-6 grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <label><span class="sr-only">Search</span><input id="q" class="field" type="search" placeholder="Search title, topic, verse…"></label>
        <label><span class="sr-only">Series</span><select id="fs" class="field"><option value="">All series</option>${series.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
        <label><span class="sr-only">Pastor</span><select id="fp" class="field"><option value="">All pastors</option>${pastors.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
      </div><div id="list" class="grid md:grid-cols-2 lg:grid-cols-3 gap-5"></div>`;
    const draw = () => {
      const q = $('#q').value.toLowerCase().trim(), fs = $('#fs').value, fp = $('#fp').value;
      const res = list.filter(s => (!fs || s.series === fs) && (!fp || s.pastorId === fp) && (!q || [s.title, s.topic, s.series, s.mainText, ...s.points.map(p => p.title + ' ' + p.verse)].join(' ').toLowerCase().includes(q)));
      $('#list').innerHTML = res.map(sermonCard).join('') || '<p class="text-stone-500">No sermons match your search.</p>';
    };
    ['input', 'change'].forEach(ev => app().addEventListener(ev, e => { if (e.target.matches('#q,#fs,#fp')) draw(); }));
    draw();
  }

  function viewSermon(id) {
    const s = sermonById(id), u = currentUser();
    if (!s || (!s.published && !canEdit(u, s))) return notFound('That sermon could not be found.');
    const n = notes(s), p = pastorOf(s), m = member();
    app().innerHTML = `
    ${!s.published ? '<p class="mb-4 rounded-lg bg-clay-soft text-clay px-4 py-3 font-semibold">Draft preview – members cannot see this sermon until it is published.</p>' : ''}
    <div class="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-8 fade-in">
      <article class="card p-6 sm:p-10">
        <p class="text-sm font-semibold text-clay mb-2">${esc(s.series ? 'Series: ' + s.series + ' · ' : '')}${fmtDate(s.date)}</p>
        <h1 class="text-4xl sm:text-5xl font-bold leading-tight mb-2 text-balance">${esc(s.title)}</h1>
        <p class="text-stone-600 mb-6">${esc(p.name)}${p.church ? ' · ' + esc(p.church) : ''}</p>
        <div class="rounded-xl bg-brand-soft p-4 mb-8 flex flex-wrap gap-x-8 gap-y-2"><p><span class="text-sm text-stone-600 block">Main text</span>${vlink(s.mainText)}</p><p><span class="text-sm text-stone-600 block">Topic</span><span class="font-semibold">${esc(s.topic)}</span></p><p><span class="text-sm text-stone-600 block">Key points</span><span class="font-semibold">${s.points.length}</span></p></div>

        <h2 class="text-2xl font-bold mb-2">Overview</h2><p class="text-[17px] leading-relaxed mb-8">${esc(n.overview)}</p>

        <h2 class="text-2xl font-bold mb-1">Key points</h2><p class="text-sm text-stone-500 mb-4">Tap a dashed blank to reveal the missing word.</p>
        <ol class="space-y-6 mb-8">${s.points.map((pt, i) => `<li class="flex gap-4">
          <span class="flex-none w-9 h-9 rounded-full bg-brand text-white grid place-items-center font-bold">${i + 1}</span>
          <div class="min-w-0"><h3 class="text-xl font-bold leading-snug">${blanked(pt.title)}</h3>
          ${pt.verse ? `<p class="text-sm mt-1 flex flex-wrap gap-x-3">${vlink(pt.verse)}<a class="text-stone-500 hover:text-brand" href="${links.commentary(pt.verse)}" target="_blank" rel="noopener">Commentary</a><a class="text-stone-500 hover:text-brand" href="${links.original(pt.verse)}" target="_blank" rel="noopener">Original language</a></p>` : ''}
          ${pt.explanation ? `<p class="mt-2 leading-relaxed">${esc(pt.explanation)}</p>` : ''}
          <p class="mt-2 text-[15px] italic text-stone-600 border-l-4 border-clay/40 pl-3">Reflect: ${esc(n.reflect(pt))}</p></div></li>`).join('')}</ol>

        ${s.background ? `<details class="mb-8 rounded-xl border border-stone-200 p-4" open><summary class="cursor-pointer text-2xl font-bold font-display">Background & deeper explanation</summary><p class="mt-3 leading-relaxed">${esc(s.background)}</p></details>` : ''}

        <h2 class="text-2xl font-bold mb-3">Discussion questions</h2>
        <ol class="list-decimal pl-6 space-y-1.5 mb-8">${n.discussion.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
        <h2 class="text-2xl font-bold mb-2">Apply it this week</h2><p class="mb-8 leading-relaxed">${esc(n.application)}</p>
        <h2 class="text-2xl font-bold mb-2">Prayer</h2><p class="mb-8 italic leading-relaxed">${esc(n.prayer)}</p>

        <div class="no-print"><label for="mynotes" class="text-2xl font-bold font-display block mb-2">My notes</label>
        <textarea id="mynotes" rows="6" class="field" placeholder="Write your own notes, questions and next steps. Saved on this device.">${esc(m.notes[s.id] || '')}</textarea>
        <p id="saved" class="text-sm text-stone-500 mt-1 h-5"></p></div>
      </article>

      <aside class="space-y-5 lg:sticky lg:top-4 self-start no-print">
        <div class="card p-5 space-y-2.5">
          <a href="#quiz-${s.id}" class="btn-accent w-full no-underline">Take the quiz</a>
          <button id="pdf" class="btn-primary w-full">Download notes PDF</button>
          <label class="flex items-center gap-2 text-sm"><input id="incl" type="checkbox" class="w-4 h-4 accent-brand" checked> Include my notes in the PDF</label>
          <div class="grid grid-cols-2 gap-2"><button id="print" class="btn-ghost btn-sm">Print</button><button id="share" class="btn-ghost btn-sm">Copy link</button></div>
          <label class="flex items-center gap-2 text-sm pt-1"><input id="studied" type="checkbox" class="w-4 h-4 accent-brand" ${m.studied[s.id] ? 'checked' : ''}> I’ve studied this sermon</label>
        </div>
        <div class="card p-5">
          <div class="flex items-center justify-between mb-3"><h2 class="text-xl font-bold">Scripture</h2>
            <label class="text-sm"><span class="sr-only">Bible version</span><select id="ver" class="rounded-md border border-stone-300 px-2 py-1">${VERSIONS.map(v => `<option ${v === bv() ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
          <ul class="space-y-2.5">${allVerses(s).map(v => `<li><p>${vlink(v)}</p><p class="text-xs text-stone-500 flex gap-3"><a href="${links.commentary(v)}" target="_blank" rel="noopener" class="hover:text-brand">Commentary</a><a href="${links.original(v)}" target="_blank" rel="noopener" class="hover:text-brand">Hebrew / Greek</a></p></li>`).join('')}</ul>
        </div>
        <div class="card p-5"><h2 class="text-xl font-bold mb-3">Go deeper on ${esc(s.topic)}</h2>
          <ul class="space-y-2 text-[15px]">
            <li><a class="text-brand font-semibold" href="${links.topicVerses(s.topic)}" target="_blank" rel="noopener">Bible verses about ${esc(s.topic)}</a></li>
            <li><a class="text-brand font-semibold" href="${links.topicArticles(s.topic)}" target="_blank" rel="noopener">Q&A articles (GotQuestions)</a></li>
            <li><a class="text-brand font-semibold" href="${links.topicVideo(s.topic)}" target="_blank" rel="noopener">BibleProject videos</a></li>
            ${(s.links || []).map(l => `<li><a class="text-brand font-semibold" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)}</a></li>`).join('')}
          </ul></div>
        ${canEdit(u, s) ? `<a href="#edit-${s.id}" class="btn-ghost w-full no-underline">Edit this sermon</a>` : ''}
      </aside>
    </div>`;
    $$('.blank').forEach(b => { const rev = () => b.classList.remove('hidden-word'); b.onclick = rev; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rev(); } }; });
    let t; $('#mynotes').oninput = e => { clearTimeout(t); t = setTimeout(() => { const mm = member(); mm.notes[s.id] = e.target.value; saveMember(mm); $('#saved').textContent = 'Saved on this device'; }, 400); };
    $('#pdf').onclick = () => notesPdf(s, $('#incl').checked);
    $('#print').onclick = () => window.print();
    $('#share').onclick = () => copy(shareUrl('sermon-' + s.id));
    $('#studied').onchange = e => { const mm = member(); mm.studied[s.id] = e.target.checked; saveMember(mm); toast(e.target.checked ? 'Marked as studied' : 'Unmarked'); };
    $('#ver').onchange = e => { db.settings.bibleVersion = e.target.value; save(); viewSermon(id); };
  }

  function viewQuiz(id) {
    const s = sermonById(id), u = currentUser();
    if (!s || (!s.published && !canEdit(u, s))) return notFound('That quiz could not be found.');
    const qs = buildQuiz(s), m = member();
    app().innerHTML = `<div class="max-w-3xl mx-auto fade-in">
      <a href="#sermon-${s.id}" class="text-sm text-brand font-semibold">← Back to the notes</a>
      <h1 class="text-4xl font-bold mt-2 mb-1">Quiz: ${esc(s.title)}</h1>
      <p class="text-stone-600 mb-6">${qs.length} questions · score ${PASS_MARK}% or more to earn a certificate. Not sure? <a href="#sermon-${s.id}" class="text-brand font-semibold">Review the notes</a> first.</p>
      <form id="quiz" class="space-y-5" novalidate>
        <div class="card p-5"><label for="name" class="label">Your name (shown on the certificate)</label><input id="name" class="field" required autocomplete="name" value="${esc(m.name)}" placeholder="e.g. Maria Lopez"></div>
        ${qs.map((q, i) => `<fieldset class="card p-5" data-q="${i}"><legend class="sr-only">Question ${i + 1}</legend>
          <p class="font-semibold text-lg mb-3"><span class="text-clay mr-1">${i + 1}.</span> ${esc(q.q)}</p>
          <div class="grid gap-2">${q.options.map((o, j) => `<label class="flex items-center gap-3 rounded-lg border border-stone-200 px-3 py-2.5 cursor-pointer hover:bg-stone-50 has-[:checked]:border-brand has-[:checked]:bg-brand-soft"><input type="radio" name="q${i}" value="${j}" class="w-4 h-4 accent-brand"> <span>${esc(o)}</span></label>`).join('')}</div>
          <p class="fb mt-3 hidden"></p></fieldset>`).join('')}
        <p id="err" class="text-clay font-semibold hidden" role="alert"></p>
        <button class="btn-accent w-full text-lg">Submit answers</button>
      </form><div id="result" class="mt-6"></div></div>`;
    $('#quiz').onsubmit = e => {
      e.preventDefault();
      const name = $('#name').value.trim(), err = $('#err');
      const answers = qs.map((q, i) => { const c = $(`input[name=q${i}]:checked`); return c ? +c.value : null; });
      const missing = answers.filter(a => a === null).length;
      if (!name) { err.textContent = 'Please enter your name.'; err.classList.remove('hidden'); $('#name').focus(); return; }
      if (missing) { err.textContent = `Please answer all questions (${missing} left).`; err.classList.remove('hidden'); $(`[data-q="${answers.indexOf(null)}"]`).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      err.classList.add('hidden');
      let score = 0;
      qs.forEach((q, i) => {
        const ok = answers[i] === q.answer; if (ok) score++;
        const fs = $(`[data-q="${i}"]`), fb = $('.fb', fs);
        fs.classList.add(ok ? 'border-brand' : 'border-clay');
        fb.className = `fb mt-3 rounded-lg px-3 py-2 text-[15px] ${ok ? 'bg-brand-soft text-brand-dark' : 'bg-clay-soft text-clay'}`;
        fb.textContent = (ok ? 'Correct. ' : `Not quite – the answer is “${q.options[q.answer]}”. `) + q.explain;
        $$('input', fs).forEach(x => x.disabled = true);
      });
      const pct = Math.round(score / qs.length * 100), passed = pct >= PASS_MARK;
      const a = { id: uid('c'), sermonId: s.id, name, score, total: qs.length, pct, passed, date: nowStamp() };
      db.attempts.push(a); save();
      const mm = member(); mm.name = name; mm.attemptIds.push(a.id); saveMember(mm);
      $('#quiz button').remove();
      $('#result').innerHTML = `<div class="card p-6 text-center fade-in ${passed ? 'border-brand' : 'border-clay'}">
        <p class="font-display text-6xl font-bold ${passed ? 'text-brand' : 'text-clay'}">${pct}%</p>
        <p class="text-lg mb-4">${score} of ${qs.length} correct · ${passed ? 'Well done – you earned a certificate!' : `You need ${PASS_MARK}% for a certificate. Review the notes and try again.`}</p>
        <div class="flex flex-wrap justify-center gap-3">${passed ? `<a href="#cert-${a.id}" class="btn-primary no-underline">View certificate</a><button id="dl" class="btn-accent">Download certificate PDF</button>` : `<a href="#sermon-${s.id}" class="btn-primary no-underline">Review the notes</a><button id="retry" class="btn-ghost">Try again</button>`}</div></div>`;
      $('#result').scrollIntoView({ behavior: 'smooth' });
      if (passed) $('#dl').onclick = () => certificatePdf(a); else $('#retry').onclick = () => viewQuiz(id);
    };
  }

  function certHtml(a) {
    const s = sermonById(a.sermonId) || { title: 'Sermon study', mainText: '' }, p = s.pastorId ? pastorOf(s) : {};
    return `<div class="relative bg-linen border-[6px] border-brand rounded-sm p-2 shadow-lg"><div class="border border-clay px-6 py-10 sm:px-14 text-center">
      <svg width="36" height="46" viewBox="0 0 36 46" class="mx-auto mb-4" aria-hidden="true"><path d="M18 2v42M6 14h24" stroke="#2f5d50" stroke-width="5" stroke-linecap="round"/></svg>
      <p class="text-sm font-bold tracking-wide text-clay">Certificate of Completion</p>
      <p class="font-display italic text-stone-500 text-lg mt-4">This certifies that</p>
      <p class="font-display italic font-bold text-brand text-4xl sm:text-5xl my-3 break-words">${esc(a.name)}</p>
      <div class="mx-auto w-2/3 border-t border-clay mb-4"></div>
      <p>has studied the sermon notes and successfully completed the quiz for</p>
      <p class="font-display font-bold text-3xl my-3">“${esc(s.title)}”</p>
      <p class="text-stone-500">${s.mainText ? esc(s.mainText) + ' · ' : ''}Score ${a.pct}% (${a.score} of ${a.total})</p>
      <p class="mt-6">Awarded ${fmtDate(a.date)}</p>${p.name ? `<p class="font-semibold">${esc(p.name)}${p.church ? ', ' + esc(p.church) : ''}</p>` : ''}
      <p class="text-xs text-stone-400 mt-6">Certificate ID: ${esc(a.id.toUpperCase())}</p></div></div>`;
  }

  function viewCert(id) {
    const a = db.attempts.find(x => x.id === id);
    if (!a || !a.passed) return notFound('That certificate could not be found.');
    app().innerHTML = `<div class="max-w-3xl mx-auto fade-in">${certHtml(a)}
      <div class="flex flex-wrap justify-center gap-3 mt-6 no-print"><button id="dl" class="btn-accent">Download PDF</button><button id="share" class="btn-ghost">Copy certificate link</button><a href="#progress" class="btn-ghost no-underline">My progress</a></div></div>`;
    $('#dl').onclick = () => certificatePdf(a);
    $('#share').onclick = () => copy(shareUrl('cert-' + a.id));
  }

  function viewVerify() {
    app().innerHTML = `<div class="max-w-xl mx-auto"><h1 class="text-4xl font-bold mb-2">Verify a certificate</h1><p class="text-stone-600 mb-5">Enter the certificate ID printed at the bottom of a certificate.</p>
      <form id="vf" class="flex gap-2"><input id="cid" class="field" placeholder="e.g. A1DEMO01" required><button class="btn-primary">Check</button></form><div id="vr" class="mt-6"></div></div>`;
    $('#vf').onsubmit = e => {
      e.preventDefault();
      const a = db.attempts.find(x => x.id.toLowerCase() === $('#cid').value.trim().toLowerCase() && x.passed);
      $('#vr').innerHTML = a ? `<p class="rounded-lg bg-brand-soft text-brand-dark px-4 py-3 mb-4 font-semibold">Valid certificate for ${esc(a.name)}.</p>${certHtml(a)}` : '<p class="rounded-lg bg-clay-soft text-clay px-4 py-3 font-semibold">No certificate with that ID was found in this browser’s records.</p>';
    };
  }

  function viewProgress() {
    const m = member();
    const mine = db.attempts.filter(a => m.attemptIds.includes(a.id) || (m.name && a.name.toLowerCase() === m.name.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
    const certs = mine.filter(a => a.passed), studied = Object.keys(m.studied).filter(k => m.studied[k] && sermonById(k));
    const todo = published().filter(s => !certs.some(c => c.sermonId === s.id));
    app().innerHTML = `<h1 class="text-4xl font-bold mb-1">My progress</h1><p class="text-stone-600 mb-6">Your quiz results, certificates and notes on this device.</p>
      <form id="nf" class="card p-4 mb-6 flex flex-wrap items-end gap-3"><label class="flex-1 min-w-52"><span class="label">Your name</span><input id="mn" class="field" value="${esc(m.name)}" placeholder="Name you use on quizzes"></label><button class="btn-primary">Save name</button></form>
      <div class="grid sm:grid-cols-3 gap-4 mb-8">${[['Certificates', certs.length], ['Quizzes taken', mine.length], ['Sermons studied', studied.length]].map(([l, v]) => `<div class="card p-5"><p class="text-sm text-stone-500">${l}</p><p class="font-display text-4xl font-bold">${v}</p></div>`).join('')}</div>
      <h2 class="text-2xl font-bold mb-3">Quiz history</h2>
      ${mine.length ? `<div class="card overflow-x-auto mb-8"><table class="w-full text-left text-[15px]"><thead class="bg-stone-50 text-sm text-stone-500"><tr><th class="p-3">Sermon</th><th class="p-3">Date</th><th class="p-3 text-right">Score</th><th class="p-3">Certificate</th></tr></thead><tbody>
        ${mine.map(a => { const s = sermonById(a.sermonId); return `<tr class="border-t border-stone-100"><td class="p-3">${s ? `<a href="#sermon-${s.id}" class="text-brand font-semibold">${esc(s.title)}</a>` : 'Removed sermon'}</td><td class="p-3 whitespace-nowrap">${fmtDate(a.date)}</td><td class="p-3 text-right font-semibold ${a.passed ? 'text-brand' : 'text-clay'}">${a.pct}%</td><td class="p-3">${a.passed ? `<a href="#cert-${a.id}" class="text-brand font-semibold">View</a>` : `<a href="#quiz-${a.sermonId}" class="text-stone-500">Retake</a>`}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="text-stone-500 mb-8">No quizzes yet – pick a sermon and take your first quiz.</p>'}
      <h2 class="text-2xl font-bold mb-3">Still to complete</h2>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">${todo.map(sermonCard).join('') || '<p class="text-stone-500">You have a certificate for every sermon. Wonderful!</p>'}</div>`;
    $('#nf').onsubmit = e => { e.preventDefault(); const mm = member(); mm.name = $('#mn').value.trim(); saveMember(mm); toast('Name saved'); viewProgress(); };
  }

  /* ------------------------------------------------------------ auth views */
  function viewLogin() {
    if (currentUser()) { location.hash = 'admin'; return; }
    app().innerHTML = `<div class="max-w-md mx-auto fade-in"><h1 class="text-4xl font-bold mb-1">Pastor & admin login</h1><p class="text-stone-600 mb-6">Sign in to add sermons and see member progress.</p>
      <form id="lf" class="card p-6 space-y-4"><div><label class="label" for="em">Email</label><input id="em" type="email" class="field" required autocomplete="username"></div>
      <div><label class="label" for="pw">Password</label><input id="pw" type="password" class="field" required autocomplete="current-password"></div>
      <p id="le" class="text-clay font-semibold hidden" role="alert"></p><button class="btn-primary w-full">Log in</button>
      <p class="text-sm text-center">New pastor? <a href="#signup" class="text-brand font-semibold">Create an account</a></p></form>
      <div class="card p-5 mt-5 bg-brand-soft border-brand/20"><h2 class="text-lg font-bold mb-2">Test accounts</h2>
        <div class="space-y-2 text-sm">${[['admin@church.test', 'admin123', 'Admin – sees all sermons & users'], ['pastor@church.test', 'pastor123', 'Pastor James Miller'], ['ruth@church.test', 'pastor123', 'Pastor Ruth Daniels']].map(([e, p, d]) => `<button type="button" class="fill w-full text-left rounded-lg bg-white px-3 py-2 hover:ring-2 hover:ring-brand/30 cursor-pointer" data-e="${e}" data-p="${p}"><span class="font-semibold">${e}</span> / ${p}<span class="block text-stone-500">${d}</span></button>`).join('')}</div></div></div>`;
    $$('.fill').forEach(b => b.onclick = () => { $('#em').value = b.dataset.e; $('#pw').value = b.dataset.p; $('#lf button.btn-primary').focus(); });
    $('#lf').onsubmit = e => {
      e.preventDefault();
      const u = db.users.find(x => x.email.toLowerCase() === $('#em').value.trim().toLowerCase() && x.password === $('#pw').value);
      if (!u) { const le = $('#le'); le.textContent = 'Email or password is incorrect.'; le.classList.remove('hidden'); return; }
      ls.set(SKEY, { userId: u.id }); toast(`Welcome, ${u.name}`); location.hash = 'admin';
    };
  }

  function viewSignup() {
    app().innerHTML = `<div class="max-w-md mx-auto fade-in"><h1 class="text-4xl font-bold mb-1">Pastor sign up</h1><p class="text-stone-600 mb-6">Create an account to upload sermons for your congregation.</p>
      <form id="sf" class="card p-6 space-y-4">
        <div><label class="label" for="nm">Full name</label><input id="nm" class="field" required placeholder="Pastor Jane Smith"></div>
        <div><label class="label" for="ch">Church</label><input id="ch" class="field" placeholder="Grace Community Church"></div>
        <div><label class="label" for="em">Email</label><input id="em" type="email" class="field" required autocomplete="username"></div>
        <div><label class="label" for="pw">Password (6+ characters)</label><input id="pw" type="password" minlength="6" class="field" required autocomplete="new-password"></div>
        <p id="se" class="text-clay font-semibold hidden" role="alert"></p><button class="btn-primary w-full">Create account</button>
        <p class="text-sm text-center">Already registered? <a href="#login" class="text-brand font-semibold">Log in</a></p></form></div>`;
    $('#sf').onsubmit = e => {
      e.preventDefault();
      const name = $('#nm').value.trim(), email = $('#em').value.trim().toLowerCase(), pw = $('#pw').value, se = $('#se');
      const fail = m => { se.textContent = m; se.classList.remove('hidden'); };
      if (!name) return fail('Please enter your name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Please enter a valid email.');
      if (pw.length < 6) return fail('Password must be at least 6 characters.');
      if (db.users.some(u => u.email.toLowerCase() === email)) return fail('An account with that email already exists.');
      const u = { id: uid('u'), name, church: $('#ch').value.trim(), email, password: pw, role: 'pastor', createdAt: today() };
      db.users.push(u); save(); ls.set(SKEY, { userId: u.id }); toast('Account created'); location.hash = 'new';
    };
  }

  /* ------------------------------------------------------------ dashboard */
  function requireUser() { const u = currentUser(); if (!u) { location.hash = 'login'; return null; } return u; }

  function viewAdmin() {
    const u = requireUser(); if (!u) return;
    const mineS = db.sermons.filter(s => isAdmin(u) || s.pastorId === u.id).sort((a, b) => b.date.localeCompare(a.date));
    const ids = mineS.map(s => s.id), att = db.attempts.filter(a => ids.includes(a.sermonId)).sort((a, b) => b.date.localeCompare(a.date));
    const avg = att.length ? Math.round(att.reduce((t, a) => t + a.pct, 0) / att.length) : 0;
    const stat = s => { const a = att.filter(x => x.sermonId === s.id); return { n: a.length, avg: a.length ? Math.round(a.reduce((t, x) => t + x.pct, 0) / a.length) : null, c: a.filter(x => x.passed).length }; };
    app().innerHTML = `<div class="flex flex-wrap items-end gap-3 justify-between mb-6"><div><p class="text-sm font-semibold text-clay">${isAdmin(u) ? 'Administrator' : 'Pastor'} dashboard</p><h1 class="text-4xl font-bold">Welcome, ${esc(u.name)}</h1></div>
      <a href="#new" class="btn-accent no-underline">+ Upload a new sermon</a></div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">${[['Sermons', mineS.length, `${mineS.filter(s => s.published).length} published`], ['Quiz attempts', att.length, 'by members'], ['Average score', att.length ? avg + '%' : '–', `pass mark ${PASS_MARK}%`], ['Certificates', att.filter(a => a.passed).length, 'issued']].map(([l, v, sub]) => `<div class="card p-5"><p class="text-sm text-stone-500">${l}</p><p class="font-display text-4xl font-bold">${v}</p><p class="text-xs text-stone-500">${sub}</p></div>`).join('')}</div>

      <h2 class="text-2xl font-bold mb-3">${isAdmin(u) ? 'All sermons' : 'My sermons'}</h2>
      <div class="card overflow-x-auto mb-8"><table class="w-full text-left text-[15px] min-w-[720px]"><thead class="bg-stone-50 text-sm text-stone-500"><tr><th class="p-3">Sermon</th><th class="p-3">Date</th><th class="p-3">Status</th><th class="p-3 text-right">Quizzes</th><th class="p-3 text-right">Avg</th><th class="p-3">Actions</th></tr></thead><tbody>
      ${mineS.map(s => { const st = stat(s); return `<tr class="border-t border-stone-100 align-top"><td class="p-3"><a href="#sermon-${s.id}" class="font-semibold text-brand">${esc(s.title)}</a><span class="block text-sm text-stone-500">${esc(s.mainText)}${isAdmin(u) ? ' · ' + esc(pastorOf(s).name) : ''}</span></td>
        <td class="p-3 whitespace-nowrap">${fmtDate(s.date)}</td>
        <td class="p-3"><button class="tog chip cursor-pointer ${s.published ? 'bg-brand-soft text-brand' : 'bg-clay-soft text-clay'}" data-id="${s.id}" title="Click to toggle">${s.published ? 'Published' : 'Draft'}</button></td>
        <td class="p-3 text-right">${st.n}</td><td class="p-3 text-right">${st.avg === null ? '–' : st.avg + '%'}</td>
        <td class="p-3"><div class="flex flex-wrap gap-1.5"><a href="#edit-${s.id}" class="btn-ghost btn-sm no-underline">Edit</a><button class="cp btn-ghost btn-sm" data-id="${s.id}">Copy link</button><button class="dup btn-ghost btn-sm" data-id="${s.id}">Duplicate</button><button class="del btn-ghost btn-sm text-clay" data-id="${s.id}">Delete</button></div></td></tr>`; }).join('') || '<tr><td class="p-4 text-stone-500" colspan="6">No sermons yet. Upload your first one.</td></tr>'}
      </tbody></table></div>

      <div class="grid lg:grid-cols-2 gap-6">
        <section><h2 class="text-2xl font-bold mb-3">Recent quiz results</h2><div class="card overflow-x-auto"><table class="w-full text-left text-[15px]"><thead class="bg-stone-50 text-sm text-stone-500"><tr><th class="p-3">Member</th><th class="p-3">Sermon</th><th class="p-3 text-right">Score</th></tr></thead><tbody>
          ${att.slice(0, 12).map(a => `<tr class="border-t border-stone-100"><td class="p-3">${esc(a.name)}<span class="block text-xs text-stone-500">${fmtDate(a.date)}</span></td><td class="p-3">${esc((sermonById(a.sermonId) || {}).title || '')}</td><td class="p-3 text-right font-semibold ${a.passed ? 'text-brand' : 'text-clay'}">${a.pct}%${a.passed ? ` <a href="#cert-${a.id}" class="text-xs font-normal">cert</a>` : ''}</td></tr>`).join('') || '<tr><td class="p-4 text-stone-500" colspan="3">No attempts yet.</td></tr>'}
          </tbody></table></div></section>
        <section><h2 class="text-2xl font-bold mb-3">Share with members</h2><div class="card p-5 space-y-3">
          <p>Members don’t need an account. Share the public sermon list:</p>
          <div class="flex gap-2"><input class="field text-sm" readonly value="${esc(shareUrl('sermons'))}"><button class="btn-primary btn-sm" id="cpl">Copy</button></div>
          <p class="text-sm text-stone-500">Each sermon also has its own link (use “Copy link” in the table), and the quiz link is the sermon link with <code>quiz-</code> in place of <code>sermon-</code>.</p></div>
          ${isAdmin(u) ? `<h2 class="text-2xl font-bold mt-6 mb-3">Users</h2><div class="card overflow-x-auto"><table class="w-full text-left text-[15px]"><tbody>${db.users.map(x => `<tr class="border-t border-stone-100 first:border-0"><td class="p-3">${esc(x.name)}<span class="block text-xs text-stone-500">${esc(x.email)}${x.church ? ' · ' + esc(x.church) : ''}</span></td><td class="p-3"><span class="chip ${x.role === 'admin' ? 'bg-clay-soft text-clay' : 'bg-brand-soft text-brand'}">${x.role}</span></td><td class="p-3 text-right">${x.id !== u.id ? `<button class="du btn-ghost btn-sm" data-id="${x.id}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
          <div class="card p-5 mt-6"><h2 class="text-lg font-bold mb-1">Demo data</h2><p class="text-sm text-stone-600 mb-3">Restore the original test sermons, users and quiz results. Everything else stored by this site in this browser is erased.</p><button id="reset" class="btn-ghost btn-sm text-clay">Reset demo data</button>
          <button id="export" class="btn-ghost btn-sm">Export data (JSON)</button></div>` : ''}
        </section></div>`;
    const sid = b => sermonById(b.dataset.id);
    $$('.tog').forEach(b => b.onclick = () => { const s = sid(b); s.published = !s.published; save(); toast(s.published ? 'Published' : 'Moved to drafts'); viewAdmin(); });
    $$('.cp').forEach(b => b.onclick = () => copy(shareUrl('sermon-' + b.dataset.id)));
    $$('.dup').forEach(b => b.onclick = () => { const s = JSON.parse(JSON.stringify(sid(b))); s.id = uid('s'); s.title += ' (copy)'; s.published = false; s.pastorId = isAdmin(u) ? s.pastorId : u.id; s.createdAt = today(); db.sermons.push(s); save(); toast('Duplicated as draft'); viewAdmin(); });
    $$('.del').forEach(b => b.onclick = async () => { const s = sid(b); if (await confirmBox(`Delete “${s.title}”? Its quiz results will also be removed.`, 'Delete')) { db.sermons = db.sermons.filter(x => x.id !== s.id); db.attempts = db.attempts.filter(a => a.sermonId !== s.id); save(); toast('Sermon deleted'); viewAdmin(); } });
    $$('.du').forEach(b => b.onclick = async () => { const x = db.users.find(y => y.id === b.dataset.id); if (await confirmBox(`Remove ${x.name}? Their sermons stay and are reassigned to you.`, 'Remove')) { db.sermons.forEach(s => { if (s.pastorId === x.id) s.pastorId = u.id; }); db.users = db.users.filter(y => y.id !== x.id); save(); viewAdmin(); } });
    $('#cpl').onclick = () => copy(shareUrl('sermons'));
    const r = $('#reset'); if (r) r.onclick = async () => { if (await confirmBox('Reset all data to the demo set?', 'Reset')) { db = window.SN_SEED(); save(); ls.del(MKEY); if (!db.users.some(x => x.id === u.id)) ls.del(SKEY); toast('Demo data restored'); route(); } };
    const ex = $('#export'); if (ex) ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' })); a.download = 'sermon-notes-data.json'; a.click(); };
  }

  /* ---------------------------------------------------------- sermon form */
  function viewForm(id) {
    const u = requireUser(); if (!u) return;
    const ex = id ? sermonById(id) : null;
    if (id && (!ex || !canEdit(u, ex))) return notFound('You can only edit your own sermons.');
    const s = ex || { title: '', topic: '', series: '', date: today(), mainText: '', summary: '', points: [{ title: '', verse: '', explanation: '' }, { title: '', verse: '', explanation: '' }, { title: '', verse: '', explanation: '' }], extraVerses: [], background: '', application: '', prayer: '', links: [], quiz: [], published: true };
    const pointRow = (p = {}) => `<div class="pt rounded-xl border border-stone-200 p-4 space-y-3 bg-stone-50/60">
      <div class="flex items-center justify-between"><span class="pn font-semibold text-brand"></span><button type="button" class="rm text-sm text-clay font-semibold cursor-pointer">Remove</button></div>
      <div class="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3"><label><span class="label">Key point *</span><input class="field p-title" value="${esc(p.title)}" placeholder="e.g. Faith acts in obedience"></label>
      <label><span class="label">Supporting verse</span><input class="field p-verse" value="${esc(p.verse)}" placeholder="e.g. James 2:17"></label></div>
      <label class="block"><span class="label">Explanation (optional)</span><textarea class="field p-exp" rows="2" placeholder="One or two sentences members will read under this point">${esc(p.explanation)}</textarea></label></div>`;
    const quizRow = (q = { q: '', options: ['', '', '', ''], answer: 0 }) => `<div class="qz rounded-xl border border-stone-200 p-4 space-y-2 bg-stone-50/60">
      <div class="flex justify-between"><span class="font-semibold text-brand">Custom question</span><button type="button" class="rm text-sm text-clay font-semibold cursor-pointer">Remove</button></div>
      <input class="field q-q" value="${esc(q.q)}" placeholder="Question">
      ${[0, 1, 2, 3].map(i => `<label class="flex items-center gap-2"><input type="radio" class="w-4 h-4 accent-brand q-a" ${q.answer === i ? 'checked' : ''} title="Correct answer"><input class="field q-o" value="${esc(q.options[i] || '')}" placeholder="Option ${i + 1}${i === 0 ? ' (select the circle for the correct answer)' : ''}"></label>`).join('')}</div>`;
    app().innerHTML = `<div class="max-w-3xl mx-auto fade-in"><a href="#admin" class="text-sm text-brand font-semibold">← Dashboard</a>
      <h1 class="text-4xl font-bold mt-2 mb-1">${ex ? 'Edit sermon' : 'Upload a new sermon'}</h1>
      <p class="text-stone-600 mb-6">Fill in the topic, Bible text and key points. Notes, Scripture links, discussion questions and a quiz are generated automatically.</p>
      <form id="sf" class="space-y-6" novalidate>
        <section class="card p-6 space-y-4"><h2 class="text-2xl font-bold">The basics</h2>
          <label class="block"><span class="label">Sermon title *</span><input id="f-title" class="field" value="${esc(s.title)}" placeholder="e.g. Faith That Moves Forward"></label>
          <div class="grid sm:grid-cols-2 gap-4"><label><span class="label">Topic *</span><input id="f-topic" class="field" value="${esc(s.topic)}" placeholder="e.g. Faith"></label>
          <label><span class="label">Main Bible text *</span><input id="f-main" class="field" value="${esc(s.mainText)}" placeholder="e.g. Hebrews 11:1-6"></label>
          <label><span class="label">Date preached</span><input id="f-date" type="date" class="field" value="${esc(s.date)}"></label>
          <label><span class="label">Series (optional)</span><input id="f-series" class="field" value="${esc(s.series)}" placeholder="e.g. Foundations" list="series-list"><datalist id="series-list">${[...new Set(db.sermons.map(x => x.series).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></label></div>
          <label class="block"><span class="label">Short summary (optional)</span><textarea id="f-sum" class="field" rows="3" placeholder="2–3 sentences. Left blank, an overview is generated for you.">${esc(s.summary)}</textarea></label>
        </section>
        <section class="card p-6 space-y-4"><div><h2 class="text-2xl font-bold">Key points *</h2><p class="text-sm text-stone-500">At least one. Each point with a verse also becomes a quiz question.</p></div>
          <div id="pts" class="space-y-3">${s.points.map(pointRow).join('')}</div><button type="button" id="addpt" class="btn-ghost btn-sm">+ Add key point</button></section>
        <details class="card p-6" ${ex && (s.background || s.application || (s.quiz || []).length) ? 'open' : ''}><summary class="cursor-pointer text-2xl font-bold font-display">More options <span class="text-base font-sans font-normal text-stone-500">(explanations, links, custom quiz)</span></summary>
          <div class="space-y-4 mt-4">
            <label class="block"><span class="label">Additional Bible verses</span><input id="f-extra" class="field" value="${esc((s.extraVerses || []).join('; '))}" placeholder="Separate with semicolons, e.g. Psalm 23:1; John 14:27"></label>
            <label class="block"><span class="label">Background & deeper explanation</span><textarea id="f-bg" class="field" rows="4" placeholder="Historical context, word studies, common questions about the topic…">${esc(s.background)}</textarea></label>
            <label class="block"><span class="label">Application for the week</span><textarea id="f-app" class="field" rows="2" placeholder="Left blank, a default is used.">${esc(s.application)}</textarea></label>
            <label class="block"><span class="label">Closing prayer</span><textarea id="f-pr" class="field" rows="2" placeholder="Left blank, a prayer is generated.">${esc(s.prayer)}</textarea></label>
            <label class="block"><span class="label">Further reading links</span><textarea id="f-links" class="field" rows="3" placeholder="One per line: Label | https://example.com">${esc((s.links || []).map(l => `${l.label} | ${l.url}`).join('\n'))}</textarea></label>
            <div><p class="label">Custom quiz questions</p><div id="qzs" class="space-y-3">${(s.quiz || []).map(quizRow).join('')}</div><button type="button" id="addq" class="btn-ghost btn-sm mt-3">+ Add question</button></div>
          </div></details>
        <div class="card p-6 flex flex-wrap items-center gap-4"><label class="flex items-center gap-2 font-semibold mr-auto"><input id="f-pub" type="checkbox" class="w-5 h-5 accent-brand" ${s.published ? 'checked' : ''}> Publish to members now</label>
          <p id="fe" class="w-full text-clay font-semibold hidden" role="alert"></p>
          <a href="#admin" class="btn-ghost no-underline">Cancel</a><button class="btn-primary">${ex ? 'Save changes' : 'Generate sermon notes'}</button></div>
      </form></div>`;
    const renum = () => $$('#pts .pt').forEach((r, i) => $('.pn', r).textContent = `Point ${i + 1}`);
    renum();
    $('#addpt').onclick = () => { $('#pts').insertAdjacentHTML('beforeend', pointRow()); renum(); $$('#pts .p-title').pop().focus(); };
    $('#addq').onclick = () => $('#qzs').insertAdjacentHTML('beforeend', quizRow());
    $('#sf').addEventListener('click', e => { if (e.target.matches('.rm')) { e.target.closest('.pt,.qz').remove(); renum(); } });
    $('#qzs').addEventListener('change', e => { if (e.target.matches('.q-a')) $$('.q-a', e.target.closest('.qz')).forEach(r => { if (r !== e.target) r.checked = false; }); });
    $('#sf').onsubmit = e => {
      e.preventDefault();
      const v = sel => $(sel).value.trim(), fe = $('#fe');
      const points = $$('#pts .pt').map(r => ({ title: $('.p-title', r).value.trim(), verse: $('.p-verse', r).value.trim(), explanation: $('.p-exp', r).value.trim() })).filter(p => p.title);
      const errs = [];
      if (!v('#f-title')) errs.push('a title'); if (!v('#f-topic')) errs.push('a topic'); if (!v('#f-main')) errs.push('the main Bible text'); if (!points.length) errs.push('at least one key point');
      if (errs.length) { fe.textContent = 'Please add ' + errs.join(', ') + '.'; fe.classList.remove('hidden'); return; }
      const quiz = $$('#qzs .qz').map(r => { const opts = $$('.q-o', r).map(i => i.value.trim()); const ans = $$('.q-a', r).findIndex(x => x.checked); return { q: $('.q-q', r).value.trim(), options: opts, answer: ans < 0 ? 0 : ans }; }).filter(q => q.q && q.options[q.answer] && q.options.filter(Boolean).length >= 2);
      const data = {
        title: v('#f-title'), topic: v('#f-topic'), mainText: v('#f-main'), date: v('#f-date') || today(), series: v('#f-series'), summary: v('#f-sum'), points,
        extraVerses: v('#f-extra').split(/[;\n]/).map(x => x.trim()).filter(Boolean), background: v('#f-bg'), application: v('#f-app'), prayer: v('#f-pr'),
        links: v('#f-links').split('\n').map(l => { const [a, b] = l.includes('|') ? l.split('|') : ['', l]; const url = (b || '').trim(); return url ? { label: a.trim() || url, url: /^https?:\/\//.test(url) ? url : 'https://' + url } : null; }).filter(Boolean),
        quiz, published: $('#f-pub').checked, updatedAt: nowStamp()
      };
      let target;
      if (ex) { Object.assign(ex, data); target = ex; } else { target = { id: uid('s'), pastorId: u.id, createdAt: today(), ...data }; db.sermons.push(target); }
      save(); toast(ex ? 'Sermon updated' : 'Sermon notes generated'); location.hash = 'sermon-' + target.id;
    };
  }

  function notFound(msg = 'Page not found.') {
    app().innerHTML = `<div class="max-w-lg mx-auto text-center py-16"><h1 class="text-4xl font-bold mb-2">Not found</h1><p class="text-stone-600 mb-6">${esc(msg)}</p><a href="#sermons" class="btn-primary no-underline">Browse sermons</a></div>`;
  }

  /* --------------------------------------------------------------- router */
  function route() {
    load();
    const h = location.hash.replace(/^#\/?/, '') || 'home';
    const dash = h.indexOf('-'), name = dash < 0 ? h : h.slice(0, dash), arg = dash < 0 ? '' : h.slice(dash + 1);
    const views = { home: viewHome, sermons: viewSermons, sermon: () => viewSermon(arg), quiz: () => viewQuiz(arg), cert: () => viewCert(arg), verify: viewVerify, progress: viewProgress, login: viewLogin, signup: viewSignup, admin: viewAdmin, new: () => viewForm(null), edit: () => viewForm(arg) };
    const app0 = app(), fresh = app0.cloneNode(false); app0.replaceWith(fresh); // drop old listeners
    (views[name] || notFound)();
    renderNav();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('storage', e => { if (e.key === KEY) route(); });
  route();
})();
