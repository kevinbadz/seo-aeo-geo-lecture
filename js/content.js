// ============================================================
//  Lecture content: slides (HTML), narration scripts, quiz.
//  Edit narration text here to change what the avatar says.
// ============================================================

const A = 'assets/';
const vid = (n) => `<video class="anim" src="${A}anim-${n}.mp4" autoplay loop muted playsinline></video>`;

export const COURSE = {
  title: '2026 AI Content Strategy',
  subtitle: 'SEO · AEO · GEO — A New Approach to AI-driven Visibility',
  team: 'Digital & Analytics',
  passMark: 80,
  // Learners must sign in with an email on one of these domains.
  emailDomains: ['agcpowerholdingscorp.com'],
  // Paste your Google Apps Script "Web app" URL here (see README.md) so every
  // finished quiz is sent to your Google Sheet. Leave '' to keep results local only.
  resultsEndpoint: 'https://script.google.com/macros/s/AKfycbySKVEOlnaLldMVHMCoKBtVdNdtDxginj6N2e8VwXp-nNqBtZrnLOfRGEEgdNAmHSna/exec',
};

const CORE_SLIDES = [
  // 1 ─────────────────────────────────────────────
  {
    title: '2026 AI Content Strategy',
    html: `
      <div class="s-hero">
        <div class="s-hero-text">
          <span class="kicker">Digital Marketing Training · Digital &amp; Analytics</span>
          <h1>2026 <em>AI Content</em> Strategy</h1>
          <h3>A New Approach to AI-driven Visibility</h3>
          <p>Digital marketing is how we reach, engage and convert our audience online — and search is where most of that journey starts. Search behavior is shifting; this lecture shows how to adapt.</p>
          <div class="stat-pill"><b>25%</b><span>of all Google searches now trigger an AI Overview — even higher for informational queries.</span></div>
        </div>
        <div class="s-hero-art">${vid('image14')}</div>
      </div>`,
    narration: [
      'Hello and welcome to our digital marketing training! I am your lecturer for today.',
      'Digital marketing is how we reach, engage and convert our audience online, through search, social media, email, content and data. Every article we publish, every post we share, and every report we read is part of it.',
      'And at the center of digital marketing is search, because that is where people go when they want answers, and where they discover our brands and our stories.',
      'That is why today\'s topic is our 2026 AI Content Strategy. Search is changing fast. Today, around twenty five percent of all Google searches trigger an AI Overview, and for informational queries that number is even higher.',
      'So in this session we will look at a new approach to AI-driven visibility: what is shifting, why it matters, and exactly how to adapt our content so both people and AI engines pick it up.',
      'Stay with me until the end, because there is a short quiz waiting for you.',
    ],
  },
  // 2 ─────────────────────────────────────────────
  {
    title: 'How AEO & GEO is Different from SEO',
    html: `
      <span class="kicker">The Evolution of Search Intelligence</span>
      <h2>How AEO &amp; GEO is Different from SEO</h2>
      <p class="lead">Understanding the distinction between SEO, AEO and GEO is crucial for an effective content strategy.</p>
      <div class="cmp">
        <div class="cmp-col seo"><h4>SEO</h4><small>Search Engine Optimization</small>
          <dl><dt>Goal</dt><dd>Rank high in traditional SERPs to grow organic traffic</dd>
          <dt>Target</dt><dd>Google &amp; Bing</dd>
          <dt>Focus</dt><dd>Keyword-rich articles &amp; technical site elements</dd>
          <dt>Ranking factors</dt><dd>On-page SEO, backlinks, page speed, mobile</dd></dl></div>
        <div class="cmp-col aeo"><h4>AEO</h4><small>Answer Engine Optimization</small>
          <dl><dt>Goal</dt><dd>Give direct answers for zero-click results</dd>
          <dt>Target</dt><dd>Featured Snippets, PAA boxes, voice assistants</dd>
          <dt>Focus</dt><dd>Concise FAQs &amp; step-by-step guides</dd>
          <dt>Ranking factors</dt><dd>Schema markup, clear headings, concise summaries</dd></dl></div>
        <div class="cmp-col geo"><h4>GEO</h4><small>Generative Engine Optimization</small>
          <dl><dt>Goal</dt><dd>Be a primary source for generative AI</dd>
          <dt>Target</dt><dd>ChatGPT, Perplexity, Google AI</dd>
          <dt>Focus</dt><dd>High-authority, well-structured data for AI ingestion</dd>
          <dt>Ranking factors</dt><dd>E-E-A-T, full topical coverage, clear attribution</dd></dl></div>
      </div>`,
    narration: [
      'Let us start with the basics: how are AEO and GEO different from SEO?',
      'SEO, or Search Engine Optimization, is what we know well. Its goal is to rank high in traditional search results on Google and Bing, using keyword-rich content, backlinks, page speed and mobile responsiveness.',
      'AEO, Answer Engine Optimization, is about giving the direct answer. It targets featured snippets, People Also Ask boxes and voice assistants, the so called zero-click results. Its tools are concise FAQs, step-by-step guides, schema markup, clear headings and short summaries.',
      'And GEO, Generative Engine Optimization, is about becoming a primary source for generative AI, like ChatGPT, Perplexity and Google AI. Here what matters most is E-E-A-T, full topical coverage, and clear attribution.',
    ],
  },
  // 3 ─────────────────────────────────────────────
  {
    title: 'On-Page Optimization',
    html: `
      <span class="kicker">Precision Signaling</span>
      <h2>On-Page Optimization</h2>
      <p class="lead">Fine-tuning individual pages so your HTML gives a clear, unambiguous map to both humans and AI answer engines.</p>
      <div class="grid3">
        <div class="card"><b>Meta Title</b><span>50 – 60 characters, including the keyword</span></div>
        <div class="card"><b>Meta Description</b><span>140 – 160 characters, including the keyword</span></div>
        <div class="card"><b>Heading Hierarchy</b><span>Logical H1 → H3 flow; H2s answer user-intent questions</span></div>
        <div class="card"><b>URL Structure / Slug</b><span>Short, descriptive, lowercase, words separated by hyphens</span></div>
        <div class="card"><b>Image Alt Text</b><span>Descriptive, keyword-rich context for accessibility &amp; image SEO</span></div>
        <div class="card"><b>Internal &amp; External Links</b><span>Descriptive anchor text that builds topical authority</span></div>
      </div>`,
    narration: [
      'Next, on-page optimization. This is the process of fine-tuning each page so it ranks higher and earns more relevant traffic. In 2026 it means your HTML must give a clear map to both humans and AI.',
      'Your meta title should be fifty to sixty characters, including the keyword. Your meta description should be one hundred forty to one hundred sixty characters, again with the keyword.',
      'Use a logical heading hierarchy from H1 down to H3, and make your H2s directly answer the questions users are asking.',
      'Keep URL slugs short, descriptive and lowercase, with hyphens between words. Write descriptive, keyword-rich alt text for images. And use descriptive anchor text in your internal and external links to build topical authority.',
    ],
  },
  // 4 ─────────────────────────────────────────────
  {
    title: 'The Rise of Zero-Click Search',
    html: `
      <span class="kicker">Timeline</span>
      <h2>The Rise of AI Answer Engines</h2>
      <div class="split">
        <ol class="timeline">
          <li><b>Nov 2022</b> ChatGPT brings conversational AI to the mainstream</li>
          <li><b>2022 – 2023</b> Perplexity AI — a citation-focused answer engine</li>
          <li><b>Feb 2023</b> Bing Copilot — LLMs built directly into Bing search</li>
          <li><b>Mar 2023</b> Google Bard / Gemini — Google's conversational AI</li>
          <li><b>May 2024</b> Google AI Overviews — AI summaries inside standard results</li>
        </ol>
        <div class="big-stat"><b>56% → 69%</b><span>Share of new searches ending with <em>no website click</em> by May 2025, since AI Overviews launched.</span></div>
      </div>`,
    narration: [
      'How did we get here? Let us look at the timeline.',
      'In November 2022, ChatGPT brought conversational AI to the mainstream. Perplexity AI followed, becoming popular in 2023 as a citation-focused answer engine.',
      'In February 2023 Microsoft launched Bing Copilot, putting large language models right inside Bing. In March 2023, Google answered with Bard, now Gemini. And in May 2024, Google AI Overviews put AI summaries directly into normal search results.',
      'The result? By May 2025, searches ending without any website click rose from fifty six percent to nearly sixty nine percent. People are getting their answers without visiting our sites.',
    ],
  },
  'BRAND_CASE_STUDY', // ← the chosen brand's case-study slides are inserted here (see BRANDS below)
  // 11 ────────────────────────────────────────────
  {
    title: 'The Gold Standard: E-E-A-T',
    html: `
      <span class="kicker">Continuous Performance Learning</span>
      <h2>The Gold Standard: E-E-A-T</h2>
      <p class="lead">Google's Search Quality Raters use E-E-A-T to judge if a page is helpful and relevant — the framework for long-term organic growth and user confidence.</p>
      <div class="eeat">
        <div><i>E</i><b>Experience</b><span>First-hand, real-world involvement with the topic.</span><small>Personal insight · Visual evidence · Subject matter</small></div>
        <div><i>E</i><b>Expertise</b><span>A high level of knowledge or skill in the field.</span><small>Credentials · Depth of content · Clear value</small></div>
        <div><i>A</i><b>Authoritativeness</b><span>A reputation as a go-to source for specific information.</span><small>Citations · Brand recognition · Consistent quality</small></div>
        <div class="trust"><i>T</i><b>Trustworthiness</b><span>The most critical pillar: safe, honest and reliable.</span><small>Transparency · Security · Fact-checking</small></div>
      </div>`,
    narration: [
      'So how do we earn those citations? It starts with the gold standard: E-E-A-T.',
      'Experience means first-hand, real-world involvement with the topic, shown through personal insight and visual evidence. Expertise means a high level of knowledge or skill, shown through credentials, depth of content and clear value.',
      'Authoritativeness means building a reputation as a go-to source, through citations, brand recognition and consistent quality.',
      'And Trustworthiness is the most critical pillar of all. The site must be safe, honest and reliable, through transparency, security and fact-checking.',
    ],
  },
  // 12 ────────────────────────────────────────────
  {
    title: 'Ideal Content Structure',
    html: `
      <div class="s-section">
        <span class="kicker">Part Two</span>
        <h1>Ideal Content Structure</h1>
        <p>Our Content Creation &amp; Optimization Checklist.</p>
      </div>`,
    narration: [
      'Now for the practical part: the ideal content structure. This is our content creation and optimization checklist. Let us go through it step by step.',
    ],
  },
  // 13 ────────────────────────────────────────────
  {
    title: 'Semantic HTML & the Answer Box',
    html: `
      <span class="kicker">Search Optimization Reinvented</span>
      <h2>Semantic HTML &amp; the Answer Box</h2>
      <p class="lead">Semantic HTML gives your content <em>meaning</em>, not just presentation — helping engines understand hierarchy and importance.</p>
      <div class="split">
        <div class="card tall"><b>The Rules</b>
          <ul><li>One <code>H1</code> per page (the title)</li><li><code>H2</code>s organize the main chapters</li><li><code>H3</code>s break down complex details</li><li>Lists and tables for scannability</li></ul></div>
        <div class="card tall accent"><b>The “Answer Box” Structure</b>
          <ul><li>Use question-based headings, e.g. “What is the fashion industry?”</li><li>Place a <b>40–60 word direct answer</b> right below the heading</li><li>Follow with a bulleted list or comparison table for information density</li></ul></div>
      </div>`,
    narration: [
      'First, semantic HTML. Semantic HTML gives meaning to your content, not just presentation. Using the right tags helps search engines understand what is important.',
      'The rules are simple: one H1 per page, which is the title. H2s organize the main chapters. H3s break down complex details. And use lists and tables to make content scannable.',
      'Then use the answer box structure. Write question-based headings, like, what is the fashion industry? Directly below, place a forty to sixty word direct answer. Then follow up with a bulleted list or a comparison table for information density.',
    ],
  },
  // 14 ────────────────────────────────────────────
  {
    title: 'TL;DR / Quick Take',
    html: `
      <div class="split">
        <div>
          <span class="kicker">Chunk-level Retrieval Unit — perfect for AI</span>
          <h2>TL;DR / Quick Take</h2>
          <div class="card"><b>Action</b><span>Write a 2–3 sentence summary of the whole article immediately after the introduction.</span></div>
          <div class="card accent"><b>Why</b><span>Humans appreciate the respect for their time. AI engines love lifting concise summaries as direct answers (AEO).</span></div>
        </div>
        <div class="art">${vid('image20')}</div>
      </div>`,
    narration: [
      'Second, the TL;DR, or quick take.',
      'The action: write a two to three sentence summary of the whole article, immediately after the introduction.',
      'Why? Humans appreciate the respect for their time, and AI engines love lifting concise summaries as direct answers. It is a chunk-level retrieval unit, perfect for AI.',
    ],
  },
  // 15 ────────────────────────────────────────────
  {
    title: 'Pro-Tips & Information Gain',
    html: `
      <div class="split">
        <div>
          <span class="kicker">E-E-A-T Principle · Information Gain</span>
          <h2>Pro-Tips</h2>
          <p class="lead">How to beat the robots? <b>Be intensely human.</b></p>
          <div class="card"><b>Action</b><span>Add a “Pro-Tip” or personal anecdote to every article to stand out from generic content.</span></div>
          <div class="card accent"><b>Why</b><span>Personal stories, proprietary data and unique insights are things AI can't generate.</span></div>
        </div>
        <div class="art">${vid('image18')}</div>
      </div>`,
    narration: [
      'Third, pro-tips. How do we beat the robots? By being intensely human.',
      'Add a pro-tip or a personal anecdote to every article, to set it apart from generic content.',
      'Include personal stories, proprietary data, or unique insights that AI cannot generate. This is called information gain, and it directly supports the experience and expertise in E-E-A-T.',
    ],
  },
  // 16 ────────────────────────────────────────────
  {
    title: 'FAQs & the Fan-Out Technique',
    html: `
      <div class="split">
        <div>
          <span class="kicker">Anticipate the next question</span>
          <h2>FAQs</h2>
          <div class="card"><b>Action</b><span>Add a “Frequently Asked Questions” section at the bottom with <b>exactly 5 questions</b>, in Q&amp;A format.</span></div>
          <div class="card"><b>Why</b><span>Voice and AI search involve follow-up questions — FAQs capture those long-tail queries.</span></div>
          <div class="card"><b>Tip</b><span>Keep answers factual, concise and direct.</span></div>
          <div class="card accent"><b>The Fan-Out Technique</b><span>Broadcasting one user question to multiple databases or AI models at once to find the most accurate answer fastest.</span></div>
        </div>
        <div class="art">${vid('image17')}</div>
      </div>`,
    narration: [
      'Fourth, FAQs. Add a frequently asked questions section at the bottom of the article, in a question and answer format. Our rule: always exactly five questions. Not three, not ten. Five.',
      'Why? Conversational search, on voice and AI, often involves follow-up questions. An FAQ captures those long-tail queries. Keep every answer factual, concise and direct.',
      'This connects to the fan-out technique, where one user question is broadcast to multiple databases or AI models at once, to find the most accurate answer in the shortest time. Your FAQ helps you show up in those fanned-out queries.',
    ],
  },
  // 17 ────────────────────────────────────────────
  {
    title: 'Author Bio',
    html: `
      <div class="split">
        <div>
          <span class="kicker">The Strategy</span>
          <h2>Author Bio</h2>
          <p class="lead">Verifies the authority signal — building E-E-A-T through AI-readable signals.</p>
          <div class="card"><b>Optimized Action Checklist</b>
            <ul><li>Use charts to quantify expertise (e.g. career milestones)</li><li>Annotate proof-of-work screenshots to show verified skills</li><li>Deploy <b>Person Schema (JSON-LD)</b> to make credentials machine-readable</li><li>Link to verified authority entities (LinkedIn, industry mentions)</li></ul></div>
          <div class="card accent"><b>Why it works</b><span>Increases “Entity Salience” and makes you a preferred source for AI citations and answers (AEO/GEO).</span></div>
        </div>
        <div class="art">${vid('image21')}</div>
      </div>`,
    narration: [
      'Fifth, the author bio. A strong author bio verifies your authority signal, building E-E-A-T through signals AI can read.',
      'Use charts to show expertise, like career milestones. Annotate proof-of-work screenshots to demonstrate verified skills. Deploy Person schema in JSON-LD to make credentials machine-readable. And link to verified authority entities like LinkedIn and industry mentions.',
      'Why does it work? It increases entity salience, and establishes the author as a preferred source for AI citations and answers.',
    ],
  },
  // ── WordPress walkthrough ───────────────────────
  {
    title: 'Apply It in WordPress',
    html: `
      <div class="s-section">
        <span class="kicker">Part Three · Hands-on</span>
        <h1>Apply It in WordPress</h1>
        <p>A step-by-step walkthrough of optimizing a real article in our WordPress dashboard (example: Vogue Philippines).</p>
      </div>`,
    narration: [
      'Now let us put it all into practice. In this part, I will walk you through optimizing a real article inside our WordPress dashboard, step by step.',
    ],
  },
  {
    title: 'Step 1 — Log in & Find Your Post',
    html: `
      <span class="kicker">Step 1</span>
      <h2>Log in &amp; Find Your Post</h2>
      <div class="steps-row">
        <figure><img class="shot" src="${A}wp-login.webp" alt="WordPress login page"><figcaption>Log in at the site's admin login page</figcaption></figure>
        <figure><img class="shot" src="${A}wp-dashboard.webp" alt="WordPress dashboard with the Posts menu open"><figcaption>Dashboard → <b>Posts</b> → All Posts</figcaption></figure>
        <figure><img class="shot" src="${A}wp-posts.webp" alt="All Posts list in WordPress"><figcaption>Open the article (draft, scheduled or published)</figcaption></figure>
      </div>`,
    narration: [
      'Step one: log in to the WordPress admin with your own account.',
      'From the dashboard, hover over Posts in the left menu and click All Posts.',
      'Here you will see every article with its status, like published, draft or scheduled. Click the title of the article you want to optimize to open it in the editor.',
    ],
  },
  {
    title: 'Step 2 — Meta Title & Description in AIOSEO',
    html: `
      <span class="kicker">Step 2 · All in One SEO → Search Appearance</span>
      <h2>Meta Title &amp; Meta Description</h2>
      <img class="shot" src="${A}wp-aioseo.webp" alt="All in One SEO search appearance panel with SERP preview, post title and meta description fields">
      <div class="chips"><span>Use the <b>SERP Preview</b> to check how it looks on Google</span><span>Title within <b>600 px</b> · 50–60 characters</span><span>Description up to <b>160</b> characters</span></div>`,
    narration: [
      'Step two: scroll down to the All in One SEO box, and open the Appearance tab, also called Search Appearance.',
      'At the top is the SERP preview. It shows exactly how your article will look on Google, on desktop and on mobile.',
      'In the Post Title field, write your meta title. Watch the counter: it should stay within six hundred pixels, which is about fifty to sixty characters, and include your keyword. In this example, What Is Flow State and How Do I Achieve It, uses three hundred ninety eight pixels.',
      'Then write the meta description below it, up to one hundred sixty characters, again with the keyword. This one is one hundred twenty six characters, so there is still room to add more detail.',
    ],
  },
  {
    title: 'Step 3 — Slug & Image Alt Text',
    html: `
      <span class="kicker">Step 3 · Post settings</span>
      <h2>URL Slug &amp; Featured Image Alt Text</h2>
      <div class="steps-row two">
        <figure><img class="shot tall" src="${A}wp-sidebar.webp" alt="Post settings sidebar showing the slug"><figcaption>Sidebar → <b>Slug</b>: short, lowercase, hyphens<br><code>how-to-achieve-flow-state</code></figcaption></figure>
        <figure><img class="shot" src="${A}wp-featured-image.webp" alt="Featured image media library with an empty alt text field"><figcaption>Featured image → <b>Alt Text</b> is empty here — fill it with a descriptive, keyword-rich sentence</figcaption></figure>
      </div>`,
    narration: [
      'Step three: open the Post settings sidebar on the right. Find the Slug field. Keep it short, lowercase and separated by hyphens, like, how to achieve flow state.',
      'Next, click the featured image to open the media library. Look at the Alt Text field on the right. In this example it is empty, which is a missed opportunity.',
      'Write a descriptive, keyword-rich alt text that explains what is in the image, for example: a woman in a white outfit dancing freely, illustrating flow state. Do the same for every image inside the article.',
    ],
  },
  {
    title: 'Step 4 — Add an FAQ Section',
    html: `
      <span class="kicker">Step 4 · Block editor</span>
      <h2>Add an FAQ Section</h2>
      <div class="steps-row two">
        <figure><img class="shot" src="${A}wp-inserter.webp" alt="WordPress block inserter showing Advanced Accordion and Heading blocks"><figcaption>Click <b>+</b> → add a <b>Heading 2</b> “Frequently Asked Questions”, then an <b>Advanced Accordion</b></figcaption></figure>
        <figure><img class="shot" src="${A}wp-faq.webp" alt="Example of a published FAQ section with questions and short answers"><figcaption><b>Always 5 items</b> · one question per item · short, factual, direct answers</figcaption></figure>
      </div>`,
    narration: [
      'Step four: add the FAQ section at the bottom of the article.',
      'Click the plus button to open the block inserter. Add a Heading two that says Frequently Asked Questions, then add an Advanced Accordion block below it.',
      'Add exactly five accordion items, one question in each, written the way people actually ask it. Keep each answer short, factual and direct, just like this example.',
      'Finally, check your headings, add your TL;DR and pro-tip, confirm the author bio, and then update or publish the post.',
    ],
  },
  // 18 ────────────────────────────────────────────
  {
    title: 'Frequently Asked Questions',
    html: `
      <span class="kicker">Expert Insights</span>
      <h2>Frequently Asked Questions</h2>
      <div class="faq">
        <div><i>01</i><b>When did AEO become important?</b><span>It surged in 2024–2025 with ChatGPT and Google AI Overviews. With 45%+ of searches ending in zero-clicks, AEO is essential.</span></div>
        <div><i>02</i><b>Is AEO replacing SEO?</b><span>No — it is an evolution. SEO drives traffic; AEO provides the direct answer inside the engine to build authority.</span></div>
        <div><i>03</i><b>Why care about GEO and AEO now?</b><span>AI brand mentions are as valuable as clicks. Not cited by ChatGPT or Gemini? You don't exist for AI-reliant decision-makers.</span></div>
        <div><i>04</i><b>How is success defined in a zero-click world?</b><span>By <b>Citation Share</b> — how often our brand is surfaced and credited inside AI responses.</span></div>
        <div><i>05</i><b>What is the Golden Rule for AEO content?</b><span>Be authoritative and conversational: structured data plus direct, natural-language answers.</span></div>
      </div>`,
    narration: [
      'Let us close the way every good article should: with five frequently asked questions.',
      'When did AEO become important? It surged in 2024 and 2025 after ChatGPT and Google AI Overviews went mainstream. With over forty five percent of searches now ending in zero clicks, AEO is essential.',
      'Is AEO replacing SEO? No. AEO is an evolution of SEO. SEO drives traffic to your site, while AEO provides the direct answer inside the search engine to build authority.',
      'Why care now? Because AI brand mentions are now as valuable as website clicks. If your brand is not cited by ChatGPT or Gemini, you effectively do not exist for millions of AI-reliant decision makers.',
      'How do we define success in a zero-click world? By citation share: how often our brand is surfaced and credited in AI responses.',
      'And the golden rule for AEO content: be authoritative and conversational. Use structured data and direct, natural language answers.',
      'That is the end of the lecture. Thank you for listening! Now, let us see what you learned. Click Start Quiz when you are ready.',
    ],
  },
];

// ============================================================
//  BRANDS — writers pick their brand on the start screen.
//  Each brand's `caseStudy` slides are inserted after the
//  "Rise of AI Answer Engines" slide. To add a brand, copy the
//  Vogue entry, change id/name, and write its slides.
// ============================================================
export const BRANDS = [
  {
    id: 'vogue-ph',
    name: 'Vogue Philippines',
    site: 'vogue.ph',
    plate: 'VOGUE',          // word on the lectern nameplate
    look: 'vogue',           // lecturer style (see LOOKS in js/avatar.js)
    caseStudy: [
      {
        title: 'Vogue Philippines — 12 Months in Google Search',
        html: `
          <div class="brand-head"><div class="wordmark">VOGUE<small>Philippines</small></div><div><span class="kicker">Case study · vogue.ph · Google Search Console</span><h2>12 Months in Google Search</h2></div></div>
          <img class="shot" src="${A}vogue-gsc-12m.webp" alt="Google Search Console performance for vogue.ph over the last 12 months">
          <div class="chips"><span><b>339K</b> clicks</span><span><b>30.5M</b> impressions</span><span>CTR <b>1.1%</b></span><span>Avg. position <b>6.9</b></span></div>`,
        narration: [
          'Now let us look at our own numbers. This is Google Search Console for Vogue Philippines, covering the last twelve months, from November 2025 to November 2026.',
          'Vogue appeared in Google search results thirty point five million times, and earned three hundred thirty nine thousand clicks. Our average position is six point nine, so we are usually on the first page.',
          'But look at the click-through rate: only one point one percent. That means for every one hundred people who see us on Google, only about one clicks.',
          'This is the zero-click effect. People see us, but many get their answer right on the results page, or from an AI summary. Our job as writers is to win both: a meta title and description that earn the click, and an answer-first structure that earns the AI mention.',
        ],
      },
      {
        title: 'Vogue Philippines — Google AI Features',
        html: `
          <div class="brand-head"><div class="wordmark">VOGUE<small>Philippines</small></div><div><span class="kicker">Case study · Generative AI features (beta) · last 6 months</span><h2>How Vogue Shows Up in Google's AI Features</h2></div></div>
          <img class="shot" src="${A}vogue-gsc-ai.webp" alt="Google Search Console generative AI features report for vogue.ph, last 6 months">
          <div class="chips"><span><b>24.8K</b> clicks from AI features</span><span><b>1.8M</b> impressions</span><span>CTR <b>1.4%</b> — higher than our 1.1% overall</span></div>`,
        narration: [
          'Search Console now has a report just for Google\'s generative AI features. Here are the last six months for Vogue Philippines.',
          'Our pages were shown in AI features one point eight million times, and earned twenty four point eight thousand clicks. And the click-through rate is one point four percent, which is higher than our overall one point one percent.',
          'The trend is going up, with the biggest spike in mid November. Our top page here is The Mythical Creatures of Forgotten Island, with over fifteen hundred clicks and more than ninety five thousand impressions.',
          'The lesson is clear. When AI picks our content, readers do click through. So every article should be easy for AI to understand and quote: clear headings, direct answers, a quick take, and a five-question FAQ.',
        ],
      },
    ],
  },
  {
    id: 'allure-ph',
    name: 'Allure Philippines',
    site: 'allure.ph',
    plate: 'allure',
    look: 'allure',
    caseStudy: [
      {
        title: 'Allure Philippines — 12 Months in Google Search',
        html: `
          <div class="brand-head"><div class="wordmark wordmark-allure">allure<small>Philippines</small></div><div><span class="kicker">Case study · allure.ph · Google Search Console</span><h2>12 Months in Google Search</h2></div></div>
          <img class="shot" src="${A}allure-gsc-12m.webp" alt="Google Search Console performance for allure.ph over the last 12 months">
          <div class="chips"><span><b>51.6K</b> clicks</span><span><b>15.8M</b> impressions</span><span>CTR <b>0.3%</b></span><span>Avg. position <b>5.7</b></span></div>`,
        narration: [
          'Now let us look at our own numbers. This is Google Search Console for Allure Philippines, covering the last twelve months, from November 2025 to November 2026.',
          'Allure appeared in Google search results fifteen point eight million times, and earned fifty one point six thousand clicks. Our average position is five point seven, so we usually show up on the first page.',
          'But the click-through rate is only zero point three percent. That means for every one thousand people who see us on Google, only about three click.',
          'Look at the chart, too. Since September our impressions have dropped, but our daily clicks held steady, and even grew a little. That tells us our best articles still earn the click.',
          'This is the zero-click effect. People see beauty answers right on the results page, or in an AI summary. Our job as writers is to win both: a meta title and description that earn the click, and an answer-first structure that earns the AI mention.',
        ],
      },
      {
        title: 'Allure Philippines — Google AI Features',
        html: `
          <div class="brand-head"><div class="wordmark wordmark-allure">allure<small>Philippines</small></div><div><span class="kicker">Case study · Generative AI features (beta) · last 6 months</span><h2>How Allure Shows Up in Google's AI Features</h2></div></div>
          <img class="shot" src="${A}allure-gsc-ai.webp" alt="Google Search Console generative AI features report for allure.ph, last 6 months">
          <div class="chips"><span><b>5.65K</b> clicks from AI features</span><span><b>1.59M</b> impressions</span><span>CTR <b>0.4%</b> — higher than our 0.3% overall</span></div>`,
        narration: [
          'Search Console now has a report just for Google\'s generative AI features. Here are the last six months for Allure Philippines.',
          'Our pages were shown in AI features one point five nine million times, and earned five point six five thousand clicks. The click-through rate is zero point four percent, which is higher than our overall zero point three percent.',
          'Our AI impressions dropped in August and again in September, but the clicks from AI features held steady, at about twenty to fifty a day.',
          'The lesson: when AI picks our content, readers do click through, so every lost AI mention is lost traffic. Make every article easy for AI to understand and quote: clear headings, direct answers, a quick take, and a five-question FAQ.',
        ],
      },
    ],
  },
];

export function slidesFor(brandId) {
  const brand = BRANDS.find((b) => b.id === brandId) || BRANDS[0];
  return CORE_SLIDES.flatMap((s) => (s === 'BRAND_CASE_STUDY' ? brand.caseStudy : [s]));
}

// ============================================================
//  QUIZ — basic on-page checklist for writers.
//  Short, plain questions; one clearly correct answer each.
//  `a` = index of the correct option (options are shuffled at runtime).
// ============================================================
export const QUIZ = [
  { q: 'What should every meta title include?', tag: 'Meta title: keyword', o: ['The main keyword', 'Your name', 'Emojis', 'The publish date'], a: 0,
    why: 'Put the main keyword in your meta title so readers and Google know what the article is about.' },
  { q: 'About how long should a meta title be?', tag: 'Meta title: length', o: ['10–20 characters', '50–60 characters', '200 characters'], a: 1,
    why: 'Aim for 50–60 characters, including the keyword.' },
  { q: 'About how long should a meta description be?', tag: 'Meta description: length', o: ['20–30 characters', '140–160 characters', '500 characters'], a: 1,
    why: 'Aim for 140–160 characters, including the keyword.' },
  { q: 'Which URL slug is written correctly?', tag: 'URL slug', o: ['/how-to-achieve-flow-state', '/How_To_Achieve_Flow_State', '/post?id=48213'], a: 0,
    why: 'Slugs should be short, lowercase, and use hyphens between words.' },
  { q: 'How many H1 headings should an article have?', tag: 'H1: how many', o: ['One (the title)', 'Three', 'One in every section'], a: 0,
    why: 'Use one H1 (the title), H2s for the main sections, and H3s for the smaller details.' },
  { q: 'What are H2 headings used for?', tag: 'H2: purpose', o: ['The main sections of the article', 'Image captions', 'The author\'s name'], a: 0,
    why: 'H2s organize the main sections. Writing them as questions readers ask works best.' },
  { q: 'Which H2 heading is the most helpful?', tag: 'H2: question style', o: ['What Is Flow State?', 'Part 2', 'More Info'], a: 0,
    why: 'Question headings match what people search for, which helps both Google and AI tools find your answer.' },
  { q: 'What should come right after a question heading?', tag: 'Answer after heading', o: ['A short, direct answer', 'A long story first', 'Only a photo'], a: 0,
    why: 'Answer the question directly right away (about 40–60 words), then add the details.' },
  { q: 'What is alt text for?', tag: 'Alt text: purpose', o: ['Describing an image for readers and search engines', 'Adding a photo credit only', 'Making the image load faster'], a: 0,
    why: 'Alt text describes the image. It helps accessibility and image search.' },
  { q: 'Which alt text is better for a photo of a dancer in a flow state article?', tag: 'Alt text: writing it', o: ['Woman in a white outfit dancing freely', 'IMG_2041.webp', 'photo'], a: 0,
    why: 'Describe what is in the image in plain words. Don\'t use file names or single words.' },
  { q: 'Which link text is better?', tag: 'Link text', o: ['our skincare routine guide', 'click here'], a: 0,
    why: 'Descriptive link text tells readers (and Google) where the link goes.' },
  { q: 'What is a TL;DR or Quick Take?', tag: 'TL;DR', o: ['A 2–3 sentence summary near the top', 'A list of hashtags', 'The photo credits'], a: 0,
    why: 'Add a 2–3 sentence summary right after the introduction. Readers save time, and AI tools can quote it.' },
  { q: 'How do you make your article stand out from AI-written content?', tag: 'Pro-tip / own insight', o: ['Add a pro-tip or personal insight', 'Repeat the keyword many times', 'Make it as long as possible'], a: 0,
    why: 'Add something only you can give: a pro-tip, personal experience, or an expert quote.' },
  { q: 'How many questions should the FAQ section have?', tag: 'FAQ: 5 questions', o: ['5', '2', '10'], a: 0,
    why: 'Always 5 questions, each with a short, clear answer.' },
  { q: 'Where do you add the meta title and meta description in WordPress?', tag: 'WordPress: SEO box', o: ['In the All in One SEO box', 'In the article\'s first paragraph', 'In the image caption'], a: 0,
    why: 'Use the All in One SEO box (Search Appearance) below the post editor.' },
];
