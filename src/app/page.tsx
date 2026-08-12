"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

const GenesisWorld = dynamic(() => import("../components/GenesisWorld").then((mod) => mod.GenesisWorld), {
  ssr: false,
  loading: () => <div aria-hidden="true" />
});

const chapters = [
  {
    kicker: "Chapter 01",
    title: "A promise is made before life gets loud.",
    body: "Future Me begins with the quiet things people write before the world starts asking them to become practical: dreams, letters, warnings, prayers, and small promises."
  },
  {
    kicker: "Chapter 02",
    title: "The archive grows from real moments.",
    body: "Letters, memories, public milestones, and private reflections become a living timeline. Not a social feed. A record of who the person was becoming."
  },
  {
    kicker: "Chapter 03",
    title: "Some words should wait until their day.",
    body: "A future letter locks until its chosen date. A message to a friend can arrive later. A memory can remain private, shared with friends, or public by intent."
  },
  {
    kicker: "Chapter 04",
    title: "The system preserves context, not just content.",
    body: "A photo says what happened. A preserved moment says why it mattered. That is the difference between storage and memory."
  }
];

export default function Home() {
  const progressRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const quick = gsap.quickSetter(root, "--scroll");

    const trigger = ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.85,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        quick(String(self.progress));
      }
    });

    if (!prefersReducedMotion) {
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((element) => {
        gsap.to(element, {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 82%",
            toggleActions: "play none none reverse"
          }
        });
      });
    } else {
      gsap.set(".reveal", { opacity: 1, y: 0 });
    }

    return () => {
      trigger.kill();
      ScrollTrigger.getAll().forEach((item) => item.kill());
    };
  }, [prefersReducedMotion]);

  return (
    <main className="shell">
      <div className="webgl-layer">
        <GenesisWorld progressRef={progressRef} reducedMotion={Boolean(prefersReducedMotion)} />
      </div>
      <div className="grain" aria-hidden="true" />

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Codex Singularity home">
          <span className="brand-mark" aria-hidden="true" />
          <span>Future Me</span>
        </a>
        <nav className="nav-pill" aria-label="Page navigation">
          <a href="#letters">Letters</a>
          <a href="#memory">Memory</a>
          <a href="#trust">Trust</a>
          <a href="#start">Begin</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-grid">
          <div>
            <p className="eyebrow reveal">Cinematic archive prototype</p>
            <motion.h1 initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
              Keep the version of you that life tries to erase.
            </motion.h1>
            <motion.p
              className="hero-copy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              A private place for future letters, life moments, and messages to trusted people — designed as a memory system, not another social platform.
            </motion.p>
            <div className="cta-row reveal">
              <a className="button primary" href="#start">Write the first letter</a>
              <a className="button ghost" href="#memory">See how memory forms</a>
            </div>
          </div>

          <aside className="status-card reveal" aria-label="Prototype capabilities">
            <p>This scene is not a static background. Scroll progress drives shader displacement, camera position, and the archive stream.</p>
            <div className="meter" aria-hidden="true"><span /></div>
            <div className="metric-row">
              <div className="metric">
                <strong>GLSL</strong>
                <span>custom core</span>
              </div>
              <div className="metric">
                <strong>820</strong>
                <span>instanced nodes</span>
              </div>
              <div className="metric">
                <strong>3D</strong>
                <span>spline flight</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="story" aria-label="Future Me story">
        {chapters.map((chapter, index) => (
          <article className="chapter" key={chapter.kicker} id={index === 1 ? "memory" : index === 2 ? "letters" : undefined}>
            <div className="chapter-card reveal">
              <small>{chapter.kicker}</small>
              <h2>{chapter.title}</h2>
              <p>{chapter.body}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="cards" id="trust" aria-label="Product pillars">
        <article className="feature wide reveal">
          <div>
            <p className="eyebrow">Product logic</p>
            <h3>Vault, friends, or public is a deliberate choice at creation time.</h3>
          </div>
          <p>
            Every memory starts with intent. Private vault entries stay personal, friends entries enrich the trusted timeline, and public moments become discoverable without turning the product into a noisy feed.
          </p>
        </article>
        <article className="feature reveal">
          <h3>Future letters</h3>
          <p>Write now. Lock until the chosen date. The interface treats waiting as part of the experience, not a hidden database flag.</p>
        </article>
        <article className="feature reveal">
          <h3>Memory timeline</h3>
          <ul>
            <li>Life events become chapters.</li>
            <li>Context is saved beside media.</li>
            <li>Old memories remain visible to new friends when the owner allows it.</li>
          </ul>
        </article>
      </section>

      <footer className="footer" id="start">
        <div className="footer-panel reveal">
          <h2>This time, the promise does not disappear into a box.</h2>
          <a className="button primary" href="#top">Return to the beginning</a>
        </div>
      </footer>
    </main>
  );
}
