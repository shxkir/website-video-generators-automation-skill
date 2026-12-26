import React from "react";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  registerRoot,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import sample from "../examples/brief.json";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
function Beat({ beat, index, brief }) {
  const frame = useCurrentFrame(),
    { fps, width: w, height: h } = useVideoConfig(),
    t = frame / fps;
  const unit = Math.min(w, h) / 1080,
    tall = h > w,
    accent = brief.accent;
  const enter = spring({ frame, fps, config: { damping: 22, stiffness: 120 } });
  const alpha = interpolate(
    t,
    [0, 0.32, brief.seconds - 0.32, brief.seconds],
    [0, 1, 1, 0],
    clamp,
  );
  const size = tall ? 870 : 810,
    ink = index % 2 === 1 ? "#102d27" : "#f4f8ec";
  const bg = index % 2 === 1 ? accent : "#0c201b";
  const color = index % 2 === 1 ? "#173e34" : accent;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        color: ink,
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: w / unit,
          height: h / unit,
          transformOrigin: "0 0",
          transform: "scale(" + unit + ")",
          opacity: alpha,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 110,
            left: 96,
            fontSize: Math.min(44, 630 / (brief.brand.length + 2)),
            fontWeight: 700,
          }}
        >
          ◈ {brief.brand}
        </div>
        <div
          style={{
            position: "absolute",
            top: 120,
            right: 96,
            font: "30px monospace",
          }}
        >
          0{index + 1} / 0{brief.beats.length}
        </div>
        <div
          style={{
            position: "absolute",
            top: tall ? 580 : 150,
            right: 90,
            width: size,
            height: size,
            transform:
              "translateY(" +
              (1 - enter) * 70 +
              "px) scale(" +
              (0.91 + 0.09 * enter) +
              ")",
            display: "grid",
            placeItems: "center",
          }}
        >
          {beat.asset ? (
            beat.asset.endsWith(".mp4") ? (
              <OffthreadVideo
                muted
                src={staticFile(beat.asset)}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <Img
                src={staticFile(beat.asset)}
                style={{ width: "100%", maxHeight: size, objectFit: "contain" }}
              />
            )
          ) : (
            <svg viewBox="-425 -425 850 850" width={size} height={size}>
              {Array.from({ length: 42 }, (_, j) => {
                const p = j / 42,
                  angle = 200 * p + 22 * t + index * 55;
                return (
                  <ellipse
                    key={j}
                    cx={Math.sin(t + p * 4) * 46}
                    cy={Math.cos(p * 6 + t) * 40}
                    rx={95 + p * 271}
                    ry={42 + p * 145}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.8}
                    opacity={0.25 + 0.75 * p}
                    transform={"rotate(" + angle + ")"}
                  />
                );
              })}
              <circle r={24 + enter * 9} fill={color} />
            </svg>
          )}
        </div>
        <div
          style={{
            position: "absolute",
            top: tall ? 230 : 340,
            left: 90,
            width: tall ? 900 : 870,
            transform: "translateX(" + (enter - 1) * 95 + "px)",
            fontFamily: "Georgia, serif",
            fontSize: Math.min(
              155,
              2500 / beat.title.length,
              1180 / Math.max(...beat.title.split(" ").map((s) => s.length), 7),
            ),
            lineHeight: 1,
            letterSpacing: "-.05em",
            overflowWrap: "anywhere",
          }}
        >
          {beat.title}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: tall ? 265 : 110,
            left: 96,
            width: tall ? 865 : 800,
            overflowWrap: "anywhere",
            fontSize: beat.caption.length > 52 ? 40 : 48,
            lineHeight: 1.2,
            opacity: interpolate(t, [0.26, 0.62], [0, 1], clamp),
          }}
        >
          {beat.caption}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: tall ? 192 : 64,
            left: 96,
            width: ((w / unit - 192) * t) / brief.seconds,
            height: 6,
            background: color,
          }}
        />
      </div>
    </AbsoluteFill>
  );
}
export default function Film({ brief }) {
  const { fps } = useVideoConfig(),
    duration = brief.seconds * fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0c201b" }}>
      {brief.beats.map((beat, i) => (
        <Sequence key={i} from={i * duration} durationInFrames={duration}>
          <Beat beat={beat} index={i} brief={brief} />
        </Sequence>
      ))}
      {brief.voice && <Audio src={staticFile(brief.voice)} />}
      {brief.effect && <Audio src={staticFile(brief.effect)} volume={0.2} />}
    </AbsoluteFill>
  );
}
const Root = () => (
  <Composition
    id="Campaign"
    component={Film}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={360}
    defaultProps={{ brief: { ...sample, seconds: 4 } }}
    calculateMetadata={({ props: { brief } }) => ({
      durationInFrames: brief.seconds * 30 * brief.beats.length,
      width: brief.vertical ? 1080 : 1920,
      height: brief.vertical ? 1920 : 1080,
    })}
  />
);
registerRoot(Root);
