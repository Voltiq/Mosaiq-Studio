/*
 * The manual inside the app (F1), as in Logiq Studio. It shows the same files
 * that are in the repository (docs/manual/<language>.md), so the two can't
 * drift apart: the chapters on the left, the text on the right, and a search
 * that finds the chapters mentioning a word.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { marked } from "marked";
import { currentLanguage, t, type Language } from "../lib/i18n";
import { cx } from "../lib/utils";
import { Modal } from "./Modal";
import { IconButton } from "./ui/Button";

const files = import.meta.glob("../../docs/manual/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

/** The manual in a language, falling back to English. */
export function manualText(lang: Language): string {
  return files[`../../docs/manual/${lang}.md`] ?? files["../../docs/manual/en.md"] ?? "";
}

export interface Chapter {
  title: string;
  html: string;
  /** The words, for the search. */
  text: string;
}

/** Splits a manual at its `## ` headings; what comes before the first is the introduction. */
export function chapters(source: string): { title: string; intro: string; chapters: Chapter[] } {
  const text = source.replace(/\r/g, "");
  const title = /^# (.+)$/m.exec(text)?.[1] ?? "";
  const parts = text.replace(/^# .+\n/m, "").split(/^## /m);
  const html = (md: string) => marked.parse(md, { gfm: true, async: false }) as string;
  return {
    title,
    intro: html(parts[0]),
    chapters: parts.slice(1).map((p) => {
      const nl = p.indexOf("\n");
      const body = nl < 0 ? "" : p.slice(nl + 1);
      return { title: p.slice(0, nl < 0 ? p.length : nl).trim(), html: html(body), text: body.toLowerCase() };
    }),
  };
}

export function ManualDialog({ onClose }: { onClose: () => void }) {
  const manual = useMemo(() => chapters(manualText(currentLanguage())), []);
  const [current, setCurrent] = useState(0);
  const [query, setQuery] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const hits = q ? manual.chapters.map((c, i) => (c.title.toLowerCase().includes(q) || c.text.includes(q) ? i : -1)).filter((i) => i >= 0) : null;

  // The chapter in view is the one marked in the list.
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const onScroll = () => {
      const sections = [...el.querySelectorAll<HTMLElement>("section")];
      const at = sections.findIndex((s) => s.offsetTop + s.offsetHeight > el.scrollTop + 24);
      if (at >= 0) setCurrent(at);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (i: number) => {
    const section = body.current?.querySelectorAll<HTMLElement>("section")[i];
    if (section && body.current) body.current.scrollTop = section.offsetTop - 8;
    setCurrent(i);
  };

  return (
    <Modal
      title={
        <span className="import-title">
          <BookOpen size={18} aria-hidden="true" />
          {manual.title || t("Manual")}
        </span>
      }
      size="large"
      className="manual"
      onClose={onClose}
    >
      <div className="manual-layout">
        <nav className="manual-nav" aria-label={t("Chapters")}>
          <label className="settings-search">
            <Search size={14} aria-hidden="true" />
            <input value={query} placeholder={t("Search the manual")} aria-label={t("Search the manual")} spellCheck={false} onChange={(e) => setQuery(e.target.value)} />
            {query && <IconButton icon={X} label={t("Clear")} spacing="compact" onClick={() => setQuery("")} />}
          </label>
          {manual.chapters.map((c, i) => (
            <button
              key={i}
              type="button"
              className={cx("manual-link", i === current && !hits && "is-current", hits && !hits.includes(i) && "is-dim", hits?.includes(i) && "is-hit")}
              aria-current={i === current ? "true" : undefined}
              onClick={() => go(i)}
            >
              {c.title}
            </button>
          ))}
          {hits && !hits.length && <p className="manual-none">{t("Nothing found.")}</p>}
        </nav>
        <div ref={body} className="manual-text" tabIndex={0}>
          <div dangerouslySetInnerHTML={{ __html: manual.intro }} />
          {manual.chapters.map((c, i) => (
            <section key={i} aria-label={c.title}>
              <h2>{c.title}</h2>
              <div dangerouslySetInnerHTML={{ __html: c.html }} />
            </section>
          ))}
        </div>
      </div>
    </Modal>
  );
}
