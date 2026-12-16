"use client";

import {
  RiCheckLine,
  RiCloudLine,
  RiGitBranchLine,
  RiGitCommitLine,
  RiGlobalLine,
  RiLoader4Line,
  RiLockLine,
  RiRestartLine,
} from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { LogLine } from "./parts";

const { app, branch, commit, region, domain, stages, domains } = runWindows.deploy;

/** Every log line in order, with its stage */
const LOG = stages.flatMap((stage, index) => stage.log.map((line) => ({ stage: index, line })));

/** Where each stage's lines start and end in the log */
const RANGES = stages.reduce((ranges, stage) => {
  const start = ranges.length ? ranges[ranges.length - 1].end : 0;
  return [...ranges, { start, end: start + stage.log.length }];
}, []);

/** A line comes in every LINE_TIME ms; the site goes live LIVE_TIME after the last */
const LINE_TIME = 450;
const LIVE_TIME = 600;

/** The whole deploy's time, as the stages report it */
const SECONDS = stages.reduce((sum, stage) => sum + parseInt(stage.time, 10), 0);
const TOTAL = SECONDS < 60 ? `${SECONDS}s` : `${Math.floor(SECONDS / 60)}m ${SECONDS % 60}s`;

function Card({ title, className, children }) {
  return (
    <section className={cn("rounded-xl border border-app-line bg-app-panel p-4 md:p-5", className)}>
      {title && <p className="mb-3 text-label text-paper/50">{title}</p>}
      {children}
    </section>
  );
}

/**
 * Thu, weeks 5–6 — launched, in the hosting console: the deploy runs stage by stage — provision,
 * build, test, deploy — its log streaming in, then the domain goes live with its certificate.
 * "Redeploy" runs it again.
 */
export default function DeployApp() {
  const [shown, setShown] = useState(0);
  const [live, setLive] = useState(false);
  const logRef = useRef(null);

  useEffect(() => {
    if (live) return;
    const id =
      shown < LOG.length
        ? setTimeout(() => setShown(shown + 1), LINE_TIME)
        : setTimeout(() => setLive(true), LIVE_TIME);
    return () => clearTimeout(id);
  }, [shown, live]);

  // The log keeps its newest line in view — the log alone scrolls
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [shown]);

  const redeploy = () => {
    setLive(false);
    setShown(0);
  };

  const status = (index) => {
    const { start, end } = RANGES[index];
    if (shown >= end) return "done";
    if (shown >= start) return "running";
    return "waiting";
  };

  return (
    <div className="flex h-full flex-col bg-app text-paper">
      <div className="flex h-12 shrink-0 items-center gap-4 border-b border-app-line bg-app-panel px-4">
        <p className="flex items-center gap-2 text-ui font-medium">
          <RiCloudLine aria-hidden="true" className="size-5 text-glint" />
          Amplify
        </p>
        <p className="truncate text-ui text-paper/50 max-md:hidden">
          All apps <span className="mx-1">›</span> {app} <span className="mx-1">›</span> {branch}
        </p>
        <p className="ml-auto flex items-center gap-1.5 rounded-full border border-app-line px-3 py-1 text-ui-sm text-paper/70">
          <RiGlobalLine aria-hidden="true" className="size-3.5" />
          {region}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="min-w-0">
            <p className="h6">{app}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-ui text-paper/55">
              <span>Production</span>
              <span className="flex items-center gap-1">
                <RiGitBranchLine aria-hidden="true" className="size-3.5" /> {branch}
              </span>
              <span className="flex items-center gap-1 font-mono">
                <RiGitCommitLine aria-hidden="true" className="size-3.5" /> {commit}
              </span>
            </p>
          </div>
          <span
            role="status"
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-ui-sm",
              live ? "bg-score-good/15 text-score-good" : "bg-glint/10 text-glint",
            )}
          >
            {live ? <RiCheckLine className="size-3.5" /> : <RiLoader4Line className="size-3.5 animate-spin" />}
            {live ? "Live" : "Deploying"}
          </span>
          <button
            type="button"
            onClick={redeploy}
            disabled={!live}
            className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-brand px-4 text-ui font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <RiRestartLine className="size-4" /> Redeploy
          </button>
        </div>

        <ol className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          {stages.map((stage, index) => {
            const state = status(index);
            return (
              <li
                key={stage.name}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 transition-colors duration-300 md:p-4",
                  state === "running" ? "border-glint/40 bg-glint/5" : "border-app-line bg-app-panel",
                )}
              >
                <span
                  className={cn(
                    "center size-8 shrink-0 rounded-full",
                    state === "done" && "bg-score-good/15 text-score-good",
                    state === "running" && "text-glint",
                    state === "waiting" && "border border-app-line text-paper/30",
                  )}
                >
                  {state === "done" ? (
                    <RiCheckLine className="size-4" />
                  ) : state === "running" ? (
                    <RiLoader4Line className="size-5 animate-spin" />
                  ) : (
                    <span className="text-ui-sm">{index + 1}</span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-ui font-medium">{stage.name}</span>
                  <span className="block text-ui-sm text-paper/50">
                    {state === "done" ? stage.time : state === "running" ? "Running" : "Waiting"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        {live && (
          <div className="mt-4 flex animate-pop flex-wrap items-center gap-3 rounded-xl border border-score-good/30 bg-score-good/10 p-4">
            <span className="center size-9 rounded-full bg-score-good text-ink">
              <RiCheckLine className="size-5" />
            </span>
            <p className="text-body">
              <span className="font-medium">{domain}</span> is live.
              <span className="block text-ui text-paper/60">Deployed in {TOTAL}, no downtime.</span>
            </p>
          </div>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card title="Log" className="lg:col-span-2">
            <div
              ref={logRef}
              className="no-scrollbar h-56 overflow-y-auto rounded-lg bg-void/50 p-4 font-mono text-ui-sm leading-relaxed md:h-72"
            >
              {LOG.slice(0, shown).map(({ stage, line }, index) => (
                <p key={index} className="flex animate-fade gap-3">
                  <span className="w-20 shrink-0 text-paper/35 max-md:hidden">
                    [{stages[stage].name.toLowerCase()}]
                  </span>
                  <LogLine line={line} done="text-score-good" className="text-paper/80" />
                </p>
              ))}
              {!live && <span aria-hidden="true" className="inline-block h-4 w-2 animate-caret bg-paper/70" />}
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card title="Domains">
              <ul className="flex flex-col gap-3">
                {domains.map((item, index) => (
                  <li key={item.host} className="flex items-start gap-2.5 text-ui">
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        live ? (index === 0 ? "bg-score-good" : "bg-glint") : "bg-paper/25",
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block truncate">{item.host}</span>
                      <span className="block text-ui-sm text-paper/50">
                        {live ? item.status : "Waiting for deploy"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Certificate">
              <p className="flex items-center gap-2 text-ui">
                <RiLockLine aria-hidden="true" className={cn("size-4", live ? "text-score-good" : "text-paper/40")} />
                {live ? `Valid for ${domain}` : "Issuing"}
              </p>
              <p className="mt-1 text-ui-sm text-paper/50">Renews on its own.</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
