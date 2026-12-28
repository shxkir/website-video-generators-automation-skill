import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CtaBand } from '../components/CtaBand';
import { Band, PageHero, Tick } from '../components/Page';
import { SITE, type Page, type Section } from '../content';

function Faq({ items }: { items: readonly (readonly [string, string])[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq">
      {items.map(([q, a], i) => (
        <div key={q} className="faq__item">
          <h3>
            <button type="button" className="faq__q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {q}<span className="faq__mark" aria-hidden>{open === i ? '−' : '+'}</span>
            </button>
          </h3>
          {open === i && <div className="faq__a"><p>{a}</p></div>}
        </div>
      ))}
    </div>
  );
}

/** The five ways a section is set. Everything in two parts splits at column twelve. */
function Body({ s }: { s: Section }) {
  switch (s.kind) {
    case 'rows': return (
      <div className="facts">{s.items.map(([k, v]) => <div key={k} className="facts__row reveal"><span className="facts__k">{k}</span><span className="facts__v">{v}</span></div>)}</div>
    );
    case 'tiles': return (
      <div className="tiles">{s.items.map(([k, v]) => <article key={k} className="tile reveal"><h3 className="tile__title">{k}</h3><p className="tile__body">{v}</p></article>)}</div>
    );
    case 'steps': return (
      <ol className="flow">
        {s.items.map(([k, v], i) => (
          <li key={k} className="flow__step reveal">
            <span className="flow__n">{String(i + 1).padStart(2, '0')}</span>
            <div><span className="flow__name">{k}</span></div>
            <p className="flow__detail">{v}</p>
          </li>
        ))}
      </ol>
    );
    case 'points': return <ul className="points">{s.items.map((t) => <li key={t}><Tick />{t}</li>)}</ul>;
    case 'faq': return <Faq items={s.items} />;
  }
}

/** Every page described in content.ts is drawn by this. */
export function InfoPage({ page }: { page: Page }) {
  return (
    <>
      <PageHero
        kicker={page.kicker} title={page.title} tail={page.tail} lede={page.lede}
        actions={<Link className="btn btn--primary" to={SITE.action.to}>{SITE.action.label}<ArrowRight size={17} strokeWidth={2.2} aria-hidden /></Link>}
      />
      {page.sections.map((s) => <Band key={s.title} eyebrow={s.eyebrow} title={s.title} lede={s.lede}><Body s={s} /></Band>)}
      <CtaBand title={page.close.title} body={page.close.body} primary={SITE.action} secondary={page.close.next} />
    </>
  );
}
