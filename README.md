# 2026 AI Content Strategy — Digital Marketing Lecture + Quiz

An interactive lecture built from the "2026 AI Content Strategy" deck. A 3D lecturer stands at a lectern, reads each slide aloud with lip-sync and gestures, and shows live captions. Learners finish with a quiz that has instant feedback. Each result is sent to a Google Sheet.

## Run it locally

```bash
python3 -m http.server 8791
```

Then open http://localhost:8791. The page has to be served over http, because ES modules don't load from `file://`.

## Learner flow

1. Learners choose their **brand** (Vogue Philippines or Allure Philippines; add more in `BRANDS` in `js/content.js`), then enter their **full name** and **AGC email**. Only emails on the domains in `COURSE.emailDomains` (`js/content.js`) are accepted.
2. Lecture: 19 slides, including case-study slides for the chosen brand, with narration, captions, auto-advance and an outline drawer. Keyboard: Space = play/pause, ←/→ = previous/next slide.
3. Quiz: 15 basic on-page questions written for writers. The questions and their answer options are shuffled for each attempt. The pass mark is set by `COURSE.passMark` (80%).
4. Results: the score and an answer review appear on screen. The result is **sent to the trainer's Google Sheet**. Learners can also download a CSV or print a certificate.

## Collect results in Google Sheets (one-time setup)

1. Create a new Google Sheet, for example "Lecture Quiz Results".
2. Go to **Extensions → Apps Script**. Delete the starter code and paste in everything from `apps-script/Code.gs`.
   - Optional: set `NOTIFY_EMAIL` to the address that should get an email for each submission.
3. Go to **Deploy → New deployment → type: Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone** (anyone in your organization also works, but only if learners are signed in to Google)
4. Authorize the script, then copy the **Web app URL**. It ends in `/exec`.
5. Paste that URL into `resultsEndpoint` in `js/content.js`.

After the first deployment, pick `formatSheets` in the Apps Script function dropdown and click **Run** once. It styles the tabs (readable widths, colored PASSED / NOT PASSED, filters) and adds a **Summary** tab with attempts, pass rate, average score and the most-missed questions.

The **Results** tab gets one row per attempt: name, email, score, %, pass/fail, time taken, whether the learner finished the lecture, and the questions they missed. The **Answers** tab gets one row per question.

If a learner is offline, the result is saved in their browser and re-sent the next time they open the page.

## Quiz lock

Once a learner starts the quiz, the lecture menu and slide controls are hidden. Closing or reloading the tab triggers the browser's "Leave site?" warning. A web page can't fully block closing a tab, so progress is also saved: if the learner closes or reloads anyway, the same attempt reopens at the same question with the same score. The saved attempt is cleared once the result is shown.

## The lecturer

A stylized 3D character in the Vogue palette (glossy black bob, rose satin top, pearl necklace) stands at a VOGUE PHILIPPINES lectern. She speaks the narration with the browser's voice, with lip-sync, blinking, nods and hand gestures. Her code is in `js/avatar.js`.

## Customize

- **Narration and slides:** `js/content.js`. Each slide has `html` and `narration` (what the avatar says).
- **Quiz questions:** `QUIZ` in `js/content.js`. `a` is the index of the correct option.
- **Voice:** uses the browser's built-in voices (⚙ Settings → Voice). Chrome and Edge have the most natural ones.

## Hosting

The site is fully static, so you can put it on any static host: Netlify, Vercel, GitHub Pages, or your own server.
