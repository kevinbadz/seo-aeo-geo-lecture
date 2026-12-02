import { COURSE, BRANDS, slidesFor, QUIZ } from './content.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};
const brandOf = (id) => BRANDS.find((b) => b.id === id) || BRANDS[0];
let SLIDES = slidesFor(brandOf(store.get('brand', '')).id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ───────────────────────── avatar (loaded lazily so the app works without WebGL/CDN) ─────────────────────────
let avatar = null;
const noopAvatar = { speakWord() {}, setTalking() {}, gesture() {}, setMood() {} };
const A = () => avatar || noopAvatar;
/** Show the chosen brand on the lecturer: her look and the lectern nameplate. */
function dressAvatar(brandId) {
  if (!avatar) return;
  const b = brandOf(brandId);
  avatar.setLook?.(b.look);
  avatar.setNameplate?.(b.plate);
}
async function loadLecturer() {
  try {
    const { Avatar } = await import('./avatar.js');
    avatar = new Avatar($('avatar'));
    dressAvatar(state.brand);
  } catch (e) {
    console.warn('3D lecturer unavailable:', e); $('avatar').hidden = true; $('avatarFallback').hidden = false;
  }
}
loadLecturer();

// ───────────────────────── state ─────────────────────────
const state = {
  mode: 'lecture',          // lecture | quiz | result
  slide: 0,
  sentence: 0,
  playing: false,
  learner: store.get('learnerName', ''),
  email: store.get('learnerEmail', ''),
  lectureStartedAt: null,
  maxSlideSeen: 0,
  quizStartedAt: null,
  brand: brandOf(store.get('brand', '')).id,
  // v2: slower default pace (0.85×). Older saved settings get the new default speed once.
  settings: Object.assign({ v: 2, rate: 0.85, voice: '', auto: true, captions: true, readQuiz: true },
    (({ v, rate, ...rest }) => (v === 2 ? { v, rate, ...rest } : rest))(store.get('settings', {}))),
};
const saveSettings = () => store.set('settings', state.settings);

// ───────────────────────── narrator (Web Speech API) ─────────────────────────
const synth = window.speechSynthesis;
let voices = [];
let speakToken = 0;
let wordTimers = [];

function loadVoices() {
  if (!synth) return;
  voices = synth.getVoices().filter((v) => /^en/i.test(v.lang));
  const sel = $('voiceSel');
  sel.innerHTML = '';
  const preferred = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Ava', 'Allison', 'Karen', 'Daniel', 'Google UK English Female'];
  voices.sort((a, b) => {
    const ia = preferred.findIndex((p) => a.name.includes(p)), ib = preferred.findIndex((p) => b.name.includes(p));
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  for (const v of voices) {
    const o = document.createElement('option');
    o.value = v.name; o.textContent = `${v.name} (${v.lang})`;
    sel.appendChild(o);
  }
  if (!state.settings.voice && voices[0]) state.settings.voice = voices[0].name;
  sel.value = state.settings.voice;
}
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

function clearWordTimers() { wordTimers.forEach(clearTimeout); wordTimers = []; }

/** Speak one sentence. Resolves true when finished, false if interrupted. */
function say(text, { caption = true } = {}) {
  return new Promise((resolve) => {
    const token = ++speakToken;
    clearWordTimers();
    const words = text.split(/\s+/).filter(Boolean);
    renderCaption(caption ? words : []);
    if (!synth) { // no speech support: simulate timing so the lecture still flows
      A().setTalking(true);
      const t = setTimeout(() => { A().setTalking(false); resolve(token === speakToken); }, words.length * 330);
      wordTimers.push(t);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.name === state.settings.voice);
    if (v) u.voice = v;
    u.rate = state.settings.rate;
    const msPerChar = 68 / state.settings.rate;
    let gotBoundary = false;

    // Estimated word timing (fallback when the voice gives no boundary events)
    const scheduleEstimate = () => {
      let t = 0, charPos = 0;
      words.forEach((w, i) => {
        const at = t;
        wordTimers.push(setTimeout(() => { if (!gotBoundary && token === speakToken) onWord(i, w); }, at));
        t += w.length * msPerChar + 70 + (/[,.;:!?]$/.test(w) ? 220 : 0);
        charPos += w.length + 1;
      });
    };
    const onWord = (i, w) => { A().speakWord(w, Math.max(120, w.length * msPerChar)); highlightWord(i); };

    // map char index → word index
    const starts = []; { let p = 0; for (const w of words) { const at = text.indexOf(w, p); starts.push(at); p = at + w.length; } }
    u.onboundary = (e) => {
      if (token !== speakToken || e.name && e.name !== 'word') return;
      if (!gotBoundary) { gotBoundary = true; clearWordTimers(); }
      let i = starts.findIndex((s, k) => e.charIndex >= s && (k === starts.length - 1 || e.charIndex < starts[k + 1]));
      if (i < 0) i = 0;
      onWord(i, words[i]);
    };
    u.onstart = () => { if (token !== speakToken) return; A().setTalking(true); scheduleEstimate(); };
    const done = (ok) => { if (token !== speakToken) return resolve(false); clearWordTimers(); A().setTalking(false); resolve(ok); };
    u.onend = () => done(true);
    u.onerror = (e) => done(e.error !== 'interrupted' && e.error !== 'canceled');
    synth.speak(u);
  });
}
function stopSpeech() { speakToken++; clearWordTimers(); if (synth) synth.cancel(); A().setTalking(false); }

function renderCaption(words) {
  const c = $('caption');
  if (!state.settings.captions || !words.length) { c.innerHTML = ''; return; }
  c.innerHTML = words.map((w, i) => `<span class="w" data-i="${i}">${esc(w)}</span>`).join(' ');
}
function highlightWord(i) {
  const c = $('caption');
  c.querySelector('.w.on')?.classList.remove('on');
  c.querySelector(`.w[data-i="${i}"]`)?.classList.add('on');
}

// ───────────────────────── slide rendering ─────────────────────────
const sentencesOf = (slide) => slide.narration.flatMap((p) => p.split(/(?<=[.!?])\s+(?=[A-Z])/));

// Phones held upright get a reflowing, scrollable slide instead of a scaled 16:9 canvas.
const PHONE = window.matchMedia('(max-width: 860px) and (orientation: portrait)');
function fitSlide() {
  const inner = $('screenInner'), el = $('slide');
  if (PHONE.matches) {
    el.style.removeProperty('--s'); el.style.transform = ''; el.style.left = ''; el.style.top = '';
    return;
  }
  const s = Math.min(inner.clientWidth / 1280, inner.clientHeight / 720);
  el.style.setProperty('--s', s);
  el.style.transform = `scale(${s})`;
  el.style.left = `${(inner.clientWidth - 1280 * s) / 2}px`;
  el.style.top = `${(inner.clientHeight - 720 * s) / 2}px`;
}
new ResizeObserver(fitSlide).observe($('screenInner'));
PHONE.addEventListener?.('change', fitSlide);

function setSlideHTML(html) {
  const el = $('slide');
  el.innerHTML = html;
  el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
  $('screenInner').scrollTop = 0;
  fitSlide();
}

function showSlide(i) {
  state.mode = 'lecture';
  state.slide = Math.max(0, Math.min(SLIDES.length - 1, i));
  state.sentence = 0;
  const s = SLIDES[state.slide];
  setSlideHTML(s.html);
  $('slideTitle').textContent = s.title;
  $('counter').textContent = `${state.slide + 1} / ${SLIDES.length}`;
  $('progressBar').style.width = `${((state.slide + 1) / SLIDES.length) * 100}%`;
  document.querySelectorAll('#outline li').forEach((li, k) => li.classList.toggle('on', k === state.slide));
  $('btnQuiz').hidden = state.slide !== SLIDES.length - 1;
  $('controls').style.visibility = 'visible';
  store.set('lastSlide', state.slide);
  state.maxSlideSeen = Math.max(state.maxSlideSeen, state.slide);
}

async function playSlide() {
  stopSpeech();
  state.playing = true; updatePlayBtn();
  const idx = state.slide;
  const sentences = sentencesOf(SLIDES[idx]);
  if (state.sentence === 0) A().gesture(idx === 0 ? 'wave' : 'point', idx === 0 ? 2600 : 1800);
  while (state.playing && state.mode === 'lecture' && state.slide === idx && state.sentence < sentences.length) {
    const ok = await say(sentences[state.sentence]);
    if (!ok || !state.playing || state.slide !== idx) return;
    state.sentence++;
    await wait(450); // breathing room between sentences
    if (!state.playing || state.slide !== idx) return;
  }
  if (!state.playing || state.slide !== idx) return;
  renderCaption([]);
  if (idx < SLIDES.length - 1) {
    if (state.settings.auto) { await wait(1800); if (state.playing && state.slide === idx) { showSlide(idx + 1); playSlide(); } }
    else { state.playing = false; updatePlayBtn(); }
  } else {
    state.playing = false; updatePlayBtn();
    A().gesture('open', 2000);
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function pause() { state.playing = false; stopSpeech(); updatePlayBtn(); }
function togglePlay() {
  if (state.mode !== 'lecture') return;
  if (state.playing) pause(); else playSlide();
}
function go(delta) {
  if (state.mode !== 'lecture') { showSlide(delta < 0 ? SLIDES.length - 1 : 0); }
  else showSlide(state.slide + delta);
  if (state.playing || delta) { stopSpeech(); playSlide(); }
}
function updatePlayBtn() { $('btnPlay').textContent = state.playing ? '❚❚' : '▶'; }

// ───────────────────────── quiz ─────────────────────────
const quiz = { order: [], i: 0, score: 0, answers: [] };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Once a quiz starts it is locked: no lecture menu, a warning on close,
// and progress is saved so a reload continues the same attempt.
function saveQuiz() {
  store.set('quizInProgress', {
    order: quiz.order, i: quiz.i, score: quiz.score, answers: quiz.answers,
    startedAt: state.quizStartedAt, learner: state.learner, email: state.email,
    brand: state.brand, maxSlideSeen: state.maxSlideSeen,
  });
}
function lockQuiz(on) {
  document.body.classList.toggle('quiz-locked', on);
  if (on) closePanels();
}

function startQuiz() {
  pause();
  state.mode = 'quiz';
  quiz.order = shuffle(QUIZ.map((q, k) => {
    const idx = shuffle(q.o.map((_, j) => j));       // shuffle options too
    return { ...q, o: idx.map((j) => q.o[j]), a: idx.indexOf(q.a), src: k };
  }));
  quiz.i = 0; quiz.score = 0; quiz.answers = [];
  state.quizStartedAt = Date.now();
  saveQuiz(); lockQuiz(true);
  $('controls').style.visibility = 'hidden';
  $('counter').textContent = 'Quiz';
  closePanels();
  say(`Quiz time${state.learner ? ', ' + state.learner.split(' ')[0] : ''}! You have ${quiz.order.length} questions. You need ${COURSE.passMark} percent to pass. Good luck!`)
    .then(() => { if (state.mode === 'quiz' && quiz.i === 0) readQuestion(); });
  A().gesture('open', 2000);
  renderQuestion();
}

function renderQuestion() {
  const q = quiz.order[quiz.i], n = quiz.order.length;
  $('progressBar').style.width = `${(quiz.i / n) * 100}%`;
  setSlideHTML(`
    <div class="quiz">
      <div class="quiz-top"><span class="qnum">Question ${quiz.i + 1} of ${n}</span><span class="score">Score: ${quiz.score}</span></div>
      <div class="qbar"><div style="width:${(quiz.i / n) * 100}%"></div></div>
      <h2>${esc(q.q)}</h2>
      <div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}"><span class="l">${'ABCD'[j]}</span>${esc(o)}</button>`).join('')}</div>
      <div id="fb"></div>
    </div>`);
  $('slideTitle').textContent = 'Knowledge check';
  document.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.j)));
}
function readQuestion() {
  if (!state.settings.readQuiz) return;
  const q = quiz.order[quiz.i];
  say(`${q.q} ${q.o.map((o, j) => `${'ABCD'[j]}: ${o}.`).join(' ')}`, { caption: false });
}

function answer(j) {
  const q = quiz.order[quiz.i];
  if (quiz.answers[quiz.i] != null) return;
  stopSpeech();
  const ok = j === q.a;
  quiz.answers[quiz.i] = j;
  if (ok) quiz.score++;
  saveQuiz();
  document.querySelectorAll('.opt').forEach((b, k) => {
    b.disabled = true;
    if (k === q.a) b.classList.add('correct'); else if (k === j) b.classList.add('wrong');
  });
  document.querySelector('.quiz-top .score').textContent = `Score: ${quiz.score}`;
  const last = quiz.i === quiz.order.length - 1;
  $('fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><span><b>${ok ? 'Correct!' : 'Not quite.'}</b> ${esc(q.why)}</span>
    <button class="btn primary" id="btnNextQ">${last ? 'See results' : 'Next →'}</button></div>`;
  $('btnNextQ').addEventListener('click', nextQuestion);
  $('btnNextQ').focus();
  A().setMood(ok ? 'happy' : 'neutral');
  A().gesture(ok ? 'cheer' : 'shake', ok ? 1400 : 1100);
  say(ok ? pick(['Correct!', 'Great job!', 'That is right!', 'Exactly!']) + ' ' + q.why : 'Not quite. ' + q.why, { caption: false });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function nextQuestion() {
  stopSpeech(); A().setMood('neutral');
  quiz.i++;
  saveQuiz();
  if (quiz.i >= quiz.order.length) return showResult();
  renderQuestion(); readQuestion();
}

function resumeQuiz(saved) {
  Object.assign(quiz, { order: saved.order, i: saved.i, score: saved.score, answers: saved.answers || [] });
  Object.assign(state, { learner: saved.learner, email: saved.email, quizStartedAt: saved.startedAt, maxSlideSeen: saved.maxSlideSeen || 0 });
  if (saved.brand && saved.brand !== state.brand) { state.brand = saved.brand; SLIDES = slidesFor(saved.brand); buildOutline(); dressAvatar(saved.brand); }
  if (quiz.answers[quiz.i] != null) quiz.i++;          // they answered, then reloaded before "Next"
  state.mode = 'quiz';
  lockQuiz(true);
  $('controls').style.visibility = 'hidden';
  $('counter').textContent = 'Quiz';
  if (quiz.i >= quiz.order.length) return showResult();
  renderQuestion();
  // Speech needs a click after a reload, so ask the learner to continue.
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="start-card"><span class="kicker">Quiz in progress</span>
    <h1>Welcome back${state.learner ? ', ' + esc(state.learner.split(' ')[0]) : ''}</h1>
    <p>Your quiz is still open. You're on question ${quiz.i + 1} of ${quiz.order.length} with a score of ${quiz.score}. Finish it to send your result.</p>
    <div class="start-actions"><button class="btn primary" id="btnResume">Continue quiz →</button></div></div>`;
  $('stage').appendChild(ov);
  $('btnResume').addEventListener('click', () => { ov.remove(); readQuestion(); });
}

function showResult() {
  state.mode = 'result';
  store.set('quizInProgress', null);
  lockQuiz(false);
  const n = quiz.order.length, pct = Math.round((quiz.score / n) * 100), pass = pct >= COURSE.passMark;
  const when = new Date();
  const history = store.get('attempts', []);
  history.unshift({ name: state.learner, email: state.email, score: quiz.score, total: n, pct, at: when.toISOString() });
  store.set('attempts', history.slice(0, 20));
  const best = Math.max(...history.filter((h) => h.name === state.learner).map((h) => h.pct));
  $('progressBar').style.width = '100%';
  $('slideTitle').textContent = 'Results';
  setSlideHTML(`
    <div class="result">
      <div>
        <div class="ring" style="--p:${pct};--c:${pass ? 'var(--rose)' : 'var(--bad)'}"><div><span><b>${pct}%</b><small>${quiz.score} of ${n} correct</small></span></div></div>
        <div class="verdict" style="color:${pass ? '#0a0a0a' : 'var(--bad)'}">${pass ? 'Passed 🎉' : 'Not passed yet'}</div>
        <div class="meta">${esc(state.learner || 'Learner')} · ${esc(brandOf(state.brand).name)}<br>${esc(state.email)}<br>${when.toLocaleString()} · pass mark ${COURSE.passMark}%</div>
        <div class="btns">
          ${pass ? '<button class="btn primary" id="btnCert">Print certificate</button>' : ''}
          <button class="btn ${pass ? 'ghost' : 'primary'}" id="btnRetake">Retake quiz</button>
          <button class="btn ghost" id="btnRewatch">Re-watch lecture</button>
          <button class="btn ghost" id="btnCsv">Download results (CSV)</button>
        </div>
        <div class="send-status" id="sendStatus">Sending your result…</div>
        <div class="history">Best score for this name: ${best}% · Attempts on this device: ${history.filter((h) => h.name === state.learner).length}</div>
      </div>
      <div class="review"><h3>Answer review</h3>
        ${quiz.order.map((q, k) => {
          const ok = quiz.answers[k] === q.a;
          return `<div class="it ${ok ? '' : 'x'}"><b>${k + 1}. ${esc(q.q)}</b>
            <span class="a">${ok ? '✓' : '✗ Your answer: ' + esc(q.o[quiz.answers[k]]) + ' · '} Correct: ${esc(q.o[q.a])}</span></div>`;
        }).join('')}
      </div>
    </div>`);
  $('btnRetake').addEventListener('click', startQuiz);
  $('btnRewatch').addEventListener('click', () => { showSlide(0); playSlide(); });
  $('btnCsv').addEventListener('click', () => downloadCsv(pct));
  $('btnCert')?.addEventListener('click', () => printCert(pct, when));
  submitResult({
    submittedAt: when.toISOString(),
    name: state.learner,
    email: state.email,
    course: COURSE.title,
    brand: brandOf(state.brand).name,
    score: quiz.score,
    total: n,
    percent: pct,
    passed: pass,
    passMark: COURSE.passMark,
    quizSeconds: Math.round((Date.now() - (state.quizStartedAt || Date.now())) / 1000),
    lectureCompleted: state.maxSlideSeen >= SLIDES.length - 1,
    slidesViewed: state.maxSlideSeen + 1,
    totalSlides: SLIDES.length,
    answers: quiz.order.map((q, k) => ({ n: q.src + 1, tag: q.tag, question: q.q, chosen: q.o[quiz.answers[k]] ?? '', correct: q.o[q.a], ok: quiz.answers[k] === q.a })),
  }).then(setSendStatus);
  A().setMood(pass ? 'happy' : 'neutral');
  A().gesture(pass ? 'cheer' : 'think', 2200);
  say(pass
    ? `Congratulations${state.learner ? ', ' + state.learner.split(' ')[0] : ''}! You scored ${pct} percent and passed the quiz. Well done!`
    : `You scored ${pct} percent. The pass mark is ${COURSE.passMark} percent. Review the answers, maybe re-watch a few slides, and try again. You can do it!`);
}

// ───────────────────────── sending results ─────────────────────────
async function postResult(payload) {
  // text/plain keeps this a "simple" request, so Google Apps Script accepts it without a CORS preflight.
  await fetch(COURSE.resultsEndpoint, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
}
/** Returns 'sent' | 'queued' | 'local' */
async function submitResult(payload) {
  if (!COURSE.resultsEndpoint) return 'local';
  try { await postResult(payload); return 'sent'; }
  catch (e) {
    console.warn('Result not sent, queued for retry', e);
    store.set('pendingResults', [...store.get('pendingResults', []), payload]);
    return 'queued';
  }
}
async function flushPending() {
  if (!COURSE.resultsEndpoint) return;
  const pending = store.get('pendingResults', []);
  if (!pending.length) return;
  const left = [];
  for (const p of pending) { try { await postResult(p); } catch { left.push(p); } }
  store.set('pendingResults', left);
}
function setSendStatus(status) {
  const el = $('sendStatus');
  if (!el) return;
  const msg = {
    sent: ['ok', `✓ Result sent to the trainer (${state.email}).`],
    queued: ['warn', 'Couldn\'t reach the server. Your result is saved on this device and will be re-sent next time you open the lecture. You can also download the CSV.'],
    local: ['warn', 'Results collection isn\'t set up yet, so this result is saved on this device only. Download the CSV and send it to your trainer.'],
  }[status];
  el.className = `send-status ${msg[0]}`;
  el.textContent = msg[1];
}

function downloadCsv(pct) {
  const rows = [['Learner', 'Email', 'Brand', 'Date', 'Score', 'Total', 'Percent', 'Question', 'Your answer', 'Correct answer', 'Result']];
  const d = new Date().toISOString();
  quiz.order.forEach((q, k) => rows.push([state.learner, state.email, brandOf(state.brand).name, d, quiz.score, quiz.order.length, pct, q.q, q.o[quiz.answers[k]], q.o[q.a], quiz.answers[k] === q.a ? 'correct' : 'wrong']));
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `quiz-result-${(state.learner || 'learner').replace(/\W+/g, '-').toLowerCase()}.csv`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function printCert(pct, when) {
  let p = $('printArea');
  if (!p) { p = document.createElement('div'); p.id = 'printArea'; document.body.appendChild(p); }
  p.innerHTML = `<div style="border:1px solid #000;outline:1px solid #8a6b1f;outline-offset:-12px;padding:70px 40px;max-width:900px;margin:auto">
    <div style="letter-spacing:.3em;color:#8a6b1f;font-size:13px">CERTIFICATE OF COMPLETION</div>
    <h1 style="font-family:'Bodoni Moda',Didot,serif;font-style:italic;font-size:52px;margin:28px 0 8px">${esc(state.learner || 'Learner')}</h1>
    <p style="font-size:18px">has completed the lecture and passed the quiz</p>
    <h2 style="font-family:'Bodoni Moda',Didot,serif;margin:18px 0">${esc(COURSE.title)}</h2>
    <p style="font-size:18px">Score: <b>${pct}%</b> · ${when.toLocaleDateString()}</p>
    <p style="margin-top:40px;color:#666">${esc(COURSE.team)}</p></div>`;
  window.print();
}

// ───────────────────────── UI wiring ─────────────────────────
function buildOutline() {
  $('outline').innerHTML = SLIDES.map((s) => `<li>${esc(s.title)}</li>`).join('');
  document.querySelectorAll('#outline li').forEach((li, k) => li.addEventListener('click', () => { closePanels(); showSlide(k); playSlide(); }));
}
function closePanels() { $('drawer').classList.remove('open'); $('settings').classList.remove('open'); }

function init() {
  document.title = COURSE.title;
  $('courseTitle').textContent = COURSE.title;
  $('startTitle').textContent = COURSE.title;
  $('startSub').textContent = `A digital marketing lecture on ${COURSE.subtitle}. ${SLIDES.length} slides, then a ${QUIZ.length}-question quiz.`;
  $('learnerName').value = state.learner;
  $('learnerEmail').value = state.email;
  $('learnerEmail').placeholder = `name@${COURSE.emailDomains[0]}`;
  flushPending();

  buildOutline();
  $('brandSel').innerHTML = BRANDS.map((b) => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
  $('brandSel').value = state.brand;
  showSlide(Math.min(store.get('lastSlide', 0), SLIDES.length - 1));
  updatePlayBtn();

  const begin = (toQuiz) => {
    const name = $('learnerName').value.trim().replace(/\s+/g, ' ');
    const email = $('learnerEmail').value.trim().toLowerCase();
    const domainOk = COURSE.emailDomains.some((d) => email.endsWith('@' + d.toLowerCase()));
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && domainOk;
    $('learnerName').classList.toggle('invalid', name.length < 2);
    $('learnerEmail').classList.toggle('invalid', !emailOk);
    if (name.length < 2) { $('formError').textContent = 'Please enter your full name.'; $('learnerName').focus(); return; }
    if (!emailOk) {
      $('formError').textContent = `Please use your AGC email (…@${COURSE.emailDomains.join(' or …@')}).`;
      $('learnerEmail').focus(); return;
    }
    $('formError').textContent = '';
    state.learner = name; state.email = email;
    const brand = brandOf($('brandSel').value).id;
    if (brand !== state.brand) { state.brand = brand; SLIDES = slidesFor(brand); buildOutline(); showSlide(0); }
    dressAvatar(brand);
    store.set('brand', brand);
    store.set('learnerName', name); store.set('learnerEmail', email);
    state.lectureStartedAt = Date.now();
    $('startOverlay').hidden = true;
    if (toQuiz) startQuiz(); else { if (state.slide === SLIDES.length - 1) showSlide(0); playSlide(); }
  };
  $('btnStart').addEventListener('click', () => begin(false));
  $('btnSkipToQuiz').addEventListener('click', () => begin(true));
  ['learnerName', 'learnerEmail'].forEach((id) => $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') begin(false); }));
  if (store.get('lastSlide', 0) > 0) $('btnStart').textContent = '▶ Resume lecture';

  $('btnPlay').addEventListener('click', togglePlay);
  $('btnPrev').addEventListener('click', () => go(-1));
  $('btnNext').addEventListener('click', () => go(1));
  $('btnReplay').addEventListener('click', () => { state.sentence = 0; playSlide(); });
  $('btnQuiz').addEventListener('click', startQuiz);
  $('drawerQuiz').addEventListener('click', startQuiz);
  $('btnMenu').addEventListener('click', () => { $('settings').classList.remove('open'); $('drawer').classList.toggle('open'); });
  $('btnSettings').addEventListener('click', () => { $('drawer').classList.remove('open'); $('settings').classList.toggle('open'); });
  $('stage').addEventListener('click', closePanels);

  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea') || !$('startOverlay').hidden) return;
    if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    if (state.mode === 'lecture' && e.key === 'ArrowRight') go(1);
    if (state.mode === 'lecture' && e.key === 'ArrowLeft') go(-1);
    if (state.mode === 'quiz' && /^[1-4a-dA-D]$/.test(e.key)) {
      const j = /\d/.test(e.key) ? +e.key - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (quiz.answers[quiz.i] == null) answer(j);
    }
    if (state.mode === 'quiz' && e.key === 'Enter' && $('btnNextQ')) { e.preventDefault(); nextQuestion(); }
  });

  // settings
  const s = state.settings;
  $('rate').value = s.rate; $('rateVal').textContent = `${(+s.rate).toFixed(2)}×`;
  $('optAuto').checked = s.auto; $('optCaptions').checked = s.captions; $('optReadQuiz').checked = s.readQuiz;
  $('rate').addEventListener('input', (e) => { s.rate = +e.target.value; $('rateVal').textContent = `${s.rate.toFixed(2)}×`; saveSettings(); });
  $('voiceSel').addEventListener('change', (e) => { s.voice = e.target.value; saveSettings(); if (state.playing) playSlide(); });
  $('optAuto').addEventListener('change', (e) => { s.auto = e.target.checked; saveSettings(); });
  $('optCaptions').addEventListener('change', (e) => { s.captions = e.target.checked; saveSettings(); if (!s.captions) renderCaption([]); });
  $('optReadQuiz').addEventListener('change', (e) => { s.readQuiz = e.target.checked; saveSettings(); });

  window.addEventListener('beforeunload', (e) => {
    if (state.mode === 'quiz') { e.preventDefault(); e.returnValue = ''; return; } // "Leave site?" warning
    synth?.cancel();
  });
  const saved = store.get('quizInProgress', null);
  if (saved && Array.isArray(saved.order) && saved.order.length) { $('startOverlay').hidden = true; resumeQuiz(saved); }
}
init();
