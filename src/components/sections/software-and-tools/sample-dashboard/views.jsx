"use client";

import {
  RiAddLine,
  RiArrowRightLine,
  RiChat3Line,
  RiCheckLine,
  RiFileList3Line,
  RiGroupLine,
  RiPauseLine,
  RiPlayLine,
  RiShieldCheckLine,
  RiStickyNoteLine,
  RiTeamLine,
  RiTranslate2,
  RiVideoOnLine,
} from "@remixicon/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import {
  Avatar,
  Avatars,
  Check,
  Listening,
  Mark,
  Pill,
  Quote,
  Segmented,
  Switch,
  clock,
  pillClass,
  recordStatus,
  rise,
} from "./parts";

/*
 * The screens of the sample dashboard (SampleDashboard.jsx). Each one is mounted fresh when it
 * opens, so its pieces rise in (animate-rise, queued with rise()); what they show and change
 * comes in as props.
 */

const WAY_ICONS = { room: RiTeamLine, call: RiVideoOnLine, notes: RiStickyNoteLine, translate: RiTranslate2 };
const PROMISE_ICONS = { audio: RiShieldCheckLine, people: RiGroupLine };

/** A screen's column: the window's whole width, with room round it from md up — more in a wide window */
const COLUMN = "mx-auto w-full px-4 pb-5 md:px-8 md:pt-6 md:pb-8 lg:px-10 lg:pt-8 lg:pb-10";

/** The blue, filled button */
const PRIMARY = "rounded-full bg-brand font-medium text-paper transition-colors hover:bg-brand/85";

/** Small uppercase label over a group */
const LABEL = "font-mono text-ui-sm tracking-wider text-muted uppercase";

/** A meeting in a list — a button to its record when `onClick` is given */
function MeetingRow({ meeting, status, onClick }) {
  const Row = onClick ? "button" : "div";
  return (
    <Row
      {...(onClick && { type: "button", onClick })}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-2.5 text-left lg:gap-6 lg:px-5 lg:py-3.5",
        onClick && "transition-colors hover:bg-surface/70",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui font-medium">{meeting.title}</span>
        <span className="block truncate text-ui-sm text-muted">{meeting.where}</span>
      </span>
      <span className="w-24 shrink-0 font-mono text-ui-sm text-muted max-md:hidden lg:w-32">
        {meeting.date} {meeting.time}
      </span>
      <Avatars names={meeting.people} className="w-20 shrink-0 max-md:hidden lg:w-28" />
      <span className="flex shrink-0 flex-col items-end gap-1 md:w-20 lg:w-24">
        <span className="font-mono text-ui-sm text-muted md:hidden">
          {meeting.date} {meeting.time}
        </span>
        <Pill tone={status.tone}>{status.label}</Pill>
      </span>
    </Row>
  );
}

/** Home: the next meeting, ways to take notes, and the latest records (or what's coming up) */
export function HomeView({ app, meetings, pendingOf, onOpenRecord, onStart, onRecords }) {
  const [list, setList] = useState("recent");
  const { next } = app;

  return (
    <div className={cn(COLUMN, "flex flex-col gap-4 lg:gap-6")}>
      {/* Phones greet in the header instead */}
      <div className="animate-rise text-center max-md:hidden">
        <h3 className="h5">
          {app.greeting}, {app.user.name.split(" ")[0]}
        </h3>
        <p className="mt-1 font-mono text-ui-sm text-muted">{app.today}</p>
      </div>

      <div
        style={rise(1)}
        className="flex animate-rise items-end gap-3 rounded-xl bg-linear-to-br from-brand/20 via-brand/10 to-brand/5 p-4 md:p-5 lg:gap-6 lg:p-7"
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="font-mono text-ui-sm tracking-wider text-brand uppercase">Next meeting</span>
            <Pill tone="paper">{next.in}</Pill>
          </p>
          <p className="mt-2 truncate text-ui font-semibold md:text-body lg:mt-3">{next.title}</p>
          <div className="mt-1.5 flex items-center gap-3 lg:mt-2">
            <span className="h6">{next.time}</span>
            <Avatars names={next.people} className="max-md:hidden" />
            <span className="truncate text-ui-sm text-muted md:hidden">{next.where}</span>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-ui-sm text-muted max-md:hidden lg:mt-3">
            <RiChat3Line aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{next.thread}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onStart({ kind: "room", title: next.title, where: next.where })}
          className={cn(PRIMARY, "shrink-0 px-4 py-2 text-ui")}
        >
          <span className="md:hidden">Open</span>
          <span className="max-md:hidden">Open the room</span>
        </button>
      </div>

      <div style={rise(2)} className="animate-rise">
        <p className={cn(LABEL, "mb-2 md:hidden")}>Take notes</p>
        {/* Phones: a row to swipe through */}
        <div className="-mx-4 no-scrollbar flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-px md:mx-0 md:grid md:grid-cols-4 md:px-0 lg:gap-4">
          {app.ways.map((way) => {
            const Icon = WAY_ICONS[way.icon];
            return (
              <button
                key={way.title}
                type="button"
                onClick={() => onStart({ kind: way.kind })}
                className="group flex w-36 shrink-0 snap-start flex-col gap-3 rounded-lg bg-paper p-3 text-left ring-1 ring-line transition-shadow hover:ring-brand/40 md:w-auto lg:gap-5 lg:p-4"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="center size-7 shrink-0 rounded-md bg-ink text-paper">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  {way.tag ? (
                    <Pill tone="accent">{way.tag}</Pill>
                  ) : (
                    <span className="center size-6 rounded-full text-muted ring-1 ring-line transition-colors group-hover:text-ink">
                      <RiArrowRightLine
                        aria-hidden="true"
                        className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                      />
                    </span>
                  )}
                </span>
                <span>
                  <span className="block text-ui font-medium">{way.title}</span>
                  <span className="block text-ui-sm text-muted">{way.text}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={rise(3)} className="animate-rise">
        <div className="flex items-center justify-between gap-3">
          <Segmented
            label="Meetings"
            value={list}
            onChange={setList}
            options={[
              { value: "recent", label: "Recent" },
              { value: "upcoming", label: "Upcoming" },
            ]}
          />
          <button type="button" onClick={onRecords} className="text-ui-sm text-brand hover:underline">
            Open Records
          </button>
        </div>
        <div className="mt-2.5 overflow-hidden rounded-lg bg-paper ring-1 ring-line lg:mt-3">
          <p
            aria-hidden="true"
            className="flex h-8 items-center gap-3 border-b border-line px-4 text-ui-sm text-muted max-md:hidden lg:h-10 lg:gap-6 lg:px-5"
          >
            <span className="flex-1">Meeting</span>
            <span className="w-24 lg:w-32">When</span>
            <span className="w-20 lg:w-28">People</span>
            <span className="w-20 text-right lg:w-24">Status</span>
          </p>
          <ul key={list} className="divide-y divide-line">
            {list === "recent"
              ? meetings.slice(0, 2).map((meeting, index) => (
                  <li key={meeting.id} style={rise(index)} className="animate-rise">
                    <MeetingRow
                      meeting={meeting}
                      status={recordStatus(meeting, pendingOf(meeting))}
                      onClick={() => onOpenRecord(meeting.id)}
                    />
                  </li>
                ))
              : app.upcoming.map((meeting, index) => (
                  <li key={meeting.title} style={rise(index)} className="animate-rise">
                    <MeetingRow
                      meeting={meeting}
                      status={{ label: meeting.status, tone: index ? "neutral" : "accent" }}
                    />
                  </li>
                ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Records: every meeting's notes, filtered by the search above and by whether they've gone out */
export function RecordsView({ meetings, pendingOf, query, onOpenRecord, onStart }) {
  const [filter, setFilter] = useState("all");
  const term = query.trim().toLowerCase();
  const found = meetings.filter((meeting) => meeting.title.toLowerCase().includes(term));
  const open = found.filter((meeting) => !meeting.sent);
  const sent = found.filter((meeting) => meeting.sent);
  const shown = { all: found, open, sent }[filter];

  return (
    <div className={COLUMN}>
      <div className="flex animate-rise items-center justify-between gap-3 max-md:hidden">
        <h3 className="h6">Records</h3>
        <button
          type="button"
          onClick={() => onStart()}
          className={cn(PRIMARY, "flex items-center gap-1.5 px-3.5 py-1.5 text-ui")}
        >
          <RiAddLine aria-hidden="true" className="size-4" />
          Take notes
        </button>
      </div>

      <div style={rise(1)} className="mt-4 animate-rise lg:mt-6">
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          className="max-md:w-full"
          options={[
            { value: "all", label: "All", count: found.length },
            { value: "open", label: "Open", count: open.length },
            { value: "sent", label: "Sent", count: sent.length },
          ]}
        />
      </div>

      {shown.length > 0 ? (
        <ul
          key={filter}
          className="mt-3 divide-y divide-line overflow-hidden rounded-lg bg-paper ring-1 ring-line lg:mt-4"
        >
          {shown.map((meeting, index) => (
            <li key={meeting.id} style={rise(index + 2)} className="animate-rise">
              <MeetingRow
                meeting={meeting}
                status={recordStatus(meeting, pendingOf(meeting))}
                onClick={() => onOpenRecord(meeting.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 animate-rise text-center text-ui text-muted">
          {term ? `No records match “${query.trim()}”.` : "Nothing here yet."}
        </p>
      )}
    </div>
  );
}

/** The task beside the list from md up: who, when, where it came from, and the words that made it */
function TaskDetail({ task, done, owner, from, onToggle, onOpenRecord, className }) {
  return (
    <div
      className={cn("w-64 shrink-0 animate-rise rounded-lg bg-paper p-4 ring-1 ring-line lg:w-72 lg:p-5", className)}
    >
      <p className={LABEL}>Task</p>
      <p className="mt-2 text-ui font-semibold">{task.text}</p>
      <dl className="mt-3 space-y-2 border-t border-line pt-3 text-ui-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Owner</dt>
          <dd className="flex items-center gap-1.5">
            <Avatar name={owner} size="sm" />
            You
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Due</dt>
          <dd className="font-mono">{task.due ?? "No date"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">From</dt>
          <dd className="min-w-0">
            <button
              type="button"
              onClick={onOpenRecord}
              className="block max-w-full truncate text-brand hover:underline"
            >
              {from}
            </button>
          </dd>
        </div>
      </dl>
      <Quote quote={task.quote} className="mt-3" />
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "mt-3 w-full py-2 text-ui",
          done ? "rounded-full bg-ink/5 font-medium transition-colors hover:bg-ink/10" : PRIMARY,
        )}
      >
        {done ? "Reopen" : "Mark done"}
      </button>
    </div>
  );
}

/** Tasks the notes picked up, by when they're due: tick them off, or open one to see where it came from */
export function TasksView({ app, done, onToggle, onOpenRecord }) {
  const [chosenId, setChosenId] = useState(app.tasks[0].id);
  const chosen = app.tasks.find((task) => task.id === chosenId);
  const groups = [...new Set(app.tasks.map((task) => task.group))];
  const titleOf = (id) => app.meetings.find((meeting) => meeting.id === id).title;

  return (
    <div className={cn(COLUMN, "flex items-start gap-5 lg:gap-8")}>
      <div className="min-w-0 flex-1">
        <div className="flex animate-rise items-baseline justify-between gap-3 max-md:hidden">
          <h3 className="h6">Tasks</h3>
          <p className="font-mono text-ui-sm text-muted">
            {app.tasks.length - done.size} open · {done.size} done
          </p>
        </div>

        {groups.map((group, groupIndex) => {
          const tasks = app.tasks.filter((task) => task.group === group);
          return (
            <div key={group} style={rise(groupIndex + 1)} className="animate-rise">
              <p className={cn(LABEL, "mt-4 mb-1.5 lg:mt-6 lg:mb-2")}>
                {group} {tasks.length}
              </p>
              <ul className="divide-y divide-line overflow-hidden rounded-lg bg-paper ring-1 ring-line">
                {tasks.map((task) => {
                  const checked = done.has(task.id);
                  const current = task.id === chosenId;
                  return (
                    <li key={task.id}>
                      <div
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 transition-colors lg:gap-4 lg:px-4 lg:py-3",
                          current && "md:bg-brand/5",
                        )}
                      >
                        <Check checked={checked} onChange={() => onToggle(task.id)} label={task.text} />
                        <button
                          type="button"
                          aria-current={current || undefined}
                          onClick={() => setChosenId(task.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className={cn(
                              "block truncate text-ui transition-colors",
                              checked && "text-muted line-through",
                            )}
                          >
                            {task.text}
                          </span>
                          <span className="block truncate text-ui-sm text-muted">{titleOf(task.meeting)}</span>
                        </button>
                        <span
                          className={cn(
                            "shrink-0 font-mono text-ui-sm",
                            task.group === "Overdue" && !checked ? "text-error" : "text-muted",
                          )}
                        >
                          {task.due ?? "—"}
                        </span>
                      </div>
                      {/* Phones: the chosen task opens in place */}
                      {current && (
                        <div className="animate-rise px-3 pb-3 md:hidden">
                          <Quote quote={task.quote} />
                          <button
                            type="button"
                            onClick={() => onOpenRecord(task.meeting)}
                            className="mt-2 text-ui-sm text-brand"
                          >
                            Open {titleOf(task.meeting)}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <TaskDetail
        key={chosen.id}
        task={chosen}
        done={done.has(chosen.id)}
        owner={app.user.name}
        from={titleOf(chosen.meeting)}
        onToggle={() => onToggle(chosen.id)}
        onOpenRecord={() => onOpenRecord(chosen.meeting)}
        className="max-md:hidden"
      />
    </div>
  );
}

/** Beats of "thinking" before an answer starts, then one word per beat */
const THINKING = 16;
const BEAT = 45;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** An answer that thinks for a moment, types itself out, then shows the records it came from */
function Answer({ item, titleOf, onOpenRecord }) {
  const words = item.answer.split(" ");
  const end = THINKING + words.length;
  const [beat, setBeat] = useState(() => (reducedMotion() ? end : 0));

  useEffect(() => {
    if (beat >= end) return;
    const id = setTimeout(() => setBeat((current) => current + 1), BEAT);
    return () => clearTimeout(id);
  }, [beat, end]);

  const shown = Math.max(0, beat - THINKING);
  const finished = beat >= end;

  return (
    <div className="flex animate-rise gap-3">
      <span className="center size-7 shrink-0 rounded-full bg-brand text-paper">
        <Mark className="size-4" />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        {/* Screen readers hear the whole answer once it's in, not word by word */}
        <p className="sr-only" aria-live="polite">
          {finished ? item.answer : ""}
        </p>
        {shown > 0 ? (
          <p aria-hidden="true" className="text-ui">
            {words.slice(0, shown).join(" ")}
          </p>
        ) : (
          <span aria-hidden="true" className="flex h-5 items-center gap-1">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1.5 animate-pulse rounded-full bg-ink/40"
                style={{ animationDelay: `${dot * 150}ms` }}
              />
            ))}
          </span>
        )}
        {finished && (
          <div className="mt-3 flex animate-rise flex-wrap gap-2">
            {item.sources.map((source) => (
              <button
                key={source.meeting}
                type="button"
                onClick={() => onOpenRecord(source.meeting)}
                className="flex items-center gap-1.5 rounded-md bg-paper px-2 py-1 text-ui-sm ring-1 ring-line transition-shadow hover:ring-brand/40"
              >
                <RiFileList3Line aria-hidden="true" className="size-3.5 text-brand" />
                {titleOf(source.meeting)}
                <span className="font-mono text-muted">{source.at}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Ask Minutes: pick a question, get an answer drawn from the records, with where it was said */
export function AskView({ app, onOpenRecord }) {
  const [asked, setAsked] = useState(null);
  const item = app.questions[asked];
  const titleOf = (id) => app.meetings.find((meeting) => meeting.id === id).title;

  return (
    <div className={cn(COLUMN, "flex min-h-full max-w-2xl flex-col")}>
      {item ? (
        <div key={asked} className="flex flex-col gap-4 md:pt-4">
          <p className="ml-12 animate-rise self-end rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-ui text-paper">
            {item.question}
          </p>
          <Answer item={item} titleOf={titleOf} onOpenRecord={onOpenRecord} />
        </div>
      ) : (
        <div className="my-auto animate-rise py-6 text-center">
          <span className="mx-auto center size-11 rounded-full bg-brand text-paper">
            <Mark className="size-5" />
          </span>
          <h3 className="h6 mt-4">Ask {app.product} about any meeting</h3>
          <p className="mx-auto mt-1.5 max-w-xs text-ui text-muted">
            Answers come from your records, with the moment each thing was said.
          </p>
        </div>
      )}

      <div style={rise(1)} className="mt-auto animate-rise pt-5">
        <p className="text-ui-sm text-muted">Try asking</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {app.questions.map((question, index) => (
            <button
              key={question.question}
              type="button"
              aria-pressed={asked === index}
              onClick={() => setAsked(index)}
              className="rounded-full bg-paper px-3 py-1.5 text-ui ring-1 ring-line transition-colors hover:ring-brand/40 aria-pressed:bg-brand/10 aria-pressed:text-brand aria-pressed:ring-brand/30"
            >
              {question.question}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A note's text and its flag (`children`): side by side where there's room, the flag under it where not */
function Flagged({ text, children }) {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-start gap-x-3 gap-y-1">
      <span className="min-w-0 flex-1 basis-48">{text}</span>
      {children}
    </span>
  );
}

/** A heading for a part of a record, with its count */
function Block({ title, count, children }) {
  return (
    <div className="mt-4 lg:mt-6">
      <p className="mb-2 flex items-baseline gap-2 text-ui font-semibold lg:mb-3">
        {title}
        <span className="font-mono text-ui-sm font-normal text-muted">{count}</span>
      </p>
      {children}
    </div>
  );
}

function SendButton({ meeting, onSend, wide, className }) {
  return (
    <button
      type="button"
      onClick={onSend}
      disabled={meeting.sent}
      className={cn(
        "rounded-full text-ui font-medium transition-colors",
        wide ? "w-full py-2" : "px-4 py-1.5",
        meeting.sent ? "bg-ink/5 text-muted" : "bg-brand text-paper hover:bg-brand/85",
        className,
      )}
    >
      {meeting.sent ? "Sent" : "Send to the room"}
    </button>
  );
}

/**
 * A meeting's record: the summary (points flagged for a human to check until they're verified),
 * decisions and actions, the transcript beside it — and, once it's checked, sending it to the room.
 */
export function RecordView({ meeting, pending, isVerified, onVerify, onSend }) {
  return (
    <div className={cn(COLUMN, "flex items-start gap-4 max-md:flex-col lg:gap-6")}>
      <article className="w-full min-w-0 flex-1 animate-rise rounded-xl bg-paper p-4 ring-1 ring-line md:p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-1.5">
          {meeting.sent ? (
            <Pill tone="accent">
              <RiCheckLine aria-hidden="true" className="size-3" />
              Sent to the room
            </Pill>
          ) : (
            <Pill>Draft</Pill>
          )}
          {pending > 0 && <Pill tone="caution">{pending} to verify</Pill>}
          <SendButton meeting={meeting} onSend={onSend} className="ml-auto max-md:hidden" />
        </div>

        <h3 className="h5 mt-3">{meeting.title}</h3>
        <p className="mt-1.5 font-mono text-ui-sm text-muted">
          {meeting.when} · {meeting.where}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line pb-4">
          <Avatars names={meeting.people} max={4} />
          <span className="text-ui-sm text-muted">
            {meeting.people.length} checked in · {meeting.audio ?? "Audio deleted"} · {meeting.languages}
          </span>
        </div>

        <Block title="Summary" count={`${meeting.summary.length} points`}>
          <ul className="space-y-2">
            {meeting.summary.map((point, index) => (
              <li key={point.text} style={rise(index + 1)} className="flex animate-rise items-start gap-3 text-ui">
                <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-ink/40" />
                <Flagged text={point.text}>
                  {point.verify &&
                    (isVerified(index) ? (
                      <Pill tone="accent" className="animate-pop">
                        <RiCheckLine aria-hidden="true" className="size-3" />
                        Verified
                      </Pill>
                    ) : (
                      <button
                        type="button"
                        title="Mark as checked"
                        onClick={() => onVerify(index)}
                        className={pillClass("caution", "transition-colors hover:bg-caution/20")}
                      >
                        {point.verify}
                      </button>
                    ))}
                </Flagged>
                <span className="mt-0.5 shrink-0 font-mono text-ui-sm text-muted">{point.at}</span>
              </li>
            ))}
          </ul>
        </Block>

        {meeting.decisions && (
          <Block title="Decisions" count={meeting.decisions.length}>
            <ul className="space-y-1.5">
              {meeting.decisions.map((decision) => (
                <li key={decision} className="flex items-start gap-3 text-ui">
                  <span aria-hidden="true" className="mt-1 center size-3 shrink-0 rounded-full bg-brand text-paper">
                    <RiCheckLine className="size-2.5" />
                  </span>
                  {decision}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {meeting.actions && (
          <Block title="Actions" count={`${meeting.actions.length} open`}>
            <ul className="divide-y divide-line rounded-lg ring-1 ring-line">
              {meeting.actions.map((action) => (
                <li key={action.text} className="flex items-center gap-3 px-3 py-2 text-ui">
                  <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-ink/25" />
                  <span className="min-w-0 flex-1 truncate">{action.text}</span>
                  <span className="sr-only">{action.owner}</span>
                  <Avatar name={action.owner} size="sm" />
                  <span className="shrink-0 font-mono text-ui-sm text-muted">{action.due}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <SendButton meeting={meeting} onSend={onSend} wide className="mt-5 md:hidden" />
      </article>

      {meeting.transcript && (
        <aside
          style={rise(2)}
          className="w-full animate-rise rounded-xl bg-paper p-4 ring-1 ring-line md:w-64 md:shrink-0 lg:w-72 lg:p-5"
        >
          <p className="flex items-center justify-between gap-2">
            <span className="text-ui font-semibold">Transcript</span>
            <Pill>Original + translation</Pill>
          </p>
          <ol className="mt-3 space-y-3">
            {meeting.transcript.map((line) => (
              <li key={line.at + line.name}>
                <p className="flex items-center gap-1.5 text-ui-sm">
                  <Avatar name={line.name} size="sm" />
                  <span className="font-medium">{line.name}</span>
                  <span className="font-mono text-muted">{line.at}</span>
                </p>
                {line.translation ? (
                  <div className="mt-1.5 rounded-md bg-surface p-2.5">
                    <p lang={line.lang} dir="rtl" className="text-ui">
                      {line.text}
                    </p>
                    <p className="mt-1 text-ui-sm text-muted">{line.translation}</p>
                  </div>
                ) : (
                  <p className="mt-1 text-ui">{line.text}</p>
                )}
              </li>
            ))}
          </ol>
        </aside>
      )}
    </div>
  );
}

/**
 * A session taking notes, over the whole window: the clock runs, notes land as the meeting goes
 * on and people check in; pause it, keep the audio or not, then stop to write up the record.
 */
export function LiveView({ app, session, onStop }) {
  const rootRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [keepAudio, setKeepAudio] = useState(false);

  useEffect(() => {
    rootRef.current.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setElapsed((seconds) => seconds + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const notes = app.live.notes.filter((note) => note.after <= elapsed);
  const people = app.live.people.filter((person) => person.after <= elapsed);
  const listening = !paused;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="region"
      aria-label={`Taking notes: ${session.title}`}
      className="absolute inset-x-0 top-8 bottom-0 z-20 flex animate-fade flex-col bg-surface outline-none md:top-0"
    >
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-paper px-4 md:px-5">
        <span className="flex shrink-0 items-center gap-2 rounded-full bg-ink/5 px-2.5 py-1 text-ui-sm">
          <span className="relative flex size-2">
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-error/60" />}
            <span className={cn("relative size-2 rounded-full", listening ? "bg-error" : "bg-muted")} />
          </span>
          {listening ? "Taking notes" : "Paused"}
        </span>
        <p className="min-w-0 truncate text-ui font-medium">{session.title}</p>
        <p className="ml-auto shrink-0 font-mono text-ui-sm text-muted max-md:hidden">
          {app.live.when} · {session.where}
        </p>
      </div>

      <div className="flex min-h-0 flex-1 gap-4 p-3 md:p-5">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-paper p-5 ring-1 ring-line md:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="h3 tabular-nums">{clock(elapsed)}</p>
            <Listening active={listening} className="md:hidden" />
          </div>
          <p className="mt-1 text-ui text-muted">
            {"Notes form here as the meeting goes on. They're ready to review when you stop."}
          </p>
          <ul aria-live="polite" className="mt-5 space-y-3">
            {notes.map((note) => (
              <li key={note.after} className="flex animate-rise items-start gap-3 text-ui">
                <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-ink/40" />
                <Flagged text={note.text}>{note.verify && <Pill tone="caution">{note.verify}</Pill>}</Flagged>
                <span className="mt-0.5 shrink-0 font-mono text-ui-sm text-muted">{clock(note.after)}</span>
              </li>
            ))}
            {/* The next note, still forming */}
            {listening && (
              <li aria-hidden="true" className="flex items-start gap-3">
                <span className="mt-2 size-1 shrink-0 rounded-full bg-ink/20" />
                <span className="flex-1 space-y-2 pt-1">
                  <span className="block h-2 w-3/4 animate-pulse rounded-full bg-ink/10" />
                  <span className="block h-2 w-1/2 animate-pulse rounded-full bg-ink/10" />
                </span>
              </li>
            )}
          </ul>
        </div>

        <aside className="flex w-60 shrink-0 flex-col rounded-xl bg-paper p-4 ring-1 ring-line max-md:hidden">
          <div className="flex flex-col items-center gap-2 py-3">
            <Listening active={listening} />
            <p className="text-ui-sm text-muted">{listening ? `${app.product} is listening` : "Paused"}</p>
          </div>
          <p className={cn(LABEL, "mt-3 flex justify-between border-t border-line pt-4")}>
            <span>In the room</span>
            <span>{people.length + 1}</span>
          </p>
          <ul className="mt-3 space-y-2.5">
            <li className="flex items-center gap-2 text-ui">
              <Avatar name={app.user.name} size="sm" />
              {app.user.name}
              <span className="ml-auto text-ui-sm text-muted">Host</span>
            </li>
            {people.map((person) => (
              <li key={person.name} className="flex animate-rise items-center gap-2 text-ui">
                <Avatar name={person.name} size="sm" />
                {person.name}
                <span className="ml-auto font-mono text-ui-sm text-muted">{clock(person.after)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-auto text-ui-sm text-muted">
            People check in with a code on screen, so they’re named in the record.
          </p>
        </aside>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-line bg-paper px-5 pt-3 pb-4 md:py-3">
        <Switch checked={keepAudio} onChange={setKeepAudio} label="Keep audio" />
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="ml-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ui ring-1 ring-line transition-colors hover:bg-surface"
        >
          {paused ? (
            <RiPlayLine aria-hidden="true" className="size-4" />
          ) : (
            <RiPauseLine aria-hidden="true" className="size-4" />
          )}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          disabled={!notes.length}
          onClick={() => onStop({ notes, people: people.map((person) => person.name), keepAudio })}
          className={cn(PRIMARY, "px-4 py-1.5 text-ui disabled:opacity-40")}
        >
          <span className="md:hidden">Write up</span>
          <span className="max-md:hidden">Stop and write up</span>
        </button>
      </div>
    </div>
  );
}

/** Before anything is captured: what to tell the room (or what the call is told), and what's promised */
export function ConsentDialog({ app, kind, onStart, onCancel }) {
  const id = useId();
  const startRef = useRef(null);
  const copy = app.consent[kind];
  const Icon = kind === "call" ? RiVideoOnLine : RiTeamLine;

  // The way forward takes focus while it's open; whatever opened it gets focus back after
  useEffect(() => {
    const opener = document.activeElement;
    startRef.current.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="absolute inset-0 z-30 flex animate-fade items-end justify-center bg-ink/30 backdrop-blur-xs md:items-center"
      onClick={(event) => event.target === event.currentTarget && onCancel()}
      onKeyDown={(event) => event.key === "Escape" && onCancel()}
    >
      <div
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        className="w-full animate-pop rounded-t-3xl bg-paper p-5 text-center shadow-xl md:w-96 md:rounded-2xl md:p-6"
      >
        <span className="mx-auto center size-10 rounded-full bg-brand/10 text-brand">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <p id={`${id}-title`} className="h6 mt-3">
          {copy.title}
        </p>
        <p id={`${id}-text`} className="mt-1 text-ui text-muted">
          {copy.text}
        </p>
        <p className="mt-4 rounded-lg bg-surface p-4 text-ui font-medium">“{copy.script}”</p>
        <ul className="mt-4 space-y-3 text-left">
          {app.consent.promises.map((promise) => {
            const PromiseIcon = PROMISE_ICONS[promise.icon];
            return (
              <li key={promise.title} className="flex gap-3">
                <PromiseIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                <span>
                  <span className="block text-ui font-medium">{promise.title}</span>
                  <span className="block text-ui-sm text-muted">{promise.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <button ref={startRef} type="button" onClick={onStart} className={cn(PRIMARY, "mt-5 w-full py-2.5 text-ui")}>
          Start taking notes
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="mt-1.5 w-full py-1.5 text-ui text-muted transition-colors hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
