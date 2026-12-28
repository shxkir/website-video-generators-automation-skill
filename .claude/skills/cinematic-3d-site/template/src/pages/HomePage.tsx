import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Ban, Check, CircleDashed, Play, X } from 'lucide-react';
import { Film } from '../components/Film';
import { headline, byWord } from '../components/headline';
import { Hud } from '../components/Hud';
import { Marquee } from '../components/Marquee';
import { Pin } from '../components/Pin';
import { Testimonials } from '../components/Testimonials';
import { goTo, useJourney } from '../components/useJourney';
import { CLOSE, COUNT, EVERYTHING, FILM, GATE, HERO, RECORD, ROSTER, SITE, SITES } from '../content';
import { rollAt, stageAt, stageU } from '../world/beats';
import { FLOOR_PLAN, ON_SITE } from '../world/journey-data';
import { world } from '../world/store';
import { useWorldUi } from '../world/World';

/**
 * The home page is one day in one place, from first light to the last person
 * out.
 *
 * The world behind it (src/world) is the picture; this file is the document.
 * Everything a scene says is real text in reading order, so the page is
 * complete before the world loads, without WebGL, and for a screen reader.
 */

const MARK = { ok: Check, bad: X, todo: CircleDashed } as const;
/** Where the labels hang in the world, and how long the two at the gate keep theirs. */
const SITE_AT: [number, number, number][] = [[0, 26, 0], [-50, 8.6, -52], [44, 33, -58]];
const CHECK_TO = { first: 2.70, second: 2.80 } as const;
/* Split once: splitting on every render would remount the words and replay them. */
const TITLES = { record: byWord(RECORD.title), gate: byWord(GATE.title), roster: byWord(ROSTER.title), sites: byWord(SITES.title), muster: byWord(COUNT.title) };
const WORDS = HERO.statement.split(' ');

const Label = ({ children }: { children: ReactNode }) => <p className="label">{children}</p>;
const More = ({ link: [text, to] }: { link: readonly [string, string] }) => <Link className="more" to={to}>{text}<ArrowUpRight size={15} aria-hidden /></Link>;
const Facts = ({ items, two }: { items: readonly (readonly [string, string])[]; two?: boolean }) => (
  <dl className={`facts${two ? ' facts--two' : ''}`}>{items.map(([name, body]) => <div key={name}><dt>{name}</dt><dd>{body}</dd></div>)}</dl>
);

/** `tall` is the scene's length in window heights. `turns` are the points in it
 *  where its one block of copy gives way to the next. `flow` is a scene that
 *  scrolls like a page instead of holding still. */
function Scene({ id, tall, label, flow, turns, children }: {
  id: string; tall: number; label: string; flow?: boolean; turns?: string; children: ReactNode;
}) {
  return (
    <section
      id={id} data-scene={id} data-flow={flow ? '' : undefined} data-turns={turns}
      className={`sc sc--${id}`} style={{ '--tall': tall } as CSSProperties} aria-labelledby={label}
    >
      {flow ? children : <div className="sc__pin">{children}</div>}
    </section>
  );
}

/** Five stages, laid down as you scroll. */
function Stages({ stage }: { stage: number }) {
  return (
    <ol className="stages">
      {RECORD.stages.map((s, i) => (
        <li key={s.name} data-state={i < stage ? 'done' : i === stage ? 'now' : 'next'}>
          <button type="button" aria-expanded={i === stage} onClick={() => goTo(1 + (stageU(i) - 1))}>{s.name}</button>
          <div className="stages__body">
            <h3>{s.title}</h3>
            <p>{s.body}</p>
            <p className="stages__entry"><b>{s.entry[0]}</b>{s.entry[1]}</p>
            <p className="stages__links"><Link to={s.link[1]}>{s.link[0]}<ArrowUpRight size={14} aria-hidden /></Link></p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function HomePage() {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLElement>(null);
  const calm = useRef(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => { calm.current = m.matches; };
    set();
    m.addEventListener('change', set);
    return () => m.removeEventListener('change', set);
  }, []);
  const hud = useRef<(u: number) => void>(() => undefined);
  const [stage, setStage] = useState(0);
  const [role, setRole] = useState(0);
  const ui = useWorldUi();
  const register = useCallback((f: (u: number) => void) => { hud.current = f; f(world.u); }, []);

  useJourney(root, (u) => {
    hud.current(u);
    setStage(stageAt(u));
    if (count.current) {
      const n = calm.current ? ON_SITE : u < 5.02 ? 0 : Math.round(rollAt(u) * ON_SITE);
      if (count.current.textContent !== String(n)) count.current.textContent = String(n);
      count.current.parentElement!.dataset.done = n === ON_SITE ? '1' : '0';
    }
  });

  useEffect(() => () => { world.scope = [1, 1, 1]; }, []);
  useEffect(() => { world.scope = [...SITES.roles[role].on]; }, [role]);

  /* The headline waits for the world, but not for long. */
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), ui.ready ? 500 : 2600);
    return () => clearTimeout(t);
  }, [ui.ready]);

  return (
    <div className="j on-world" ref={root} data-open={open || undefined}>
      <div className="boot" data-done={ui.ready || undefined} aria-hidden><i style={{ transform: `scaleX(${ui.progress})` }} /></div>

      <Scene id="arrive" tall={3.2} label="home-title">
        <div className="hero-w">
          <h1 id="home-title">
            <span className="hero-w__kicker">{HERO.kicker}</span>
            {HERO.lines.map((l) => <span key={l} className="rise"><span>{headline(l)}</span></span>)}
          </h1>
          <div className="hero-w__side">
            <p>{HERO.body}</p>
            <div className="acts">
              <Link className="go" to={SITE.action.to}>{SITE.action.label}</Link>
              {FILM && <a className="go go--quiet" href={HERO.quiet.href}><Play size={12} fill="currentColor" aria-hidden />{HERO.quiet.label}</a>}
            </div>
          </div>
        </div>
        <button type="button" className="cue" onClick={() => goTo(1.13)}>Scroll<ArrowDown size={14} aria-hidden /></button>
        <div className="saying">
          <p className="saying__text">{WORDS.map((w, i) => <span key={i} style={{ '--w': (i / WORDS.length).toFixed(3) } as CSSProperties}>{w} </span>)}</p>
          <Marquee items={HERO.marquee} />
        </div>
      </Scene>

      <Scene id="record" tall={6} label="record-title" turns="0.15">
        <div className="side">
          <Label>{RECORD.label}</Label>
          <h2 id="record-title">{TITLES.record}</h2>
          <div className="beats">
            <div className="beat"><p className="side__lede">{RECORD.lede}</p></div>
            <div className="beat"><Stages stage={stage} /></div>
          </div>
        </div>
        <p className="note"><span className="note__do">Drag the page to turn it</span>{RECORD.note}</p>
      </Scene>

      <Scene id="gate" tall={4.6} label="gate-title" turns="0.46">
        <div className="side">
          <Label>{GATE.label}</Label>
          <h2 id="gate-title">{TITLES.gate}</h2>
          <div className="beats">
            <div className="beat"><p className="side__lede">{GATE.lede}</p><More link={GATE.link} /></div>
            <div className="beat"><Facts items={GATE.facts} /></div>
          </div>
        </div>
        <div className="checks" role="group" aria-label="Example: two people checked against one site’s requirements">
          {GATE.checks.map((c) => (
            <Pin key={c.who} follow={c.who} from={2.2} to={CHECK_TO[c.who]} className="pin--check" spoken>
              <article className="check" data-result={c.result}>
                <h3>{c.name}</h3><p>{c.company}</p>
                <ul>
                  {c.rows.map(([mark, name, state], i) => {
                    const Mark = MARK[mark];
                    return <li key={name} data-mark={mark} style={{ '--n': i } as CSSProperties}><Mark size={13} strokeWidth={2.4} aria-hidden />{name}<em>{state}</em></li>;
                  })}
                </ul>
                <strong>{c.result === 'clear' ? <Check size={14} strokeWidth={2.4} aria-hidden /> : <Ban size={14} strokeWidth={2.2} aria-hidden />}{c.verdict}</strong>
              </article>
            </Pin>
          ))}
        </div>
        <p className="note"><span>{GATE.note[0]}</span>{GATE.note[1]}</p>
      </Scene>

      <Scene id="roster" tall={4.4} label="roster-title" turns="0.47">
        <div className="side">
          <Label>{ROSTER.label}</Label>
          <h2 id="roster-title">{TITLES.roster}</h2>
          <div className="beats">
            <div className="beat"><p className="side__lede">{ROSTER.lede}</p></div>
            <div className="beat">
              <ul className="paths">
                {ROSTER.paths.map(([to, name, body]) => <li key={to}><Link to={to}><b>{name}<ArrowUpRight size={15} aria-hidden /></b><span>{body}</span></Link></li>)}
              </ul>
            </div>
          </div>
        </div>
        {ROSTER.floors.map((name, i) => (
          <Pin key={name} at={[-10.4, 0, 7.3]} follow={`storey${i + 1}`} side="left" className="pin--floor" from={3.36} to={3.86}><b>{name}</b><span>{FLOOR_PLAN[i + 1]}</span></Pin>
        ))}
        <p className="note"><span className="note__do">Click a floor to pull it out</span>{ROSTER.note}</p>
      </Scene>

      <Scene id="sites" tall={4.8} label="sites-title" turns="0.5">
        <div className="side">
          <Label>{SITES.label}</Label>
          <h2 id="sites-title">{TITLES.sites}</h2>
          <div className="beats">
            <div className="beat">
              <p className="side__lede">{SITES.lede}</p>
              <div className="scope" role="group" aria-label={SITES.ask}>
                <p>{SITES.ask}</p>
                {SITES.roles.map((s, i) => <button key={s.role} type="button" aria-pressed={i === role} onClick={() => setRole(i)}><b>{s.role}</b><span>{s.sees}</span></button>)}
              </div>
            </div>
            <div className="beat"><Facts items={SITES.facts} two /><More link={SITES.link} /></div>
          </div>
        </div>
        {SITES.sites.map(([name, zones], i) => {
          const on = SITES.roles[role].on[i];
          return <Pin key={name} at={SITE_AT[i]} from={4.24} to={4.86}><b data-dim={!on || undefined}>{name}</b><span>{on ? zones : SITES.outside}</span></Pin>;
        })}
        <p className="note"><span>{SITES.note[0]}</span>{SITES.note[1]}</p>
      </Scene>

      <Scene id="muster" tall={4.6} label="muster-title">
        <div className="side">
          <Label>{COUNT.label}</Label>
          <h2 id="muster-title">{TITLES.muster}</h2>
          <p className="tally" data-done="0">
            <b ref={count} aria-hidden>{ON_SITE}</b><i aria-hidden>/ {ON_SITE}</i>
            <span aria-hidden>{COUNT.unit}</span>
            <span className="sr-only">{ON_SITE} of {ON_SITE} {COUNT.unit}</span>
          </p>
          <p className="side__lede">{COUNT.lede}</p>
          <More link={COUNT.link} />
        </div>
        <p className="note">{COUNT.note}</p>
      </Scene>

      <Scene id="voices" tall={0} flow label={FILM ? 'film-title' : 'all-title'}>
        {FILM && (
          <div className="film" id="film">
            <header className="cols">
              <div><Label>{FILM.label}</Label><h2 id="film-title">{headline(FILM.title)}</h2></div>
              <div><p>{FILM.body}</p><More link={FILM.link} /></div>
            </header>
            <Film film={FILM} />
          </div>
        )}
        <div className="all">
          <div className="cols all__top">
            <header>
              <Label>{EVERYTHING.label}</Label>
              <h2 id="all-title">{EVERYTHING.title}</h2>
              <p>{EVERYTHING.body}</p>
              <More link={EVERYTHING.link} />
            </header>
            <img className="all__shot" src={EVERYTHING.image} alt={EVERYTHING.alt} width={1600} height={900} loading="lazy" />
          </div>
          <div className="all__areas">
            {EVERYTHING.areas.map(([name, items]) => (
              <section key={name} className="cols" aria-label={name}><h3>{name}</h3><ul>{items.map((t) => <li key={t}><span>{t}</span></li>)}</ul></section>
            ))}
          </div>
        </div>
        <Testimonials />
      </Scene>

      <Scene id="leave" tall={5.8} label="leave-title">
        <div className="end">
          <h2 id="leave-title">{headline(CLOSE.title)}</h2>
          <div>
            <p>{CLOSE.body}</p>
            <div className="acts">
              <Link className="go" to={SITE.action.to}>{SITE.action.label}</Link>
              <Link className="go go--quiet" to={CLOSE.quiet.to}>{CLOSE.quiet.label}</Link>
            </div>
          </div>
        </div>
      </Scene>

      <Hud register={register} />
    </div>
  );
}
