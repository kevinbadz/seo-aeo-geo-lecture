/**
 * Quiz results receiver — paste this into a Google Sheet's Apps Script
 * (Extensions → Apps Script), then Deploy → New deployment → Web app.
 *
 * Every finished quiz adds:
 *   • one row to the "Results" tab (name, email, score, pass/fail…)
 *   • one row per question to the "Answers" tab
 * and, if NOTIFY_EMAIL is set, emails you a short summary.
 */

const ALLOWED_DOMAINS = ['agcpowerholdingscorp.com']; // keep in sync with js/content.js
const NOTIFY_EMAIL = '';   // e.g. 'trainer@agcpowerholdingscorp.com' — leave '' for no emails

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
    const results = sheet(ss, 'Results', ['Received', 'Submitted (learner clock)', 'Name', 'Email', 'Brand', 'Course', 'Score', 'Total', 'Percent', 'Passed', 'Pass mark', 'Quiz time (s)', 'Lecture completed', 'Slides viewed', 'Wrong answers']);
    const answers = sheet(ss, 'Answers', ['Received', 'Name', 'Email', 'Brand', 'Question', 'Chosen', 'Correct answer', 'Result']);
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
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f0457a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
// Stop spreadsheet formula injection from learner-typed text.
function clean(v) { const s = String(v == null ? '' : v).slice(0, 500); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
