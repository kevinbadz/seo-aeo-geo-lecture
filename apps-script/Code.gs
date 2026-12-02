/**
 * Quiz results receiver — paste this into a Google Sheet's Apps Script
 * (Extensions → Apps Script), then Deploy → New deployment → Web app.
 *
 * Every finished quiz adds:
 *   • one row to the "Results" tab (name, email, score, pass/fail…)
 *   • one row to the "Answers" tab: one column per question, ✓ or ✗
 *     (hover a column title for the full question, hover a ✗ for the wrong answer)
 * and, if NOTIFY_EMAIL is set, emails you a short summary.
 *
 * Run formatSheets() once (pick it in the function dropdown → Run) to style the
 * tabs and build the "Summary" dashboard. It is safe to run again any time.
 */

const ALLOWED_DOMAINS = ['agcpowerholdingscorp.com']; // keep in sync with js/content.js
const NOTIFY_EMAIL = '';   // e.g. 'trainer@agcpowerholdingscorp.com' — leave '' for no emails

const RESULTS_HEADERS = ['Received', 'Submitted (learner clock)', 'Name', 'Email', 'Brand', 'Course', 'Score', 'Out of', 'Percent', 'Result', 'Pass mark', 'Quiz time (sec)', 'Finished lecture', 'Slides viewed', 'Missed questions'];
// Answers tab: one row per attempt. Fixed columns, then one column per quiz question.
const ANSWERS_FIXED = ['Received', 'Name', 'Email', 'Brand', 'Score'];
const FONT = 'Lexend';
const ANSWERS_MAX_COLS = 40;   // 5 fixed + up to 35 questions; the tab is widened to this size

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    const email = String(d.email || '').trim().toLowerCase();
    if (!ALLOWED_DOMAINS.some((dom) => email.endsWith('@' + dom))) {
      return json({ ok: false, error: 'email domain not allowed' });
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const results = sheet(ss, 'Results', RESULTS_HEADERS);
    const answers = answersSheet_(ss);
    const now = new Date();
    const list = Array.isArray(d.answers) ? d.answers : [];
    const wrong = list.filter((a) => !a.ok).map((a) => clean(a.tag || a.question)).join(', ');

    results.appendRow([now, d.submittedAt, clean(d.name), email, clean(d.brand), clean(d.course), d.score, d.total, (d.percent || 0) / 100,
      d.passed ? 'PASSED' : 'NOT PASSED', d.passMark, d.quizSeconds, d.lectureCompleted ? 'Yes' : 'No',
      `${d.slidesViewed}/${d.totalSlides}`, wrong]);
    results.getRange(results.getLastRow(), 9).setNumberFormat('0%');

    if (list.length) {
      const lastCol = Math.max(answers.getLastColumn(), ANSWERS_FIXED.length);
      const headers = answers.getRange(1, 1, 1, lastCol).getValues()[0];
      const built = matrixRow_(headers, { received: now, name: clean(d.name), email, brand: clean(d.brand), passed: !!d.passed },
        list.map((a) => ({
          key: a.tag ? `${a.n}. ${clean(a.tag)}` : clean(a.question),   // short column title
          question: clean(a.question), chosen: clean(a.chosen), correct: clean(a.correct), ok: !!a.ok,
        })));
      if (built.headers.length > headers.length) {
        // first time we see these questions (or the quiz was edited): add their columns
        answers.getRange(1, 1, 1, built.headers.length).setValues([built.headers]);
        built.newHeaders.forEach((h) => answers.getRange(1, h.col).setNote(h.question));
        styleQuestionHeaders_(answers, built.headers.length);
      }
      const r = answers.getLastRow() + 1;
      answers.getRange(r, 1, 1, built.row.length).setValues([built.row]).setNotes([built.notes]);
      answers.getRange(r, 1).setNumberFormat('dd mmm yyyy, hh:mm');
    }

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, `Quiz result: ${clean(d.name)} — ${d.percent}% (${d.passed ? 'passed' : 'not passed'})`,
        `${clean(d.name)} <${email}>\n${clean(d.brand)} · ${clean(d.course)}\nScore: ${d.score}/${d.total} (${d.percent}%)\n` +
        `Lecture completed: ${d.lectureCompleted ? 'yes' : 'no'}\n\nMissed questions:\n${wrong || '(none)'}\n\n${ss.getUrl()}`);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the web-app URL in a browser just confirms it is live.
function doGet() { return json({ ok: true, message: 'Quiz results endpoint is running.' }); }

function sheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    if (name === 'Results') formatResults_(sh);
    if (name === 'Answers') formatAnswers_(sh);
  }
  return sh;
}

// ============================================================
//  Formatting (run formatSheets once from the editor)
// ============================================================
const PINK = '#d6336c', PINK_SOFT = '#fcebf1', GREEN = '#1d7a4f', GREEN_SOFT = '#e3f4ea', RED = '#b3261e', RED_SOFT = '#fbe7e5', INK = '#1a1a1a', GREY = '#5a5650';

function formatSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const results = sheet(ss, 'Results', RESULTS_HEADERS);
  const answers = answersSheet_(ss);
  formatResults_(results);
  formatAnswers_(answers);          // errors here are shown in the Execution log
  buildSummary_(ss);
  // remove the empty default tab, put Summary first
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  const summary = ss.getSheetByName('Summary');
  ss.setActiveSheet(summary);
  ss.moveActiveSheet(1);
}

function baseStyle_(sh, headers, widths) {
  if (sh.getMaxRows() < 3000) sh.insertRowsAfter(sh.getMaxRows(), 3000 - sh.getMaxRows());
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  const all = sh.getRange(1, 1, sh.getMaxRows(), headers.length);
  all.setFontFamily(FONT).setFontSize(11).setVerticalAlignment('middle').setFontColor(INK);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK)
    .setHorizontalAlignment('left').setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 38);
  sh.setFrozenRows(1);
  widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  if (sh.getFilter()) sh.getFilter().remove();
  sh.getRange(1, 1, sh.getMaxRows(), headers.length).createFilter();
  sh.setHiddenGridlines(true);
  sh.setTabColor(PINK);
}

function stripeRule_(sh, cols) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($A2<>"", ISEVEN(ROW()))')
    .setBackground(PINK_SOFT)
    .setRanges([sh.getRange(2, 1, sh.getMaxRows() - 1, cols)])
    .build();
}
function textRule_(sh, a1, text, fg, bg) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(text).setFontColor(fg).setBackground(bg).setBold(true)
    .setRanges([sh.getRange(a1)]).build();
}

function endsRule_(sh, a1, text, fg, bg) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenTextEndsWith(text).setFontColor(fg).setBackground(bg).setBold(true)
    .setRanges([sh.getRange(a1)]).build();
}

function formatResults_(sh) {
  // Columns: A Received · B Submitted · C Name · D Email · E Brand · F Course · G Score · H Out of
  //          I Percent · J Result · K Pass mark · L Time · M Finished · N Slides · O Missed
  baseStyle_(sh, RESULTS_HEADERS, [140, 150, 170, 230, 150, 160, 70, 70, 85, 110, 80, 100, 110, 95, 460]);
  const n = sh.getMaxRows() - 1;
  sh.getRange(2, 1, n, 1).setNumberFormat('dd mmm yyyy, hh:mm');
  sh.getRange(2, 9, n, 1).setNumberFormat('0%');
  sh.getRange(2, 7, n, 3).setHorizontalAlignment('center');
  sh.getRange(2, 9, n, 2).setHorizontalAlignment('center');
  sh.getRange(2, 11, n, 4).setHorizontalAlignment('center');
  sh.getRange(2, 15, n, 1).setWrap(true).setFontColor(GREY);
  sh.getRange(2, 3, n, 1).setFontWeight('bold');
  sh.setConditionalFormatRules([
    textRule_(sh, 'J2:J' + sh.getMaxRows(), 'PASSED', GREEN, GREEN_SOFT),
    textRule_(sh, 'J2:J' + sh.getMaxRows(), 'NOT PASSED', RED, RED_SOFT),
    stripeRule_(sh, RESULTS_HEADERS.length),
  ]);
  // hide technical columns (unhide any time): learner clock, course, pass mark
  sh.hideColumns(2); sh.hideColumns(6); sh.hideColumns(11);
}

function formatAnswers_(sh) {
  // A new Sheet tab only has 26 columns; the conditional-format ranges below reach column AN (40).
  if (sh.getMaxColumns() < ANSWERS_MAX_COLS) sh.insertColumnsAfter(sh.getMaxColumns(), ANSWERS_MAX_COLS - sh.getMaxColumns());
  const lastCol = Math.max(sh.getLastColumn(), ANSWERS_FIXED.length);
  const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  baseStyle_(sh, headers, [140, 170, 230, 150, 70]);
  styleQuestionHeaders_(sh, lastCol);
  const n = sh.getMaxRows() - 1;
  sh.getRange(2, 1, n, 1).setNumberFormat('dd mmm yyyy, hh:mm');
  sh.getRange(2, 2, n, 1).setFontWeight('bold');
  sh.getRange(2, 5, n, Math.max(1, lastCol - 4)).setHorizontalAlignment('center');
  sh.getRange(2, 6, n, ANSWERS_MAX_COLS - 5).setFontSize(15);   // big, easy-to-see ✓ and ✗
  sh.getRange(2, 5, n, 1).setFontSize(11).setFontWeight('bold');
  sh.setColumnWidth(5, 150);                                    // Score: "12/15 · PASSED"
  sh.setFrozenColumns(2);   // keep Received + Name visible while scrolling across questions
  const marks = 'F2:AN' + sh.getMaxRows();
  sh.setConditionalFormatRules([
    textRule_(sh, marks, '✓', GREEN, GREEN_SOFT),
    textRule_(sh, marks, '✗', RED, RED_SOFT),
    endsRule_(sh, 'E2:E' + sh.getMaxRows(), 'NOT PASSED', RED, RED_SOFT),
    endsRule_(sh, 'E2:E' + sh.getMaxRows(), '· PASSED', GREEN, GREEN_SOFT),
    stripeRule_(sh, ANSWERS_MAX_COLS),
  ]);
}

function styleQuestionHeaders_(sh, lastCol) {
  if (lastCol <= ANSWERS_FIXED.length) return;
  sh.setRowHeight(1, 64);
  const q = sh.getRange(1, ANSWERS_FIXED.length + 1, 1, lastCol - ANSWERS_FIXED.length);
  q.setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK).setWrap(true)
    .setVerticalAlignment('middle').setHorizontalAlignment('center').setFontSize(10);
  for (let c = ANSWERS_FIXED.length + 1; c <= lastCol; c++) sh.setColumnWidth(c, 130);
}

/** Get the Answers tab, creating it or converting the old one-row-per-question layout. */
function answersSheet_(ss) {
  let sh = ss.getSheetByName('Answers');
  if (!sh) {
    sh = ss.insertSheet('Answers');
    sh.getRange(1, 1, 1, ANSWERS_FIXED.length).setValues([ANSWERS_FIXED]);
    try { formatAnswers_(sh); } catch (err) { console.error('formatAnswers_ failed: ' + err); }
  } else if (String(sh.getRange(1, 5).getValue()) === 'Question') {
    migrateAnswers_(sh);
  }
  return sh;
}

/** One-time conversion: old rows [Received, Name, Email, Brand, Question, Chosen, Correct, Result] → one row per attempt. */
function migrateAnswers_(sh) {
  const data = sh.getDataRange().getValues();
  const m = toMatrix_(data.slice(1));
  if (sh.getFilter()) sh.getFilter().remove();
  sh.clear(); sh.clearNotes(); sh.setConditionalFormatRules([]);
  sh.getRange(1, 1, 1, m.headers.length).setValues([m.headers]);
  if (m.rows.length) sh.getRange(2, 1, m.rows.length, m.headers.length).setValues(m.rows).setNotes(m.notes);
  try { formatAnswers_(sh); } catch (err) { console.error('formatAnswers_ failed: ' + err); }
}

// ---------- pure helpers (no Google services; easy to test) ----------

/** Build one Answers row for an attempt; adds header columns for unseen questions. */
function matrixRow_(headers, meta, answers) {
  const hs = headers.slice(0, Math.max(headers.length, ANSWERS_FIXED.length)).map(String);
  for (let i = 0; i < ANSWERS_FIXED.length; i++) if (!hs[i]) hs[i] = ANSWERS_FIXED[i];
  const newHeaders = [];
  // new columns follow the quiz order (1, 2, 3 …) no matter how this writer's questions were shuffled
  const ordered = answers.slice().sort((x, y) => (parseInt(x.key, 10) || 999) - (parseInt(y.key, 10) || 999));
  for (const a of ordered) {
    if (a.key && hs.indexOf(a.key) === -1) { hs.push(a.key); newHeaders.push({ col: hs.length, key: a.key, question: a.question || a.key }); }
  }
  const right = answers.filter((a) => a.ok).length;
  const outcome = meta.passed === undefined ? '' : (meta.passed ? ' · PASSED' : ' · NOT PASSED');
  const row = new Array(hs.length).fill('');
  const notes = new Array(hs.length).fill('');
  row[0] = meta.received; row[1] = meta.name; row[2] = meta.email; row[3] = meta.brand;
  row[4] = `${right}/${answers.length}${outcome}`;
  for (const a of answers) {
    const c = hs.indexOf(a.key);
    if (c < ANSWERS_FIXED.length) continue;
    row[c] = a.ok ? '✓' : '✗';
    if (!a.ok) notes[c] = `Chose: ${a.chosen}\nCorrect: ${a.correct}`;
  }
  return { headers: hs, row, notes, newHeaders };
}

/** Group old long-format rows into one row per attempt (same Received time + email). */
function toMatrix_(longRows) {
  let headers = ANSWERS_FIXED.slice();
  const groups = [], byKey = {};
  for (const r of longRows) {
    if (!r || r[0] === '' || r[0] == null) continue;
    const t = r[0] instanceof Date ? r[0].getTime() : String(r[0]);
    const key = t + '|' + r[2];
    if (!byKey[key]) { byKey[key] = { meta: { received: r[0], name: r[1], email: r[2], brand: r[3] }, answers: [] }; groups.push(byKey[key]); }
    byKey[key].answers.push({ key: String(r[4]), question: String(r[4]), chosen: String(r[5]), correct: String(r[6]), ok: String(r[7]) === 'correct' });
  }
  for (const g of groups) headers = matrixRow_(headers, g.meta, g.answers).headers;   // collect every question first
  const rows = [], notes = [];
  for (const g of groups) {
    const b = matrixRow_(headers, g.meta, g.answers);
    rows.push(b.row); notes.push(b.notes);
  }
  return { headers, rows, notes };
}

function buildSummary_(ss) {
  const sh = ss.getSheetByName('Summary') || ss.insertSheet('Summary');
  sh.clear();
  sh.setHiddenGridlines(true);
  sh.setTabColor(PINK);
  sh.setColumnWidth(1, 260); sh.setColumnWidth(2, 150); sh.setColumnWidth(3, 40); sh.setColumnWidth(4, 300); sh.setColumnWidth(5, 120); sh.setColumnWidth(6, 120);
  sh.getRange('A:F').setFontFamily(FONT).setFontColor(INK).setVerticalAlignment('middle');

  sh.getRange('A1').setValue('Quiz results — summary').setFontSize(20).setFontWeight('bold');
  sh.getRange('A2').setValue('Updates automatically as writers finish the quiz').setFontColor(GREY).setFontSize(10);
  sh.setRowHeight(1, 44);

  const kpis = [
    ['Quiz attempts', '=COUNTA(Results!D2:D)', '0'],
    ['Writers', '=IFERROR(COUNTA(UNIQUE(FILTER(Results!D2:D, Results!D2:D<>""))), 0)', '0'],
    ['Pass rate', '=IFERROR(COUNTIF(Results!J2:J, "PASSED") / B4, 0)', '0%'],
    ['Average score', '=IFERROR(AVERAGE(Results!I2:I), 0)', '0%'],
    ['Average quiz time (min)', '=IFERROR(AVERAGE(Results!L2:L) / 60, 0)', '0.0'],
    ['Finished the whole lecture', '=IFERROR(COUNTIF(Results!M2:M, "Yes") / B4, 0)', '0%'],
  ];
  kpis.forEach((k, i) => {
    const r = 4 + i;
    sh.getRange(r, 1).setValue(k[0]).setFontColor(GREY).setFontSize(11);
    sh.getRange(r, 2).setFormula(k[1]).setNumberFormat(k[2]).setFontSize(16).setFontWeight('bold').setHorizontalAlignment('left').setFontColor(PINK);
    sh.setRowHeight(r, 34);
    sh.getRange(r, 1, 1, 2).setBorder(null, null, true, null, null, null, '#e6e2da', SpreadsheetApp.BorderStyle.SOLID);
  });

  sh.getRange('D3').setValue('Topics writers miss most').setFontWeight('bold').setFontSize(12);
  sh.getRange('D4:E4').setValues([['Topic', 'Times missed']]);
  sh.getRange('D5').setFormula(
    '=IFERROR(ARRAY_CONSTRAIN(SORT(FILTER({TRANSPOSE(Answers!F1:AN1), TRANSPOSE(BYCOL(Answers!F2:AN, LAMBDA(c, COUNTIF(c, "✗"))))}, ' +
    'TRANSPOSE(Answers!F1:AN1) <> "", TRANSPOSE(BYCOL(Answers!F2:AN, LAMBDA(c, COUNTIF(c, "✗")))) > 0), 2, FALSE), 8, 2), "No missed questions yet")');
  sh.getRange('D4:E4').setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK);
  sh.getRange('D5:D12').setWrap(true).setVerticalAlignment('top');
  sh.getRange('E5:E12').setHorizontalAlignment('center').setVerticalAlignment('top');

  // Plain-English guide (one merged block so it does not stretch the table rows beside it)
  const title = 'How to read this Sheet';
  const body = '\n\n• Results: one row per quiz attempt. Who took it, the score, passed or not, and which topics they missed.' +
    '\n\n• Answers: one row per attempt, one column per question. ✓ = correct, ✗ = wrong. Hover a column title to see the full question, and hover a ✗ to see what the writer picked.' +
    '\n\n• Summary (this page): totals, pass rate, and the topics writers miss most.';
  const guideCell = sh.getRange('A11:B20');
  guideCell.merge().setVerticalAlignment('top').setWrap(true).setFontColor(GREY).setFontSize(10);
  guideCell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(title + body)
    .setTextStyle(0, title.length, SpreadsheetApp.newTextStyle().setBold(true).setFontSize(12).setForegroundColor(INK).build()).build());

  // By brand
  sh.getRange('D15').setValue('By brand').setFontWeight('bold').setFontSize(12);
  sh.getRange('D16').setFormula(
    '=IFERROR(QUERY(Results!A2:O, "select E, count(E), avg(I) where E <> \'\' group by E label E \'Brand\', count(E) \'Attempts\', avg(I) \'Average score\'", 0), "No results yet")');
  sh.getRange('D16:F16').setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK);
  sh.getRange('E16:F20').setHorizontalAlignment('center');
  sh.getRange('F17:F20').setNumberFormat('0%');
}

// Stop spreadsheet formula injection from learner-typed text.
function clean(v) { const s = String(v == null ? '' : v).slice(0, 500); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
