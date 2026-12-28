/**
 * Every word on the site, and the shape of its pages. Start here.
 *
 * The sample product is invented. Its names, numbers and people are
 * placeholders: replace all of it, and only write what the real product does.
 */

export const SITE = {
  name: 'Fieldnote',
  legal: 'Fieldnote (example company)',
  url: 'https://example.com',
  email: 'hello@example.com',
  strapline: ['Every visit.', 'One page.'],
  title: 'Fieldnote | One page for every site visit',
  description: 'An example site: one scroll through a working day, from first light to the last person out.',
  action: { to: '/contact', label: 'Book a walkthrough' },
} as const;

export const NAV = [
  { label: 'Product', items: [
    { path: '/product', label: 'Overview', blurb: 'What it does, and for whom' },
    { path: '/how-it-works', label: 'How it works', blurb: 'One visit, start to finish' },
  ] },
  { label: 'Resources', items: [
    { path: '/questions', label: 'Questions', blurb: 'The ones people ask first' },
    { path: '/contact', label: 'Contact', blurb: 'Talk to a person' },
  ] },
] as const;

/* ── The home page ──────────────────────────────────────────────────────
   Eight scenes, in the order the camera meets them. The ids are wired to the
   world (src/world) and the styles; the labels and hours are yours. */
export const SCENES = [
  { id: 'arrive', label: 'First light', time: '05:48' },
  { id: 'record', label: 'The page', time: '06:30' },
  { id: 'gate', label: 'The gate', time: '07:12' },
  { id: 'roster', label: 'The floors', time: '09:05' },
  { id: 'sites', label: 'Every site', time: '12:10' },
  { id: 'muster', label: 'The count', time: '14:20' },
  { id: 'voices', label: 'The product', time: '16:10' },
  { id: 'leave', label: 'Last out', time: '17:52' },
] as const;

/* In headlines, *asterisks* set the quieter half. */
export const HERO = {
  kicker: 'Site visits, written down',
  lines: ['See the whole site.', '*From a single page.*'],
  body: 'Fieldnote keeps one page for every visit: who came, what they were cleared for, where they went and when they left.',
  quiet: { href: '#film', label: 'Watch the short film' },
  statement: 'A site is a different place every hour. Fieldnote writes it down as it happens, so the page you open is the site as it stands.',
  marquee: ['Visit plans', 'Site briefings', 'Permits', 'Floor plans', 'Live headcount', 'Photo notes', 'Sign-off', 'Daily report'],
} as const;

export const RECORD = {
  label: 'The page', title: 'Every visit, kept as *one page.*',
  lede: 'The plan, the briefing, the arrival and the sign-off are usually four documents in four places. Here they are one, and it fills itself in as the day goes on.',
  note: 'Example page, for illustration.',
  stages: [
    { name: 'Plan', title: 'Say who is coming, and why', body: 'A visit starts as one line: a name, a site, a reason and a time.', entry: ['Visit planned', 'Host: Ines Marlow · Mon 16:05'], link: ['How a visit is planned', '/how-it-works'] },
    { name: 'Brief', title: 'Send the briefing ahead', body: 'The drawings, the permits and the site rules go out together, and come back read.', entry: ['Briefing read', 'Permit, drawings, site rules'], link: ['What goes in a briefing', '/how-it-works'] },
    { name: 'Arrive', title: 'Let the gate know first', body: 'The person at the gate sees the same page, so nobody has to explain themselves twice.', entry: ['Arrived', 'Gate 2 · 07:12'], link: ['What happens at the gate', '/how-it-works'] },
    { name: 'On site', title: 'See where the work is', body: 'Each floor shows who is on it, from the page they arrived with.', entry: ['On the floor', 'Plant room · Level B1'], link: ['Floors and zones', '/product'] },
    { name: 'Leave', title: 'Close the page, keep the day', body: 'Leaving signs the page off. It stays searchable for as long as you need it.', entry: ['Signed off', '15:40 · page kept'], link: ['Records and reports', '/product'] },
  ],
} as const;

/** What is printed on the five plates of the object in scene two. Drawn by
 *  src/world/pass.ts; the order matches the stages above. */
export const PASS = {
  plan: { tag: 'PLANNED', name: ['Noor', 'Adeyemi'], line: 'Electrician · Example Electrical', foot: ['Host', 'Ines Marlow'] },
  brief: { tag: 'BRIEFED', items: ['Permit', 'Drawings', 'Site rules'] },
  arrive: { tag: 'ARRIVED', time: '07:12', place: 'Gate 2' },
  site: { tag: 'ON SITE', place: 'Plant room', level: 'Level B1' },
  leave: { tag: 'SIGNED OFF', time: '15:40', line: 'Page kept' },
} as const;

type Row = readonly [mark: 'ok' | 'bad' | 'todo', name: string, state: string];
export const GATE = {
  label: 'Before the gate', title: 'Ready people walk in. *The rest find out early.*',
  lede: 'Set what a visit needs. Fieldnote checks it the day before, so a missing permit is a message on Tuesday and not an argument on Wednesday.',
  link: ['How the checks work', '/how-it-works'],
  facts: [
    ['Permits', 'Each kind of work asks for its own, with the date it runs out.'],
    ['Briefings', 'Read before arrival, and marked on the page when they are.'],
    ['Site rules', 'Written once for a site, and attached to every visit to it.'],
  ],
  /* Pinned to the two people walking up to the gate: the first goes through, the second is held. */
  checks: [
    { who: 'first', name: 'Noor Adeyemi', company: 'Example Electrical', result: 'clear', verdict: 'Ready to go in',
      rows: [['ok', 'Electrical permit', 'Valid to March'], ['ok', 'Briefing', 'Read yesterday'], ['ok', 'Site rules', 'Accepted']] as readonly Row[] },
    { who: 'second', name: 'Tomas Reyes', company: 'Example Mechanical', result: 'hold', verdict: 'Not ready yet',
      rows: [['ok', 'Mechanical permit', 'Valid to June'], ['bad', 'Briefing', 'Not opened'], ['todo', 'Site rules', 'Not started']] as readonly Row[] },
  ],
  note: ['North yard. Requirements for plant work.', 'Illustrative example. These are not real people.'],
} as const;

export const ROSTER = {
  label: 'The floors', title: 'Open the building. *See who is where.*',
  lede: 'The page each person arrived with is the list for the floor they are on. There is no second list to keep.',
  /* One name per storey, ground up. How many people stand on each is FLOOR_PLAN in world/journey-data.ts. */
  floors: ['Level 1', 'Workshop', 'Level 3', 'Level 4', 'Level 5', 'Level 6'],
  paths: [
    ['/product', 'The product', 'What a page holds, and what it answers.'],
    ['/how-it-works', 'One visit, start to finish', 'Five steps, and who does each.'],
    ['/questions', 'Questions', 'The ones people ask before anything else.'],
  ],
  note: 'Illustrative building. People shown are examples.',
} as const;

export const SITES = {
  label: 'Many sites', title: 'Many sites. One view. *Clear edges.*',
  lede: 'Run every site from one place, while each person sees only the ones that are theirs.',
  ask: 'See the sites as',
  sites: [['Head office', 'Lobby, Level 4'], ['North yard', 'Workshop, Plant room'], ['Quay build', 'Gate A, Level 3 east']],
  /* Which of the three sites each role lights up. Choosing one changes the world. */
  roles: [
    { role: 'Director', sees: 'All sites', on: [1, 1, 1] },
    { role: 'Front desk', sees: 'Head office only', on: [1, 0, 0] },
    { role: 'Yard lead', sees: 'North yard only', on: [0, 1, 0] },
  ],
  outside: 'Outside this role',
  facts: [
    ['Roles', 'What a person sees follows from what they do.'],
    ['Sites', 'Each keeps its own rules, floors and people.'],
    ['Sharing', 'A page can be sent to one person without opening the site.'],
    ['History', 'Every change says who made it, and when.'],
  ],
  link: ['Roles and sites', '/product'],
  note: ['Three example sites in one organisation.', 'Illustrative.'],
} as const;

export const COUNT = {
  label: 'The count', title: 'When it matters, the count is already done.',
  unit: 'accounted for',
  lede: 'Call everyone out and the pages become the list. The number on the screen and the people in the yard are the same number, because they come from the same place.',
  link: ['How the count works', '/how-it-works'],
  note: 'Illustrative count at an example site.',
} as const;

/** The film. Set to null and the section is left out. `npm run film` makes a
 *  short one from your own world until you have a real one. */
export const FILM: {
  label: string; title: string; body: string; src: string; poster: string; length: string; link: readonly [string, string];
  chapters: readonly { name: string; at: number; still: string }[];
} | null = {
  label: 'The film', title: 'See a whole day *in a few seconds.*',
  body: 'The same world, filmed from the same scroll. No sound.',
  src: '/media/film.mp4', poster: '/media/world/arrive.webp', length: '0:13, no sound',
  link: ['Read the overview', '/product'],
  chapters: [
    { name: 'First light', at: 0, still: '/media/world/arrive.webp' },
    { name: 'The gate', at: 3, still: '/media/world/gate.webp' },
    { name: 'The floors', at: 5, still: '/media/world/roster.webp' },
    { name: 'The count', at: 8.5, still: '/media/world/muster.webp' },
  ],
};

export const EVERYTHING = {
  label: 'The product', title: 'Everything it does.',
  body: 'Twelve things, and one page underneath them.',
  link: ['The full overview', '/product'], image: '/media/world/sites.webp', alt: 'Three buildings on one site, seen from above at midday.',
  areas: [
    ['Before', ['Visit plans', 'Permits', 'Briefings', 'Site rules']],
    ['During', ['Gate view', 'Floors and zones', 'Live headcount', 'Photo notes']],
    ['After', ['Sign-off', 'Daily report', 'Search', 'Export']],
  ],
} as const;

/** Only ever real words from real, named people who agreed to be quoted. With
 *  the list empty, the section is left out. */
export const VOICES: { label: string; title: string; body: string; people: readonly { name: string; role: string; quote: string }[] } = {
  label: 'In their words', title: 'What people say *about it.*',
  body: 'The words light up as you scroll, and the name on the left says who is speaking.',
  people: [
    { name: 'Your first customer', role: 'Role, organisation', quote: 'Put a real sentence here, in the words the person used, saying what changed for them once they had it.' },
    { name: 'Your second customer', role: 'Role, organisation', quote: 'Short is better. One clear thing they can do now that they could not do before is worth more than praise.' },
    { name: 'Your third customer', role: 'Role, organisation', quote: 'Three voices are enough. Choose people with different jobs, so that a reader finds at least one who sounds like them.' },
  ],
};

export const CLOSE = {
  title: 'Come and see *your own site.*',
  body: 'Half an hour, with your floors, your people and the visits you have planned this week.',
  quiet: { to: '/questions', label: 'Read the questions first' },
} as const;

/* ── The other pages ────────────────────────────────────────────────────
   Add an object, get a page: its route, its view of the world, its closing
   scene and its prerendered HTML. `vantage` is where on the journey (0 to 8)
   the camera stands behind the opening. */
export type Section = { eyebrow: string; title: string; lede?: string } & (
  | { kind: 'rows' | 'tiles' | 'steps' | 'faq'; items: readonly (readonly [string, string])[] }
  | { kind: 'points'; items: readonly string[] }
);
export interface Page {
  path: string; vantage: number; meta: { title: string; description: string };
  kicker: string; title: string; tail?: string; lede: string; sections: readonly Section[];
  close: { title: string; body: string; next?: { to: string; label: string } };
}

export const PAGES: readonly Page[] = [
  {
    path: '/product', vantage: 0.42, meta: { title: 'Overview | Fieldnote', description: 'What a Fieldnote page holds, and what it answers.' },
    kicker: 'Product overview', title: 'One page that knows the whole visit.',
    lede: 'It starts as a plan and ends as a record. In between, it is what everyone on site is looking at.',
    sections: [
      { kind: 'rows', eyebrow: 'What it holds', title: 'Four answers, always current', lede: 'Each is read from the visit itself, so there is nothing to keep in step.', items: [
        ['Who', 'The person, who they work for, and who asked them to come.'],
        ['What for', 'The work, the permits it needs, and whether they are in date.'],
        ['Where', 'The site, the floor and the zone, as they move through it.'],
        ['Until when', 'The time they are due out, and the time they left.'],
      ] },
      { kind: 'tiles', eyebrow: 'Who reads it', title: 'The same page, four jobs', items: [
        ['The host', 'Plans the visit and hears when their guest is at the gate.'],
        ['The gate', 'Sees who is expected and what they are cleared for.'],
        ['The floor lead', 'Sees who is on the floor, and why.'],
        ['The office', 'Reads the day back, once it is over.'],
      ] },
      { kind: 'points', eyebrow: 'What it is not', title: 'Edges worth knowing', items: [
        'It does not replace the people at the gate. It tells them what they need to know.',
        'It does not follow anyone once they have left the site.',
        'It does not keep a page longer than you ask it to.',
      ] },
    ],
    close: { title: 'See it with your own floors.', body: 'Bring a drawing and a list of this week’s visits.', next: { to: '/how-it-works', label: 'How it works' } },
  },
  {
    path: '/how-it-works', vantage: 2.58, meta: { title: 'How it works | Fieldnote', description: 'One site visit in five steps, and who does each.' },
    kicker: 'How it works', title: 'One visit, start to finish.',
    lede: 'Five steps. Most take less time than reading about them.',
    sections: [
      { kind: 'steps', eyebrow: 'Five steps', title: 'From a line in a plan to a page on file', items: [
        ['Plan', 'The host writes one line: who, where, what for and when.'],
        ['Brief', 'The visitor gets the drawings, the permits and the rules, and marks them read.'],
        ['Arrive', 'The gate sees the page before the person reaches it.'],
        ['Work', 'The page moves to the floor the person is on.'],
        ['Leave', 'Signing out closes the page and files it.'],
      ] },
      { kind: 'rows', eyebrow: 'The count', title: 'When everyone has to come out', lede: 'The list is whoever has a page open, so it is ready before anybody asks for it.', items: [
        ['Call it', 'One person starts the count from any screen.'],
        ['Mark it', 'Leads tick people off as they reach the yard.'],
        ['Close it', 'The number reaches zero outstanding, and the count is filed with the day.'],
      ] },
    ],
    close: { title: 'Walk through one together.', body: 'We plan a visit, take it through the gate and sign it off, on the call.', next: { to: '/questions', label: 'Questions' } },
  },
  {
    path: '/questions', vantage: 6.55, meta: { title: 'Questions | Fieldnote', description: 'The questions people ask about Fieldnote first.' },
    kicker: 'Questions', title: 'The ones people ask first.',
    lede: 'Short answers. If yours is not here, ask it and a person will reply.',
    sections: [
      { kind: 'faq', eyebrow: 'Getting started', title: 'Before the first visit', items: [
        ['What do we need to begin?', 'A list of sites and one floor plan. Everything else can be added while you use it.'],
        ['Do visitors have to install anything?', 'No. A visit is a link, and the page opens in a browser.'],
        ['Can we keep our own permits?', 'Yes. A permit is a document with a date, so yours will do.'],
        ['What happens without a connection?', 'The gate keeps the pages it already has, and catches up when it is back.'],
      ] },
    ],
    close: { title: 'Ask us the hard one.', body: 'The question that decides it for you is the one worth half an hour.', next: { to: '/product', label: 'Product overview' } },
  },
];

export const CONTACT = {
  vantage: 7.78, meta: { title: 'Contact | Fieldnote', description: 'Book a walkthrough of Fieldnote with your own sites.' },
  kicker: 'Contact', title: 'Show us the site you have in mind.',
  lede: 'Say what you are running today and what goes wrong with it. A person reads every message.',
  eyebrow: 'Write to us', heading: 'Tell us about your site', note: 'Three lines is plenty.',
  question: 'What would you like to see?', hint: 'One real example is more useful than a list of requirements.',
  close: { title: 'Or just look around.', body: 'The overview and the questions cover most of what people ask.', next: { to: '/questions', label: 'Questions' } },
} as const;

/** Every route the build writes. */
export const ROUTES: readonly { path: string; title: string; description: string }[] = [
  { path: '/', title: SITE.title, description: SITE.description },
  ...PAGES.map((p) => ({ path: p.path, ...p.meta })),
  { path: '/contact', ...CONTACT.meta },
];
