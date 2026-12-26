# Project Code Reference

## Project structure

A Remotion project needs:

- `src/index.ts` — calls `registerRoot(Root)`
- `src/Root.tsx` — declares `<Composition>` entries
- `src/Video.tsx` — the actual video component (or whatever you named the entry file)
- `package.json` with `remotion`, `@remotion/cli`, `react`, `react-dom`

## Entry file contract

The entry file MUST export a default React component:

```tsx
// src/Video.tsx
import {AbsoluteFill, useCurrentFrame, interpolate} from "remotion";

export default function Video() {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{backgroundColor: "#0a0a0a", justifyContent: "center", alignItems: "center"}}>
      <div style={{color: "white", fontSize: 72, opacity}}>Hello World</div>
    </AbsoluteFill>
  );
}
```

## Root.tsx — declaring a Composition

```tsx
import {Composition} from "remotion";
import Video from "./Video";

export const Root = () => {
  return (
    <>
      <Composition
        id="Video"
        component={Video}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
```

## Optional `calculateMetadata`

Derive `width`/`height`/`fps`/`duration` from props at runtime:

```tsx
export const calculateMetadata = ({props}) => {
  const sceneCount = Array.isArray(props.scenes) ? props.scenes.length : 1;
  return {
    durationInFrames: Math.max(60, sceneCount * 90),
    fps: 30,
  };
};
```

## Multi-file example

```tsx
// src/Video.tsx
import {AbsoluteFill} from "remotion";
import {Title} from "./components/Title";

export default function Video(props) {
  return (
    <AbsoluteFill style={{backgroundColor: "black", justifyContent: "center", alignItems: "center"}}>
      <Title text={props.title} />
    </AbsoluteFill>
  );
}

// src/components/Title.tsx
export function Title({text}) {
  return <div style={{color: "white", fontSize: 72}}>{text}</div>;
}
```

## Scene management (CRITICAL)

Every `<Sequence>` must have `durationInFrames` to avoid scene overlap:

```tsx
<Sequence from={0} durationInFrames={60}><Scene1 /></Sequence>
<Sequence from={60} durationInFrames={60}><Scene2 /></Sequence>
```

## Common pitfalls

1. Missing default export in entry file
2. Importing unsupported npm packages (stick to `remotion`, `@remotion/*`, `react`)
3. Forgetting `durationInFrames` on `<Sequence>`
4. Using CSS transitions instead of frame-driven Remotion logic
5. Returning invalid metadata values (non-positive `width`/`height`/`fps`/`duration`)

## Default quality bar

Unless the user explicitly asks for minimal output:

1. Use at least 3 scenes with intentional progression
2. Add at least one transition between scenes
3. Animate 2+ visual properties per scene (e.g. opacity + translateY)
4. Include text hierarchy (headline, supporting line, optional accent)
5. Avoid flat placeholder slides and static centered text-only layouts
6. Vary visual direction (palette, layout rhythm, typography scale) across unrelated requests
7. For modification requests, preserve the existing structure and only change what the user asked for
