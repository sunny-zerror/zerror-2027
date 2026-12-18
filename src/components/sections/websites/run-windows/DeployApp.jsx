"use client";

import {
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiExternalLinkLine,
  RiGitBranchLine,
  RiLoader4Line,
  RiShieldCheckLine,
} from "@remixicon/react";
import { useEffect, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { Fit } from "./parts";
import { ShopHome } from "./Shop";

const { summary, app, branch, commit, message, domain, deployment, nav, steps, domains } = runWindows.deploy;

/** How long each step takes to finish here (ms) */
const STEP_TIME = 1100;

/** A card in the console */
function Card({ title, className, children }) {
  return (
    <div className={cn("rounded-lg border border-app-line bg-app-panel p-4 md:p-5", className)}>
      {title && <p className="mb-3 font-semibold">{title}</p>}
      {children}
    </div>
  );
}

/**
 * Thu, weeks 5–6 — launched, in AWS Amplify: the app's deployment going through its steps one by
 * one as its log fills in, then live on its domain, with the console's picture of the site and its
 * domains' certificates — fitted whole into the window.
 */
export default function DeployApp() {
  const [done, setDone] = useState(0);
  const live = done === steps.length;

  useEffect(() => {
    if (live) return;
    const timer = setTimeout(() => setDone((count) => count + 1), STEP_TIME);
    return () => clearTimeout(timer);
  }, [done, live]);

  // The log so far: every finished step's lines, and the first of the one running
  const log = steps.flatMap((step, index) => (index < done ? step.log : index === done ? step.log.slice(0, 1) : []));

  return (
    <div className="flex h-full flex-col bg-app text-paper">
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col">
        <p className="flex h-11 shrink-0 items-center gap-2 border-b border-app-line bg-app-panel px-4 text-ui-sm">
          <span className="font-semibold">AWS Amplify</span>
          <span className="truncate text-paper/50">/ All apps / {app} /</span>
          {branch}
        </p>
        <div className="flex min-h-0 flex-1">
          <div className="w-56 shrink-0 border-r border-app-line bg-app-panel p-3 text-ui-sm max-lg:hidden">
            <p className="px-2 pt-1 pb-3 font-semibold">{app}</p>
            {nav.map((item, index) => (
              <p key={item} className={cn("rounded-md px-2 py-2", index === 0 ? "bg-app-raised" : "text-paper/60")}>
                {item}
              </p>
            ))}
          </div>

          <Fit className="flex-1">
            <div className="flex w-88 flex-col gap-4 p-5 text-ui-sm md:w-210 md:gap-5 md:p-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-h5">{app}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-paper/50">
                    <RiGitBranchLine className="size-3.5" />
                    Production branch: {branch}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 rounded-md border border-app-line px-3 py-1.5 max-md:hidden">
                  Visit deployed URL
                  <RiExternalLinkLine className="size-3.5" />
                </span>
              </div>

              <Card className="grid gap-5 md:grid-cols-5">
                <div className="aspect-video overflow-hidden rounded-md border border-app-line md:col-span-2">
                  <ShopHome sizes="(min-width: 48rem) 20rem, 18rem" />
                </div>
                <div className="flex flex-col gap-4 md:col-span-3">
                  <p className="flex items-center gap-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 transition-colors duration-300",
                        live ? "bg-score-good/15 text-score-good" : "bg-app-raised text-paper/70",
                      )}
                    >
                      {live ? "Deployed" : "Deploying"}
                    </span>
                    <span className="text-paper/50">{deployment}</span>
                  </p>
                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-paper/50">Domain</dt>
                      <dd className={cn("mt-1 truncate", live && "text-glint underline")}>https://{domain}</dd>
                    </div>
                    <div>
                      <dt className="text-paper/50">Branch</dt>
                      <dd className="mt-1">{branch}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-paper/50">Last commit</dt>
                      <dd className="mt-1">
                        <span className="font-mono">{commit}</span> · {message}
                      </dd>
                    </div>
                  </dl>
                  <ol className="flex flex-wrap gap-x-6 gap-y-2 border-t border-app-line pt-4">
                    {steps.map((step, index) => (
                      <li key={step.name} className="flex items-center gap-2">
                        {index < done ? (
                          <RiCheckboxCircleFill className="size-4 text-score-good" />
                        ) : index === done ? (
                          <RiLoader4Line className="size-4 animate-spin motion-reduce:animate-none" />
                        ) : (
                          <RiCheckboxBlankCircleLine className="size-4 text-paper/30" />
                        )}
                        {step.name}
                        {index < done && <span className="text-paper/50">{step.time}</span>}
                      </li>
                    ))}
                  </ol>
                </div>
              </Card>

              <div className="grid gap-4 md:grid-cols-5 md:gap-5">
                <Card title="Build log" className="md:col-span-3">
                  <div className="flex h-28 flex-col justify-end gap-1 overflow-hidden rounded-md bg-app p-3 font-mono md:h-36">
                    {log.map((line) => (
                      <p key={line} className={line.startsWith("✓") ? "text-score-good" : "text-paper/70"}>
                        {line}
                      </p>
                    ))}
                  </div>
                </Card>
                <Card title="Custom domains" className="md:col-span-2">
                  <ul className="flex flex-col">
                    {domains.map((item) => (
                      <li
                        key={item.host}
                        className="flex flex-col gap-1 border-t border-app-line py-3 first:border-t-0 first:pt-0"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate">{item.host}</span>
                          <span className={item.status === "Available" ? "text-score-good" : "text-paper/60"}>
                            {item.status}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5 text-paper/50">
                          <RiShieldCheckLine className="size-3.5" />
                          {item.ssl}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </Fit>
        </div>
      </div>
    </div>
  );
}
