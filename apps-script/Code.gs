/**
 * Quiz results receiver — paste this into a Google Sheet's Apps Script
 * (Extensions → Apps Script), then Deploy → New deployment → Web app.
 *
 * Every finished quiz adds:
 *   • one row to the "Results" tab (name, email, score, pass/fail…)
 *   • one row per question to the "Answers" tab
 * and, if NOTIFY_EMAIL is set, emails you a short summary.
 *
 * Run formatSheets() once (pick it in the function dropdown → Run) to style the
 * tabs and build the "Summary" dashboard. It is safe to run again any time.
 */

const ALLOWED_DOMAINS = ['agcpowerholdingscorp.com']; // keep in sync with js/content.js
const NOTIFY_EMAIL = '';   // e.g. 'trainer@agcpowerholdingscorp.com' — leave '' for no emails

const RESULTS_HEADERS = ['Received', 'Submitted (learner clock)', 'Name', 'Email', 'Brand', 'Course', 'Score', 'Out of', 'Percent', 'Result', 'Pass mark', 'Quiz time (sec)', 'Finished lecture', 'Slides viewed', 'Missed questions'];
const ANSWERS_HEADERS = ['Received', 'Name', 'Email', 'Brand', 'Question', 'Chosen', 'Correct answer', 'Result'];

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
    const answers = sheet(ss, 'Answers', ANSWERS_HEADERS);
    const now = new Date();
    const list = Array.isArray(d.answers) ? d.answers : [];
    const wrong = list.filter((a) => !a.ok).map((a) => '• ' + a.question).join('\n');

    results.appendRow([now, d.submittedAt, clean(d.name), email, clean(d.brand), clean(d.course), d.score, d.total, (d.percent || 0) / 100,
      d.passed ? 'PASSED' : 'NOT PASSED', d.passMark, d.quizSeconds, d.lectureCompleted ? 'Yes' : 'No',
      `${d.slidesViewed}/${d.totalSlides}`, wrong]);
    results.getRange(results.getLastRow(), 9).setNumberFormat('0%');

    if (list.length) {
      answers.getRange(answers.getLastRow() + 1, 1, list.length, 8).setValues(
        list.map((a) => [now, clean(d.name), email, clean(d.brand), clean(a.question), clean(a.chosen), clean(a.correct), a.ok ? 'correct' : 'wrong']));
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
  const answers = sheet(ss, 'Answers', ANSWERS_HEADERS);
  formatResults_(results);
  formatAnswers_(answers);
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
  all.setFontFamily('Arial').setFontSize(10).setVerticalAlignment('middle').setFontColor(INK);
  sh.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK)
    .setHorizontalAlignment('left').setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 34);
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
  baseStyle_(sh, ANSWERS_HEADERS, [140, 170, 230, 150, 420, 260, 260, 90]);
  const n = sh.getMaxRows() - 1;
  sh.getRange(2, 1, n, 1).setNumberFormat('dd mmm yyyy, hh:mm');
  sh.getRange(2, 5, n, 3).setWrap(true);
  sh.getRange(2, 8, n, 1).setHorizontalAlignment('center');
  sh.setConditionalFormatRules([
    textRule_(sh, 'H2:H' + sh.getMaxRows(), 'correct', GREEN, GREEN_SOFT),
    textRule_(sh, 'H2:H' + sh.getMaxRows(), 'wrong', RED, RED_SOFT),
    stripeRule_(sh, ANSWERS_HEADERS.length),
  ]);
}

function buildSummary_(ss) {
  const sh = ss.getSheetByName('Summary') || ss.insertSheet('Summary');
  sh.clear();
  sh.setHiddenGridlines(true);
  sh.setTabColor(PINK);
  sh.setColumnWidth(1, 260); sh.setColumnWidth(2, 150); sh.setColumnWidth(3, 40); sh.setColumnWidth(4, 360); sh.setColumnWidth(5, 120);
  sh.getRange('A:E').setFontFamily('Arial').setFontColor(INK).setVerticalAlignment('middle');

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

  sh.getRange('D3').setValue('Most-missed questions').setFontWeight('bold').setFontSize(12);
  sh.getRange('D4').setFormula(
    '=IFERROR(QUERY(Answers!A2:H, "select E, count(E) where H = \'wrong\' group by E order by count(E) desc limit 8 label E \'Question\', count(E) \'Times missed\'", 0), "No quiz results yet")');
  sh.getRange('D4:E4').setFontWeight('bold').setFontColor('#ffffff').setBackground(PINK);
  sh.getRange('D5:D12').setWrap(true).setVerticalAlignment('top');
  sh.getRange('E5:E12').setHorizontalAlignment('center').setVerticalAlignment('top');

  sh.getRange('A11').setValue('Tip: Results = one row per writer · Answers = every question, every writer.')
    .setFontColor(GREY).setFontSize(9).setFontStyle('italic');
}

// Stop spreadsheet formula injection from learner-typed text.
function clean(v) { const s = String(v == null ? '' : v).slice(0, 500); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
