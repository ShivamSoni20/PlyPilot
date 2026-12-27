"use client";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CirclePlay,
  Layers3,
  Menu,
  Mic,
  Pause,
  PencilRuler,
  PiggyBank,
  Recycle,
  RotateCcw,
  Ruler,
  Sparkles,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
const demoSteps = [
  {
    eyebrow: "Step 1 · Tell us what you need",
    title: "Start with the way you already work.",
    body: "Say or type a cut list in the language that feels natural in your workshop.",
    className: "demo-scene-speak",
    icon: Mic,
    sample: "“Two sides, 30 by 20, and three shelves, 24 by 15.”",
  },
  {
    eyebrow: "Step 2 · Make the sheet go further",
    title: "See your parts come together.",
    body: "A clear cut-map preview helps you spot a smarter layout before the saw starts.",
    className: "demo-scene-plan",
    icon: Layers3,
    sample: "Parts grouped on a 96 × 48 in sheet",
  },
  {
    eyebrow: "Step 3 · Keep the good bits",
    title: "Know what to keep for next time.",
    body: "See an at-a-glance material estimate and make a note of reusable offcuts.",
    className: "demo-scene-save",
    icon: PiggyBank,
    sample: "A little less waste, one project at a time.",
  },
] as const;

const navigationItems = [
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "use-cases", label: "Use cases" },
  { id: "roadmap", label: "Our approach" },
  { id: "faq", label: "FAQs" },
] as const;

function PlyPilotMark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 42 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M4 27.5 18.5 4H31L16.8 27.5H4Z" fill="var(--ply-pine)" />
      <path d="M18.5 31.5 28 16h10L28.7 31.5h-10.2Z" fill="var(--ply-leaf)" />
      <path d="M2 32.5h14.2l2.4-4H4.4l-2.4 4Z" fill="var(--ply-orange)" />
    </svg>
  );
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <a
      className="brand"
      href="#top"
      onClick={onClick}
      aria-label="PlyPilot home"
    >
      <PlyPilotMark className="brand-mark" />
      <span>PlyPilot</span>
    </a>
  );
}

function HeroBoard({
  playing,
  onToggle,
}: {
  playing: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="hero-art"
      aria-label="Illustration of a plywood sheet with a sample cutting plan"
    >
      <div className="voice-note" aria-hidden="true">
        <div className="voice-note-mic">
          <Mic size={20} strokeWidth={2.2} />
        </div>
        <div className="waveform">
          {[12, 21, 14, 28, 19, 34, 15, 24, 11, 18].map((height, index) => (
            <span
              key={index}
              style={{ "--bar-height": `${height}px` } as React.CSSProperties}
            />
          ))}
        </div>
        <p>“Bhai, 22 by 18 ke 4 pieces aur 22 by 22 ke 2 pieces chahiye...”</p>
      </div>
      <span className="art-spark art-spark-left" aria-hidden="true">
        ✳
      </span>
      <div className="board-frame" aria-hidden="true">
        <div className="board-top-label">
          A fresh sheet · ready for a smarter plan
        </div>
        <div className="cut-board">
          <div className="cut-board-row cut-board-row-top">
            {[1, 2, 3, 4].map((piece) => (
              <div className="cut-piece" key={piece}>
                <span>22″ × 18″</span>
              </div>
            ))}
          </div>
          <div className="cut-board-row cut-board-row-bottom">
            <div className="cut-piece cut-square">
              <span>22″ × 22″</span>
            </div>
            <div className="cut-piece cut-square">
              <span>22″ × 22″</span>
            </div>
            <div className="cut-offcut">
              <span>keep this bit</span>
              <Recycle size={20} />
            </div>
          </div>
        </div>
        <span className="board-grain board-grain-one" />
        <span className="board-grain board-grain-two" />
      </div>
      <div className="dimension-label dimension-label-width">
        <span />
        96″
      </div>
      <div className="dimension-label dimension-label-height">
        <span />
        48″
      </div>
      <div className="savings-sticker">
        <div className="savings-icon">
          <PiggyBank size={37} strokeWidth={1.7} />
        </div>
        <div>
          <span>Make each sheet count</span>
          <strong>Less waste</strong>
        </div>
        <Sparkles className="sticker-spark" size={19} />
      </div>
      <div className="art-loop-arrow" aria-hidden="true">
        <ArrowDownRight size={35} />
      </div>
      <div className="art-caption">
        <span className="art-status-dot" /> Sample cutting layout
        <button
          className="motion-toggle"
          onClick={onToggle}
          aria-label={playing ? "Pause animations" : "Play animations"}
        >
          {playing ? <Pause size={13} /> : <CirclePlay size={13} />}
          {playing ? "Pause" : "Play"}
        </button>
      </div>
    </div>
  );
}

function FeatureCards() {
  return (
    <div className="feature-grid">
      <article className="feature-card feature-card-voice reveal">
        <div className="feature-copy">
          <span className="feature-index">01 / LISTEN</span>
          <h3>
            Voice to
            <br />
            cutting plan
          </h3>
          <p>
            Say what you need in Hindi, Hinglish or English. No workshop jargon
            required.
          </p>
        </div>
        <div className="feature-mic-art" aria-hidden="true">
          <span className="sound-ring sound-ring-one" />
          <span className="sound-ring sound-ring-two" />
          <span className="sound-ring sound-ring-three" />
          <span className="feature-mic">
            <Mic size={27} />
          </span>
          <span className="mini-wave">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </article>
      <article className="feature-card feature-card-optimize reveal">
        <div className="feature-copy">
          <span className="feature-index">02 / FIT MORE</span>
          <h3>
            Smart
            <br />
            optimization
          </h3>
          <p>
            Bring your pieces together in a tidy layout, with less good plywood
            left behind.
          </p>
        </div>
        <div className="mini-layout" aria-hidden="true">
          <div className="floating-block block-one" />
          <div className="floating-block block-two" />
          <div className="floating-block block-three" />
          <div className="layout-arrows">↓　 ↓　 ↓</div>
          <div className="mini-sheet">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </article>
      <article className="feature-card feature-card-reuse reveal">
        <div className="feature-copy">
          <span className="feature-index">03 / REUSE</span>
          <h3>
            Give offcuts
            <br />
            another go
          </h3>
          <p>Add leftover plywood and check if it can join the next project.</p>
        </div>
        <div className="reuse-pieces" aria-hidden="true">
          <div className="reuse-chip reuse-no">
            <span>12 mm</span>
            <span>not this time</span>
            <b>×</b>
          </div>
          <div className="reuse-chip reuse-yes">
            <span>18 mm</span>
            <span>good to go</span>
            <b>
              <Check size={16} />
            </b>
          </div>
        </div>
      </article>
      <article className="feature-card feature-card-savings reveal">
        <span className="feature-index">04 / KNOW THE DIFFERENCE</span>
        <h3>
          Real savings.
          <br />
          No guesswork.
        </h3>
        <p>See an estimate of the material your layout might save.</p>
        <div className="savings-compare" aria-hidden="true">
          <div>
            <small>Without a plan</small>
            <strong>More guesswork</strong>
          </div>
          <ArrowRight size={21} />
          <div className="savings-after">
            <small>With PlyPilot</small>
            <strong>Clearer cuts</strong>
          </div>
          <span className="save-pill">Plan with purpose</span>
        </div>
      </article>
      <article className="feature-card feature-card-undo reveal">
        <div className="feature-copy">
          <span className="feature-index">05 / TRY AGAIN</span>
          <h3>
            Change a size.
            <br />
            Replan in a snap.
          </h3>
          <p>Adjust a measurement and see the preview change with you.</p>
        </div>
        <div className="undo-art" aria-hidden="true">
          <div className="undo-sheet undo-sheet-back" />
          <div className="undo-sheet undo-sheet-front" />
          <div className="undo-button">
            <RotateCcw size={38} strokeWidth={2.7} />
          </div>
          <span className="undo-spark">✳</span>
        </div>
      </article>
    </div>
  );
}

export default function Landing() {
  const demoRef = useRef<HTMLDialogElement>(null);
  const siteRef = useRef<HTMLDivElement>(null);
  const [demoStep, setDemoStep] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [animationsPlaying, setAnimationsPlaying] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setAnimationsPlaying(!preference.matches);
    syncMotion();
    preference.addEventListener("change", syncMotion);
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const section = visible[0];
        if (section) setActiveSection(section.target.id);
      },
      { rootMargin: "-110px 0px -50% 0px", threshold: [0, 0.2, 0.5] },
    );
    siteRef.current
      ?.querySelectorAll("main > section[id]")
      .forEach((section) => sectionObserver.observe(section));
    return () => {
      preference.removeEventListener("change", syncMotion);
      sectionObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      )
        setMobileMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        headerRef.current
          ?.querySelector<HTMLButtonElement>(".mobile-menu-toggle")
          ?.focus();
      }
    };
    const resize = () => {
      if (window.innerWidth > 1000) setMobileMenuOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", resize);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return;

    const site = siteRef.current;
    site?.classList.add("motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 },
    );
    site
      ?.querySelectorAll(".reveal")
      .forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      site?.classList.remove("motion-ready");
    };
  }, []);

  const openDemo = (startAt = 0) => {
    setDemoStep(startAt);
    demoRef.current?.showModal();
  };

  return (
    <div
      ref={siteRef}
      className={`plypilot-site ${animationsPlaying ? "animations-playing" : "animations-paused"}`}
    >
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          <Brand onClick={() => setMobileMenuOpen(false)} />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigationItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={
                  activeSection === item.id ? "location" : undefined
                }
              >
                {item.label}
              </a>
            ))}
          </nav>
          <Link className="button button-dark header-cta" href="/workspace">
            Open workspace <ArrowRight size={18} />
          </Link>
          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        {mobileMenuOpen && (
          <nav
            className="mobile-nav"
            id="mobile-navigation"
            aria-label="Mobile navigation"
          >
            {navigationItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={
                  activeSection === item.id ? "location" : undefined
                }
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
                <ArrowRight size={16} />
              </a>
            ))}
            <Link className="button button-dark" href="/workspace">
              Open workspace <ArrowRight size={18} />
            </Link>
            <button
              className="button button-outline mobile-demo-cta"
              onClick={() => {
                setMobileMenuOpen(false);
                openDemo();
              }}
            >
              Watch demo <CirclePlay size={17} />
            </button>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="hero-section page-wrap" id="top">
          <div className="hero-copy reveal is-visible">
            <div className="eyebrow-pill">
              <Sparkles size={15} />
              <span>AI for carpenters</span>
            </div>
            <h1>
              Less waste.
              <br />
              More <span className="woodwork-word">woodwork.</span>
            </h1>
            <p className="hero-subtitle">
              Turn spoken measurements into smarter plywood cutting plans.
            </p>
            <div className="hero-actions">
              <Link
                className="button button-dark button-large"
                href="/workspace"
              >
                <Mic size={19} /> Open workspace <ArrowRight size={19} />
              </Link>
              <button
                className="button button-outline button-large"
                onClick={() => openDemo()}
              >
                <CirclePlay size={21} /> Watch demo
              </button>
            </div>
            <div className="hero-benefits">
              <div>
                <Zap size={24} />
                <span>
                  <b>Faster</b> planning
                </span>
              </div>
              <div>
                <span className="rupee-icon">₹</span>
                <span>
                  <b>Save</b>
                  <br />
                  material &amp; money
                </span>
              </div>
              <div>
                <Recycle size={25} />
                <span>
                  <b>Reuse</b>
                  <br />
                  leftover plywood
                </span>
              </div>
            </div>
          </div>
          <HeroBoard
            playing={animationsPlaying}
            onToggle={() => setAnimationsPlaying((playing) => !playing)}
          />
          <span className="hero-ruler" aria-hidden="true">
            <Ruler size={21} />
          </span>
          <a
            className="scroll-hint"
            href="#features"
            aria-label="Scroll to features"
          >
            <ChevronDown size={18} />
          </a>
        </section>

        <section
          className="features-section page-wrap section-pad"
          id="features"
        >
          <div className="section-heading reveal">
            <div className="eyebrow-pill eyebrow-pill-muted">
              <Layers3 size={15} />
              <span>Made for the workshop</span>
            </div>
            <h2>
              Everything you need to
              <br className="desktop-break" /> cut{" "}
              <span className="highlight-word">smarter</span>
            </h2>
            <p>
              AI planning, practical estimates and workshop-ready results — in
              your language.
            </p>
          </div>
          <FeatureCards />
        </section>

        <section
          className="steps-section page-wrap section-pad"
          id="how-it-works"
        >
          <div className="section-heading reveal">
            <div className="eyebrow-pill eyebrow-pill-muted">
              <WandSparkles size={15} />
              <span>Three simple steps</span>
            </div>
            <h2>
              From your words to
              <br className="mobile-break" /> a cutting plan
            </h2>
            <p>Less measuring twice. More time making something good.</p>
          </div>
          <div className="steps-row">
            <article className="step-card reveal">
              <span className="step-number">01</span>
              <div className="step-icon">
                <Mic size={23} />
              </div>
              <div>
                <h3>Speak or type</h3>
                <p>Tell PlyPilot what you want to cut, in your own words.</p>
              </div>
            </article>
            <ArrowRight className="step-arrow" size={21} aria-hidden="true" />
            <article className="step-card reveal">
              <span className="step-number">02</span>
              <div className="step-icon">
                <PencilRuler size={23} />
              </div>
              <div>
                <h3>Plan &amp; optimize</h3>
                <p>Organize your measurements and check the layout.</p>
              </div>
            </article>
            <ArrowRight className="step-arrow" size={21} aria-hidden="true" />
            <article className="step-card reveal">
              <span className="step-number">03</span>
              <div className="step-icon">
                <Layers3 size={23} />
              </div>
              <div>
                <h3>Make the cut</h3>
                <p>Take a clear plan and useful leftovers to the workshop.</p>
              </div>
            </article>
          </div>
        </section>

        <section
          className="use-cases-section page-wrap section-pad"
          id="use-cases"
        >
          <div className="use-cases-intro reveal">
            <div className="eyebrow-pill eyebrow-pill-muted">
              <Ruler size={15} />
              <span>Any size workshop</span>
            </div>
            <h2>
              Built for people
              <br />
              who make things.
            </h2>
            <p>
              Whether it’s a full day at the bench or one weekend project, get a
              clearer place to start.
            </p>
            <button className="text-link" onClick={() => openDemo(1)}>
              See a sample plan <ArrowRight size={18} />
            </button>
          </div>
          <div className="use-case-list">
            <article className="use-case-card reveal">
              <span className="use-case-icon">
                <Layers3 size={21} />
              </span>
              <div>
                <h3>Carpenters</h3>
                <p>Sort the cut list before the first board hits the saw.</p>
              </div>
              <span className="use-case-number">01</span>
            </article>
            <article className="use-case-card reveal">
              <span className="use-case-icon">
                <Ruler size={21} />
              </span>
              <div>
                <h3>Cabinet makers</h3>
                <p>Keep repeated panels and shelves organized by size.</p>
              </div>
              <span className="use-case-number">02</span>
            </article>
            <article className="use-case-card reveal">
              <span className="use-case-icon">
                <Sparkles size={21} />
              </span>
              <div>
                <h3>Weekend makers</h3>
                <p>Get a friendly head start on the next DIY idea.</p>
              </div>
              <span className="use-case-number">03</span>
            </article>
          </div>
        </section>

        <section className="roadmap-section page-wrap" id="roadmap">
          <div className="roadmap-inner reveal">
            <div className="roadmap-heading">
              <div className="eyebrow-pill eyebrow-pill-dark">
                <Sparkles size={15} />
                <span>The PlyPilot way</span>
              </div>
              <h2>
                A better cut starts
                <br />
                with a better plan.
              </h2>
              <p>Say it. See it. Make the most of every sheet.</p>
            </div>
            <div className="roadmap-path">
              <div>
                <span>01</span>
                <strong>Talk it through</strong>
                <small>Measurements in your language</small>
              </div>
              <ArrowRight size={18} />
              <div>
                <span>02</span>
                <strong>Fit it together</strong>
                <small>A clear cutting-plan preview</small>
              </div>
              <ArrowRight size={18} />
              <div>
                <span>03</span>
                <strong>Keep what’s useful</strong>
                <small>Leftovers for the next project</small>
              </div>
            </div>
          </div>
        </section>

        <section className="faq-section page-wrap section-pad" id="faq">
          <div className="section-heading reveal">
            <div className="eyebrow-pill eyebrow-pill-muted">
              <PencilRuler size={15} />
              <span>A few useful answers</span>
            </div>
            <h2>Before you make the cut.</h2>
            <p>A little clarity goes a long way.</p>
          </div>
          <div className="faq-list reveal">
            <details>
              <summary>
                Can I create a real cutting plan here?
                <ChevronDown size={19} />
              </summary>
              <p>
                Yes. <Link href="/workspace">Open the workspace</Link> to enter
                your measurements, add leftover stock and calculate a kerf-aware
                layout.
              </p>
            </details>
            <details>
              <summary>
                Which languages is PlyPilot designed for?
                <ChevronDown size={19} />
              </summary>
              <p>
                PlyPilot supports Hindi, Hinglish and English voice input. You
                can review and edit the transcript before extracting
                measurements.
              </p>
            </details>
            <details>
              <summary>
                Will every layout save the same amount of plywood?
                <ChevronDown size={19} />
              </summary>
              <p>
                No. Material use depends on your part sizes, sheet dimensions,
                grain direction and saw-blade width. Always check measurements
                and cutting allowances before using a plan.
              </p>
            </details>
            <details>
              <summary>
                What counts as a useful offcut?
                <ChevronDown size={19} />
              </summary>
              <p>
                A leftover piece with enough usable area for a future part. Keep
                its dimensions, thickness and condition in mind before choosing
                it for another project.
              </p>
            </details>
          </div>
        </section>

        <section className="bottom-cta page-wrap reveal">
          <div className="cta-grain" aria-hidden="true" />
          <div className="cta-title">
            <span>Ready when</span>
            <span>you are.</span>
            <i />
          </div>
          <div className="cta-divider" />
          <p>
            Turn your measurements into a clearer cutting plan — and make every
            sheet count.
          </p>
          <Link className="button button-light button-large" href="/workspace">
            Open workspace <ArrowRight size={19} />
          </Link>
          <div className="cta-stack" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>
      </main>

      <footer className="site-footer page-wrap">
        <Brand />
        <p>
          Made for the love of making.
          <span className="footer-note">PlyPilot · Shivam Soni</span>
        </p>
        <a href="#top">
          Back to top <ArrowRight size={15} />
        </a>
      </footer>

      <dialog
        ref={demoRef}
        className="ply-dialog demo-dialog"
        aria-labelledby="demo-title"
        aria-describedby="demo-description"
      >
        <div className="dialog-heading">
          <button
            className="demo-close icon-button"
            aria-label="Close demo"
            onClick={() => demoRef.current?.close()}
          >
            <X size={20} />
          </button>
          <h2 id="demo-title">See a smarter cut come together.</h2>
          <p id="demo-description">
            Click through a short, sample PlyPilot journey.
          </p>
        </div>
        <DemoWalkthrough activeStep={demoStep} setActiveStep={setDemoStep} />
      </dialog>
    </div>
  );
}

function DemoWalkthrough({
  activeStep,
  setActiveStep,
}: {
  activeStep: number;
  setActiveStep: (step: number) => void;
}) {
  const activeDemo = demoSteps[activeStep] ?? demoSteps[0];
  const DemoIcon = activeDemo?.icon ?? Sparkles;

  return (
    <div className="demo-walkthrough">
      <div className={`demo-scene ${activeDemo?.className ?? ""}`}>
        <div className="demo-scene-top">
          <span>PLY·PLAN / SAMPLE</span>
          <span>0{activeStep + 1} — 03</span>
        </div>
        <div className="demo-orbit demo-orbit-one" />
        <div className="demo-orbit demo-orbit-two" />
        <div className="demo-step-icon">
          <DemoIcon size={28} />
        </div>
        <div className="demo-scene-note">{activeDemo?.sample}</div>
        {activeStep === 1 && (
          <div className="demo-mini-board">
            <span />
            <span />
            <span />
            <span />
          </div>
        )}
        {activeStep === 2 && (
          <div className="demo-mini-savings">
            <PiggyBank size={26} />
            <strong>Reuse offcuts</strong>
          </div>
        )}
      </div>
      <div className="demo-step-copy" aria-live="polite">
        <span className="demo-eyebrow">{activeDemo?.eyebrow}</span>
        <h3>{activeDemo?.title}</h3>
        <p>{activeDemo?.body}</p>
      </div>
      <div className="demo-footer">
        <div className="demo-dots" aria-label={`Step ${activeStep + 1} of 3`}>
          {demoSteps.map((step, index) => (
            <button
              key={step.eyebrow}
              className={
                index === activeStep ? "demo-dot demo-dot-active" : "demo-dot"
              }
              onClick={() => setActiveStep(index)}
              aria-label={`Show demo step ${index + 1}`}
              aria-current={index === activeStep ? "step" : undefined}
            />
          ))}
        </div>
        <div className="demo-nav-buttons">
          <button
            className="icon-button"
            onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
            aria-label="Previous demo step"
            disabled={activeStep === 0}
          >
            <ArrowLeft size={17} />
          </button>
          {activeStep < demoSteps.length - 1 ? (
            <button
              className="button button-dark"
              onClick={() => setActiveStep(activeStep + 1)}
            >
              Next <ArrowRight size={17} />
            </button>
          ) : (
            <button
              className="button button-dark"
              onClick={() => setActiveStep(0)}
            >
              See it again <RotateCcw size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
