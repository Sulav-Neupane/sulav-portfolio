"use client";
import { useEffect, useState, useRef } from "react";
import profile from "../content/profile.json";
import initialProjects from "../content/projects.json";
import type { Project, Social } from "./project";
const initial: Project[] = initialProjects;
const github = profile.github;
import { Scope, Art, Pulse } from "./instruments";
export default function Portfolio({ published }: { published: Project[] }) {
  const [category, filter] = useState("All"),
    [opened, open] = useState<Project | null>(null),
    [added, update] = useState([...published,...initial]);
  const [links,setLinks]=useState<Social[]>([{label:"GitHub",url:github}]);
  const githubLink=links.find(l=>l.label.toLowerCase()==="github");
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    async function refresh() {
      try {
        const r = await fetch("/api/portfolio", { cache: "no-store" });
        if (r.ok){const data=await r.json();update(data.cards);setLinks(data.socials);}
      } catch {}
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  useEffect(() => {
    if (opened) dlg.current?.showModal();
  }, [opened]);
  const items = added,
    cats = [
      "All",
      "FPGA",
      "Data Science",
      ...(items.some((p) => p.category === "Other") ? ["Other"] : []),
    ];
  return (
    <>
      <header>
        <div className="wrap nav">
          <a className="brand" href="#top">
            <b>
              <Pulse />
            </b>
            {profile.name}
          </a>
          <nav>
            <a href="#projects">Projects</a>
            <a href="#about">About</a>
            {githubLink && <a className="gh" href={githubLink.url}>
              GitHub <GitIcon />
            </a>}
          </nav>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="wrap heroInner">
            <div>
              <div className="eyebrow">
                <i /> ENGINEERING PORTFOLIO
              </div>
              <h1>
                {profile.name}
                <span>.</span>
              </h1>
              <p className="intro">{profile.intro}</p>
              <a className="primary" href="#projects">
                Explore projects
              </a>
              <a className="aboutLink" href="#about">
                About me
              </a>
            </div>
            <Scope />
          </div>
        </section>
        <section id="projects" className="work wrap">
          <div className="eyebrow dark">
            <i /> PROJECT INDEX
          </div>
          <div className="workHead">
            <h2>
              Selected projects<span>.</span>
            </h2>
            <div className="filters" aria-label="Filter projects">
              {cats.map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => filter(c)}
                >
                  {c}
                  {c === "All" && <small>{items.length}</small>}
                </button>
              ))}
            </div>
          </div>
          <div className="cards">
            {items
              .filter((p) => category === "All" || p.category === category)
              .map((p) => (
                <button
                  key={p.id || p.url || p.title}
                  className="card"
                  onClick={() => open(p)}
                >
                  <Cover project={p} />
                  <div className="cardBody">
                    <div className="cat">
                      {p.category === "FPGA"
                        ? "FPGA / DIGITAL DESIGN"
                        : p.category.toUpperCase()}
                    </div>
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
                    <div className="cardBottom">
                      <div>
                        {(p.tags || ["GitHub"]).map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                      </div>
                      <b aria-hidden="true">＋</b>
                    </div>
                  </div>
                </button>
              ))}
          </div>
        </section>
        <section id="about" className="about">
          <div className="wrap aboutInner">
            <div>
              <div className="eyebrow dark">
                <i /> ABOUT ME
              </div>
              <h2>
                Behind the bench<span>.</span>
              </h2>
            </div>
            <div>
              {profile.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <div className="socialLinks">{links.map((link,i)=><a key={i} href={link.url}>{link.label}</a>)}</div>
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <span>{profile.name}</span>
        <a href="/admin/">Project admin</a>
      </footer>
      <dialog
        ref={dlg}
        onClose={() => open(null)}
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current.close();
        }}
      >
        {opened && (
          <article>
            <button
              className="close"
              onClick={() => dlg.current?.close()}
              aria-label="Close project details"
            >
              ×
            </button>
            <Cover project={opened} />
            <div className="detail">
              <div className="cat">{opened.category}</div>
              <h2>{opened.title}</h2>
              <p>{opened.detail || opened.description}</p>
              {opened.url && (
                <a className="primary" href={opened.url}>
                  View repository
                </a>
              )}
            </div>
          </article>
        )}
      </dialog>
    </>
  );
}
function GitIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M9 19c-4 1-4-2-6-2m13 5v-4c0-1-.3-2-1-2 4-.5 6-2 6-6 0-1-.4-3-1.5-4 .2-1 .2-2-.4-3-1.5 0-3 1-3.6 1.4a13 13 0 0 0-7 0C7.5 4 6 3 4.8 3c-.5 1-.5 2-.3 3C3.4 7 3 8.5 3 10c0 4 2 5.5 6 6-.7.5-1 1.4-1 2v4" />
    </svg>
  );
}

function Cover({project}:{project:Project}){return project.image?<img className="art cover" src={project.image} alt={project.imageAlt || project.title} />:<Art kind={project.kind || "repo"}/>;}
