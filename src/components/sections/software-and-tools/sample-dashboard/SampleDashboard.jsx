"use client";

import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiBatteryFill,
  RiCheckboxCircleFill,
  RiCheckboxCircleLine,
  RiFileList3Fill,
  RiFileList3Line,
  RiHome5Fill,
  RiHome5Line,
  RiNotification3Line,
  RiSearchLine,
  RiSparkling2Fill,
  RiSparkling2Line,
  RiWifiFill,
} from "@remixicon/react";
import { useEffect, useState } from "react";
import { sampleDashboard as app } from "@/data/sampleDashboard";
import { cn } from "@/utils/cn";
import { Avatar, Mark, clock } from "./parts";
import { AskView, ConsentDialog, HomeView, LiveView, RecordView, RecordsView, TasksView } from "./views";

const TABS = [
  { view: "home", label: "Home", icon: RiHome5Line, activeIcon: RiHome5Fill },
  { view: "records", label: "Records", icon: RiFileList3Line, activeIcon: RiFileList3Fill },
  { view: "tasks", label: "Tasks", icon: RiCheckboxCircleLine, activeIcon: RiCheckboxCircleFill },
  { view: "ask", label: `Ask ${app.product}`, short: "Ask", icon: RiSparkling2Line, activeIcon: RiSparkling2Fill },
];

const labelOf = (view) => TABS.find((tab) => tab.view === view).label;

/** How long a toast stays up (ms) */
const TOAST_TIME = 2600;

/** The window's close / minimise / zoom buttons — just for the look */
function WindowButtons() {
  return (
    <div aria-hidden="true" className="flex gap-1.5 px-1.5 pt-1">
      <span className="size-2.5 rounded-full bg-window-close" />
      <span className="size-2.5 rounded-full bg-window-minimise" />
      <span className="size-2.5 rounded-full bg-window-zoom" />
    </div>
  );
}

function SetupCard() {
  const { done, total } = app.setup;
  return (
    <div className="flex items-center gap-3 rounded-lg bg-surface p-3">
      <svg viewBox="0 0 36 36" aria-hidden="true" className="size-7 shrink-0 -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" className="stroke-ink/10" />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${(done / total) * 100} 100`}
          className="stroke-brand"
        />
      </svg>
      <p className="min-w-0 text-ui-sm">
        <span className="block font-medium">Complete your setup</span>
        <span className="block text-muted">
          {done} of {total} steps done
        </span>
      </p>
    </div>
  );
}

/** From md up: the window's sidebar — the brand, Take notes, the sections, setup and the account */
function Sidebar({ tab, counts, onTab, onStart }) {
  const index = TABS.findIndex((item) => item.view === tab);

  return (
    <aside className="flex w-52 shrink-0 flex-col border-r border-line bg-paper p-3 max-md:hidden lg:w-60 lg:p-4">
      <WindowButtons />
      <p className="mt-5 flex items-center gap-2 px-1.5 primary-font text-body-lg">
        <Mark className="size-5 text-brand" />
        {app.product}
      </p>
      <button
        type="button"
        onClick={() => onStart()}
        className="mt-5 flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-ui ring-1 ring-line transition-colors hover:bg-brand/5"
      >
        <RiAddLine aria-hidden="true" className="size-4" />
        Take notes
        <kbd className="ml-auto font-mono text-ui-sm text-muted">⌘N</kbd>
      </button>

      <p className="mt-6 px-2.5 text-ui-sm text-muted">General</p>
      <nav aria-label={app.product} className="relative mt-2">
        {/* The highlight glides to the open section */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-9 rounded-md bg-surface transition-transform duration-500 ease-out-expo"
          style={{ transform: `translateY(${index * 100}%)` }}
        />
        {TABS.map((item) => {
          const active = item.view === tab;
          const Icon = active ? item.activeIcon : item.icon;
          return (
            <button
              key={item.view}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onTab(item.view)}
              className={cn(
                "relative flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-ui transition-colors",
                active ? "font-medium text-ink" : "text-muted hover:text-ink",
              )}
            >
              <Icon aria-hidden="true" className={cn("size-4", active && "text-brand")} />
              {item.label}
              {counts[item.view] != null && (
                <span className="ml-auto font-mono text-ui-sm font-normal text-muted">{counts[item.view]}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <SetupCard />
        <div className="mt-4 flex items-center gap-2.5 border-t border-line px-1 pt-4">
          <Avatar name={app.user.name} size="lg" />
          <p className="min-w-0">
            <span className="block truncate text-ui font-medium">{app.user.name}</span>
            <span className="block truncate text-ui-sm text-muted">{app.user.email}</span>
          </p>
        </div>
      </div>
    </aside>
  );
}

/** From md up: where you are, search (it filters Records), notifications and the account */
function TopBar({ view, record, query, onSearch, onRecords }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-4 border-b border-line bg-paper px-5 max-md:hidden lg:h-14 lg:gap-5 lg:px-8">
      <p className="flex min-w-0 items-center gap-1.5 text-ui">
        {view === "record" ? (
          <>
            <button type="button" onClick={onRecords} className="text-muted transition-colors hover:text-ink">
              Records
            </button>
            <RiArrowRightSLine aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
            <span className="truncate font-medium">{record.title}</span>
          </>
        ) : (
          <span className="font-medium">{labelOf(view)}</span>
        )}
      </p>
      <label className="ml-auto flex h-8 w-66 items-center gap-2 rounded-full bg-surface px-3 text-muted ring-1 ring-transparent transition-shadow focus-within:ring-brand/40 lg:h-9 lg:w-72 lg:px-3.5">
        <RiSearchLine aria-hidden="true" className="size-4 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(event) => onSearch(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && onSearch("")}
          placeholder="Search by title or keyword"
          aria-label="Search records"
          className="min-w-0 flex-1 bg-transparent text-ui text-ink outline-none placeholder:text-muted"
        />
        <kbd className="rounded border border-line bg-paper px-1.5 font-mono text-ui-sm">/</kbd>
      </label>
      <span aria-hidden="true" className="relative text-muted">
        <RiNotification3Line className="size-4.5" />
        <span className="absolute top-0 right-0 size-1.5 rounded-full bg-brand ring-2 ring-paper" />
      </span>
      <Avatar name={app.user.name} />
    </div>
  );
}

/** Phones: the status bar along the top of the screen — just for the look */
function PhoneStatusBar() {
  return (
    <div
      aria-hidden="true"
      className="flex h-8 shrink-0 items-center justify-between px-7 pt-1 text-ui-sm font-semibold md:hidden"
    >
      <span>9:41</span>
      <span className="flex items-center gap-1">
        {/* Signal bars */}
        <svg viewBox="0 0 16 12" className="size-3.5">
          {[0, 1, 2, 3].map((bar) => (
            <rect key={bar} x={bar * 4} y={9 - bar * 3} width="3" height={3 + bar * 3} rx="0.75" fill="currentColor" />
          ))}
        </svg>
        <RiWifiFill className="size-3.5" />
        <RiBatteryFill className="size-4.5" />
      </span>
    </div>
  );
}

/** Phones: the greeting on Home, a way back from a record, otherwise the section's name */
function PhoneHeader({ view, onRecords }) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-3 px-4 md:hidden">
      {view === "home" && (
        <>
          <Avatar name={app.user.name} size="lg" />
          <p className="min-w-0">
            <span className="block text-ui-sm text-muted">{app.greeting}</span>
            <span className="h6 block">{app.user.name.split(" ")[0]}</span>
          </p>
          <button
            type="button"
            aria-label="Search records"
            onClick={onRecords}
            className="ml-auto center size-9 rounded-full bg-paper ring-1 ring-line"
          >
            <RiSearchLine aria-hidden="true" className="size-4" />
          </button>
        </>
      )}
      {view === "record" && (
        <button type="button" onClick={onRecords} className="-ml-1.5 flex items-center text-ui text-brand">
          <RiArrowLeftSLine aria-hidden="true" className="size-5" />
          Records
        </button>
      )}
      {view !== "home" && view !== "record" && <p className="h5">{labelOf(view)}</p>}
    </div>
  );
}

/** Phones: the tab bar, Take notes raised in the middle */
function PhoneTabs({ tab, onTab, onStart }) {
  const item = (entry) => {
    const active = entry.view === tab;
    const Icon = active ? entry.activeIcon : entry.icon;
    return (
      <button
        key={entry.view}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={() => onTab(entry.view)}
        className={cn(
          "flex flex-1 flex-col items-center gap-0.5 pt-2 text-ui-sm transition-colors",
          active ? "text-brand" : "text-muted",
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
        {entry.short ?? entry.label}
      </button>
    );
  };

  return (
    // Above the screen's content (its pieces' rise gives them their own layers), so Take notes stays whole
    <nav
      aria-label={app.product}
      className="relative z-10 flex h-16 shrink-0 items-start border-t border-line bg-paper px-3 md:hidden"
    >
      {TABS.slice(0, 2).map(item)}
      <div className="flex flex-1 justify-center">
        <button
          type="button"
          aria-label="Take notes"
          onClick={() => onStart()}
          className="-mt-5 center size-12 rounded-full bg-brand text-paper shadow-lg ring-4 ring-surface transition-transform active:scale-95"
        >
          <Mark className="size-5" />
        </button>
      </div>
      {TABS.slice(2).map(item)}
    </nav>
  );
}

/**
 * Minutes, a sample meeting notetaker to click around in: Home, Records, Tasks and Ask, a record's
 * page, and a live session (Take notes → the consent dialog → notes landing as it listens → its
 * write-up, added to Records). From md up it's a desktop window, 16:10; on phones a 9:16 phone
 * screen with a tab bar. Everything it shows lives in src/data/sampleDashboard.js; what you change
 * (ticked tasks, verified points, sent records) lasts until the page reloads.
 */
export default function SampleDashboard() {
  const [view, setView] = useState("home");
  const [recordId, setRecordId] = useState(null);
  const [meetings, setMeetings] = useState(app.meetings);
  const [verified, setVerified] = useState(() => new Set());
  const [done, setDone] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [consent, setConsent] = useState(null);
  const [session, setSession] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_TIME);
    return () => clearTimeout(id);
  }, [toast]);

  const tab = view === "record" ? "records" : view;
  const record = meetings.find((meeting) => meeting.id === recordId);
  const pointKey = (meetingId, index) => `${meetingId}:${index}`;
  const pendingOf = (meeting) =>
    meeting.summary.filter((point, index) => point.verify && !verified.has(pointKey(meeting.id, index))).length;
  const notify = (text) => setToast((current) => ({ text, id: (current?.id ?? 0) + 1 }));

  const openRecord = (id) => {
    setRecordId(id);
    setView("record");
  };

  const search = (value) => {
    setQuery(value);
    if (value && view !== "records") setView("records");
  };

  const toggleTask = (id) =>
    setDone((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /*
   * Handlers take the record / dialog / session they act on as an argument rather than reading
   * the state, which may be null: the React Compiler tracks what a closure reads as render-time
   * dependencies, so `consent.kind` in here would be read — and throw — while no dialog is open.
   */
  const verify = (index) => setVerified((current) => new Set(current).add(pointKey(recordId, index)));

  const send = (meeting) => {
    const pending = pendingOf(meeting);
    if (pending > 0) {
      notify(`Verify the ${pending} flagged ${pending === 1 ? "point" : "points"} first`);
      return;
    }
    setMeetings((current) => current.map((item) => (item.id === meeting.id ? { ...item, sent: true } : item)));
    notify(`Sent to ${meeting.people.length} people`);
  };

  // Take notes: the consent dialog first, then the session
  const start = (options) => setConsent({ kind: "room", title: "Untitled meeting", ...options });

  const begin = (pending) => {
    setSession({ title: pending.title, where: pending.where ?? app.consent[pending.kind].where });
    setConsent(null);
  };

  // Stopping writes the session up as a record at the top of Records (replacing an earlier one)
  const finish = (live, { notes, people, keepAudio }) => {
    const written = {
      id: "live",
      title: live.title,
      where: live.where,
      date: app.live.date,
      time: app.live.time,
      when: app.live.when,
      people: [app.user.name, ...people],
      languages: "EN",
      audio: keepAudio ? "Audio kept" : "Audio deleted",
      summary: notes.map((note) => ({ at: clock(note.after), text: note.text, verify: note.verify })),
      actions: app.live.actions,
    };
    setMeetings((current) => [written, ...current.filter((meeting) => meeting.id !== written.id)]);
    setVerified((current) => new Set([...current].filter((key) => !key.startsWith(`${written.id}:`))));
    setSession(null);
    openRecord(written.id);
    notify("Written up. Check the flagged points, then send it.");
  };

  const counts = { records: meetings.length, tasks: app.tasks.length - done.size };

  const screen = {
    home: (
      <HomeView
        app={app}
        meetings={meetings}
        pendingOf={pendingOf}
        onOpenRecord={openRecord}
        onStart={start}
        onRecords={() => setView("records")}
      />
    ),
    records: (
      <RecordsView meetings={meetings} pendingOf={pendingOf} query={query} onOpenRecord={openRecord} onStart={start} />
    ),
    tasks: <TasksView app={app} done={done} onToggle={toggleTask} onOpenRecord={openRecord} />,
    ask: <AskView app={app} onOpenRecord={openRecord} />,
    record: record && (
      <RecordView
        meeting={record}
        pending={pendingOf(record)}
        isVerified={(index) => verified.has(pointKey(recordId, index))}
        onVerify={verify}
        onSend={() => send(record)}
      />
    ),
  }[view];

  return (
    <div className="relative mx-auto aspect-9/16 w-full max-w-demo-phone overflow-hidden rounded-4xl bg-surface text-ink ring-1 ring-paper/15 md:aspect-16/10 md:max-w-demo-wide md:rounded-xl">
      {/* Out of reach while a session or the dialog covers it */}
      <div inert={Boolean(session || consent)} className="flex size-full flex-col md:flex-row">
        <PhoneStatusBar />
        <Sidebar tab={tab} counts={counts} onTab={setView} onStart={start} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <TopBar view={view} record={record} query={query} onSearch={search} onRecords={() => setView("records")} />
          <PhoneHeader view={view} onRecords={() => setView("records")} />
          {/* Remounted per screen, so each one rises in as it opens */}
          <div
            key={view === "record" ? `record-${recordId}` : view}
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto"
          >
            {screen}
          </div>
          <PhoneTabs tab={tab} onTab={setView} onStart={start} />
        </div>
      </div>

      {session && <LiveView app={app} session={session} onStop={(result) => finish(session, result)} />}
      {consent && (
        <ConsentDialog app={app} kind={consent.kind} onStart={() => begin(consent)} onCancel={() => setConsent(null)} />
      )}

      <div
        role="status"
        className="pointer-events-none absolute inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6"
      >
        {toast && (
          <p
            key={toast.id}
            className="animate-rise rounded-full bg-ink px-4 py-2 text-center text-ui text-paper shadow-lg"
          >
            {toast.text}
          </p>
        )}
      </div>
    </div>
  );
}
