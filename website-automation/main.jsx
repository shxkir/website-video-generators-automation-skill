import React, { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion, useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import brief from "../examples/brief.json";
import "./site.css";

export function Terrain() {
  const el = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    let stop = false,
      dispose;
    if (reduce || navigator.connection?.saveData) return;
    import("three").then((T) => {
      if (stop || !el.current.getContext("webgl2")) return;
      const canvas = el.current,
        renderer = new T.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
        });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
      const camera = new T.PerspectiveCamera(42, 1, 0.1, 100),
        scene = new T.Scene();
      camera.position.set(0, 2.4, 6);
      camera.lookAt(0, 0, 0);
      const geometry = new T.PlaneGeometry(10, 7, 95, 65);
      geometry.rotateX(-Math.PI / 2);
      const points = geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i),
          z = points.getZ(i);
        points.setY(
          i,
          1.32 *
            Math.cos(x * 1.6 + z * 0.6) *
            Math.exp(-0.12 * (x * x + z * z)) +
            0.36 * Math.sin(z * 2 + x),
        );
      }
      const material = new T.PointsMaterial({
        color: brief.accent,
        size: 0.035,
      });
      const terrain = new T.Points(geometry, material);
      scene.add(terrain);
      const resize = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = canvas;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(h, 1);
        camera.updateProjectionMatrix();
      });
      resize.observe(canvas);
      const observer = new IntersectionObserver(([entry]) =>
        renderer.setAnimationLoop(
          entry.isIntersecting
            ? (t) => {
                terrain.rotation.y = 0.24 * Math.sin(t / 4000);
                renderer.render(scene, camera);
              }
            : null,
        ),
      );
      observer.observe(canvas);
      dispose = () => {
        observer.disconnect();
        resize.disconnect();
        renderer.setAnimationLoop(null);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    });
    return () => {
      stop = true;
      dispose?.();
    };
  }, [reduce]);
  return <canvas aria-hidden="true" ref={el} />;
}
export function Product({ data }) {
  const reduced = useReducedMotion(),
    root = useRef(null);
  useEffect(() => {
    if (reduced) return;
    const scope = gsap.context(
      () =>
        gsap.from("header, h1, .intro", {
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
        }),
      root,
    );
    return () => scope.revert();
  }, [reduced]);
  return (
    <main ref={root} style={{ "--accent": data.accent }}>
      <header>
        <b>◈ {data.brand}</b>
        <a href="#details">How it works ↓</a>
      </header>
      <section>
        <div>
          <small>01 / {data.category || data.brand}</small>
          <h1>{data.beats[0].title}</h1>
          <div className="intro">
            <p>{data.beats[0].caption}</p>
            <a className="cta" href={data.url}>
              Explore {data.brand} ↗
            </a>
          </div>
        </div>
        <figure>
          <Terrain />
          <figcaption>FIG. 01 &nbsp; / &nbsp; {data.figure || data.brand}</figcaption>
        </figure>
      </section>
      <div id="details">
        {data.beats.slice(1).map((beat, i) => (
          <motion.article
            key={i}
            initial={reduced ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <small>
              0{i + 2} / {data.brand}
            </small>
            <h2>{beat.title}</h2>
            <p>{beat.caption}</p>
          </motion.article>
        ))}
      </div>
    </main>
  );
}
document.title = [brief.brand, brief.category].filter(Boolean).join(" · ");
createRoot(document.getElementById("root")).render(<Product data={brief} />);
