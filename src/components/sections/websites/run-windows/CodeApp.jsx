import {
  RiArrowDownSLine,
  RiArrowRightSLine,
  RiBugLine,
  RiCloseLine,
  RiFileCopy2Line,
  RiGitBranchLine,
  RiPuzzle2Line,
  RiSearchLine,
} from "@remixicon/react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { FileMark } from "./parts";
import { ShopHome } from "./Shop";

const { summary, project, branch, changes, preview, tree, tabs, crumbs, cursor, lines, terminal } = runWindows.code;

/** A code line's colours, by the kind marked in the data (‹kind|text›) */
const KINDS = {
  k: "text-code-keyword",
  s: "text-code-string",
  t: "text-code-tag",
  a: "text-code-attr",
  f: "text-code-tag",
};

/** The minimap's colours: the same, as fills */
const MAP_KINDS = { k: "bg-code-keyword", s: "bg-code-string", t: "bg-code-tag", a: "bg-code-attr", f: "bg-code-tag" };

/** A line as runs of [kind, text] — kind "" for plain */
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

const CODE = lines.map(parse);

/**
 * Tue, weeks 3–5 — the same team builds it, in VS Code: the project's files (the changed ones
 * marked), the hero's code with its minimap, the dev server in the terminal, and beside it (below it
 * on phones) the hero on a phone as the preview shows it.
 */
export default function CodeApp() {
  return (
    <div className="flex h-full flex-col bg-app text-paper">
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="flex min-h-0 flex-1">
        <div className="flex w-12 shrink-0 flex-col items-center gap-5 border-r border-app-line bg-app-panel pt-4 text-paper/50 max-md:hidden">
          <RiFileCopy2Line className="size-5 text-paper" />
          <RiSearchLine className="size-5" />
          <span className="relative">
            <RiGitBranchLine className="size-5" />
            <span className="absolute -right-2 -bottom-1.5 center size-4 rounded-full bg-brand text-ui-sm text-paper">
              {changes}
            </span>
          </span>
          <RiBugLine className="size-5" />
          <RiPuzzle2Line className="size-5" />
        </div>
        <div className="w-56 shrink-0 border-r border-app-line bg-app-panel py-2 text-ui-sm max-lg:hidden">
          <p className="px-4 py-2 text-paper/50 uppercase">Explorer</p>
          <p className="flex items-center gap-1 px-2 py-1 font-semibold">
            <RiArrowDownSLine className="size-4" />
            {project}
          </p>
          {tree.map((item) => (
            <p
              key={item.name}
              style={{ paddingLeft: `${1.5 + item.depth}rem` }}
              className={cn(
                "flex items-center gap-1.5 py-1 pr-3",
                item.open && "bg-app-raised",
                item.changed && "text-code-attr",
              )}
            >
              {item.folder ? (
                item.closed ? (
                  <RiArrowRightSLine className="size-3.5 shrink-0" />
                ) : (
                  <RiArrowDownSLine className="size-3.5 shrink-0" />
                )
              ) : (
                <FileMark name={item.name} />
              )}
              <span className="flex-1 truncate">{item.name}</span>
              {item.changed && "M"}
            </p>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col md:flex-row">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex h-9 shrink-0 border-b border-app-line bg-app-panel text-ui-sm">
              {tabs.map((name, index) => (
                <span
                  key={name}
                  className={cn(
                    "flex items-center gap-1.5 border-r border-app-line px-3 md:px-4",
                    index === 0 ? "border-t border-t-brand bg-app" : "text-paper/50 max-md:hidden",
                  )}
                >
                  <FileMark name={name} />
                  {name}
                  {index === 0 && <RiCloseLine className="size-3.5 text-paper/50" />}
                </span>
              ))}
            </div>
            <p className="flex h-6 shrink-0 items-center gap-1 px-4 text-ui-sm text-paper/50">
              {crumbs.map((crumb, index) => (
                <span key={crumb} className="flex items-center gap-1">
                  {index > 0 && <RiArrowRightSLine className="size-3" />}
                  {crumb}
                </span>
              ))}
            </p>
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div className="min-w-0 flex-1 font-mono text-ui-sm leading-6">
                {CODE.map((runs, index) => (
                  <div key={index} className={cn("flex", index + 1 === cursor && "bg-app-raised")}>
                    <span
                      className={cn(
                        "w-10 shrink-0 pr-4 text-right select-none",
                        index + 1 === cursor ? "text-paper" : "text-paper/30",
                      )}
                    >
                      {index + 1}
                    </span>
                    <code className="min-w-0 whitespace-pre max-md:whitespace-pre-wrap">
                      {runs.map(([kind, text], at) => (
                        <span key={at} className={KINDS[kind]}>
                          {text}
                        </span>
                      ))}
                      {index + 1 === cursor && (
                        <span className="ml-px inline-block h-4 w-px animate-pulse bg-paper align-middle motion-reduce:animate-none" />
                      )}
                    </code>
                  </div>
                ))}
              </div>
              <div className="flex w-16 shrink-0 flex-col gap-0.5 border-l border-app-line pt-3 pl-2 max-xl:hidden">
                {CODE.map((runs, index) => (
                  <span key={index} className="flex h-0.5 gap-px">
                    {runs.map(([kind, text], at) => (
                      <span
                        key={at}
                        style={{ width: `${text.length * 0.5}px` }}
                        className={cn("h-full rounded-full opacity-60", MAP_KINDS[kind] ?? "bg-paper/40")}
                      />
                    ))}
                  </span>
                ))}
              </div>
            </div>
            <div className="h-36 shrink-0 border-t border-app-line px-4 py-2 font-mono text-ui-sm max-md:hidden">
              <p className="flex gap-5 text-paper/50">
                <span>PROBLEMS</span>
                <span>OUTPUT</span>
                <span className="border-b border-paper text-paper">TERMINAL</span>
              </p>
              <div className="mt-2 flex flex-col gap-1">
                {terminal.map((line) => (
                  <p key={line.text} className={line.good ? "text-score-good" : "text-paper/70"}>
                    {line.text}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-3 border-app-line bg-app-panel p-4 max-md:h-2/5 max-md:border-t md:w-2/5 md:border-l md:p-6 lg:w-1/3">
            <p className="flex items-center gap-2 self-stretch font-mono text-ui-sm text-paper/50">
              <span className="size-2 rounded-full bg-score-good" />
              Preview · {preview}
            </p>
            <div className="relative min-h-0 w-full max-w-60 flex-1 overflow-hidden rounded-3xl border-4 border-app-line bg-paper max-md:max-w-36">
              <p className="relative flex h-7 items-center justify-between bg-paper px-5 text-ui-sm font-semibold text-ink max-md:hidden">
                9:41
                <span className="absolute top-1.5 left-1/2 h-4 w-16 -translate-x-1/2 rounded-full bg-ink" />
                <span className="h-2.5 w-5 rounded-xs border border-ink p-px">
                  <span className="block h-full w-3/4 rounded-xs bg-ink" />
                </span>
              </p>
              <ShopHome phone sizes="(min-width: 48rem) 15rem, 9rem" />
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="flex h-6 shrink-0 items-center justify-between bg-brand px-3 text-ui-sm">
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <RiGitBranchLine className="size-3.5" />
            {branch}*
          </span>
          <span className="max-md:hidden">0 errors · 0 warnings</span>
        </span>
        <span className="max-md:hidden">Ln {cursor}, Col 52 · Spaces: 2 · UTF-8 · JavaScript JSX · Prettier</span>
      </div>
    </div>
  );
}
