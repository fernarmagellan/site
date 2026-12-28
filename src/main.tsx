import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  ArrowDownRight,
  Pause,
  Play,
  Menu,
  X,
  Github,
  Plus,
} from "lucide-react";
import { Engraving } from "./Engraving";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/eb-garamond/latin-400-italic.css";
import "./style.css";

const user = "fernarmagellan";
const github = "https://github.com/" + user;
const works = [
  [
    "paneltask-rust",
    "Rust",
    "A custom taskbar for the primary display on Windows 11.",
    "Windows 11",
  ],
  [
    "fernar-omarchy-dots",
    "Python",
    "Portable desktop settings with a translucent bar, key bindings and widgets.",
    "Omarchy · Hyprland",
  ],
  [
    "YandexMusic-in-terminal",
    "Terminal",
    "A command-line interface for listening to Yandex Music.",
    "CLI · music",
  ],
];
const notes = [
  [
    "The gaze",
    "A single tear catches the light. Local contrast preserves its edge between the intersecting lines.",
  ],
  [
    "The forearm",
    "Broad strokes follow the light on the arm. A second set of cuts builds up in the midtones.",
  ],
];
function Chapter({ n, title }: { n: string; title: string }) {
  return (
    <motion.div
      className="chapter flex items-center gap-6"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
    >
      <motion.span
        variants={{ hidden: { y: 44 }, show: { y: 0 } }}
        className="label"
      >
        CH. 0{n}
      </motion.span>
      <motion.h2
        variants={{ hidden: { y: "110%" }, show: { y: 0 } }}
        transition={{ duration: 0.8 }}
      >
        {title}
      </motion.h2>
    </motion.div>
  );
}
function Cursor() {
  useEffect(() => {
    if (!matchMedia("(pointer:fine)").matches) return;
    const el = document.createElement("div");
    el.className = "cursor";
    document.body.append(el);
    function move(e: PointerEvent) {
      el.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
      el.style.opacity = "1";
      el.classList.toggle("over", !!(e.target as Element).closest("button,a"));
    }
    function hide() {
      el.style.opacity = "0";
    }
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", hide);
    return () => {
      el.remove();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", hide);
    };
  }, []);
  return null;
}
function App() {
  const reduced = useReducedMotion();
  const [paused, pause] = useState(!!reduced);
  const [original, compare] = useState(false);
  const [menu, toggle] = useState(false);
  const [note, annotate] = useState(-1);
  const [density, setDensity] = useState(0.19);
  const [profile, setProfile] = useState({
    name: user,
    bio: "coder C#",
    public_repos: 23,
  });
  const [offline, setOffline] = useState(false);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1000], [0, reduced ? 0 : 80]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("https://api.github.com/users/" + user, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((p) =>
        setProfile({
          name: p.name || user,
          bio: p.bio || "",
          public_repos: p.public_repos,
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setOffline(true);
      });
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        toggle(false);
        annotate(-1);
      }
    }
    document.addEventListener("keydown", escape);
    return () => {
      controller.abort();
      document.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => pause(!!reduced), [reduced]);
  return (
    <MotionConfig reducedMotion="user">
      {!reduced && <Cursor />}
      <main>
        <section className="hero" id="top" onClick={() => annotate(-1)}>
          <motion.div className="picture" style={{ y }}>
            <Engraving original={original} paused={paused} density={density} />
          </motion.div>
          <header className="flex items-center justify-between">
            <a href="#top" className="brand flex items-center gap-4">
              <span className="mono">FM</span>
              <span>{user}</span>
            </a>
            <nav
              id="nav"
              className={menu ? "open" : ""}
              onClick={() => toggle(false)}
            >
              <a href="#work">Work</a>
              <a href="#about">About</a>
              <a href="#experiments">Experiments</a>
              <a href={github}>
                GitHub <ArrowUpRight size={14} />
              </a>
            </nav>
            <div className="flex items-center gap-4">
              <div className="switch label">
                <button aria-pressed={original} onClick={() => compare(true)}>
                  Original
                </button>
                <button aria-pressed={!original} onClick={() => compare(false)}>
                  <i />
                  Engraved
                </button>
              </div>
              <button
                aria-label="Menu"
                aria-expanded={menu}
                aria-controls="nav"
                className="menu"
                onClick={() => toggle(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </header>
          <div className="copy">
            <div className="eyebrow label flex items-center">
              <span className="star" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                >
                  <path d="M10 0v20M0 10h20M3 3l14 14M3 17L17 3" />
                </svg>
              </span>{" "}
              Developer Portfolio
            </div>
            <h1>
              <span>
                <b>The Digital</b>
              </span>
              <span>
                <b>
                  <em>Engraving</em>
                  <i>.</i>
                </b>
              </span>
            </h1>
            <p>
              I’m <strong>{user}</strong>, a C# developer exploring
              <br className="wide" /> Rust, Python and desktop interfaces.
            </p>
            <a href="#work" className="explore inline-flex items-center gap-8">
              Explore the Work <ArrowDownRight size={19} />
            </a>
          </div>
          <div className="markers">
            {notes.map(([title, text], i) => (
              <button
                key={title}
                aria-expanded={note === i}
                aria-label={title}
                className={"pin pin" + i}
                onClick={(e) => {
                  e.stopPropagation();
                  annotate(note === i ? -1 : i);
                }}
              >
                <span className="target">
                  <Plus size={14} />
                </span>
                <span className="leader" />
                <span className="fig label">Fig. 0{i + 1}</span>
                {note === i && (
                  <span className="note">
                    <em>{title}</em>
                    {text}
                  </span>
                )}
              </button>
            ))}
          </div>
          <a
            className="rail flex items-center"
            href={github}
            aria-label="Open fernarmagellan on GitHub"
          >
            <img
              src="./avatar.webp"
              alt=""
              width="34"
              height="34"
              onError={(e) => (e.currentTarget.hidden = true)}
            />
            <span>@{user}</span>
            <ArrowUpRight size={15} />
          </a>
          <div className="floor flex items-center justify-between">
            <a href="#work" className="label flex items-center gap-4">
              <ArrowDown size={17} />
              Scroll to explore
            </a>
            <a
              className="caption"
              href="https://commons.wikimedia.org/wiki/File:Alexandre_Cabanel_-_Fallen_Angel.jpg"
            >
              <em>The Fallen Angel</em>
              <span>Alexandre Cabanel, 1847</span>
            </a>
            <button
              disabled={original}
              className="freeze flex items-center gap-3 label"
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}{" "}
              {paused ? "Animate" : "Freeze"}
            </button>
          </div>
        </section>
        <section id="work" className="page">
          <Chapter n="1" title="Selected Work" />
          <div className="grid gap-5 md:grid-cols-3">
            {works.map(([name, language, desc, tech], i) => (
              <motion.a
                href={github + "/" + name}
                className="card"
                key={name}
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                whileInView={{ clipPath: "inset(0 0 0% 0)" }}
                transition={{ duration: 0.85, delay: 0.1 * i }}
                viewport={{ once: true }}
              >
                <div
                  className="cut"
                  style={{
                    backgroundPosition: ["40% 34%", "45% 72%", "5% 45%"][i],
                  }}
                />
                <div className="label flex justify-between">
                  Plate 0{i + 1} · {language}
                  <ArrowUpRight size={17} />
                </div>
                <h3>{name}</h3>
                <div className="description">
                  {desc}
                  <small>{tech}</small>
                </div>
              </motion.a>
            ))}
          </div>
          <a className="more" href={github + "?tab=repositories"}>
            All repositories <ArrowUpRight size={16} />
          </a>
        </section>
        <section className="page" id="about">
          <Chapter n="2" title="About" />
          <div className="about grid md:grid-cols-2 gap-10">
            <div>
              <a href={github} className="flex items-center gap-5">
                <Github /> {profile.name} <ArrowUpRight />
              </a>
              <p>
                {profile.bio} · {profile.public_repos} public repositories
              </p>
              {offline && (
                <small>
                  GitHub unavailable. Showing the saved profile from December
                  2026.
                </small>
              )}
            </div>
            <p>
              My work moves between Windows and Linux, from a replacement
              taskbar to a set of Omarchy desktop tools. This portfolio takes
              another interface apart, one engraved line at a time.
            </p>
          </div>
        </section>
        <section className="page" id="experiments">
          <Chapter n="3" title="Experiments" />
          <div className="lab">
            <Engraving original={false} paused={paused} density={density} />
          </div>
          <div className="controls flex items-center justify-between flex-wrap gap-6">
            <label className="flex items-center gap-4">
              Line density{" "}
              <input
                type="range"
                min=".105"
                max=".29"
                step=".005"
                value={density}
                onChange={(e) => setDensity(+e.target.value)}
              />
            </label>
            <button onClick={() => pause(!paused)}>
              {paused ? "Animate" : "Freeze"}
            </button>
            <button onClick={() => setDensity(0.19)}>Reset density</button>
            <a href="#top" onClick={() => compare(false)}>
              View on cover <ArrowUp size={17} />
            </a>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
