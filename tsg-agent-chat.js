/*!
 * TSG Agent Q&A widget
 * Drop-in chat bubble that answers prospective agents' questions about
 * TSG Premier Realty and compares TSG with other brokerages.
 *
 * Embed (Squarespace: Settings > Advanced > Code Injection > Footer):
 *   <script src="https://YOUR-HOST/tsg-agent-chat.js" defer><\/script>   (drop the backslash)
 *
 * Optional overrides, placed BEFORE the script tag:
 *   window.TSG_CHAT_CONFIG = { openOnLoad: false };   (inside its own script tag)
 *
 * No server needed. All answers come from the knowledge base below.
 * Edit CONFIG when fees or terms change; every answer reads from it.
 */
(function () {
  "use strict";
  if (window.__tsgChatLoaded) return;
  window.__tsgChatLoaded = true;

  /* ------------------------------------------------------------------ *
   * CONFIG: the facts every answer uses. Change them here only.
   * Specific commission plans are intentionally NOT listed: prospects
   * are sent to TSG to discuss options.
   * ------------------------------------------------------------------ */
  var CONFIG = Object.assign(
    {
      brand: "TSG Premier Realty",
      dre: "01888601",
      states: "California and Georgia",
      hq: "4465 Granite Drive, Suite 1019, Rocklin, CA 95677",
      contactEmail: "info@tsgpremier.com",
      bookingUrl: "", // e.g. a Calendly link; leave blank to hide
      site: "https://tsgpremier.com",
      incomeBuilderUrl: "https://tsgpremier.com/income-builder",
      years: 16,
      closings: "1,000+",
      onboarding: "24 to 48 hours",

      advertisedSplit: 85, // the split shown in calculator examples (as on the website)
      cap: 14000, // TSG company dollar per year before an agent caps
      capResets: "on your join anniversary",
      ownDealFeePct: 0.2, // admin fee on agent-owned purchases/sales, % of price
      incomeBuilderPct: 4,
      gciRate: 0.025, // assumed commission rate used in all examples

      // Airtable automation webhook ("When webhook received"). Each question the
      // bot can't answer is POSTed here. Leave blank to turn logging off.
      logUrl: "https://hooks.airtable.com/workflows/v1/genericWebhook/appj21utjcosuUeYn/wflC1SOoNy7vpGffj/wtr3ZGCC2luGdcOBy",

      loadFont: true, // adds Poppins from Google Fonts if the page doesn't already load it

      openOnLoad: false,
      position: "right", // "right" or "left"
    },
    window.TSG_CHAT_CONFIG || {}
  );

  /* ------------------------------------------------------------------ *
   * Traditional-brokerage example (illustration only; names no brokerage).
   * ------------------------------------------------------------------ */
  // A generic traditional split used only for illustration in the calculator.
  var TRAD = { brokerPct: 30, royaltyPct: 6 };

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */
  function money(n) {
    var r = Math.round(n);
    return (r < 0 ? "-$" : "$") + Math.abs(r).toLocaleString("en-US");
  }
  function short(n) {
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e3) return "$" + Math.round(n / 1e3) + "K";
    return money(n);
  }
  var IB = CONFIG.incomeBuilderPct;
  var FALLBACK = "<p>Please contact us at <span class=\"c-val\" style=\"display:inline\">" + CONFIG.contactEmail + "</span></p>";
  var TALK = '<p class="cta">Splits and plans depend on your business. <b>Email us and we\'ll walk you through your options.</b></p>';

  /* ------------------------------------------------------------------ *
   * Knowledge base. Each intent: keywords (weight 1) and strong
   * keywords (weight 3). Highest score wins. `a` returns HTML.
   * ------------------------------------------------------------------ */
  var INTENTS = [
    {
      id: "reach",
      strong: ["backup", "back up broker", "vacation", "unreachable", "can't reach", "cant reach", "out of town", "unavailable", "not available", "no one answers", "nobody answers", "sick", "what if you're away", "if adam", "if mark"],
      kw: ["away", "reach", "available"],
      a: function () {
        return "<p><b>We're reachable just about anywhere.</b> It's never been a problem with no one responding. Same-day response is always our goal, and email works as well as a phone call.</p>";
      },
      chips: ["How fast do you respond?", "Talk to us"],
    },
    {
      id: "legal",
      strong: ["legal question", "legal questions", "legal help", "legal advice", "legal team", "in-house legal", "attorney", "lawyer", "legal hotline", "car legal", "legal resource", "legal support"],
      kw: ["legal", "law", "counsel"],
      a: function () {
        return "<p>The <b>C.A.R. legal Q&amp;As</b> have been our go-to source for nearly all potential matters.</p>" +
          '<p class="fine">E&amp;O insurance is covered by TSG at no extra fee.</p>';
      },
      chips: ["Is E&O included?", "How fast do you respond?"],
    },
    {
      id: "connect",
      strong: ["isolated", "other agents", "other tsg agents", "meet other agents", "connect with", "network with", "agent community", "community", "lonely", "on an island", "testimonial", "references"],
      kw: ["connect", "peers", "colleagues", "network"],
      a: function () {
        return "<p>Want to talk shop with other TSG agents? <b>We'll put you in touch with each other on request.</b></p>" +
          "<p>For help and guidance, we're a phone call or an email away.</p>" + contactCard();
      },
      chips: ["How fast do you respond?", "Isn't TSG too small?"],
    },
    {
      id: "small",
      strong: ["never heard of", "small brokerage", "smaller brokerage", "too small", "name recognition", "brand recognition", "take me seriously", "take you seriously", "other agents think", "cooperating agents", "escrow companies", "work with you", "financially", "go out of business", "close down", "get sold", "gets sold", "tsg closes", "you close", "shut down", "go under", "so small", "why so small", "why are you small", "lesser known", "less known", "big brokerage", "larger brokerage"],
      kw: ["small", "unknown", "reputation", "credible", "credibility", "big", "larger", "stable", "stability", "risk"],
      a: function () {
        return "<p><b>Smaller is by design, and it works in your favor.</b></p><ul>" +
          "<li><b>Proven:</b> " + CONFIG.closings.replace("+", "") + "+ transactions closed over " + CONFIG.years + "+ years, and growing into multiple states.</li>" +
          "<li><b>Respected:</b> others in the industry enjoy working with TSG agents to get their deals done.</li>" +
          "<li><b>Lower cost:</b> we don't pay for traditional middle management or offices nobody uses anymore, and we pass those savings on to you.</li>" +
          "<li><b>Privately owned:</b> no private equity owner, no merger, and we never pressure agents with quotas.</li>" +
          "<li><b>Responsive and flexible:</b> we pride ourselves on being more responsive and flexible than many larger traditional brokerages.</li></ul>" +
          "<p>Your clients hire you, not a logo. TSG stands behind you so your name is the one they remember.</p>";
      },
      chips: ["Can I use my own brand?", "How fast do you respond?", "What's the catch?"],
    },
    {
      id: "quota",
      strong: ["quota", "quotas", "pressure", "sales targets", "production goals", "minimum sales", "pushy", "production minimum", "production minimums", "minimum production", "minimum number of deals", "how many deals do i have to", "how many deals do i need", "required to close", "have to close", "minimum", "minimums", "production requirement", "required production", "required level", "level of production"],
      kw: ["target", "goal", "require"],
      a: function () {
        return "<p><b>No.</b> TSG is privately owned and never pressures agents with quotas or production minimums. Sell what fits your life this year.</p>";
      },
      chips: ["Can I stay part-time?", "Can I be referral-only?"],
    },
    {
      id: "relocation",
      strong: ["relocation", "relocating", "out of area", "out-of-area", "referral network", "corporate referrals", "client moving", "moving to another", "agents in other", "refer a client", "need an agent in"],
      kw: ["moving", "relocate", "across the country", "network"],
      a: function () {
        return "<p>We have TSG agents all around for possible referrals, and we're growing into multiple states.</p>" +
          "<p>Client moving somewhere we don't cover? We set up a written referral fee agreement with a brokerage in that market, so you still get paid.</p>";
      },
      chips: ["Same split on leases?", "Which states?"],
    },
    {
      id: "guidance",
      strong: ["respond", "response time", "email questions", "have to call", "email or call", "call or email", "get back to me", "reach you", "answer my questions", "mid-deal", "mid deal", "problem with a deal", "deal goes sideways", "goes wrong", "falls apart", "dispute", "guide", "guidance", "how do you help", "stuck on a deal", "experience"],
      kw: ["problem", "issue", "question", "stuck", "urgent", "help", "advice"],
      a: function () {
        return "<p><b>Same-day response is always our goal.</b> We respond as soon as we can, and email questions work as well as phone calls.</p>" +
          "<p>We share our experience with you on every deal. We know no one gets paid unless a deal makes it across the finish line.</p>" +
          '<p class="fine">For the paperwork itself, nearly all TSG agents work with an experienced TC from our network.</p>';
      },
      chips: ["Who pays the TC?", "I'm a newer agent", "Talk to us"],
    },
    {
      id: "forms",
      strong: ["forms", "templates", "contract forms", "checklists", "scripts", "zipforms", "car forms", "purchase agreement form", "where do i get forms"],
      kw: ["form", "template", "checklist"],
      a: function () {
        return "<p>Standard forms come from your Realtor association or MLS, the same contracts and disclosures every agent in your market uses.</p>" +
          "<p>For the tricky paperwork, an experienced TC from our network is your best bet. Nearly all TSG agents work with one.</p>";
      },
      chips: ["Who pays the TC?", "Do I need to join the MLS?"],
    },
    {
      id: "rejoin",
      strong: ["rejoin", "join back", "come back to tsg", "time away", "take time off", "take a break", "leave and come back", "come back later", "ebbs", "slow market", "market is slow", "market slows", "success story", "agents do well", "life happens"],
      kw: ["break", "pause", "slow", "market", "later", "success"],
      a: function () {
        return "<p><b>The market ebbs and flows, and so does life.</b> We've had agents do well, take some time away to tend to other matters, and join back with TSG when a deal or two came their way.</p>" +
          "<p>No contract and no clawbacks makes that easy. Step away when you need to; the door stays open.</p>";
      },
      chips: ["Can I stay part-time?", "Can I be referral-only?", "How do I join?"],
    },
    {
      id: "highvol",
      strong: ["high volume", "high-volume", "top producer", "trust tsg", "why should i trust", "trust you", "my closings", "big producer", "mega agent", "lots of deals"],
      kw: ["trust", "volume", "producer", "oversight", "closings"],
      a: function () {
        return "<p><b>Great question, and one we take seriously.</b> High-volume agents don't need more oversight. They need a brokerage that stays out of their way while covering what actually matters. That's exactly how we operate.</p><ul>" +
          "<li><b>" + CONFIG.years + "+ years, over " + CONFIG.closings.replace("+", "") + " transactions</b>, privately owned, no quotas</li>" +
          "<li>Compliance, E&amp;O and broker-of-record duties handled behind the scenes</li>" +
          "<li>Your split is capped at " + money(CONFIG.cap) + ". After that you keep 100% until your join anniversary</li>" +
          "<li>Your own brand and team name, and no clawbacks if you ever leave</li>" +
          "<li>Same-day response is always our goal</li></ul>" + TALK;
      },
      chips: ["Run my numbers", "Can I bring my team?", "What's the catch?"],
    },
    {
      id: "escrowpay",
      strong: ["paid from escrow", "paid directly from escrow", "paid through escrow", "paid by escrow", "pay me from escrow", "pay me directly", "paid directly", "direct from escrow", "directly from escrow", "escrow pay me", "escrow pays", "escrow pay", "commission demand", "cda", "paid at closing", "get paid at closing", "paid at close", "paid out of escrow", "escrow disburse", "escrow disbursement", "title pay me", "paid by title", "paid from title"],
      kw: ["escrow", "directly", "demand", "title"],
      a: function () {
        return "<p><b>Yes.</b> You can be paid directly from escrow with an accurate and completed commission demand form, which is provided by TSG.</p>";
      },
      chips: ["How fast do I get paid?", "What do I upload after closing?"],
    },
    {
      id: "payday",
      strong: ["get paid", "how fast", "paid after closing", "when do i get paid", "commission check", "payout", "direct deposit", "funds clear", "how soon", "how quickly"],
      kw: ["paid", "check", "wire", "disburse", "money"],
      a: function () {
        return "<p><b>We pay you as soon as the commission funds clear.</b> We know you need your money.</p>";
      },
      chips: ["What do I upload after closing?", "Any other fees?"],
    },
    {
      id: "closing",
      strong: ["closing items", "closing docs", "closing documents", "upload", "file review", "who reviews", "review my", "documents due", "after closing", "turn in", "submit my file", "compliance review"],
      kw: ["documents", "paperwork", "file", "review", "deadline"],
      a: function () {
        return "<p>Nearly all TSG agents use a transaction coordinator, who uploads the closing items for them.</p>" +
          "<p>Doing it yourself? Upload all your closing items <b>within 72 hours of closing</b>. We'll reach out if we have questions or need anything more.</p>" +
          "<p>We highly recommend working with a TC from our network. You pay them at closing.</p>" +
          "<p>Want a second set of eyes on a contract or disclosure before it goes out? We're a phone call or an email away.</p>";
      },
      chips: ["Who pays the TC?", "When do I get paid?"],
    },
    {
      id: "escrowdep",
      strong: ["escrow deposit", "earnest money", "emd", "trust fund", "trust account", "good faith deposit", "hold deposits", "deposit check", "who holds"],
      kw: ["deposit", "escrow"],
      a: function () {
        return "<p>TSG doesn't hold escrow deposits. The escrow holder is established when an offer is accepted, and the buyer's deposit goes straight to them.</p>";
      },
      chips: ["What do I upload after closing?", "What support do you offer?"],
    },
    {
      id: "otherjob",
      strong: ["other job", "another job", "second job", "full time job", "full-time job", "day job", "loan officer", "mortgage broker", "property manager", "conflict of interest", "work as a lender", "also a lender", "other career", "keep my job", "if i am a", "if i'm a", "i'm also a", "i am also a", "while working"],
      kw: ["job", "employer", "career", "w2", "teacher", "nurse", "contractor", "appraiser", "inspector"],
      a: function () {
        return "<p><b>Yes.</b> We have active agents who have other jobs. As long as there's no legal conflict, we're fine with it.</p>" +
          "<p>Not sure whether your role creates a conflict? Email us and we'll talk it through.</p>" + contactCard();
      },
      chips: ["Can I stay part-time?", "Do I need to join the MLS?"],
    },
    {
      id: "tools",
      strong: ["tools", "systems", "software", "crm", "platform", "transaction management", "tech stack", "what tech", "skyslope", "dotloop", "follow up boss", "kvcore", "lofty", "my crm", "which crm", "database"],
      kw: ["tech", "technology", "app", "portal", "listings"],
      a: function () {
        return "<p>TSG provides integrated tools to manage your listings, marketing and transactions. You won't need to piece together multiple platforms. We provide what you need to run your business efficiently.</p>" +
          "<p><b>Your CRM, your choice.</b> Our agents use a CRM of their choice.</p>";
      },
      chips: ["What marketing do I get?", "What support do you offer?"],
    },
    {
      id: "materials",
      strong: ["marketing materials", "business cards", "for sale sign", "yard sign", "signs", "flyers", "promotional", "postcards", "marketing do i get", "design", "marketing", "market my", "market my listing", "market my listings", "market me", "marketing help", "marketing support", "help with marketing", "do you do marketing", "advertising", "advertise"],
      kw: ["cards", "sign", "print", "brochure", "materials"],
      a: function () {
        return "<p>We provide professionally designed, personalized marketing tools, including <b>business cards, For Sale signs and promotional materials</b>. You don't have to design anything yourself. We take care of it for you.</p>";
      },
      chips: ["Can I use my own brand?", "What tools are included?"],
    },
    {
      id: "plans",
      strong: ["commission structure", "commission plan", "split", "plans", "options", "how much do i keep", "what do i keep", "90/10", "85/15", "80/20", "100%"],
      kw: ["commission", "plan", "percent", "%", "keep", "pay structure"],
      a: function () {
        return "<p>We have a few commission options, and the right one depends on how much you sell and how you like to work. Full-time producers, top producers and part-time agents all have a fit.</p>" +
          "<p>What every option shares:</p><ul>" +
          "<li>No franchise royalty off the top</li>" +
          "<li>No start-up or onboarding fees</li>" +
          "<li>Your split is capped at " + money(CONFIG.cap) + " a year</li>" +
          "<li>The same split on sales, leases, referrals and commercial</li></ul>" + TALK + contactCard();
      },
      chips: ["Is there a cap?", "Any other fees?", "Run my numbers"],
    },
    {
      id: "extrafees",
      strong: ["additional fee", "additional fees", "hidden fee", "hidden fees", "extra fee", "extra fees", "other fee", "other fees", "junk fee", "junk fees", "surprise fee", "surprise fees", "fees on top", "on top of the split", "nickel and dime", "add-on fee", "add-on fees", "per transaction fee", "per-transaction fee", "any more fees", "more fees", "added fees", "added fee", "unexpected fee", "unexpected fees"],
      kw: ["hidden", "additional", "extra", "surprise"],
      a: function () {
        return "<p><b>No.</b> TSG is transparent with one fee at closing.</p>";
      },
      chips: ["Is there a cap?", "Are there quotas?", "Run my numbers"],
    },
    {
      id: "deskfee",
      strong: ["desk fee", "desk fees", "monthly desk", "office fees", "tech fee", "tech fees", "technology fee", "fee that agents must pay", "fees that agents must pay", "fees agents must pay", "fees agents pay", "fee agents pay", "what fees do agents pay", "fees do i have to pay", "fees must i pay", "what fees do i pay", "required fee", "required fees", "mandatory fee", "mandatory fees", "fees i must pay", "fee i must pay", "fees will i pay"],
      kw: ["desk", "must", "mandatory", "required"],
      a: function () {
        return "<p><b>We only have one low monthly fee, and it covers everything.</b></p>" + TALK;
      },
      chips: ["How does the monthly payment work?", "Is there a cap?"],
    },
    {
      id: "monthlypay",
      strong: ["monthly payment", "monthly payments", "monthly fee", "monthly fees", "monthly dues", "monthly charge", "monthly cost", "monthly billing", "billed monthly", "pay monthly", "per month", "a month", "each month", "every month", "monthly", "recurring", "set up payment", "set up my payment", "payment setup", "payment set up", "how do i pay"],
      kw: ["payment", "billed", "billing"],
      a: function () {
        return "<p><b>We only have one low monthly fee, and it covers everything.</b> The payment is set up on your agent profile page and is billed as a recurring monthly payment. Different plans offer different monthly payment amounts.</p>" + TALK;
      },
      chips: ["Any other fees?", "What if my card expires?"],
    },
    {
      id: "fees",
      strong: ["fees", "cost to join", "membership fee", "how much does it cost", "what does it cost", "start up fee", "startup fee", "sign up fee", "onboarding fee"],
      kw: ["fee", "cost", "charge", "expense", "price", "royalty", "franchise"],
      a: function () {
        return "<p><b>Simple, and nothing hidden.</b></p><ul>" +
          "<li><b>No start-up or onboarding fees.</b> Joining costs nothing.</li>" +
          "<li><b>One fee, at closing:</b> a clean commission split. No per-transaction fees, no add-ons.</li>" +
          "<li><b>No franchise royalty</b> taken off your commission</li>" +
          "<li>E&amp;O insurance covered by TSG at no extra fee</li></ul>" +
          "<p>Costs you control: transaction coordinators are paid by you at closing.</p>" +
          TALK;
      },
      chips: ["Is there a cap?", "Do I need to join the MLS?", "What's the catch?"],
    },
    {
      id: "autopay",
      strong: ["autopay", "auto pay", "billed", "billing", "expired card", "card expires", "card expired", "card expiring", "update my card", "credit card", "card declined", "missed payment", "late payment", "payment fails", "payment failed", "grace period", "can't pay"],
      kw: ["payment", "paypal", "invoice"],
      a: function () {
        return "<p>Card expired or a payment didn't go through? That's the most common issue, and we always work with you. There's a grace period to get it updated.</p>" + TALK;
      },
      chips: ["Any other fees?", "Is there a cap?"],
    },
    {
      id: "cap",
      strong: ["cap", "capping", "annual cap", "max i pay", "maximum", "reset", "resets", "after i cap", "after capping", "100% after", "once i cap"],
      kw: ["year", "limit", "most i", "anniversary"],
      a: function () {
        return "<p>Once you've paid TSG <b>" + money(CONFIG.cap) + "</b> in split for the year, you've capped. <b>After that, you keep 100% of your commission</b> for the rest of your year. The cap resets " + CONFIG.capResets + ".</p>" +
          "<p>Many traditional brokerages cap much higher, or not at all, and some keep charging per-transaction fees after you cap.</p>";
      },
      chips: ["Run my numbers", "Compare brokerages", "Commission options"],
    },
    {
      id: "plan80",
      strong: ["part time", "part-time", "license active", "keep my license", "referring only", "semi-retired", "retired", "inactive"],
      kw: ["active", "license", "minimum", "require", "production", "few deals", "side", "hobby", "restricted"],
      a: function () {
        return "<p><b>Stay in the game on your terms.</b> We have a low-cost option for agents who sell a few deals a year, with <b>zero production minimums</b>.</p><ul>" +
          "<li>Your license stays fully active. You can list and sell, not just refer.</li>" +
          "<li>Prefer to only refer? Skip the MLS and operate as a limited referral agent.</li>" +
          "<li>We can refer you to an experienced transaction coordinator for the paperwork.</li>" +
          "<li>Help and guidance are a phone call or an email away.</li></ul>" + TALK;
      },
      chips: ["Can I switch plans later?", "Income Builder", "How do I join?"],
    },
    {
      id: "referral",
      strong: ["referral only", "only refer", "referral agent", "just refer", "never sell", "don't want to sell", "not sell", "refer clients", "referral company", "park my license", "no mls"],
      kw: ["refer", "referral", "park"],
      a: function () {
        return "<p><b>Yes.</b> Agents who choose not to join an association or MLS can operate as <b>limited referral agents</b>: send clients to other agents and earn a referral fee, without paying for memberships you won't use.</p>" +
          "<p>Ask us for the details.</p>" + contactCard();
      },
      chips: ["Can I stay part-time?", "Income Builder"],
    },
    {
      id: "switch",
      strong: ["switch plans", "change plans", "upgrade", "downgrade", "switch to", "change my plan", "switch my plan", "how often can i switch", "mid-year", "mid year"],
      kw: ["switch", "change", "later"],
      a: function () {
        return "<p><b>Yes, once per calendar year.</b> Your plan should follow your business. Busy year, slow year, or stepping back: email us and we'll move you to the option that fits.</p>";
      },
      chips: ["Commission options", "How do I join?"],
    },
    {
      id: "leases",
      strong: ["lease", "leases", "rental", "rentals", "commercial", "referral deal", "referral fee", "same split", "land", "property management"],
      kw: ["rent", "tenant", "industrial", "retail", "office space"],
      a: function () {
        return "<p><b>Same split on everything.</b> Residential sales, leases, referral deals and commercial transactions all use your same split. No special rates, no surprise deductions.</p>" +
          "";
      },
      chips: ["Buying or selling my own home?", "Commission options"],
    },
    {
      id: "ownhome",
      strong: ["my own home", "my own house", "own home", "own house", "own property", "personal purchase", "for myself", "my own deal", "investment property", "my rental", "my own listing", "selling my house", "buying a house for me"],
      kw: ["myself", "personal", "my home", "my house", "investor"],
      a: function () {
        return "<p>Buying or selling your own property? You keep your commission. TSG charges an admin fee of <b>" + CONFIG.ownDealFeePct + "% of the sales price</b> instead of taking a split.</p>" +
          "<p>Example: a $600K personal purchase → <b>" + money(600000 * CONFIG.ownDealFeePct / 100) + "</b> admin fee. That's it.</p>";
      },
      chips: ["Same split on leases?", "Any other fees?"],
    },
    {
      id: "tc",
      strong: ["tc", "transaction coordinator", "paperwork", "who pays the tc", "tc fee", "coordinator"],
      kw: ["file", "docs", "disclosures", "escrow paperwork"],
      a: function () {
        return "<p>We have a network of experienced transaction coordinators and will refer you to one. You pay the TC at closing, so nothing comes out of pocket before the deal funds.</p>" +
          "<p>Nearly all TSG agents work with one, and tricky paperwork is best handled by an experienced TC. The TC handles the file from contract to close and uploads your closing items. Going solo? Upload them within 72 hours of closing.</p>";
      },
      chips: ["What support do you offer?", "Any other fees?"],
    },
    {
      id: "needjoin",
      strong: ["need to join", "have to join", "required to join", "must i join", "should i join", "do i join", "need to be a realtor", "have to be a realtor", "need to be a member", "have to be a member", "required to be a member", "must be a member", "join an association", "join the association", "join association", "join a realtor association", "join a board", "join the board", "join the mls", "join an mls", "join mls", "become a realtor", "is membership required", "membership required", "association required", "mls required", "association membership required", "membership is required", "be a member", "be a member of", "member of nar", "need to join the mls", "need to join an mls", "need the mls", "need mls", "need an association", "need to join an association"],
      kw: ["join", "required", "require", "member"],
      a: function () {
        return "<p><b>Yes,</b> if you want access to specific Realtor forms and the MLS. Otherwise, we have options for referral-only agents who opt not to join an association.</p>";
      },
      chips: ["Can I be referral-only?", "Do you pay for Realtor associations?"],
    },
    {
      id: "assocpay",
      strong: ["pay for realtor", "pay for the realtor", "pay for association", "pay for associations", "pay for the association", "pay association", "pay my association", "pay for my association", "pay realtor dues", "pay my realtor", "pay my dues", "pay the dues", "pay for dues", "pay for my dues", "pay dues", "cover association", "cover my association", "cover realtor", "cover my realtor", "cover dues", "cover my dues", "reimburse", "association dues covered", "realtor dues covered", "pay for nar", "pay nar", "association dues", "board dues", "nar dues", "realtor dues", "my own dues", "own realtor dues", "realtor fees", "association fees"],
      kw: ["realtor", "association", "associations", "dues"],
      a: function () {
        return "<p><b>TSG does not pay Realtor association dues.</b> We have options for agents who aren't members, and TSG holds memberships in many associations to accommodate agents who are.</p>" + contactCard();
      },
      chips: ["Can I be referral-only?", "Do I need to join the MLS?"],
    },
    {
      id: "mls",
      strong: ["mls", "mls fees", "mls dues", "mls costs", "metrolist", "lockbox", "supra", "join the mls", "association", "associations", "realtor membership", "membership", "memberships", "member of", "mls membership", "which mls", "what mls", "which association", "what association", "crmls", "bareis", "mlslistings"],
      kw: ["dues", "board", "nar", "member"],
      a: function () {
        return "<p>TSG is a member of many associations and MLSs. Please contact us for more info about specific memberships.</p>" + contactCard();
      },
      chips: ["Can I be referral-only?", "Can I stay part-time?"],
    },
    {
      id: "leads",
      strong: ["leads", "lead gen", "lead generation", "do you provide leads", "give me leads", "zillow", "opcity", "referral leads", "buyer leads", "company leads", "farming", "prospecting"],
      kw: ["lead", "clients", "business", "get clients", "find clients", "marketing"],
      a: function () {
        return "<p><b>We don't hand out leads, and we don't take a cut of yours.</b></p>" +
          "<p>Your best lead source is your own network. Nationally, half of a typical agent's business comes from repeat clients and past-client referrals, while paid lead gen and social bring in almost none (NAR 2026 Member Profile).</p>" +
          "<p>We'll share ideas to help you build leads from that network, and because you keep more of each deal, more of what you earn stays yours.</p>";
      },
      chips: ["Can I use my own brand?", "Income Builder"],
    },
    {
      id: "team",
      strong: ["team", "my team", "bring my team", "team split", "team lead", "team leader", "group", "several agents", "my agents", "partners"],
      kw: ["teammates", "together", "join with", "co-agent"],
      a: function () {
        return "<p>Yes, bring the team. <b>Team splits can be arranged</b> to fit how your team already runs.</p><ul>" +
          "<li>Keep your team name under your own DBA, with TSG behind the scenes</li>" +
          "<li>Each agent you bring can also count toward your Income Builder revenue share</li></ul>" + TALK;
      },
      chips: ["Can I use my own brand?", "Income Builder", "How do I join?"],
    },
    {
      id: "pending",
      strong: ["pending", "pending deal", "in escrow", "if i leave", "leaving", "when i leave", "take my deals", "transfer a deal", "my listings", "who keeps", "non-solicit", "non compete", "noncompete"],
      kw: ["leave", "listings", "escrow", "transfer"],
      a: function () {
        return "<p><b>Your business stays yours.</b> If you leave TSG, you're free to transfer pending deals to your new brokerage if you choose to.</p>" +
          "<p>You're free to come and go, with no contractual obligation and no clawbacks. Email us, and we release your license with the DRE.</p>" +
          "";
      },
      chips: ["What's the catch?", "How do I join?"],
    },
    {
      id: "income",
      strong: ["income builder", "revenue share", "referral program", "referral programs", "referral bonus", "referral reward", "referral rewards", "referral incentive", "agent referral", "refer a friend", "refer an agent to", "refer someone", "refer other agents", "referring agents", "referral plan", "eligible", "eligibility", "stay eligible", "rev share", "revshare", "passive income", "refer an agent", "refer agents", "recruit", "residual"],
      kw: ["refer", "passive", "share", "bonus", "recruiting", "downline", "second income"],
      a: function (msg) {
        var n = (msg.match(/(\d{1,2})\s*(agents?|people|friends|colleagues)/) || [])[1];
        var per = 67500 * IB / 100;
        var extra = "";
        if (n && +n > 0 && +n <= 50) {
          extra = "<p>Refer <b>" + n + "</b> agent" + (n > 1 ? "s" : "") + " like the typical NAR member ($2.7M/yr) → <b>" + money(per * n) + "/yr</b> to you.</p>";
        }
        return "<p><b>Income Builder</b> pays you " + IB + "% of the GCI of every agent you bring to TSG, on every deal they close. No cost to you, and no limit on how many agents you refer.</p>" +
          "<p>$800K sale → $20K GCI → <b>$" + (20000 * IB / 100).toLocaleString() + " to you.</b></p>" + extra +
          "<ul><li>Paid from TSG's share. Their split isn't touched.</li>" +
          "<li>Runs until that agent caps (" + money(CONFIG.cap) + " paid to TSG).</li>" +
          "<li>To stay eligible, you must remain current and active with TSG, and so must the agent you referred.</li></ul>" +
          '<p class="fine"><a href="' + CONFIG.incomeBuilderUrl + '" target="_blank" rel="noopener">See the calculator</a></p>';
      },
      chips: ["If I refer 3 agents?", "Can I bring my team?", "Run my numbers"],
    },
    {
      id: "catch",
      strong: ["catch", "too good", "clawback", "claw back", "lock in", "locked in", "contract length", "cancel", "termination", "golden handcuffs", "commitment", "obligation", "notice period", "how much notice"],
      kw: ["contract", "quit", "exit", "trap", "scam", "legit", "fine print", "term"],
      a: function () {
        return "<p>Fair question. Here's the whole picture:</p><ul>" +
          "<li><b>No clawbacks.</b> No sign-on bonus to pay back, and no teaser split that resets after year one.</li>" +
          "<li><b>The split you sign is the split you keep.</b></li>" +
          "<li><b>No start-up or onboarding fees.</b></li>" +
          "<li><b>No contractual obligation.</b> You're free to come and go. If you leave, we release your license, and your pending deals can go with you.</li>" +
          "</ul>" +
          "<p>How we keep the lights on: one fee at closing. That's the whole model.</p>";
      },
      chips: ["Who is TSG?", "Talk to us"],
    },
    {
      id: "agreement",
      strong: ["agreement", "copy of contract", "copy of your contract", "send me the contract", "send the agreement", "ica"],
      kw: ["document", "terms", "copy"],
      a: function () {
        return FALLBACK; // contract request: no confirmed answer
      },
      chips: ["What's the catch?", "How do I join?"],
    },
    {
      id: "support",
      strong: ["support", "support systems", "what do you do for agents", "help me", "training", "coaching", "resources", "what do i get", "on my own"],
      kw: ["help", "assist", "mentor", "back office"],
      a: function () {
        return "<p><b>You're never on your own at TSG.</b> While we give you full ownership of your brand and business, we back that independence with real support whenever you need it.</p><ul>" +
          "<li><b>Direct access</b> by phone or email, with same-day response as our goal</li>" +
          "<li><b>Experienced transaction coordinators</b> we refer you to, paid at closing</li>" +
          "<li><b>Compliance and E&amp;O</b> handled by the brokerage</li>" +
          "<li><b>Deal Partners</b> for newer agents: an experienced TSG agent who walks you through each deal</li>" +
          "<li><b>Integrated tools</b> for listings, marketing and transactions</li>" +
          "<li><b>Personalized marketing materials</b>: business cards, signs and promo pieces, designed for you</li>" +
          "<li><b>Lead ideas</b> for building business from your own network</li>" +
          "<li><b>TSG Lending</b> for fast pre-approvals when buyers are stuck on affordability</li>" +
          "<li><b>Your own brand</b>: run your business under your own name, with TSG behind the scenes</li></ul>";
      },
      chips: ["What tools are included?", "What marketing do I get?", "I'm a newer agent"],
    },
    {
      id: "new",
      strong: ["new agent", "newly licensed", "just licensed", "brand new", "deal partner", "mentor", "mentorship", "coming back", "been out", "return to real estate", "first deal", "learn"],
      kw: ["new", "beginner", "rookie", "inexperienced", "returning", "back into", "guide"],
      a: function () {
        return "<p>Ask for a <b>Deal Partner</b>: an experienced TSG agent who works alongside you on each transaction, from setup to closing.</p><ul>" +
          "<li>Reviews your agreements, disclosures and offer strategy before anything goes out</li>" +
          "<li>Walks you through contingencies, inspections and appraisal issues</li>" +
          "<li>Checks in through escrow and reviews the file before close</li></ul>" +
          "<p>You own the client and stay agent of record. When you feel ready to go solo, you graduate. No set timeline.</p>" + TALK;
      },
      chips: ["What support do you offer?", "Do you provide leads?", "How do I join?"],
    },
    {
      id: "office",
      strong: ["office", "local office", "near me", "virtual", "redding", "where are you", "location", "located"],
      kw: ["where", "local", "remote", "city", "area", "county"],
      a: function () {
        return "<p>TSG runs as a virtual brokerage. Our office is at " + CONFIG.hq + ", and we support agents across " + CONFIG.states + ".</p>" +
          "<p>We don't pay for offices nobody uses anymore, and we pass those savings on to you. For help and guidance, we're a phone call or an email away.</p>";
      },
      chips: ["What support do you offer?", "Which states?", "Talk to us"],
    },
    {
      id: "meetings",
      strong: ["meetings", "mandatory", "required meetings", "sales meeting", "in person", "attend", "office hours", "check in", "accountability"],
      kw: ["meet", "zoom", "online", "weekly", "training", "required"],
      a: function () {
        return "<p><b>No mandatory meetings.</b> Your calendar is yours.</p>" +
          "<p>For help and guidance, we're a phone call or an email away.</p>";
      },
      chips: ["What support do you offer?", "Is there a local office?"],
    },
    {
      id: "states",
      strong: ["georgia", "gamls", "fmls", "gamls fees", "fmls fees", "gamls dues", "fmls dues", "california", "which states", "what states", "licensed in", "out of state", "atlanta"],
      kw: ["state", "ga", "ca"],
      a: function () {
        return "<p>TSG is licensed in <b>" + CONFIG.states + "</b>, and we're growing our footprint into more states.</p>" +
          "<p><b>Georgia agents:</b> TSG covers your monthly costs for both <b>GAMLS and FMLS</b>.</p>" +
          "<p>Working in another state? We can still pay or receive referral fees with your local brokerage under a written referral agreement.</p>";
      },
      chips: ["Same split on leases?", "How do I join?"],
    },
    {
      id: "eo",
      strong: ["e&o", "e and o", "errors and omissions", "e&o insurance", "liability insurance", "malpractice", "compliance", "broker of record", "deductible", "lawsuit", "claim against", "get sued", "being sued"],
      kw: ["insured", "coverage", "legal", "risk", "dre"],
      a: function () {
        return "<p><b>E&amp;O insurance is covered by TSG at no extra fee.</b> If a claim ever comes up, the deductible is split between you and TSG, so you're never carrying it alone.</p>" +
          "<p>TSG also handles compliance and broker-of-record duties. You focus on clients.</p>" +
          '<p class="fine">About 40% of agents nationally pay for E&amp;O out of pocket (NAR 2026 Member Profile).</p>';
      },
      chips: ["Any other fees?", "What support do you offer?"],
    },
    {
      id: "brand",
      strong: ["own brand", "my brand", "dba", "team name", "my own name", "fictitious business", "logo", "branding", "independent"],
      kw: ["brand", "name", "website", "my own"],
      a: function () {
        return "<p><b>Yes.</b> TSG supports agent branding and team growth. You can market yourself or your team under your own name while staying fully compliant with TSG's brokerage standards.</p>" +
          "<p>You can run your business under your own DBA (\"Smith Realty Group\") with TSG as the responsible broker. We sign and file your DBA with the DRE.</p><ul>" +
          "<li>About 2 months from county filing to DRE approval</li>" +
          "<li>About $30 for the county filing</li>" +
          "<li>Your materials show your license number and TSG Premier Realty's name</li></ul>";
      },
      chips: ["Can I bring my team?", "How do I join?"],
    },
    {
      id: "join",
      strong: ["how do i join", "sign up", "join", "get started", "onboarding", "how long does it take", "transfer my license", "switch brokerages", "apply"],
      kw: ["start", "move", "process", "steps", "ready"],
      a: function () {
        return "<p>We make onboarding quick and easy. Once you commit to joining, we'll help you transfer your license and get set up in our system. Most agents are fully onboarded within <b>" + CONFIG.onboarding + "</b>, with no start-up or onboarding fees.</p><ol>" +
          "<li>Contact us to find the right option for you</li>" +
          "<li>Review and sign the agreement</li>" +
          "<li>We certify your license to TSG Premier Realty with the DRE</li>" +
          "<li>You're live</li></ol>" +
          contactCard();
      },
      chips: ["Commission options"],
    },
    {
      id: "about",
      strong: ["who is tsg", "about tsg", "about the company", "how do you operate", "tell me about", "how long have you been", "how big", "stable", "established", "who owns"],
      kw: ["company", "brokerage", "history", "owner", "operate", "who are", "background", "years"],
      a: function () {
        return "<p>" + CONFIG.brand + " is privately owned. " + CONFIG.years + "+ years closing deals and over " + CONFIG.closings.replace("+", "") + " transactions closed, licensed in " + CONFIG.states + ".</p>" +
          "<p>The model is simple: we handle compliance, E&amp;O and broker duties behind the scenes. You keep your brand, your clients and more of your commission.</p>" +
          "<p>We're growing into multiple states and never pressure agents with quotas. No private equity owner and no merger in the works.</p>";
      },
      chips: ["Isn't TSG too small?", "What's the catch?", "Talk to us"],
    },
    {
      id: "lending",
      strong: ["tsg lending", "lender", "pre-approval", "preapproval", "mortgage", "financing", "affordability"],
      kw: ["loan", "buyers", "rates", "qualify"],
      a: function () {
        return "<p><b>TSG Lending</b> is part of the TSG Premier family. Send buyers there for fast pre-approvals and financing options.</p>" +
          '<p class="fine">Affordability is the #1 thing stopping buyers right now (27% of agents name it, per NAR).</p>';
      },
      chips: ["What support do you offer?", "Commission options"],
    },
    {
      id: "compare",
      strong: ["compare", "comparison", "vs", "versus", "keller", "kw", "exp", "exp realty", "compass", "coldwell", "century 21", "c21", "sotheby", "better homes", "redfin", "remax", "re/max", "real brokerage", "fathom", "berkshire", "bhhs", "big block", "other brokerages", "better than", "difference", "different", "why tsg", "why should i", "sets you apart", "set you apart", "sets tsg apart", "apart from", "unique", "unique about", "stand out", "stands out", "advantage", "advantages", "over my current", "why join", "why switch to", "makes tsg", "why choose", "choose tsg", "benefits of"],
      kw: ["others", "competition", "competitor", "big brokerage", "franchise"],
      a: function () {
        return "<p>Traditional brokerages often charge high fees and heavy oversight while giving you little in return. TSG Premier works differently. We operate from behind the scenes, so you get the structure and protection of a licensed brokerage without the friction.</p>" +
          '<table class="cmp"><thead><tr><th></th><th>Many traditional brokerages</th><th>TSG</th></tr></thead><tbody>' +
          "<tr><td>Franchise royalty</td><td>Often 6% or more, off the top</td><td>None</td></tr>" +
          "<tr><td>Office and desk fees</td><td>Set by each office, often rising</td><td>None</td></tr>" +
          "<tr><td>Per-deal fees</td><td>Common</td><td>None; a clean split at closing</td></tr>" +
          "<tr><td>Cap</td><td>Higher, or none at all</td><td>" + money(CONFIG.cap) + ", then 100% to you</td></tr>" +
          "<tr><td>Leaving</td><td>Clawbacks on signing incentives at some firms</td><td>No clawbacks; free to come and go</td></tr>" +
          "<tr><td>Ownership</td><td>Private equity and mergers at some firms</td><td>Privately owned</td></tr>" +
          "</tbody></table>" + TALK;
      },
      chips: ["Run my numbers", "What's the catch?", "Isn't TSG too small?"],
    },
    {
      id: "contact",
      strong: ["talk to", "speak to", "call", "phone", "email", "contact", "human", "person", "adam", "mark", "broker", "schedule", "meeting", "appointment"],
      kw: ["reach", "someone", "real person"],
      a: function () { return "<p>Talk directly with us.</p>" + contactCard(); },
      chips: ["How do I join?"],
    },
    {
      id: "colist",
      strong: ["co-list", "co list", "colist", "co-list with", "co list with", "colist with", "co-listing", "co listing", "colisting", "co-lister", "co lister", "co-listed", "list with another agent", "list together", "listing partner", "share a listing", "share the listing", "joint listing", "dual listing", "co-represent"],
      kw: ["co-op", "share listing"],
      a: function () {
        return "<p><b>Yes.</b> TSG agents can choose to co-list with another TSG agent or with an agent from another brokerage. Whatever it takes to make the transaction a success.</p>";
      },
      chips: ["Same split on referrals?", "Can I bring my team?"],
    },
    {
      id: "helpwith",
      strong: ["help with", "get help", "need help", "can you help", "could you help", "assist with", "assistance with", "help on", "help me with"],
      kw: [],
      a: function () {
        return "<p>TSG offers responsive support with just an email or a phone call. We hope our experience can help.</p>" + contactCard();
      },
      chips: ["How fast do you respond?", "What support do you offer?"],
    },
    {
      id: "greet",
      strong: ["hello", "hi", "hey", "good morning", "good afternoon", "yo"],
      kw: [],
      a: function () { return "<p>Hi! Ask me anything about fees, support, leads, teams or how TSG stacks up against other brokerages.</p>"; },
      chips: ["Any other fees?", "Compare brokerages", "Do you provide leads?"],
    },
    {
      id: "thanks",
      strong: ["thanks", "thank you", "thx", "appreciate", "great", "awesome", "cool"],
      kw: [],
      a: function () { return "<p>Anytime. When you're ready to talk, we're one email away.</p>" + contactCard(); },
      chips: ["How do I join?", "Commission options"],
    },
  ];

  /* ------------------------------------------------------------------ *
   * Calculator. Shows the advertised 85/15 against a generic traditional split.
   *  - one sale price ("$650K sale")      -> per-closing example
   *  - yearly volume or GCI ("$4.5M")     -> full year, caps applied
   *  - deal count only ("sold 10 homes")  -> asks for average price
   * Monthly fees are left out for every brokerage so the split compares
   * like for like.
   * ------------------------------------------------------------------ */
  var pendingDeals = 0;

  function parseAmount(msg) {
    var re = /\$?\s*(\d+(?:\.\d+)?)\s*(m|mm|mil|million|k|thousand)?\b/gi, m, best = null;
    var clean = msg.replace(/,/g, "");
    while ((m = re.exec(clean))) {
      var n = parseFloat(m[1]);
      var u = (m[2] || "").toLowerCase();
      if (u === "m" || u === "mm" || u === "mil" || u === "million") n *= 1e6;
      else if (u === "k" || u === "thousand") n *= 1e3;
      if (!best || n > best) best = n;
    }
    return best;
  }
  function parseCount(msg) {
    var m = msg.match(/(\d{1,3})\s*(homes?|houses?|deals?|transactions?|closings?|sales|sides|units|properties|listings|escrows)/);
    return m ? +m[1] : 0;
  }

  var SPLIT = CONFIG.advertisedSplit;
  function perDeal(gci) {
    return [
      { name: "TSG " + SPLIT + "/" + (100 - SPLIT), tsg: true, keep: gci * SPLIT / 100 },
      { name: "Traditional 70/30", keep: gci * (1 - TRAD.brokerPct / 100), note: "example" },
      { name: "70/30 + 6% royalty", keep: gci * (1 - TRAD.royaltyPct / 100) * (1 - TRAD.brokerPct / 100), note: "example, franchise model" },
    ];
  }
  function perYear(gci) {
    var tsg = gci - Math.min(gci * (100 - SPLIT) / 100, CONFIG.cap);
    return [
      { name: "TSG " + SPLIT + "/" + (100 - SPLIT), tsg: true, keep: tsg, note: "100% after " + short(CONFIG.cap) + " cap" },
      { name: "Traditional 70/30", keep: gci * (1 - TRAD.brokerPct / 100), note: "example, no cap" },
      { name: "70/30 + 6% royalty", keep: gci * (1 - TRAD.royaltyPct / 100) * (1 - TRAD.brokerPct / 100), note: "example, franchise model, no cap" },
    ];
  }
  function table(rows, head) {
    rows.sort(function (a, b) { return b.keep - a.keep; });
    var base = rows.filter(function (r) { return r.tsg; })[0].keep;
    var html = '<table class="cmp"><thead><tr><th>Brokerage</th><th>' + head + "</th><th>TSG advantage</th></tr></thead><tbody>";
    rows.forEach(function (r) {
      var d = base - r.keep;
      html += "<tr" + (r.tsg ? ' class="tsg"' : "") + "><td>" + r.name + (r.note ? '<span class="sub">' + r.note + "</span>" : "") +
        "</td><td>" + money(r.keep) + "</td><td>" + (r.tsg ? "—" : (d >= 0 ? "+" : "") + money(d)) + "</td></tr>";
    });
    return html + "</tbody></table>";
  }
  var CALC_NOTE = '<p class="fine">Assumes a ' + CONFIG.gciRate * 100 + "% commission. The traditional rows are examples, not any specific brokerage.</p>";

  function closingExample(price) {
    var gci = price * CONFIG.gciRate;
    var keep = gci * SPLIT / 100;
    return {
      html: "<p><b>" + short(price) + " sale → " + money(gci) + " GCI → " + money(keep) + " to you</b> on our " + SPLIT + "/" + (100 - SPLIT) + ".</p>" +
        "<p>The same closing on a traditional split:</p>" + table(perDeal(gci), "You keep") + CALC_NOTE +
        "<p>How many closings like this do you do a year? Tell me (\"8 deals\") and I'll show the full year, cap included.</p>",
      chips: ["8 deals a year", "15 deals a year", "Is there a cap?"],
      remember: price,
    };
  }
  function yearExample(gci, label, deals) {
    return {
      html: "<p>Your year, compared:</p>" + table(perYear(gci, deals), "You keep / yr") +
        '<p class="fine">' + label + "</p>" + CALC_NOTE +
        "<p>Want the exact numbers for your business? Email us and we'll walk through them.</p>" + contactCard(),
      chips: ["Is there a cap?", "Commission options", "How do I join?"],
    };
  }

  var lastPrice = 0;
  function calculator(msg) {
    var lower = msg.toLowerCase();
    if (/refer|recruit|revenue share|income builder|own home|own house|myself|personal|cap/.test(lower)) return null;
    if (/\b(90|85|80|75|70|100)\s*\/\s*\d+\b/.test(lower) && !/\$|\dk\b|million|\dm\b/.test(lower)) return null;
    var n = parseAmount(lower);
    var count = parseCount(lower) || (/\b(\d{1,3})\s*(a|per)\s*year\b/.test(lower) ? +lower.match(/\b(\d{1,3})\s*(a|per)\s*year\b/)[1] : 0);

    // A count with no price: use the last sale price, or ask for one.
    if (count && (!n || n < 5000 || n === count)) {
      if (lastPrice) {
        var vol = lastPrice * count;
        return yearExample(vol * CONFIG.gciRate, count + " closings × " + short(lastPrice) + " = " + short(vol) + " volume = " + money(vol * CONFIG.gciRate) + " GCI.", count);
      }
      pendingDeals = count;
      return {
        html: "<p>Nice, " + count + " closings. What was your <b>average sale price</b>? Something like \"$650K\" works, and I'll show your year on TSG's " + SPLIT + "/" + (100 - SPLIT) + " next to a traditional split.</p>",
        chips: ["$450K", "$650K", "$900K"],
      };
    }
    if (!n || n < 5000) return null;

    // Answering our "average price?" question.
    if (pendingDeals && n < 5e6) {
      var d = pendingDeals; pendingDeals = 0; lastPrice = n;
      var v = n * d;
      return yearExample(v * CONFIG.gciRate, d + " closings × " + short(n) + " = " + short(v) + " volume = " + money(v * CONFIG.gciRate) + " GCI.", d);
    }

    var isGci = /gci|gross commission|commission income|earned|made|income|commissions/.test(lower) && n < 2e6;
    var isYear = /volume|last year|this year|a year|per year|annual|total|production|\bytd\b/.test(lower);
    var isSale = /sale|sold|house|home|listing|closing|deal|price|property|condo|escrow/.test(lower);
    if (isGci) return yearExample(n, "Based on " + money(n) + " in GCI.");
    if (isYear || (!isSale && n >= 3e6)) return yearExample(n * CONFIG.gciRate, "Based on " + short(n) + " in volume = " + money(n * CONFIG.gciRate) + " GCI.");
    if (n < 100000) return yearExample(n, "Based on " + money(n) + " in GCI.");
    var r = closingExample(n);
    lastPrice = r.remember;
    return r;
  }

  // Send each question and the bot's answer to the log (Airtable webhook).
  // Question, answer text, answered/unanswered and time only. No personal info.
  function toText(html) {
    return String(html)
      .replace(/<(br|\/p|\/li|\/tr|\/h\d)[^>]*>/gi, "\n")
      .replace(/<\/t[dh]>/gi, " | ")
      .replace(/<(button|a)\b[^>]*class="btn[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<span class="c-label">[\s\S]*?<\/span>/gi, "")
      .replace(/<span[^>]*>/gi, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
      .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  }
  function logChat(q, r) {
    if (!CONFIG.logUrl) return;
    var data = {
      question: String(q).slice(0, 1000),
      answer: toText(r.html).slice(0, 5000),
      result: r.unanswered ? "Unanswered" : "Answered",
      askedAt: new Date().toISOString(),
    };
    try {
      // Form-encoded so the browser sends it as a simple request (no CORS preflight).
      var body = new URLSearchParams(data);
      fetch(CONFIG.logUrl, { method: "POST", mode: "no-cors", body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  function contactCard() {
    var html = '<div class="contact"><div class="c-row"><span class="c-label">Email us</span>' +
      '<span class="c-val">' + CONFIG.contactEmail + "</span></div>" +
      '<div class="c-actions"><a class="btn" href="mailto:' + CONFIG.contactEmail +
      "?subject=" + encodeURIComponent("Interested in joining TSG") + '">Email us</a>' +
      '<button class="btn ghost" type="button" data-copy-btn="' + CONFIG.contactEmail + '">Copy address</button>';
    if (CONFIG.bookingUrl) html += '<a class="btn ghost" href="' + CONFIG.bookingUrl + '" target="_blank" rel="noopener">Book a call</a>';
    return html + "</div></div>";
  }

  var CHIP_MAP = {
    "Any other fees?": "extrafees", "Is there a cap?": "cap", "What's the catch?": "catch",
    "Compare brokerages": "compare", "Commission options": "plans",
    "Income Builder": "income", "Can I switch plans later?": "switch",
    "How do I join?": "join", "Send me the agreement": "agreement", "Who is TSG?": "about",
    "Talk to us": "contact", "I'm a newer agent": "new", "Is there a local office?": "office",
    "Can I use my own brand?": "brand", "What support do you offer?": "support", "Which states?": "states",
    "Do you provide leads?": "leads", "Can I bring my team?": "team", "Same split on leases?": "leases",
    "Buying or selling my own home?": "ownhome", "Do I need to join the MLS?": "needjoin",
    "Can I stay part-time?": "plan80", "Can I be referral-only?": "referral", "When do I get paid?": "payday", "What do I upload after closing?": "closing", "Who pays the TC?": "tc", "What if I leave?": "pending",
    "What tools are included?": "tools", "What marketing do I get?": "materials", "Why trust TSG with my closings?": "highvol", "How fast do you respond?": "guidance", "Isn't TSG too small?": "small", "Is E&O included?": "eo",
  };

  function answer(msg) {
    var lower = " " + msg.toLowerCase().replace(/[’']/g, "'") + " ";
    if (CHIP_MAP[msg]) return byId(CHIP_MAP[msg], msg);
    if (msg === "Run my numbers") {
      return { html: "<p>Tell me about your closings. Any of these works:</p><ul><li>A recent sale price: <b>\"$650K sale\"</b></li><li>How many deals you did: <b>\"I sold 10 homes last year\"</b></li><li>Your yearly volume or GCI: <b>\"$4.5M volume\"</b> or <b>\"90k GCI\"</b></li></ul><p>I'll show what you'd keep on TSG's " + SPLIT + "/" + (100 - SPLIT) + " next to a traditional split.</p>", chips: ["$650K sale", "I sold 10 homes last year", "$4.5M volume"] };
    }
    if (msg === "If I refer 3 agents?") return byId("income", "refer 3 agents");

    var calc = calculator(msg);
    if (calc) return calc;

    var best = null, bestScore = 0;
    INTENTS.forEach(function (it) {
      var s = 0;
      it.strong.forEach(function (k) { if (hit(lower, k)) s += 3; });
      it.kw.forEach(function (k) { if (hit(lower, k)) s += 1; });
      if (it.id === "helpwith" && s > 3) s = 3; // general help answer: any specific answer wins a tie
      if (s > bestScore) { bestScore = s; best = it; }
    });
    if (best && bestScore >= 3) {
      var out = best.a(lower);
      return { html: out, chips: best.chips, unanswered: out === FALLBACK, topic: best.id };
    }
    return {
      html: FALLBACK,
      unanswered: true,
      chips: ["Commission options", "Any other fees?", "Compare brokerages"],
    };
  }
  function hit(text, k) {
    if (/^[a-z0-9 ]+$/.test(k) && k.length <= 4) {
      return new RegExp("(^|[^a-z0-9])" + k.trim() + "([^a-z0-9]|$)").test(text);
    }
    return text.indexOf(k) !== -1;
  }
  function byId(id, msg) {
    var it = INTENTS.filter(function (x) { return x.id === id; })[0];
    return { html: it.a((msg || "").toLowerCase()), chips: it.chips, topic: id };
  }

  /* ------------------------------------------------------------------ *
   * UI (shadow DOM so the host site's CSS can't break it)
   * ------------------------------------------------------------------ */
  var CSS = [
    ":host{all:initial;--navy:#14284b;--navy-2:#1d3a66;--green:#1f8a5b;--green-soft:#e3f3ea;--ink:#16202e;--muted:#5b6778;--line:#dfe4ea;--panel:#ffffff;--bubble:#f2f5f8;--shadow:0 18px 50px rgba(16,32,60,.22);",
    "font-family:'Poppins',system-ui,-apple-system,'Segoe UI',sans-serif;}",
    ":host([data-dark]){--ink:#e7edf4;--muted:#9aa8b9;--line:#2a3646;--panel:#121a25;--bubble:#1b2533;--green-soft:#173326;--shadow:0 18px 50px rgba(0,0,0,.5);}",
    "*{box-sizing:border-box}",
    ".launcher{position:fixed;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;align-items:center;gap:10px;border:0;cursor:pointer;",
    "background:linear-gradient(135deg,var(--navy),var(--green));color:#fff;border-radius:999px;padding:14px 20px 14px 16px;font:600 15px/1 inherit;font-family:inherit;box-shadow:var(--shadow);transition:transform .15s ease}",
    ".launcher:hover{transform:translateY(-2px)}",
    ".launcher:focus-visible,.send:focus-visible,.chip:focus-visible,.x:focus-visible,.btn:focus-visible{outline:3px solid #7cc6a1;outline-offset:2px}",
    ".launcher svg{width:22px;height:22px}",
    ".right{right:calc(20px + env(safe-area-inset-right,0px))}.left{left:calc(20px + env(safe-area-inset-left,0px))}",
    ".panel{position:fixed;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483001;width:min(400px,calc(100vw - 32px));height:min(640px,calc(100vh - 40px));",
    "background:var(--panel);color:var(--ink);border-radius:18px;box-shadow:var(--shadow);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line)}",
    ".panel[hidden],.launcher[hidden]{display:none}",
    "@media (max-width:480px){.panel{width:auto;left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));height:calc(100% - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))}}",
    ".head{background:linear-gradient(120deg,var(--navy) 0%,var(--navy-2) 55%,var(--green) 130%);color:#fff;padding:16px 16px 14px;display:flex;gap:12px;align-items:flex-start}",
    ".mark{flex:none;width:38px;height:38px;border-radius:10px;background:rgba(255,255,255,.14);display:grid;place-items:center;font:700 13px/1 'Poppins',system-ui,sans-serif;letter-spacing:.04em}",
    ".ht{flex:1;min-width:0}.ht b{display:block;font-size:16px;font-weight:700}",
    ".ht span{display:block;font:500 11px/1.4 'Poppins',system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;opacity:.78;margin-top:3px}",
    ".x{background:rgba(255,255,255,.12);border:0;color:#fff;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:18px;line-height:1}",
    ".log{flex:1;overflow-y:auto;padding:16px 14px 6px;display:flex;flex-direction:column;gap:12px;scroll-behavior:smooth}",
    ".msg{max-width:92%;font-size:14px;line-height:1.55}",
    ".bot{align-self:flex-start;background:var(--bubble);border-radius:4px 14px 14px 14px;padding:10px 13px}",
    ".me{align-self:flex-end;background:var(--navy);color:#fff;border-radius:14px 4px 14px 14px;padding:9px 13px}",
    ":host([data-dark]) .me{background:#2b4c80}",
    ".bot p{margin:0 0 8px}.bot p:last-child{margin-bottom:0}.bot ul,.bot ol{margin:4px 0 8px;padding-left:20px}.bot li{margin:3px 0}",
    ".bot b{color:inherit;font-weight:700}",
    ".bot a{color:var(--green);font-weight:600}",
    ".fine{font-size:12.5px;color:var(--muted)}.cta{margin-top:10px !important;padding-top:8px;border-top:1px dashed var(--line)}",
    ".tw{overflow-x:auto;margin:6px 0 8px}",
    "table{border-collapse:collapse;width:100%;font-size:12.5px;font-variant-numeric:tabular-nums}",
    "th{text-align:left;font:600 10.5px/1.3 'Poppins',system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);padding:6px 6px;border-bottom:1px solid var(--line)}",
    "td{padding:6px 6px;border-bottom:1px solid var(--line);vertical-align:top}",
    "tr.tsg td{background:var(--green-soft);font-weight:600}",
    "td .sub{display:block;font-weight:400;font-size:11px;color:var(--muted)}",
    ".chips{display:flex;flex-wrap:wrap;gap:6px;padding:4px 14px 10px}",
    ".chip{border:1px solid var(--green);background:transparent;color:var(--green);border-radius:999px;padding:6px 11px;font:600 12.5px/1.2 inherit;font-family:inherit;cursor:pointer}",
    ".chip:hover{background:var(--green);color:#fff}",
    ":host([data-dark]) .chip{color:#6fd0a0;border-color:#3d7d5d}:host([data-dark]) .chip:hover{background:#2f6e50;color:#fff}",
    ".contact{margin-top:8px;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--panel)}",
    ".c-label{display:block;font:600 10.5px/1.3 'Poppins',system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}",
    ".c-val{display:block;font-weight:600;user-select:all;margin-top:2px;word-break:break-all}",
    ".c-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}",
    ".btn{display:inline-block;border:0;background:var(--green);color:#fff !important;text-decoration:none;border-radius:8px;padding:7px 12px;font:600 13px/1.2 inherit;font-family:inherit;cursor:pointer}",
    ".btn.ghost{background:transparent;color:var(--green) !important;border:1px solid var(--green)}",
    ":host([data-dark]) .btn.ghost{color:#6fd0a0 !important;border-color:#3d7d5d}",
    ".form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);background:var(--panel)}",
    ".in{flex:1;min-width:0;border:1px solid var(--line);background:var(--bubble);color:var(--ink);border-radius:10px;padding:10px 12px;font:15px/1.3 inherit;font-family:inherit}",
    ".in:focus{outline:2px solid var(--green);outline-offset:0}",
    ".send{border:0;background:var(--green);color:#fff;border-radius:10px;padding:0 14px;cursor:pointer;font:600 14px/1 inherit;font-family:inherit}",
    ".foot{font:500 10.5px/1.4 'Poppins',system-ui,sans-serif;color:var(--muted);text-align:center;padding:0 12px 10px;background:var(--panel)}",
    ".typing{display:inline-flex;gap:4px}.typing i{width:6px;height:6px;border-radius:50%;background:var(--muted);animation:b 1s infinite}",
    ".typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}",
    "@keyframes b{0%,80%,100%{opacity:.3}40%{opacity:1}}",
    "@media (prefers-reduced-motion:reduce){.launcher,.typing i{transition:none;animation:none}.log{scroll-behavior:auto}}",
  ].join("");

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';

  function loadFont() {
    if (!CONFIG.loadFont) return;
    var links = document.querySelectorAll('link[href*="fonts.googleapis.com"]');
    for (var i = 0; i < links.length; i++) if (/Poppins/.test(links[i].href)) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }

  function mount() {
    loadFont();
    var host = document.createElement("div");
    host.id = "tsg-agent-chat";
    document.body.appendChild(host);
    var root = host.attachShadow({ mode: "open" });

    // Follow the page's light/dark setting.
    function syncTheme() {
      var t = document.documentElement.getAttribute("data-theme");
      var dark = t === "dark" || (t !== "light" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
      if (CONFIG.theme === "light") dark = false;
      if (CONFIG.theme === "dark") dark = true;
      if (dark) host.setAttribute("data-dark", ""); else host.removeAttribute("data-dark");
    }
    syncTheme();
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTheme);
      new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    } catch (e) {}

    var side = CONFIG.position === "left" ? "left" : "right";
    root.innerHTML =
      "<style>" + CSS + "</style>" +
      '<button class="launcher ' + side + '" type="button" aria-label="Ask TSG a question">' + ICON + "<span>Questions? Ask TSG</span></button>" +
      '<section class="panel ' + side + '" role="dialog" aria-label="TSG agent questions" hidden>' +
      '<header class="head"><div class="mark">TSG</div><div class="ht"><b>Thinking about joining TSG?</b><span>How we compare</span></div>' +
      '<button class="x" type="button" aria-label="Close chat">×</button></header>' +
      '<div class="log" aria-live="polite"></div>' +
      '<div class="chips"></div>' +
      '<form class="form"><label for="tsg-q" style="position:absolute;left:-9999px">Your question</label>' +
      '<input id="tsg-q" class="in" type="text" autocomplete="off" placeholder="Ask about splits, fees, support…" maxlength="300">' +
      '<button class="send" type="submit">Send</button></form>' +
      '<div class="foot">' + CONFIG.brand + " · Terms subject to the signed agreement</div>" +
      "</section>";

    var launcher = root.querySelector(".launcher");
    var panel = root.querySelector(".panel");
    var log = root.querySelector(".log");
    var chipsEl = root.querySelector(".chips");
    var form = root.querySelector(".form");
    var input = root.querySelector(".in");
    var started = false;

    function wrapTables(html) {
      return html.replace(/<table/g, '<div class="tw"><table').replace(/<\/table>/g, "</table></div>");
    }
    function add(html, who) {
      var d = document.createElement("div");
      d.className = "msg " + who;
      if (who === "me") d.textContent = html; else d.innerHTML = wrapTables(html);
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
      return d;
    }
    function setChips(list) {
      chipsEl.innerHTML = "";
      (list || []).forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.textContent = c;
        b.addEventListener("click", function () { ask(c); });
        chipsEl.appendChild(b);
      });
    }
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function ask(q) {
      q = (q || "").trim();
      if (!q) return;
      add(q, "me");
      setChips([]);
      var t = add('<span class="typing"><i></i><i></i><i></i></span>', "bot");
      setTimeout(function () {
        var r = answer(q);
        logChat(q, r);
        t.innerHTML = wrapTables(r.html);
        setChips(r.chips);
        log.scrollTop = log.scrollHeight;
      }, reduce ? 0 : 450);
    }
    function greet() {
      if (started) return;
      started = true;
      add("<p>Hi, I'm the TSG assistant. I can answer questions about fees, support, leads and teams, and show how TSG compares with traditional brokerages.</p><p>What would you like to know?</p>", "bot");
      setChips(["Any other fees?", "Compare brokerages", "Why trust TSG with my closings?", "Run my numbers", "Do you provide leads?", "I'm a newer agent"]);
    }
    function open() { panel.hidden = false; launcher.hidden = true; greet(); setTimeout(function () { input.focus({ preventScroll: true }); }, 50); }
    function close() { panel.hidden = true; launcher.hidden = false; launcher.focus(); }

    launcher.addEventListener("click", open);
    root.querySelector(".x").addEventListener("click", close);
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    form.addEventListener("submit", function (e) { e.preventDefault(); var q = input.value; input.value = ""; ask(q); });
    log.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-copy-btn]");
      if (!b) return;
      var v = b.getAttribute("data-copy-btn");
      var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy address"; }, 1600); };
      try {
        navigator.clipboard.writeText(v).then(done, function () { selectText(b); });
      } catch (err) { selectText(b); }
    });
    function selectText(b) {
      var el = b.closest(".contact").querySelector(".c-val");
      var r = document.createRange(); r.selectNodeContents(el);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }

    window.TSGChat = { open: open, close: close, ask: function (q) { open(); ask(q); }, answer: answer };
    if (CONFIG.openOnLoad) open();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
