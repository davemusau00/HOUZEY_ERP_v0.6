import { policyPages } from './config.mjs';
import { capabilities, help, resources } from './content.mjs';
import { scenarios } from './contract.mjs';

export const escape = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const primary = (href, text) => '<a class="button button-primary" href="' + escape(href) + '">' + escape(text) + '</a>';
const secondary = (href, text) => '<a class="button button-secondary" href="' + escape(href) + '">' + escape(text) + '</a>';
const enquire = source => '/book-a-walkthrough?source=' + encodeURIComponent(source);
const demo = id => '/demo?scenario=' + encodeURIComponent(id);
const contactLink = address => '<a href="mailto:' + escape(address) + '">' + escape(address) + '</a>';
const page = (route, title, description, content, extra = {}) => ({ route, title, description, content, ...extra });
const logo = '<img width="28" height="28" src="/assets/houzey.svg" alt=""><span>HOUZEY <small>ERP</small></span>';

function nav(config) {
  return '<a href="/product">Product</a><a href="/for/agencies">Agencies</a><a href="/for/owner-operators">Owners</a><a href="/pricing">Pricing</a>' +
    (config.privateAppUrl ? '<a href="' + escape(config.privateAppUrl) + '">Sign in</a>' : '');
}

function header(config) {
  return '<header class="site-header"><div class="wrap masthead"><a class="brand" href="/" aria-label="HOUZEY ERP home">' + logo + '</a>' +
    '<nav class="desktop-nav" aria-label="Primary">' + nav(config) + '</nav><div class="desktop-cta">' + primary('/demo', 'Try the demo') + '</div>' +
    '<details class="mobile-nav"><summary>Menu</summary><nav aria-label="Primary">' + nav(config) + primary('/demo', 'Try the demo') + '</nav></details></div></header>';
}

function footer(config) {
  return '<footer class="site-footer"><div class="wrap"><div class="footer-grid"><div><a class="brand" href="/" aria-label="HOUZEY ERP home">' + logo + '</a><p>Property and rent management for Kenyan owners and agencies.</p></div>' +
    '<nav aria-label="Explore"><strong>Explore</strong><a href="/product">Product</a><a href="/demo">Acacia demo</a><a href="/pricing">Pricing</a><a href="/resources">Resources</a></nav>' +
    '<nav aria-label="Support"><strong>Support</strong><a href="/help">Help</a><a href="/contact">Contact</a><a href="/status">Service status</a><a href="/changelog">Changelog</a></nav>' +
    '<nav aria-label="Policies"><strong>Policies</strong><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/security">Security</a><a href="/data-processing">Data processing</a></nav>' +
    '</div><div class="footer-base"><span>' + escape(config.legalEntity || 'HOUZEY ERP') + '</span><span>Built for Kenyan residential property teams</span></div></div></footer>';
}

function plannerExample(tenant = false) {
  const stats = tenant
    ? [['June bill', 'KSh 21,400'], ['Amount due', 'KSh 0'], ['Extra payment held', 'KSh 2,600']]
    : [['Bank balance', 'KSh 40,400'], ['Money set aside', 'KSh 24,000'], ['Due to owner', 'KSh 16,400']];
  return '<div class="example-sheet"><span>Acacia Court · June 2026</span><strong>' + (tenant ? 'Tenant balance' : 'Month-end statement') +
    '</strong><dl>' + stats.map(([label, amount]) => '<div><dt>' + label + '</dt><dd>' + amount + '</dd></div>').join('') + '</dl></div>';
}

const captureAlt = {
  'agency-close': 'Acacia Court sample June statement, with KSh 24,000 set aside and KSh 16,400 due to the owner.',
  'tenant-balance': 'Acacia tenant Balance screen with zero due, KSh 20,000 deposit held and KSh 2,600 credit.',
  'unit-register': 'Acacia Court’s filed register showing occupied unit B04 and its sample tenancy.',
  'issued-rent': 'HOUZEY filed rent bill showing the KSh 21,400 June charge for unit B04.',
  reconciliation: 'HOUZEY compares bank and PayBill statement records to explain the June cash position.',
};

function image(captures, key, eager = false) {
  if (!captures.has(key)) return '';
  return '<img src="/assets/captures/' + key + '.webp" alt="' + escape(captureAlt[key]) + '" ' +
    (eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"') + '>';
}

function heroImage(captures) {
  const choices = [
    { key: 'agency-close', label: 'Month-end statement', title: 'Reviewed June statement', detail: 'KSh 16,400 due to the owner · KSh 24,000 set aside', scenario: 'agency-close' },
    { key: 'reconciliation', label: 'Statement check', title: 'Compare both statements', detail: 'Bank and PayBill records at the June cutoff', scenario: 'agency-close' },
    { key: 'issued-rent', label: 'Rent bills', title: 'Review the rent bills', detail: 'KSh 21,400 for sample unit B04', scenario: 'reviewer' },
    { key: 'tenant-balance', label: 'Tenant view', title: 'A clear tenant balance', detail: 'KSh 0 due · KSh 2,600 extra payment held', scenario: 'tenant' },
    { key: 'unit-register', label: 'Unit register', title: 'Start with current records', detail: 'Lease dates and rent for sample unit B04', scenario: 'portfolio' },
  ].filter(choice => captures.has(choice.key));
  if (!choices.length) return plannerExample();
  const selected = choices[0];
  return '<div class="product-preview" data-product-preview>' +
    '<div class="preview-topbar"><div class="preview-window"><i></i><i></i><i></i></div><span class="preview-brand">HOUZEY <small>WORKSPACE</small></span>' +
    '<span class="preview-sample"><i></i> Fictional Acacia data</span></div>' +
    '<div class="preview-stage" role="tabpanel" id="product-preview-panel" aria-labelledby="product-preview-tab-0"><img id="product-preview-image" data-preview-image src="/assets/captures/' + selected.key + '.webp" alt="' + escape(captureAlt[selected.key]) + '" fetchpriority="high"></div>' +
    '<div class="preview-details"><div role="status" aria-live="polite" aria-atomic="true"><span class="preview-kicker">Inside the workspace</span><strong data-preview-title>' + escape(selected.title) + '</strong><span data-preview-detail>' + escape(selected.detail) + '</span></div>' +
    '<a data-preview-link data-demo="' + selected.scenario + '" href="' + demo(selected.scenario) + '">Explore this view <span aria-hidden="true">&rarr;</span></a></div>' +
    '<div class="preview-tabs" role="tablist" aria-label="Preview Acacia workflows">' + choices.map((choice, index) =>
      '<button type="button" role="tab" id="product-preview-tab-' + index + '" aria-controls="product-preview-panel" aria-selected="' + (index === 0) + '" tabindex="' + (index === 0 ? '0' : '-1') + '" data-preview-choice data-image="' + choice.key + '" data-alt="' + escape(captureAlt[choice.key]) + '" data-title="' + escape(choice.title) + '" data-detail="' + escape(choice.detail) + '" data-scenario="' + choice.scenario + '">' + escape(choice.label) + '</button>'
    ).join('') + '</div></div>';
}

function intro(title, desc, detail = '', links = '') {
  return '<section class="page-intro"><div class="wrap"><div class="measure">' +
    (detail ? '<p class="eyebrow">' + escape(detail) + '</p>' : '') +
    '<h1>' + escape(title) + '</h1><p class="lede">' + escape(desc) + '</p>' +
    (links ? '<div class="actions">' + links + '</div>' : '') + '</div></div></section>';
}

function card(title, description, href, link = 'See details') {
  return '<article class="card"><h3>' + escape(title) + '</h3><p>' + escape(description) + '</p><a class="text-link" href="' + escape(href) + '">' + escape(link) + '</a></article>';
}

function audienceCard(audience, title, description, href, link) {
  return '<article class="card audience-card"><p class="eyebrow">' + escape(audience) + '</p><h3>' + escape(title) + '</h3><p>' + escape(description) + '</p><a class="text-link" href="' + escape(href) + '">' + escape(link) + '</a></article>';
}

function sectionList(items) {
  return '<div class="text-sections">' + items.map(([heading, paragraph]) => (
    '<section><h2>' + escape(heading) + '</h2><p>' + escape(paragraph) + '</p></section>'
  )).join('') + '</div>';
}

function workflow(captures) {
  const steps = [
    ['Property and tenancy records', 'Start with the current details for sample unit B04.', 'unit-register', 'portfolio'],
    ['Rent bills', 'Review the June bill for KSh 21,400.', 'issued-rent', 'reviewer'],
    ['Check bank and PayBill statements', 'Match statement entries to rent payments and check the totals.', 'reconciliation', 'agency-close'],
    ['Reviewed month-end statement', 'See the money set aside and KSh 16,400 due to the owner.', 'agency-close', 'owner-portal'],
  ];
  return '<section class="section wrap" id="workflow"><div class="section-title"><div><p class="eyebrow">One month at Acacia Court</p><h2>From the register to the statement</h2></div>' +
    '<p>Follow June 2026 from a property record to a statement the team can explain.</p></div><div class="workflow-grid">' +
    steps.map(([title, text, key, id]) => '<article class="workflow-card">' + (image(captures, key) ? '<div class="workflow-image">' + image(captures, key) + '</div>' : '') +
      '<div class="workflow-copy"><h3>' + title + '</h3><p>' + text + '</p><a class="text-link" href="' + demo(id) + '">See this example</a></div></article>').join('') +
    '</div></section>';
}

function audiences() {
  return '<section class="section audience-band"><div class="wrap"><div class="section-title"><div><p class="eyebrow">Find your workflow</p><h2>Choose how you manage rentals</h2></div>' +
    '<p>Choose the path that fits your work. HOUZEY supports owners managing their own properties and teams managing homes for owners.</p></div>' +
    '<div class="card-grid two">' +
    audienceCard('PROPERTY OWNER', 'I manage my own properties', 'Keep rent, repairs and property costs together. See what is available after tenant deposits, bills and extra payments are accounted for.', '/for/owner-operators', 'See owner examples') +
    audienceCard('PROPERTY AGENCY', 'I manage properties for owners', 'Give your team a clear monthly process for rent, statement checks and owner reports, with a separate review before a close is approved.', '/for/agencies', 'See agency examples') +
    '</div></div></section>';
}

function story() {
  return '<section class="section proof-band"><div class="wrap story-grid"><div><p class="eyebrow">Fictional worked example</p><h2>See where the money goes.</h2>' +
    '<p>Acacia Court’s June agency statement shows what came in, what is set aside and what is due to the owner. A later bank record confirms the July payment.</p>' +
    '<a class="text-link" href="/resources/acacia-month-end">Read the worked Acacia month</a></div><div class="proof-ledger">' +
    '<dl><div><dt>June rent bill</dt><dd>KSh 21,400</dd></div><div><dt>Rent payments received</dt><dd>KSh 18,000 + 6,000</dd></div>' +
    '<div><dt>Extra tenant payment held</dt><dd>KSh 2,600</dd></div><div><dt>Bank balance at month end</dt><dd>KSh 40,400</dd></div>' +
    '<div><dt>Money set aside</dt><dd>KSh 24,000</dd></div><div class="ledger-total"><dt>Due to the owner</dt><dd>KSh 16,400</dd></div></dl></div></div></section>';
}

function prepare() {
  return '<section class="wrap section prepare"><div><p class="eyebrow">Getting started</p><h2>Start with one property and one month.</h2>' +
    '<p>We will agree the records, people and first result with you before setup begins.</p><a class="text-link" href="/resources/first-property-checklist">Read the first-property checklist</a></div>' +
    '<ul><li>Property, tenancy and rent records</li><li>Bank and PayBill statements for the same month</li><li>Who prepares and who checks the figures</li><li>Any starting balances that need review</li></ul></section>';
}

function faq(items) {
  return '<div class="faq">' + items.map(([question, answer]) => '<details><summary>' + escape(question) + '</summary><p>' + escape(answer) + '</p></details>').join('') + '</div>';
}

function quoteFaq() {
  return faq([
    ['What do you need to prepare a quote?', 'We look at how many rental units you want in HOUZEY and whether you need help setting up or moving existing property records.'],
    ['How do bank and M-PESA PayBill statements fit in?', 'Bring statement exports and related payment evidence. HOUZEY helps you match entries to rent records; payments still go through your usual bank or PayBill channel.'],
    ['Can I start with one property?', 'Ask for an assisted walkthrough to agree the starting property, reporting month, records and team.'],
    ['Does the demo use real property information?', 'No. The Acacia demo uses fictional property, tenant and payment records in a separate practice space.'],
  ]);
}

function home(captures) {
  return '<section class="home-hero"><div class="hero-orbit hero-orbit-one" aria-hidden="true"></div><div class="hero-orbit hero-orbit-two" aria-hidden="true"></div>' +
    '<div class="wrap hero-grid"><div class="hero-content"><p class="eyebrow"><span class="eyebrow-mark"></span>Property management for Kenyan rentals</p>' +
    '<h1>Manage rentals.<br>Track rent.<br><em>See the full month.</em></h1><p class="lede">Keep property records, rent, repairs and month-end statements together. Match bank and M-PESA PayBill statements to recorded payments.</p>' +
    '<div class="actions">' + primary('/demo', 'Explore the demo') + secondary(enquire('home'), 'Book a walkthrough') + '</div>' +
    '<div class="hero-assurance"><span class="assurance-check" aria-hidden="true">&#10003;</span><span>Try real workflows with fictional Acacia Court records. No account needed.</span></div></div>' +
    '<figure class="hero-figure"><div class="product-frame">' + heroImage(captures) + '</div><figcaption>Sample screens from the HOUZEY property workspace</figcaption></figure></div>' +
    '<div class="wrap hero-proof" aria-label="How HOUZEY works"><span><i aria-hidden="true">01</i> Rent payments checked against statements</span><span><i aria-hidden="true">02</i> A separate check for agency closes</span><span><i aria-hidden="true">03</i> Each person sees records for their role</span></div></section>' +
    audiences() + workflow(captures) + story() + prepare() +
    '<section class="section wrap pricing-lane"><div><p class="eyebrow">Pricing and setup</p><h2>Get a quote for your portfolio.</h2><p>Tell us how many rental units you manage and what setup help you need.</p>' +
    '<a class="text-link" href="/pricing">See how quotes work</a></div>' + quoteFaq() + '</section>' +
    '<section class="section closing"><div class="wrap"><h2>Talk through your first month.</h2><div class="actions">' + primary('/demo', 'Explore the demo') + secondary(enquire('home'), 'Book a walkthrough') + '</div></div></section>';
}

function audience(owner) {
  const title = owner ? 'For owners who manage their own properties' : 'For property agencies';
  const description = owner ? 'Track rent and repairs, then see what is available after tenant deposits, utility charges and extra tenant payments are accounted for.' :
    'Give your team a clear monthly process for rent, statement checks and owner reports, with a separate review before a close is approved.';
  const items = owner ? [
    ['Keep property records and rent together', 'Prepare unit and tenancy details, rent bills and bank or PayBill statement records for each month.'],
    ['Know what money is available', 'In the separate Acacia owner example, KSh 42,000 is in the bank at month end. KSh 24,000 is set aside for the tenant deposit, utility charges and extra tenant payment. KSh 18,000 remains after a KSh 2,000 repair.'],
    ['Use reviewed figures for the next month', 'Carry the money held and the available balance forward from the reviewed property records.'],
  ] : [
    ['Prepare the month, then have it checked', 'One team member gathers payment records and prepares the month-end statement. A different authorised reviewer checks and approves that version.'],
    ['Show each owner how the amount is worked out', 'The statement connects rent received, agency fees, approved costs and money held for deposits, utilities and tenant credit. At Acacia Court, KSh 16,400 is due to the owner for June.'],
    ['Record a later payment separately', 'The bank record confirms when money was sent after the month-end statement. Owners and their delegates see the statements available to them.'],
  ];
  const links = primary(demo(owner ? 'owner-close' : 'agency-close'), owner ? 'Try the owner example' : 'Try the agency example') +
    secondary(enquire(owner ? 'owner-operator' : 'agency'), 'Book a walkthrough');
  return page(owner ? '/for/owner-operators' : '/for/agencies', title, description,
    intro(title, description, 'Kenyan residential property', links) + '<div class="wrap section narrow">' + sectionList(items) + '</div>' + prepare());
}

function demoPages(config) {
  const demoURL = id => config.demoOrigin + '/?scenario=' + encodeURIComponent(id);
  const description = 'Work through a fictional Acacia month using the property screens and sample evidence.';
  const cards = scenarios.map(([id, title, copy, role]) => '<article class="card"><p class="eyebrow">' + role + '</p><h3>' + title + '</h3><p>' + copy +
    '</p><a class="text-link" href="' + demoURL(id) + '" data-demo="' + id + '">Start ' + title.toLowerCase() + '</a></article>').join('');
  return [
    page('/demo', 'Try HOUZEY at Acacia Court', description, intro('Try HOUZEY at Acacia Court', description, 'Fictional data', primary(demoURL('agency-close'), 'Start with the agency close') + secondary('/demo/explore', 'Explore the workspace')) +
      '<section class="section wrap"><div class="section-title"><h2>Guided scenarios</h2><p>Choose the work your team would do first.</p></div><div class="card-grid" data-demo-picker>' + cards + '</div></section>'),
    page('/demo/explore', 'Explore the Acacia workspace', 'Browse nine fictional roles and the screens each role can use.',
      intro('Explore the Acacia workspace', 'Browse nine fictional roles and the screens each role can use.', 'Fictional data',
        primary(demoURL('explore'), 'Open the workspace') + secondary('/demo', 'Choose a guided scenario')) +
      '<div class="section wrap narrow"><ul class="plain-list"><li>Agency operator</li><li>Property manager</li><li>Finance preparer</li><li>Finance reviewer</li><li>Front desk</li><li>Tenant</li><li>Property owner</li><li>Delegated owner</li><li>Caretaker</li></ul></div>'),
  ];
}

function form(config, type, source) {
  if (!config.acceptsEnquiries) return '<p>Walkthrough requests open when this site is published.</p>';
  const notice = config.legalEntity ? escape(config.legalEntity) + ' uses these details to answer your request. Read the <a href="/privacy">privacy notice</a>.' :
    'Use fictional contact details in this local preview. Read the <a href="/privacy">privacy notice</a>.';
  return '<form data-enquiry data-request="' + type + '" data-source="' + source + '" data-notice="' + escape(config.noticeVersion) + '" class="enquiry" hidden>' +
    '<fieldset><legend>Your details</legend><p class="form-error" role="alert" tabindex="-1" data-error hidden></p><div class="form-grid">' +
    '<label>Full name <input required maxlength="120" name="name" autocomplete="name"></label>' +
    '<label>Work email or phone <input required maxlength="160" name="contact" autocomplete="off"></label>' +
    '<label>I am a <select name="role" required><option value="">Choose one</option><option value="agency">Property agency</option><option value="owner-operator">Owner managing my own properties</option></select></label>' +
    '<label>Rental units in your portfolio <select name="unitBand" required><option value="">Choose a range</option><option value="1-20">1 to 20</option><option value="21-50">21 to 50</option>' +
    '<option value="51-100">51 to 100</option><option value="101-250">101 to 250</option><option value="251-500">251 to 500</option><option value="501+">501 or more</option><option value="unsure">Unsure</option></select></label>' +
    '<label class="wide">How you manage today <span>(optional)</span><input maxlength="240" name="process" autocomplete="off"></label>' +
    '<label class="wide">What would you like us to show you? <span>(optional)</span><textarea rows="4" maxlength="800" name="goals"></textarea></label></div>' +
    '<p class="form-note">Leave tenant information, account details and portfolio files for the authorised onboarding channel.</p>' +
    '<p class="form-note">' + notice + '</p><label class="check"><input name="noticeAccepted" type="checkbox" required> I have read the notice and agree to be contacted about this request.</label>' +
    '<div class="actions"><button class="button button-primary" type="submit">' + ({ quote: 'Request a quote', walkthrough: 'Request a walkthrough', pilot: 'Request a pilot' })[type] +
    '</button></div></fieldset><p role="status" data-form-status></p></form>' +
    '<noscript><p>Enable JavaScript to send this request securely.' + (config.contact ? ' You can also email ' + contactLink(config.contact) + '.' : '') + '</p></noscript>';
}

function enquiries(config) {
  const description = 'Tell us about your team, operating mode and the workflow you want to review.';
  return [
    page('/pricing', 'Pricing for your portfolio', 'Request a quote based on the rental units you manage and the setup help you need.',
      intro('Pricing for your portfolio', 'Request a quote based on the rental units you manage and the setup help you need.', 'Plans and setup', primary('#quote', 'Request a quote')) +
      '<section class="section wrap split"><div><h2>How we prepare your quote</h2><p>We count the units included in your HOUZEY portfolio, including vacant units. Help with moving and checking existing records is discussed separately.</p></div>' +
      quoteFaq() + '</section><section class="section form-section" id="quote"><div class="wrap narrow"><h2>Request a quote</h2>' + form(config, 'quote', 'pricing') + '</div></section>'),
    page('/book-a-walkthrough', 'Book a walkthrough', description, intro('Book a walkthrough', description) +
      '<section class="section form-section"><div class="wrap narrow">' + form(config, 'walkthrough', 'walkthrough') + '</div></section>'),
    page('/pilot', 'Request an assisted pilot', 'Agree a starting property, a reporting month and the people who will review the first result.',
      intro('Request an assisted pilot', 'Agree a starting property, a reporting month and the people who will review the first result.') +
      '<section class="section form-section"><div class="wrap narrow">' + form(config, 'pilot', 'pilot') + '</div></section>'),
    page('/request-received', 'Your request', 'Recover the acknowledgement for your HOUZEY enquiry.',
      intro('Your request', 'Recover the acknowledgement for your HOUZEY enquiry.') +
      '<section class="section wrap narrow"><div class="card" data-receipt><p data-receipt-message role="status">Checking for a saved request in this browser…</p>' +
      '<dl class="receipt" hidden><dt>Reference</dt><dd data-reference></dd><dt>Received in East Africa Time</dt><dd data-received></dd></dl>' +
      '<p><a class="text-link" href="/book-a-walkthrough">Return to the walkthrough form</a></p><noscript><p>Enable JavaScript to retrieve the acknowledgement.</p></noscript></div></section>', { noindex: true }),
  ];
}

function editorial(list, prefix, title, description, captures) {
  return [
    page('/' + prefix, title, description, intro(title, description) + '<div class="section wrap card-grid">' +
      list.map(item => card(item.title, item.description, '/' + prefix + '/' + item.slug, 'Read ' + item.title.toLowerCase())).join('') + '</div>'),
    ...list.map(item => page('/' + prefix + '/' + item.slug, item.title, item.description,
      intro(item.title, item.description, title, item.scenario ? primary(demo(item.scenario), 'Open the Acacia example') : '') +
      '<article class="section wrap narrow">' +
      (item.image && image(captures, item.image) ? '<figure class="article-preview">' + image(captures, item.image) + '<figcaption>Acacia Court fictional data in HOUZEY</figcaption></figure>' : '') +
      (item.sourceDate ? '<p>Reviewed <time datetime="' + escape(item.sourceDate) + '">' + escape(item.sourceDate) + '</time></p>' : '') +
      sectionList(item.sections) + (item.download ? '<a class="button button-secondary" href="/downloads/rent-roll-template.csv" download>Download blank property and rent template (CSV)</a>' : '') + '</article>')),
  ];
}

function notices(config) {
  return Object.entries(policyPages).map(([slug, title]) => {
    const policy = config.policies[slug];
    const preview = {
      privacy: 'The local preview uses fictional Acacia records and test enquiry details. The published service will include the applicable controller, purpose, retention and contact information.',
      terms: 'The Acacia walkthrough is intended for exploring HOUZEY with fictional records. Use the approved workspace and authorised payment channels for real property work.',
      security: 'The public website, practice demo, and private ERP have separate access and storage. Demo roles are used for the fictional dataset.',
      'data-processing': 'Portfolio records are agreed through an authorised onboarding channel. The local enquiry form is for fictional test contact details.',
    }[slug];
    const description = policy ? 'Read the published HOUZEY ' + title.toLowerCase() + '.' : preview;
    const content = !policy ? '' : '<article class="section wrap narrow"><p>Effective <time datetime="' + escape(policy.effectiveDate) + '">' + escape(policy.effectiveDate) + '</time></p>' +
      policy.sections.map(({ heading, body }) => '<section class="policy-section"><h2>' + escape(heading) + '</h2>' + body.map(line => '<p>' + escape(line) + '</p>').join('') + '</section>').join('') +
      (config.privacyContact ? '<p>Questions and requests can be sent to ' + contactLink(config.privacyContact) + '.</p>' : '') + '</article>';
    return page('/' + slug, title, description, intro(title, description) + content);
  });
}

function servicePages(config) {
  const description = 'See recent observations for the public website, demo and enquiry service.';
  return [
    page('/contact', 'Contact HOUZEY', 'Talk to us about a walkthrough, a quote or an existing setup.',
      intro('Contact HOUZEY', 'Talk to us about a walkthrough, a quote or an existing setup.', '', primary(enquire('contact'), 'Contact the product team') + secondary('/help/portal-access', 'Get portal access help')) +
      (config.contact ? '<section class="section wrap narrow"><h2>Business enquiries</h2><p>Email ' + contactLink(config.contact) + '.</p></section>' : '')),
    page('/status', 'Service status', description, intro('Service status', description) +
      '<section class="section wrap narrow" data-service-status><p data-observation role="status">No current observations.</p><dl class="status-list">' +
      [['website', 'Public website'], ['demo', 'Acacia demo'], ['enquiries', 'Enquiry service']].map(([key, title]) => '<div><dt>' + title + '</dt><dd data-service="' + key + '">Unknown</dd></div>').join('') + '</dl></section>'),
    page('/changelog', 'Public releases', 'Find the public website release and its relationship to the property workspace.',
      intro('Public releases', 'Find the public website release and its relationship to the property workspace.') +
      '<section class="section wrap narrow"><h2>' + escape(config.release) + '</h2><p>The acquisition release includes the public product pages, fictional Acacia scenarios and enquiry entry points. The practice workspace uses the HOUZEY ERP v0.6 source and example records.</p></section>'),
    page('/sign-in', 'Sign in to HOUZEY', 'Open your existing authorised property workspace.',
      intro('Sign in to HOUZEY', 'Open your existing authorised property workspace.', '',
        (config.privateAppUrl ? primary(config.privateAppUrl, 'Open the private workspace') : '') + secondary('/help/portal-access', 'Get portal access help')), { noindex: true }),
    page('/sign-up', 'Start your HOUZEY setup', 'Tell us about your property team and agree the first assisted setup.',
      intro('Start your HOUZEY setup', 'Tell us about your property team and agree the first assisted setup.', '', primary('/pilot', 'Request an assisted pilot'))),
    page('/404', 'Page unavailable', 'Use the homepage to find a product workflow, demo or walkthrough.',
      intro('Page unavailable', 'Use the homepage to find a product workflow, demo or walkthrough.', '', primary('/', 'Go to the homepage')), { noindex: true }),
    page('/maintenance', 'Service temporarily unavailable', 'Please try again shortly or check the latest service observation.',
      intro('Service temporarily unavailable', 'Please try again shortly or check the latest service observation.', '', primary('/status', 'Check service status')), { noindex: true }),
  ];
}

export function pages(config, captures) {
  return [
    page('/', 'Property management for Kenya', 'Manage rental properties with HOUZEY. Keep rent, repairs, statement checks and owner reports together for owners and agencies in Kenya.', home(captures)),
    ...editorial(capabilities, 'product', 'Property operations and finance', 'Link the tenancy register, books, repairs and approvals across your team.', captures),
    audience(false), audience(true), ...enquiries(config), ...demoPages(config),
    ...editorial(resources.map(item => ({ ...item, sourceDate: '2026-12-01' })), 'resources', 'Resources', 'Prepare your records and see a worked property month.', captures),
    ...editorial(help.map(item => ({ ...item, sourceDate: '2026-12-01' })), 'help', 'Help', 'Find the right next step for a portal or Acacia workflow.', captures),
    ...servicePages(config), ...notices(config),
  ];
}

export function document(config, entry, assetPaths, captures) {
  const title = escape(entry.title + ' | HOUZEY ERP');
  const description = escape(entry.description);
  const canonical = escape(config.publicOrigin + (entry.route === '/' ? '/' : entry.route));
  const indexable = config.production && !entry.noindex;
  const promo = escape(config.publicOrigin + (captures.has('agency-close') ? '/assets/captures/agency-close.webp' : '/assets/houzey-512.png'));
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="theme-color" content="#18382d"><meta name="description" content="' + description + '"><title>' + title + '</title>' +
    (indexable ? '<link rel="canonical" href="' + canonical + '">' : '<meta name="robots" content="noindex, nofollow">') +
    '<meta property="og:title" content="' + title + '"><meta property="og:description" content="' + description + '"><meta property="og:type" content="website">' +
    '<meta property="og:url" content="' + canonical + '"><meta property="og:image" content="' + promo + '"><link rel="icon" type="image/svg+xml" href="/assets/houzey.svg">' +
    '<link rel="stylesheet" href="' + assetPaths.css + '"><script type="module" src="' + assetPaths.js + '"></script></head>' +
    '<body><a class="skip-link" href="#main">Skip to main content</a>' + header(config) + '<main id="main">' + entry.content + '</main>' + footer(config) + '</body></html>\n';
}
