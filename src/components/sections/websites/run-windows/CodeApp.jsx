"use client";

import {
  RiApps2Line,
  RiArrowDownSLine,
  RiBracesLine,
  RiCheckLine,
  RiFileCopy2Line,
  RiGitBranchLine,
  RiJavascriptLine,
  RiReactjsLine,
  RiSearchLine,
  RiUserLine,
} from "@remixicon/react";
import { useEffect, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { KilnSite, LogLine } from "./parts";

const { project, branch, preview, liveShare, tree, files, terminal, shared } = runWindows.code;

/** A code line's colours, by the kind marked in the data (‹kind|text›) */
const KINDS = {
  k: "text-code-keyword",
  s: "text-code-string",
  t: "text-code-tag",
  a: "text-code-attr",
  f: "text-code-tag",
  c: "text-code-comment italic",
};

/** Each file's lines as runs of [kind, text] — kind "" for plain */
const parse = (line) => {
  const runs = [];
  let at = 0;
  for (const match of line.matchAll(/‹(\w)\|([^›]*)›/g)) {
    if (match.index > at) runs.push(["", line.slice(at, match.index)]);
    runs.push([match[1], match[2]]);
    at = match.index + match[0].length;
  }
  if (at < line.length) runs.push(["", line.slice(at)]);
  return runs;
};

const CODE = Object.fromEntries(
  Object.entries(files).map(([id, file]) => [id, { ...file, runs: file.lines.map(parse) }]),
);

/** How many characters the typed file has, newlines included */
const LENGTH = CODE.hero.runs.reduce(
  (sum, runs) => sum + runs.reduce((count, [, text]) => count + text.length, 0) + 1,
  0,
);

/** Typing: this many characters every TICK ms, then a pause and the save */
const STEP = 3;
const TICK = 28;

const icon = (name) =>
  name.endsWith(".jsx") ? RiReactjsLine : name.endsWith(".json") ? RiBracesLine : RiJavascriptLine;

/** The lines typed so far — `shown` characters of them (all when Infinity) — and the one the caret's on */
function typeOut(runs, shown) {
  let left = shown;
  const reached = [];
  for (const line of runs) {
    if (left <= 0) break;
    const parts = [];
    for (const [kind, text] of line) {
      if (left <= 0) break;
      const piece = text.slice(0, left);
      left -= piece.length;
      parts.push([kind, piece]);
    }
    left -= 1; // the newline
    reached.push(parts);
  }
  return { reached, caretLine: reached.length - 1 };
}

/** The code, typed up to `shown` characters (all of it when shown is Infinity), the caret at its end */
function Code({ runs, shown = Infinity }) {
  const { reached, caretLine } = typeOut(runs, shown);

  return (
    <div className="flex min-w-max font-mono text-ui leading-relaxed">
      <div aria-hidden="true" className="w-12 shrink-0 pr-4 text-right text-paper/25 select-none">
        {reached.map((_, index) => (
          <div key={index} className={cn(index === caretLine && "text-paper/60")}>
            {index + 1}
          </div>
        ))}
      </div>
      <pre className="pr-6 text-paper/85">
        {reached.map((parts, index) => (
          <div key={index} className={cn(index === caretLine && "bg-paper/4")}>
            {parts.length
              ? parts.map(([kind, piece], at) => (
                  <span key={at} className={KINDS[kind]}>
                    {piece}
                  </span>
                ))
              : " "}
            {index === caretLine && shown !== Infinity && (
              <span
                aria-hidden="true"
                className="ml-px inline-block h-4 w-0.5 translate-y-0.5 animate-caret bg-glint"
              />
            )}
          </div>
        ))}
      </pre>
    </div>
  );
}

/**
 * Tue, weeks 3–5 — the same team builds it, in VS Code: Hero.jsx types itself in, is saved, the
 * terminal compiles and the preview beside it (from lg up) reloads — the live link Kiln follows
 * along on. The files open from the explorer or the tabs.
 */
export default function CodeApp() {
  const [open, setOpen] = useState("hero");
  const [typed, setTyped] = useState(0);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState(false);
  const done = typed >= LENGTH;

  // Type the hero in, then save it
  useEffect(() => {
    if (done) {
      const save = setTimeout(() => {
        setSaved(true);
        setToast(true);
      }, 500);
      return () => clearTimeout(save);
    }
    const id = setTimeout(() => setTyped((count) => Math.min(LENGTH, count + STEP)), TICK);
    return () => clearTimeout(id);
  }, [typed, done]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const file = CODE[open];
  const tabs = ["hero", "page", "products"];

  // Where the caret is, for the status bar
  const before =
    open === "hero" && !done
      ? CODE.hero.runs
          .map((runs) => runs.map(([, text]) => text).join(""))
          .join("\n")
          .slice(0, typed)
      : "";
  const lineAt = before ? before.split("\n").length : file.runs.length;
  const colAt = before ? before.length - before.lastIndexOf("\n") : 1;

  return (
    <div className="flex h-full flex-col bg-app text-paper">
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Activity"
          className="hidden w-12 shrink-0 flex-col items-center gap-5 border-r border-app-line bg-app-panel pt-4 text-paper/40 md:flex"
        >
          <RiFileCopy2Line className="size-5 text-paper" />
          <RiSearchLine className="size-5" />
          <RiGitBranchLine className="size-5" />
          <RiApps2Line className="size-5" />
        </nav>

        <aside className="hidden w-56 shrink-0 flex-col border-r border-app-line bg-app-panel md:flex">
          <p className="px-4 py-3 text-label text-paper/60">Explorer</p>
          <p className="flex items-center gap-1 px-2 text-ui-sm font-medium uppercase">
            <RiArrowDownSLine className="size-4" />
            {project}
          </p>
          <ul className="mt-1 flex flex-col text-ui">
            {tree.map((item) => {
              const Icon = item.folder ? RiArrowDownSLine : icon(item.name);
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    disabled={!item.file}
                    onClick={() => setOpen(item.file)}
                    className={cn(
                      "flex h-7 w-full items-center gap-1.5 pr-3 text-left transition-colors",
                      item.depth ? "pl-9" : "pl-5",
                      item.file && open === item.file ? "bg-app-raised text-paper" : "text-paper/70",
                      item.file && "hover:bg-app-raised/60",
                      !item.file && "cursor-default",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        !item.folder && (item.name.endsWith(".jsx") ? "text-code-tag" : "text-code-attr"),
                      )}
                    />
                    <span className="truncate">{item.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div
            role="tablist"
            aria-label="Open files"
            className="no-scrollbar flex shrink-0 overflow-x-auto border-b border-app-line bg-app-panel"
          >
            {tabs.map((id) => {
              const Icon = icon(CODE[id].name);
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={open === id}
                  onClick={() => setOpen(id)}
                  className={cn(
                    "flex h-10 shrink-0 items-center gap-2 border-t-2 border-r border-r-app-line px-4 text-ui transition-colors",
                    open === id
                      ? "border-t-brand bg-app text-paper"
                      : "border-t-transparent text-paper/55 hover:text-paper",
                  )}
                >
                  <Icon className={cn("size-4", CODE[id].name.endsWith(".jsx") ? "text-code-tag" : "text-code-attr")} />
                  {CODE[id].name}
                  {id === "hero" && !saved && <span aria-label="unsaved" className="size-2 rounded-full bg-paper/70" />}
                </button>
              );
            })}
          </div>

          <div className="no-scrollbar min-h-0 flex-1 overflow-auto overscroll-contain py-4">
            <Code key={open} runs={file.runs} shown={open === "hero" && !done ? typed : Infinity} />
          </div>

          <div className="h-32 shrink-0 border-t border-app-line bg-app md:h-40">
            <p className="flex h-9 items-center gap-6 border-b border-app-line px-4 text-label text-paper/50">
              <span className="border-b border-paper pb-1 text-paper">Terminal</span>
              <span>Problems</span>
            </p>
            <div className="overflow-y-auto px-4 py-2 font-mono text-ui-sm leading-relaxed text-paper/75">
              {terminal.start.map((line) => (
                <p key={line}>
                  <LogLine line={line} done="text-code-string" />
                </p>
              ))}
              {saved && (
                <p className="animate-fade">
                  <LogLine line={terminal.saved} done="text-code-string" />
                </p>
              )}
            </div>
          </div>

          {toast && (
            <p
              role="status"
              className="absolute right-4 bottom-36 flex max-w-xs animate-pop items-start gap-2 rounded-lg border border-app-line bg-app-raised p-3 text-ui shadow-2xl md:bottom-44"
            >
              <RiCheckLine className="mt-0.5 size-4 shrink-0 text-code-string" />
              {shared}
            </p>
          )}
        </div>

        <div className="hidden w-2/5 shrink-0 flex-col border-l border-app-line bg-app-panel lg:flex">
          <p className="flex h-10 shrink-0 items-center gap-2 border-b border-app-line px-4 text-ui text-paper/60">
            <span className="size-2 rounded-full bg-score-good" />
            {preview}
          </p>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <KilnSite key={saved ? "saved" : "draft"} className={cn(saved && "animate-fade")} />
          </div>
        </div>
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between gap-4 bg-brand px-3 text-ui-sm text-paper">
        <p className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <RiGitBranchLine className="size-3.5" />
            {branch}
          </span>
          <span className="flex items-center gap-1 max-md:hidden">
            <RiUserLine className="size-3.5" />
            Live Share: {liveShare}
          </span>
        </p>
        <p className="flex items-center gap-4">
          <span>
            Ln {lineAt}, Col {colAt}
          </span>
          <span className="max-md:hidden">Spaces: 2</span>
          <span className="max-md:hidden">JavaScript JSX</span>
        </p>
      </div>
    </div>
  );
}
