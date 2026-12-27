/*
 * Workflow Loss Dashboard for solvingworkflows.com
 *
 * Use:
 *   <script src="/workflow-loss-dashboard.js" defer></script>
 *   <workflow-loss-dashboard></workflow-loss-dashboard>
 *
 * Optional attributes:
 *   contact-url    where the button leads if no message box is on the page (default "/#contact")
 *   message-field  CSS selector of the message box to fill (default "#contact textarea")
 *   accent         any CSS color, replaces the blue
 *   mode           "team" (default) or "owner", to open on "My own time"
 *   no-download    hides the download button
 *   fee-share      your example fee as a percent of first-year savings (default 25). 0 hides the pricing box.
 *
 * The "Add this to my message" button first sends an "estimate" event with the text in event.detail.text.
 * If the page handles it, call event.preventDefault() and nothing else happens.
 *
 * It stores nothing and sends nothing. Styles are isolated, so it can't affect the rest of the page.
 */
{
  // ---------- 1. Example figures and first steps: edit freely ----------
  const PRESETS = {
    trades: { name: 'Trades and home services',
      pay: 28, benefits: 20, days: 240, people: 6, minutes: 25,
      mistakes: 4, fixHours: 3, fixCash: 120,
      inquiries: 60, missed: 20, comeBack: 40, close: 35, sale: 900, margin: 35,
      software: 90, billing: 60000, late: 12, interest: 9, fees: 0 },
    office: { name: 'Professional office',
      pay: 32, benefits: 20, days: 240, people: 5, minutes: 30,
      mistakes: 5, fixHours: 1.5, fixCash: 40,
      inquiries: 25, missed: 15, comeBack: 50, close: 30, sale: 2000, margin: 50,
      software: 220, billing: 50000, late: 15, interest: 9, fees: 0 },
    shop: { name: 'Shop or online store',
      pay: 19, benefits: 20, days: 240, people: 4, minutes: 30,
      mistakes: 15, fixHours: 0.75, fixCash: 35,
      inquiries: 200, missed: 15, comeBack: 50, close: 20, sale: 110, margin: 40,
      software: 160, billing: 8000, late: 10, interest: 9, fees: 0 },
  };
  // Employer payroll taxes, Vermont, 2027. Review every January (and July for the state unemployment rate).
  const TAX = {
    socialSecurity: 6.2, socialSecurityCap: 192300, // ssa.gov
    medicare: 1.45,                                 // no cap
    federalUnemployment: 0.6, federalCap: 7000,     // after the usual 5.4% credit
    stateUnemployment: 1.0, stateCap: 16100,        // Vermont new-employer rate; yours is on your state notice
    childCare: 0.44,                                // Vermont Child Care Contribution, employer pays all of it
    hoursPerYear: 2080,                             // full-time, used only for the yearly caps
  };
  const payrollTax = pay => { // percent of pay, one decimal
    const year = pay * TAX.hoursPerYear;
    if (!year) return 0;
    const dollars = TAX.socialSecurity * Math.min(year, TAX.socialSecurityCap) + TAX.medicare * year
      + TAX.federalUnemployment * Math.min(year, TAX.federalCap)
      + TAX.stateUnemployment * Math.min(year, TAX.stateCap) + TAX.childCare * year;
    return Math.round(dollars / year * 10) / 10;
  };
  const COMMON = { recover: 50, oneTime: 0, ongoing: 0, ownHours: 6, ownWeeks: 48, ownRate: 75 };

  const TEAM = [
    ['pay', 'Average hourly pay ($)', 'Before taxes and benefits'],
    ['tax', 'Employer payroll taxes (%)', 'Worked out from pay for Vermont, 2027. Change it if yours differs.', 100],
    ['benefits', 'Benefits and workers\u2019 comp (%)', 'Insurance, retirement, paid time off', 200],
    ['days', 'Working days per year', '', 366],
  ];
  const LEAKS = [
    { id: 'own', mode: 'owner', name: 'Your own time on admin',
      about: 'Repetitive work you do yourself: invoicing, scheduling, chasing, retyping.',
      fields: [['ownHours', 'Hours you spend on it each week', '', 100], ['ownWeeks', 'Working weeks per year', '', 53],
        ['ownRate', 'What an hour of your time is worth ($)', 'The value of the work you would do instead']],
      start: 'For one week, write down each admin task you repeat and how long it takes. The one that shows up most often is the one to fix first.' },
    { id: 'time', name: 'Time lost to manual work',
      about: 'Retyping, searching, waiting and chasing. Leave out time spent fixing mistakes, which is counted next.',
      fields: [['people', 'People affected'], ['minutes', 'Minutes each person loses per day', '', 480]],
      start: 'Pick one task that several people repeat. For one week, have each person note the minutes it takes. That turns this estimate into a measurement.' },
    { id: 'rework', name: 'Mistakes and rework',
      about: 'Wrong orders, retyped figures, return visits, corrected invoices.',
      fields: [['mistakes', 'Mistakes that need fixing per month'], ['fixHours', 'Staff hours to fix each one'],
        ['fixCash', 'Other cost of each one ($)', 'Credits, materials, shipping']],
      start: 'Keep a two-week tally of every correction and where it began. Most rework usually traces back to one or two handoffs.' },
    { id: 'leads', name: 'Missed or slow replies to customers',
      about: 'New inquiries that go cold because nobody answered in time.',
      fields: [['inquiries', 'New inquiries per month', 'Calls, emails and forms'], ['missed', 'Missed or answered too late (%)', '', 100],
        ['comeBack', 'Of those, share who buy from you anyway (%)', '', 100], ['close', 'Inquiries you normally win (%)', '', 100],
        ['sale', 'Average sale ($)'], ['margin', 'Gross profit on a sale (%)', 'What is left after direct costs', 100]],
      start: 'Compare last month\u2019s missed-call log and inbox with the jobs you booked. An automatic reply that offers a time to talk is often the cheapest first fix.' },
    { id: 'billing', name: 'Slow invoicing and payment',
      about: 'The cost of waiting for money you have already earned, plus late fees you pay.',
      fields: [['billing', 'Amount invoiced per month ($)'], ['late', 'Avoidable days of delay', 'Late to send, late to be paid', 365],
        ['interest', 'Your yearly borrowing rate (%)', 'Credit line or card', 100], ['fees', 'Late fees you pay per month ($)']],
      start: 'Check how many days pass between finishing work and sending the invoice. That part of the delay is entirely in your control.' },
    { id: 'software', name: 'Unused or duplicate software',
      about: 'Subscriptions nobody uses, or that overlap with a tool you already own.',
      fields: [['software', 'Cost per month ($)']],
      start: 'List every subscription with its owner, number of users and renewal date. Cancel anything without an owner.' },
  ];

  // ---------- 2. The equations ----------
  function calculate(v, on = {}, mode = 'team') {
    const use = id => (on[id] === false || (id === 'own') !== (mode === 'owner') ? 0 : 1);
    const p = k => v[k] / 100;
    const rate = v.pay * (1 + p('tax') + p('benefits'));
    const timeHours = use('time') * v.people * v.minutes * v.days / 60;
    const fixHours = use('rework') * v.mistakes * 12 * v.fixHours;
    const fixCash = use('rework') * v.mistakes * 12 * v.fixCash;
    const lostSales = use('leads') * v.inquiries * 12 * p('missed') * p('close') * (1 - p('comeBack'));
    const tiedUp = use('billing') * v.billing * 12 / 365 * v.late;
    const ownHours = use('own') * v.ownHours * v.ownWeeks;
    const leaks = {
      own: ownHours * v.ownRate,
      time: timeHours * rate,
      rework: fixHours * rate + fixCash,
      leads: lostSales * v.sale * p('margin'),
      billing: tiedUp * p('interest') + use('billing') * v.fees * 12,
      software: use('software') * v.software * 12,
    };
    const hours = ownHours + timeHours + fixHours;
    const staff = leaks.own + (timeHours + fixHours) * rate;
    const cash = fixCash + leaks.billing + leaks.software;
    const total = staff + cash + leaks.leads;
    const payback = yearly => {
      const net = yearly - v.ongoing;
      return net > 0 ? v.oneTime / (net / 12) : Infinity;
    };
    const scenario = (name, share) => {
      const value = total * share;
      return { name, share, value, firstYear: value - v.oneTime - v.ongoing, months: payback(value) };
    };
    const r = p('recover');
    return { rate, hours, leaks, staff, cash, profit: leaks.leads, total, lostSales, tiedUp,
      scenarios: [scenario('Cautious', r / 2), scenario('Your figure', r), scenario('Hopeful', Math.min(1, r * 1.25))],
      cashMonths: payback(cash * r) };
  }

  // ---------- 3. Display ----------
  const shareName = n => ({ 20: 'one fifth', 25: 'one quarter', 33: 'one third', 50: 'half' })[Math.floor(n)] || n + '%';
  const whole = n => Math.round(n).toLocaleString('en-US');
  const money = n => (Math.round(n) < 0 ? '\u2212$' : '$') + whole(Math.abs(n));
  const rough = n => { // two meaningful digits, since this is an estimate
    if (n < 100) return money(n);
    const s = 10 ** (Math.floor(Math.log10(n)) - 1);
    return money(Math.round(n / s) * s);
  };
  const months = m => !isFinite(m) ? 'Not reached' : m < 1 ? 'Under 1 month' : m > 120 ? 'Over 10 years'
    : `${m < 10 ? m.toFixed(1).replace(/\.0$/, '') : whole(m)} month${m.toFixed(1) === '1.0' ? '' : 's'}`;

  const CSS = `
:host{--ink:#111827;--soft:#475569;--line:#dbe3ea;--edge:#64748b;--accent:#0369a1;--deep:#0c4a6e;--tint:#e8f4fb;
 display:block;container-type:inline-size;color:var(--ink);font-family:inherit;font-size:16px;line-height:1.5;text-align:left}
*{box-sizing:border-box;min-width:0}
h2,h3,p,table,dl,dd{margin:0}
h2,h3{font-family:"Plus Jakarta Sans",inherit,system-ui,sans-serif;font-weight:600;line-height:1.2;letter-spacing:-.01em}
h3{font-size:21px;margin-bottom:12px}
.wrap{display:grid;gap:24px;grid-template-columns:minmax(0,1fr)}
.total{background:var(--deep);color:#fff;border-radius:10px;padding:24px}
.total h2{font-size:18px}
.big{font:600 clamp(42px,13cqi,64px)/1.05 "Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-.03em;margin:8px 0 4px}
.total dl{display:grid;gap:10px;margin-top:20px;padding-top:16px;border-top:1px solid #ffffff40}
.total dl div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px}
.total dt{font-weight:600}.total dd{font-weight:600;font-variant-numeric:tabular-nums}
.total dd.note{grid-column:1/-1;font-weight:400;font-size:14px;color:#d8ebf7}
.box{border:1px solid var(--line);border-radius:10px;padding:20px;background:#fff}
.row{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));align-items:start}
.how a{overflow-wrap:anywhere}
[hidden]{display:none!important}
.modes{border:0;margin:0 0 18px;padding:0;display:flex;flex-wrap:wrap;gap:10px}.modes legend{padding:0;margin-bottom:8px;font-weight:600;font-size:15px}
.modes label{display:flex;align-items:center;gap:8px;min-height:46px;padding:0 12px;border:1px solid var(--line);border-radius:4px;cursor:pointer}
.modes label:has(:checked){border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}.modes input{width:18px;height:18px;margin:0;accent-color:var(--accent)}
details.more{margin-top:14px}.more summary{display:flex;align-items:center;min-height:44px;font-weight:600;font-size:15px;color:var(--accent)}.more summary::before{content:"+ ";white-space:pre}.more[open] summary::before{content:"\\2212 "}
.nocost :is(th,td):nth-child(n+3){display:none}
label{display:block;font-weight:600;font-size:15px}
input[type=text],select{display:block;width:100%;height:46px;margin-top:6px;padding:0 12px;font:inherit;font-weight:400;font-size:16px;
 color:inherit;background:#fff;border:1px solid var(--edge);border-radius:4px}
input[aria-invalid=true]{border:2px solid #b91c1c}
.hint{display:block;font-weight:400;font-size:13px;color:var(--soft);margin-top:4px}
.err{color:#b91c1c;font-weight:600}
.leaks{margin-top:24px}
details.leak{border-top:1px solid var(--line)}details.leak:last-child{border-bottom:1px solid var(--line)}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.leak summary{display:grid;grid-template-columns:minmax(0,1fr) auto 14px;gap:8px 12px;align-items:center;padding:14px 0;font-weight:600}
.leak summary::after{content:"";width:8px;height:8px;border:solid var(--soft);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-3px,-3px);grid-column:3;grid-row:1}
.leak[open] summary::after{transform:rotate(225deg)}
.amt{font-variant-numeric:tabular-nums}
.track{grid-column:1/-1;height:12px;background:var(--tint);border-radius:0 4px 4px 0;overflow:hidden}
.track i{display:block;height:100%;width:0;background:var(--accent);border-radius:0 4px 4px 0;transition:width .25s}
.body{padding:2px 0 20px}.body>p{color:var(--soft);font-size:15px;margin-bottom:14px}
.body .also{margin:14px 0 0;color:var(--ink)}
.check{display:flex;gap:10px;align-items:center;min-height:44px;margin-top:8px;font-weight:400}
.check input{width:20px;height:20px;accent-color:var(--accent);margin:0}
input[type=range]{width:100%;height:44px;margin:0;accent-color:var(--accent)}
table{width:100%;border-collapse:collapse;margin:16px 0 12px;font-size:14px;font-variant-numeric:tabular-nums}
th,td{text-align:right;padding:9px 0 9px 8px;border-bottom:1px solid var(--line);font-weight:400;vertical-align:top}
th:first-child{text-align:left;padding-left:0;font-weight:600}thead th{font-weight:600;color:var(--soft);font-size:13px;border-bottom:2px solid var(--ink)}
.fine{font-size:14px;color:var(--soft)}
.deal{border:2px solid var(--accent);border-radius:10px;padding:20px;background:#fff}
.deal dl{margin:14px 0}.deal dl div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;padding:10px 0;border-bottom:1px solid var(--line)}
.deal dd{font-weight:600;font-variant-numeric:tabular-nums}.deal .keep{font-weight:600}.deal .keep dd{font-size:21px;line-height:1.2}
.deal p+p{margin-top:10px}
.first{background:var(--tint);border-radius:10px;padding:20px}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}
button{font:inherit;font-weight:600;min-height:46px;padding:10px 18px;border-radius:4px;border:2px solid var(--ink);background:#fff;color:var(--ink);cursor:pointer}
button.main{background:var(--ink);color:#fff}button:hover{border-color:var(--accent)}button.main:hover{background:var(--accent)}
.say{margin-top:12px;font-weight:600}.say:empty{display:none}
a{color:var(--accent)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.how summary{font-weight:600;min-height:32px}.how summary::before{content:"+ ";color:var(--accent)}.how[open] summary::before{content:"\\2212 "}
.how ul{margin:12px 0;padding-left:20px;color:var(--soft);font-size:15px}.how li{margin-bottom:8px}.how b{color:var(--ink)}
@container (min-width:820px){
 .wrap{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:28px;grid-template-rows:auto auto auto auto 1fr}
 .enter{grid-column:1;grid-row:1/span 5;align-self:start}.total,.back,.deal,.first{grid-column:2}.how{grid-column:1/-1}
 .total,.box,.first,.deal{padding:28px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}`;

  const field = ([k, label, hint]) => `<label>${label}<input type="text" inputmode="decimal" autocomplete="off" id="${k}" aria-describedby="${k}-h">
    <span class="hint" id="${k}-h" data-hint="${hint || ''}">${hint || ''}</span></label>`;

  const HTML = `<div class="wrap">
<section class="total" aria-labelledby="t"><h2 id="t"></h2>
 <p class="big" id="total"></p><p id="perMonth"></p>
 <dl><div><dt id="staffName"></dt><dd id="staff"></dd><dd class="note" id="staffNote"></dd></div>
 <div class="team"><dt>Money spent</dt><dd id="cash"></dd><dd class="note">Fixes, fees, interest and unused software</dd></div>
 <div class="team"><dt>Profit missed</dt><dd id="profit"></dd><dd class="note" id="profitNote"></dd></div></dl></section>

<section class="box enter"><h3>Enter your numbers</h3>
 <fieldset class="modes"><legend>What would you like to estimate?</legend><label><input type="radio" name="mode" value="team" checked>My business</label><label><input type="radio" name="mode" value="owner">My own time</label></fieldset>
 <label class="team">Start from an example<select id="preset">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}<option value="custom" hidden>Your own figures</option></select>
 <span class="hint" id="sample"></span></label>
 <div class="row team" style-gap>${field(TEAM[0])}</div>
 <details class="more team"><summary>Adjust taxes, benefits and working days</summary><div class="row">${TEAM.slice(1).map(field).join('')}</div></details>
 <div class="leaks">${LEAKS.map(l => `<details class="leak" id="d-${l.id}"${['own', 'time'].includes(l.id) ? ' open' : ''}><summary><span>${l.name}</span><span class="amt" id="a-${l.id}"></span><span class="track"><i id="b-${l.id}"></i></span></summary>
  <div class="body"><p>${l.about}</p><div class="row">${l.fields.map(field).join('')}</div><p class="also" id="n-${l.id}"></p>
  <label class="check team"><input type="checkbox" id="on-${l.id}" checked>Count this in my total</label></div></details>`).join('')}</div></section>

<section class="box back" id="back"><h3>What you might get back</h3>
 <label>Share you could realistically recover: <span id="recoverOut"></span><input type="range" id="recover" min="5" max="90" step="5"></label>
 <details class="more"><summary>Add what a fix would cost</summary><div class="row">${[['oneTime', 'One-time cost ($)'], ['ongoing', 'Yearly cost after that ($)']].map(field).join('')}</div></details>
 <table><thead><tr><th scope="col">Outcome</th><th scope="col">Per year</th><th scope="col">First year after costs</th><th scope="col">Pays back in</th></tr></thead><tbody id="rows"></tbody></table>
 <p class="fine" id="cashNote"></p></section>

<section class="deal" id="deal"><h3>Priced by the job. You decide how big.</h3>
 <p>You choose the savings to go after, using the slider above. The price is set from that number.</p>
 <dl><div><dt>Yearly savings you choose to go after</dt><dd id="dealGoal"></dd></div>
 <div><dt id="dealFeeName"></dt><dd id="dealFee"></dd></div>
 <div class="keep"><dt>You keep in the first year</dt><dd id="dealKeep"></dd></div>
 <div><dt>You keep each year after, if the savings hold</dt><dd id="dealLater"></dd></div></dl>
 <p><b>Ongoing support is optional.</b> If you don\u2019t need it, you don\u2019t pay for it.</p>
 <p class="fine" id="dealNote"></p></section>

<section class="first"><h3 id="startHead"></h3><p id="startText"></p>
 <div class="acts"><button class="main" id="send">Add this to my message</button><button id="copy">Copy summary</button><button id="download">Download</button><button id="reset">Reset</button></div>
 <p class="say" id="say" role="status"></p></section>

<details class="box how"><summary>How this estimate works</summary><ul>
 <li><b>My own time</b> = hours per week \u00d7 working weeks \u00d7 what an hour of your time is worth.</li>
 <li><b>Hourly cost</b> = pay \u00d7 (1 + payroll taxes + benefits and workers\u2019 comp).</li>
 <li><b>Payroll taxes</b> are the employer\u2019s share only, at 2027 rates: Social Security 6.2% on the first $192,300 a person earns, Medicare 1.45%, federal unemployment 0.6% on the first $7,000, Vermont unemployment 1% on the first $16,100, and Vermont\u2019s Child Care Contribution 0.44%. We assume full-time work. The 1% is Vermont\u2019s rate for most new employers; established businesses have their own rate, which can be much higher. (<a href="https://www.ssa.gov/OACT/COLA/cbb.html">Social Security</a>, <a href="https://labor.vermont.gov/unemployment-insurance/ui-employers/unemployment-tax-rates">Vermont unemployment</a>, <a href="https://tax.vermont.gov/business/child-care-contribution">Child Care Contribution</a>)</li>
 <li><b>Benefits</b> start at 20%, a cautious assumption for a small business. Across US private employers, benefits and workers\u2019 comp averaged about 34% of wages in September 2026 (<a href="https://www.bls.gov/news.release/archives/ecec_12162026.htm">Bureau of Labor Statistics</a>).</li>
 <li><b>Time lost</b> = people \u00d7 minutes per day \u00f7 60 \u00d7 working days \u00d7 hourly cost.</li>
 <li><b>Mistakes</b> = mistakes per month \u00d7 12 \u00d7 (hours to fix \u00d7 hourly cost + other cost).</li>
 <li><b>Missed replies</b> = inquiries per month \u00d7 12 \u00d7 share missed \u00d7 share you normally win \u00d7 share who don\u2019t come back \u00d7 average sale \u00d7 gross profit. It counts profit, not sales.</li>
 <li><b>Slow payment</b> = amount invoiced per year \u00f7 365 \u00d7 avoidable days \u00d7 borrowing rate, plus late fees. The money itself still arrives, so only the cost of waiting is counted.</li>
 <li><b>Unused software</b> = cost per month \u00d7 12.</li>
 <li><b>What you might get back</b> = total \u00d7 the share you choose. Cautious uses half that share. Hopeful uses a quarter more, up to 100%.</li>
 <li><b>Payback</b> = one-time cost \u00f7 (yearly amount recovered \u2212 yearly cost) \u00d7 12.</li>
 <li><b>Example price</b> = the yearly savings you choose to go after \u00d7 the share shown. It covers one job, paid once.</li>
 <li><b>Left out on purpose:</b> stress, lost focus and \u201copportunity cost.\u201d They are real, but adding them would count the same hours twice.</li></ul>
 <p class="fine">All amounts are before income tax. Staff time you recover is capacity. It becomes cash only if it cuts overtime, avoids a hire or goes to paid work. The example figures are made up, not client results. This is an estimate, not a quote, a guarantee or financial advice. Your numbers stay in your browser.</p></details></div>`;

  const FIELDS = [...TEAM, ...LEAKS.flatMap(l => l.fields), ['oneTime'], ['ongoing']];

  class WorkflowLossDashboard extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = HTML.replace(' style-gap', ' id="team"');
      const text = CSS + '#team{margin-top:18px}#recoverOut{font-weight:600}.back .row{margin-top:8px}';
      try { const s = new CSSStyleSheet(); s.replaceSync(text); root.adoptedStyleSheets = [s]; }
      catch { const s = document.createElement('style'); s.textContent = text; root.prepend(s); }
      if (this.getAttribute('accent')) this.style.setProperty('--accent', this.getAttribute('accent'));
      this.$ = id => root.getElementById(id);
      this.v = {};
      this.modeNow = 'team';
      if (this.hasAttribute('no-download')) this.$('download').hidden = true;
      this.load('trades');
      if (this.getAttribute('mode') === 'owner') this.mode = 'owner';

      root.addEventListener('input', e => {
        const t = e.target;
        if (t.name === 'mode') return this.mode = t.value;
        if (t.id === 'preset') return this.load(t.value);
        if (t.type === 'text' || t.type === 'range') this.read(t);
        if (t.type === 'text' && this.modeNow === 'team' && !['oneTime', 'ongoing'].includes(t.id)) this.own();
        this.draw();
      });
      this.$('reset').onclick = () => { this.load(this.base); this.$('say').textContent = 'Example figures restored.'; };
      this.$('copy').onclick = () => this.copy('Summary copied.');
      this.$('send').onclick = () => this.send();
      this.$('download').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['\uFEFF' + this.summary().replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }));
        a.download = 'workflow-loss-estimate.txt'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        this.$('say').textContent = 'Download requested. The file stays on your device.';
      };
    }

    get feeShare() {
      const n = Number(this.getAttribute('fee-share') ?? 25);
      return n >= 0 && n <= 100 ? n : 25;
    }
    get mode() { return this.modeNow; }
    set mode(m) {
      this.modeNow = m === 'owner' ? 'owner' : 'team';
      this.shadowRoot.querySelector(`[name=mode][value=${this.modeNow}]`).checked = true;
      this.$('say').textContent = '';
      this.draw();
    }

    load(key) {
      this.base = key;
      Object.assign(this.v, COMMON, PRESETS[key]);
      this.v.tax = payrollTax(this.v.pay);
      this.taxAuto = true;
      for (const [k] of FIELDS) { this.$(k).value = this.v[k].toLocaleString('en-US'); this.flag(k, ''); }
      this.$('recover').value = this.v.recover;
      for (const l of LEAKS) this.$('on-' + l.id).checked = true;
      this.$('preset').value = key;
      this.$('sample').textContent = 'These are made-up example figures. Replace them with yours.';
      this.$('say').textContent = '';
      this.draw();
    }
    own() { this.$('preset').value = 'custom'; this.$('sample').textContent = 'Check any example figures you haven\u2019t changed yet.'; }

    flag(k, msg) {
      const h = this.$(k + '-h'), i = this.$(k);
      i.setAttribute('aria-invalid', !!msg);
      h.textContent = msg || h.dataset.hint; h.classList.toggle('err', !!msg);
    }
    read(t) {
      if (t.type === 'range') { this.v[t.id] = +t.value; return; }
      const raw = t.value.replace(/[$,%\s]/g, ''), n = raw === '' ? 0 : Number(raw);
      const max = (FIELDS.find(f => f[0] === t.id) || [])[3] || 1e9;
      if (!isFinite(n) || n < 0) this.flag(t.id, 'Enter a number, 0 or higher');
      else if (n > max) this.flag(t.id, `Enter ${max.toLocaleString('en-US')} or less`);
      else { this.v[t.id] = n; this.flag(t.id, t.id === 'minutes' && n > 120 ? 'Over 2 hours a day for everyone. Is that right?' : '');
        if (t.id === 'tax') this.taxAuto = false; // the visitor's own rate wins from here on
        if (t.id === 'pay' && this.taxAuto) { this.v.tax = payrollTax(n); this.$('tax').value = this.v.tax; }
      }
    }

    draw() {
      const $ = this.$, v = this.v, on = {}, owner = this.modeNow === 'owner';
      for (const e of this.shadowRoot.querySelectorAll('.team')) e.hidden = owner;
      for (const l of LEAKS) $('d-' + l.id).hidden = (l.mode === 'owner') !== owner;
      $('t').textContent = owner ? 'What your admin time may cost you each year' : 'What these problems may cost you each year';
      $('staffName').textContent = owner ? 'Your time' : 'Staff time';
      $('back').classList.toggle('nocost', !v.oneTime && !v.ongoing);
      for (const l of LEAKS) on[l.id] = $('on-' + l.id).checked;
      const r = this.result = calculate(v, on, this.modeNow);
      $('total').textContent = rough(r.total);
      $('perMonth').textContent = `About ${rough(r.total / 12)} a month`;
      $('staff').textContent = money(r.staff);
      $('staffNote').textContent = `${whole(r.hours)} hours, or ${whole(r.hours / 8)} eight-hour days`;
      $('cash').textContent = money(r.cash);
      $('profit').textContent = money(r.profit);
      $('profitNote').textContent = `Roughly ${whole(r.lostSales)} lost sales a year`;
      const top = Math.max(...Object.values(r.leaks));
      for (const l of LEAKS) {
        $('a-' + l.id).textContent = on[l.id] ? money(r.leaks[l.id]) : 'Not counted';
        $('b-' + l.id).style.width = top ? r.leaks[l.id] / top * 100 + '%' : '0';
      }
      $('n-time').textContent = `One hour of work costs you about $${r.rate.toFixed(2)}.`;
      $('n-billing').textContent = r.tiedUp ? `About ${rough(r.tiedUp)} is tied up while you wait. That isn\u2019t counted as a loss.` : '';
      $('recoverOut').textContent = v.recover + '%';
      $('rows').innerHTML = r.scenarios.map(s => `<tr><th scope="row">${s.name}<span class="hint">${+(s.share * 100).toFixed(1)}%</span></th><td>${money(s.value)}</td><td>${v.oneTime || v.ongoing ? money(s.firstYear) : '\u2013'}</td><td>${v.oneTime ? months(s.months) : '\u2013'}</td></tr>`).join('');
      $('cashNote').textContent = owner ? 'Recovered time is room for other work. It isn\u2019t cash by itself.' : v.oneTime
        ? `Counting only money spent, not staff time or missed profit, payback is: ${months(r.cashMonths).toLowerCase()}.`
        : 'Add what a fix would cost to see how soon it would pay for itself.';
      const share = this.feeShare, goal = r.scenarios[1].value, fee = goal * share / 100;
      $('deal').hidden = !share || !goal;
      $('dealGoal').textContent = money(goal);
      $('dealFeeName').textContent = `Example price for the job, ${shareName(share)} of that`;
      $('dealFee').textContent = money(fee);
      $('dealKeep').textContent = money(Math.round(goal) - Math.round(fee));
      $('dealLater').textContent = money(goal);
      $('dealNote').textContent = `This is an example, not a quote. We agree on realistic savings and a price in writing before any work starts. ${owner ? 'These savings are' : `About ${rough(r.staff * this.v.recover / 100)} of these savings is`} time, which isn\u2019t cash by itself. Software and optional support cost extra and are listed separately.`;
      this.lead = r.total ? LEAKS.reduce((a, b) => r.leaks[b.id] > r.leaks[a.id] ? b : a) : null;
      $('startHead').textContent = this.lead ? `Start with: ${this.lead.name.toLowerCase()}` : 'Add a few numbers to begin';
      $('startText').textContent = this.lead ? (owner ? '' : `It is ${Math.round(r.leaks[this.lead.id] / r.total * 100)}% of your total. `) + this.lead.start : 'Your largest cost and a first step will show here.';
    }

    summary() {
      const r = this.result, m = r.scenarios;
      return [`Workflow loss estimate: about ${rough(r.total)} a year`,
        ...LEAKS.filter(l => r.leaks[l.id] > 0).map(l => `- ${l.name}: ${money(r.leaks[l.id])}`),
        this.modeNow === 'owner' ? `${whole(r.hours)} hours a year, or ${whole(r.hours / 8)} eight-hour days`
          : `Staff time ${money(r.staff)} (${whole(r.hours)} hours), money spent ${money(r.cash)}, profit missed ${money(r.profit)}`,
        `Possible recovery: ${money(m[0].value)} to ${money(m[1].value)} a year`,
        ...(this.feeShare && r.total ? [`Savings I want to go after: ${money(m[1].value)} a year (${this.v.recover}% of the total)`,
          `Example price for the job at ${shareName(this.feeShare)}: ${money(m[1].value * this.feeShare / 100)} (example, not a quote)`] : []),
        ...(this.v.oneTime ? [`Payback at ${this.v.recover}% recovery: ${months(m[1].months).toLowerCase()}`] : []),
        'Rough estimate from my own figures.'].join('\n');
    }
    async copy(ok) {
      try { await navigator.clipboard.writeText(this.summary()); this.$('say').textContent = ok; return true; }
      catch { this.$('say').textContent = 'Your browser blocked copying. Please take a screenshot instead.'; return false; }
    }
    async send() {
      const e = new CustomEvent('estimate', { detail: { text: this.summary() }, bubbles: true, cancelable: true });
      if (!this.dispatchEvent(e)) { this.$('say').textContent = 'Added to the review request form. Nothing has been sent.'; return; }
      const box = document.querySelector(this.getAttribute('message-field') || '#contact textarea');
      if (box) {
        // Replace an earlier estimate instead of adding a second one; keep what the visitor typed.
        const typed = this.sent ? box.value.replace(this.sent, '').trim() : box.value.trim();
        this.sent = this.summary();
        box.value = (typed ? typed + '\n\n' : '') + this.sent;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.scrollIntoView({ block: 'center' }); box.focus({ preventScroll: true });
        this.$('say').textContent = 'Added to your message.';
        return;
      }
      if (await this.copy('Summary copied. ')) {
        const a = document.createElement('a');
        a.href = this.getAttribute('contact-url') || '/#contact';
        a.textContent = 'Open the contact form and paste it in';
        this.$('say').append(a);
      }
    }

    // For a host page that wants to keep or restore entries
    get state() { return { v: { ...this.v }, mode: this.modeNow, base: this.base, taxAuto: this.taxAuto, own: this.$('preset').value === 'custom', off: LEAKS.filter(l => !this.$('on-' + l.id).checked).map(l => l.id) }; }
    set state(s) {
      if (!PRESETS[s?.base]) return;
      this.load(s.base);
      for (const [k] of FIELDS) if (isFinite(s.v?.[k])) { this.v[k] = s.v[k]; this.$(k).value = s.v[k].toLocaleString('en-US'); }
      if (s.v?.recover) this.$('recover').value = this.v.recover = s.v.recover;
      for (const id of s.off || []) if (this.$('on-' + id)) this.$('on-' + id).checked = false;
      if (s.taxAuto === false) this.taxAuto = false;
      if (s.own) this.own();
      this.mode = s.mode;
    }
  }
  WorkflowLossDashboard.calculate = calculate;
  WorkflowLossDashboard.payrollTax = payrollTax;
  if (!customElements.get('workflow-loss-dashboard')) customElements.define('workflow-loss-dashboard', WorkflowLossDashboard);
}
