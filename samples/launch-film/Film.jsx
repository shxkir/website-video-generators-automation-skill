import React from 'react';
import { AbsoluteFill, Audio, Composition, Img, OffthreadVideo, Sequence, interpolate, registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import script from './script.json';

/* The launch film. Words and timing are in script.json; every movement is
   driven by the frame number, so the render matches the preview. */

const FPS = 30;
export const starts = script.scenes.reduce((list, s, i) => [...list, i ? list[i - 1] + Math.round(script.scenes[i - 1].seconds * FPS) : 0], []);
const TOTAL = starts.at(-1) + Math.round(script.scenes.at(-1).seconds * FPS);
const SANS = "'Instrument Sans', 'Helvetica Neue', Arial, sans-serif";
const INK = '#F6F5F0';
const DIM = 'rgba(246,245,240,.62)';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

const useLayout = () => {
  const { width, height } = useVideoConfig();
  const tall = height > width;
  return { width, height, tall, u: Math.min(width, height) / 1080, pad: tall ? 84 : 128 };
};
const useIn = (delay = 0, damping = 200) => spring({ frame: useCurrentFrame() - delay, fps: useVideoConfig().fps, config: { damping } });

/** A stretch of the 3D world. `from` and `to` are seconds in the footage. */
function World({ from, to, frames, shade = 0.55 }) {
  const { tall } = useLayout();
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <OffthreadVideo muted src={staticFile(tall ? 'world-tall.mp4' : 'world-wide.mp4')} startFrom={Math.round(from * FPS)} playbackRate={((to - from) * FPS) / frames} style={{ width: '100%', height: '100%', objectFit: 'cover', scale: String(interpolate(f, [0, frames], [1.03, 1.1], clamp)) }} />
      <AbsoluteFill style={{ background: `linear-gradient(${tall ? 180 : 90}deg, rgba(9,12,14,${Math.min(0.96, shade + 0.35)}) 0%, rgba(9,12,14,${shade * 0.45}) ${tall ? 48 : 58}%, rgba(9,12,14,${shade * 0.25}) 100%)` }} />
    </AbsoluteFill>
  );
}

function Title({ lines, delay = 0, leave }) {
  const { tall, u, pad } = useLayout();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = leave === undefined ? 1 : interpolate(f, [leave, leave + 8], [1, 0], clamp);
  return (
    <div style={{ position: 'absolute', left: pad, right: pad, top: tall ? 230 : 210, width: tall ? undefined : 820, opacity: out, fontFamily: SANS, fontWeight: 700, fontSize: (tall ? 106 : 92) * u, lineHeight: 1.02, letterSpacing: '-0.045em', textShadow: '0 4px 40px rgba(0,0,0,.45)' }}>
      {lines.map((line, i) => {
        const p = spring({ frame: f - delay - i * 5, fps, config: { damping: 200 } });
        return (
          <div key={line} style={{ overflow: 'hidden', paddingBottom: '0.1em' }}>
            <div style={{ color: i ? DIM : INK, transform: `translateY(${(1 - p) * 110}%)` }}>{line}</div>
          </div>
        );
      })}
    </div>
  );
}

/** Where the product sits: under the words on a tall frame, beside them on a wide one. */
function Stage({ children, delay = 0 }) {
  const { tall, width, height } = useLayout();
  const p = useIn(delay, 18);
  const f = useCurrentFrame();
  const w = tall ? width - 150 : 760;
  return (
    <div style={{ position: 'absolute', width: w, left: tall ? (width - w) / 2 : width - w - 140, top: tall ? 680 : (height - 700) / 2, perspective: 1800 }}>
      <div style={{ opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 160}px) rotateX(${(1 - p) * 22 + 3}deg) rotateY(${tall ? 0 : interpolate(f, [0, 200], [-9, -4], clamp)}deg)`, fontFamily: SANS }}>{children}</div>
    </div>
  );
}
const card = { background: 'rgba(20,25,28,.94)', border: '1px solid rgba(246,245,240,.13)', borderRadius: 34, padding: 40, boxShadow: '0 60px 120px rgba(0,0,0,.55)', color: INK };
const Tick = ({ p }) => (
  <div style={{ width: 52, height: 52, borderRadius: 26, background: script.accent, display: 'grid', placeItems: 'center', scale: String(p) }}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M5 12.5 10 17.5 19 6.5" stroke={script.ground} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>
);

const PEOPLE = [['Noor Adeyemi', 'Electrician', '07:12'], ['Sam Okafor', 'Visitor', '07:40'], ['Ines Marlow', 'Site lead', '08:05'], ['Tomas Reyes', 'Mechanical', '08:19']];

/* A scrawled book that gives way to a clean list. */
function Book() {
  const f = useCurrentFrame();
  const turn = useIn(75, 16);
  return (
    <>
      <Stage delay={6}>
        <div style={{ position: 'relative', height: 640 }}>
          <div style={{ position: 'absolute', inset: 0, background: '#E9E2CF', borderRadius: 18, padding: 44, opacity: 1 - turn, transform: `rotate(${-3 - turn * 9}deg) translateX(${-turn * 260}px)`, boxShadow: '0 50px 100px rgba(0,0,0,.5)' }}>
            <div style={{ color: '#5B5442', fontSize: 30, fontWeight: 700, letterSpacing: '.14em' }}>SIGN IN</div>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <svg key={i} width="100%" height="80" viewBox="0 0 600 80" preserveAspectRatio="none" style={{ borderBottom: '2px solid #C9C0A8' }}>
                <path d={`M10 ${48 + (i % 3) * 4} q18 -34 34 -4 t30 -2 q14 -26 30 0 t44 -8 q20 16 40 -2 ${i % 2 ? 't50 6 q14 -30 30 -2' : ''}`} fill="none" stroke="#2F3A55" strokeWidth="3.5" strokeDasharray="520" strokeDashoffset={interpolate(f, [10 + i * 7, 26 + i * 7], [520, 0], clamp)} />
                <path d={`M420 46 q12 -20 22 0 t22 -4 ${i === 3 ? '' : 't26 2'}`} fill="none" stroke="#2F3A55" strokeWidth="3.5" opacity={i === 4 ? 0 : interpolate(f, [30 + i * 7, 36 + i * 7], [0, 1], clamp)} />
              </svg>
            ))}
          </div>
          <div style={{ ...card, position: 'absolute', inset: 0, opacity: turn, transform: `translateX(${(1 - turn) * 320}px)` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, color: DIM, marginBottom: 14 }}><span>On site now</span><span style={{ color: script.accent }}>● Live</span></div>
            {PEOPLE.map(([name, role, at], i) => {
              const p = spring({ frame: f - 82 - i * 6, fps: FPS, config: { damping: 200 } });
              return (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '26px 0', borderTop: '1px solid rgba(246,245,240,.1)', opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
                  <div style={{ width: 70, height: 70, borderRadius: 35, background: '#2A3236', display: 'grid', placeItems: 'center', fontSize: 26, fontWeight: 700 }}>{name.split(' ').map((w) => w[0]).join('')}</div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 36, fontWeight: 600 }}>{name}</div><div style={{ fontSize: 27, color: DIM }}>{role}</div></div>
                  <div style={{ fontSize: 30, color: DIM, fontVariantNumeric: 'tabular-nums' }}>{at}</div>
                </div>
              );
            })}
          </div>
        </div>
      </Stage>
    </>
  );
}

const STEPS = [['Invited', 'Host: Ines Marlow'], ['Briefed', 'Permit, drawings, site rules'], ['Arrived', 'Gate 2 · 07:12']];
function Page() {
  const f = useCurrentFrame();
  return (
    <Stage delay={6}>
      <div style={card}>
        <div style={{ fontSize: 28, color: script.accent, fontWeight: 700 }}>Visit</div>
        <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.035em', margin: '6px 0 4px' }}>Noor Adeyemi</div>
        <div style={{ fontSize: 30, color: DIM, marginBottom: 30 }}>Electrician · Example Electrical</div>
        {STEPS.map(([name, detail], i) => {
          const at = 45 + i * 36;
          const p = spring({ frame: f - at, fps: FPS, config: { damping: 12 } });
          return (
            <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 28, padding: '30px 0', borderTop: '1px solid rgba(246,245,240,.1)' }}>
              <div style={{ width: 52, height: 52 }}>{f < at ? <div style={{ width: 46, height: 46, borderRadius: 26, border: '3px solid rgba(246,245,240,.22)' }} /> : <Tick p={p} />}</div>
              <div style={{ opacity: interpolate(f, [at, at + 8], [0.34, 1], clamp) }}><div style={{ fontSize: 40, fontWeight: 600 }}>{name}</div><div style={{ fontSize: 28, color: DIM }}>{detail}</div></div>
            </div>
          );
        })}
      </div>
    </Stage>
  );
}

function Count() {
  const f = useCurrentFrame();
  const left = f >= 70;
  const bump = spring({ frame: f - 70, fps: FPS, config: { damping: 9 } });
  const toast = useIn(62, 16);
  return (
    <Stage delay={12}>
      <div style={{ ...card, textAlign: 'center' }}>
        <div style={{ fontSize: 30, color: DIM }}>On site now</div>
        <div style={{ fontSize: 250, fontWeight: 700, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', color: script.accent, scale: String(left ? 1 + (1 - bump) * 0.16 : 1) }}>{left ? 37 : 38}</div>
        <div style={{ marginTop: 10, padding: '24px 30px', borderRadius: 20, background: '#2A3236', fontSize: 32, opacity: toast, transform: `translateY(${(1 - toast) * 40}px)` }}>Noor Adeyemi signed out · 15:40</div>
      </div>
    </Stage>
  );
}

function End({ frames }) {
  const { tall, u, pad, height } = useLayout();
  const p = useIn(40, 14);
  return (
    <>
      {/* The crowd in the yard. The footage's own closing shot draws a logo that would fight the title. */}
      <World from={8.5} to={10} frames={frames} shade={0.45} />
      <Title lines={script.scenes[5].title} delay={8} />
      <div style={{ position: 'absolute', left: pad, top: tall ? height - 520 : height - 250, display: 'flex', flexDirection: tall ? 'column' : 'row', alignItems: 'flex-start', gap: 40, fontFamily: SANS }}>
        <Img src={staticFile('logo.svg')} style={{ height: 76 * u, opacity: useIn(30) }} />
        <div style={{ background: script.accent, color: script.ground, fontSize: 44 * u, fontWeight: 700, padding: '28px 52px', borderRadius: 14, scale: String(0.8 + p * 0.2), opacity: Math.min(1, p) }}>{script.action}</div>
      </div>
    </>
  );
}

/* Each scene fades up out of the ground colour and back into it. */
function Scene({ frames, children, last }) {
  const f = useCurrentFrame();
  const opacity = Math.min(interpolate(f, [0, 8], [0, 1], clamp), last ? 1 : interpolate(f, [frames - 8, frames], [1, 0], clamp));
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

function Film({ voice }) {
  const S = script.scenes;
  const len = S.map((s) => Math.round(s.seconds * FPS));
  const body = [
    <><World from={0} to={3} frames={len[0]} /><Title lines={S[0].title} delay={4} /></>,
    <><World from={0.5} to={2} frames={len[1]} shade={0.9} /><Title lines={S[1].title} leave={68} /><Title lines={S[1].after} delay={76} /><Book /></>,
    <><World from={3} to={5} frames={len[2]} shade={0.85} /><Title lines={S[2].title} /><Page /></>,
    <><World from={5} to={7} frames={len[3]} shade={0.7} /><Title lines={S[3].title} /><Count /></>,
    <><World from={7} to={8.5} frames={len[4]} shade={0.35} /><Title lines={S[4].title} delay={4} /></>,
    <End frames={len[5]} />,
  ];
  return (
    <AbsoluteFill style={{ background: script.ground }}>
      {body.map((node, i) => (
        <Sequence key={S[i].id} from={starts[i]} durationInFrames={len[i]}>
          <Scene frames={len[i]} last={i === S.length - 1}>{node}</Scene>
          {voice && <Sequence from={9}><Audio src={staticFile(`voice-${S[i].id}.wav`)} /></Sequence>}
        </Sequence>
      ))}
      <Audio src={staticFile('sound.wav')} volume={voice ? 0.35 : 0.9} />
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <>
    <Composition id="Tall" component={Film} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ voice: false }} />
    <Composition id="Wide" component={Film} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ voice: false }} />
  </>
));
