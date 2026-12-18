"use client";

import {
  RiChat3Fill,
  RiClosedCaptioningLine,
  RiCloseLine,
  RiEmotionHappyLine,
  RiFileExcel2Line,
  RiFilePdf2Line,
  RiGroupLine,
  RiHand,
  RiInformationLine,
  RiMicOffLine,
  RiMore2Fill,
  RiPhoneFill,
  RiSendPlane2Line,
  RiVideoOffLine,
} from "@remixicon/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";

const { summary, meeting, clock, people, captions, chat } = runWindows.meet;

/** How long each caption is up (ms) */
const LINE_TIME = 3600;

/** How many messages are in the chat when the window opens */
const FIRST_MESSAGES = 3;

const byId = (id) => people.find((person) => person.id === id);

/** The bars that show who's talking */
function Talking() {
  return (
    <span className="flex h-3 items-center gap-0.5">
      {[0, 0.2, 0.4].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: `${delay}s` }}
          className="h-full w-0.75 animate-listen rounded-full bg-paper motion-reduce:animate-none"
        />
      ))}
    </span>
  );
}

/** One person's square: their first letter (the team's in the brand blue, nobo.'s in the pale blue) and name */
function Tile({ person, talking }) {
  return (
    <div
      className={cn(
        "relative center min-h-0 rounded-lg bg-app-raised ring-2 transition-shadow duration-300",
        talking ? "ring-glint" : "ring-transparent",
      )}
    >
      <span
        className={cn(
          "center size-12 rounded-full text-h6 ring-glint/40 transition-shadow duration-300 md:size-20 md:text-h4",
          person.team ? "bg-brand text-paper" : "bg-glint text-ink",
          talking && "ring-8",
        )}
      >
        {person.initial}
      </span>
      <span className="absolute bottom-2 left-3 truncate text-ui-sm">
        {person.name}
        <span className="text-paper/50 max-lg:hidden"> · {person.role}</span>
      </span>
      <span className="absolute top-2 right-2 center size-6 rounded-full bg-void/50">
        {talking ? <Talking /> : <RiMicOffLine className="size-3" />}
      </span>
    </div>
  );
}

/** A round button in the call's bar */
function Control({ icon: Icon, tone }) {
  return (
    <span
      className={cn(
        "center size-9 rounded-full md:size-10",
        tone === "off" ? "bg-signal" : tone === "on" ? "bg-glint text-ink" : "bg-app-raised",
      )}
    >
      <Icon className="size-4.5" />
    </span>
  );
}

/** A shared file's mark: a PDF in red, a spreadsheet in green */
function FileMark({ name }) {
  return name.endsWith(".pdf") ? (
    <RiFilePdf2Line className="size-4 text-signal" />
  ) : (
    <RiFileExcel2Line className="size-4 text-score-good" />
  );
}

/**
 * Mon, week 1 — the kickoff call, as Google Meet: nobo.'s founder, four of the team and the studio's
 * square, recording; the captions go round as they talk. Beside them (lg up) the chat fills in, one
 * message with each caption — its list scrolls, and follows each new message down. The chat button
 * in the bar (or the panel's close) folds the panel away — it narrows, shrinks and fades as the call
 * widens into its room — and opens it again, its words rising back in; while it's shut, a dot on
 * the button says there's something new.
 */
export default function MeetApp() {
  const [step, setStep] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);
  // Each opening plays the panel's words in again (its key); the messages there by then rise one
  // after another, ones arriving later straight away
  const [openings, setOpenings] = useState(0);
  const [stagger, setStagger] = useState(FIRST_MESSAGES);
  // How many messages there were when the panel was last shut — any more are unread
  const [seen, setSeen] = useState(FIRST_MESSAGES);
  const listRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setStep((current) => current + 1), LINE_TIME);
    return () => clearInterval(timer);
  }, []);

  const caption = captions[step % captions.length];
  const messages = chat.slice(0, Math.min(chat.length, FIRST_MESSAGES + step));
  const unread = !chatOpen && messages.length > seen;

  // The newest message in view: the list glides down to it as it arrives, and when the panel opens
  useEffect(() => {
    const list = listRef.current;
    if (chatOpen && list) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages.length, chatOpen, openings]);

  const openChat = () => {
    setStagger(messages.length);
    setOpenings((count) => count + 1);
    setChatOpen(true);
  };
  const closeChat = () => {
    setSeen(messages.length);
    setChatOpen(false);
  };

  return (
    <div className="flex h-full flex-col bg-app p-3 md:p-4">
      <p className="sr-only">{summary}</p>
      <div className="flex min-h-0 flex-1">
        <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
          <p className="mb-2 flex items-center gap-2 text-ui-sm text-paper/70">
            <span className="flex items-center gap-1.5 rounded-full bg-signal/20 px-2 py-0.5 text-signal">
              <span className="size-1.5 animate-pulse rounded-full bg-signal motion-reduce:animate-none" />
              REC
            </span>
            Recording
          </p>
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
            {people.map((person) => (
              <Tile key={person.id} person={person} talking={person.id === caption.who} />
            ))}
            <div className="relative center min-h-0 rounded-lg bg-brand">
              <Image src={siteConfig.logoLight} alt="" width={160} height={33} className="w-24 md:w-32" unoptimized />
              <span className="absolute bottom-2 left-3 text-ui-sm">{siteConfig.name} · Presenting</span>
            </div>
          </div>
          <p className="mx-auto mt-3 min-h-10 max-w-2xl text-center text-ui md:mt-4">
            <span className="text-glint">{byId(caption.who).name.split(" ")[0]}: </span>
            {caption.line}
          </p>
        </div>

        {/* The chat: its width opens and closes, the card inside grows from its right edge as it fades */}
        <div
          className={cn(
            "shrink-0 overflow-hidden transition-[width,margin,opacity] duration-700 ease-out-expo motion-reduce:transition-none max-lg:hidden",
            chatOpen ? "ml-4 w-80 opacity-100" : "ml-0 w-0 opacity-0",
          )}
        >
          <div
            inert={!chatOpen}
            className={cn(
              "flex h-full w-80 origin-right flex-col rounded-lg bg-paper p-4 text-ink transition-[scale,translate] duration-700 ease-out-expo motion-reduce:transition-none",
              chatOpen ? "translate-x-0 scale-100" : "translate-x-6 scale-90",
            )}
          >
            <div key={openings} className="contents">
              <p className="flex animate-rise items-center justify-between text-ui motion-reduce:animate-none">
                In-call messages
                <button
                  type="button"
                  onClick={closeChat}
                  aria-label="Close in-call messages"
                  className="center size-8 rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                >
                  <RiCloseLine className="size-5" />
                </button>
              </p>
              <p
                style={{ animationDelay: "60ms" }}
                className="mt-3 animate-rise rounded-md bg-surface p-2.5 text-ui-sm text-muted motion-reduce:animate-none"
              >
                Messages can only be seen by people in the call and are deleted when the call ends.
              </p>
              <ul
                ref={listRef}
                aria-live="polite"
                data-lenis-prevent
                className="mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain"
              >
                {messages.map((message, index) => (
                  <li
                    key={index}
                    style={{ animationDelay: `${index < stagger ? 120 + index * 60 : 0}ms` }}
                    className="animate-rise text-ui-sm motion-reduce:animate-none"
                  >
                    <p>
                      <span className="font-semibold">{byId(message.who).name}</span>
                      <span className="ml-2 text-muted">10:{30 + index}</span>
                    </p>
                    <p className="mt-0.5">{message.text}</p>
                    {message.file && (
                      <span className="mt-2 inline-flex items-center gap-2 rounded-md border border-line px-2.5 py-1.5">
                        <FileMark name={message.file} />
                        {message.file}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p
                aria-hidden="true"
                className="mt-3 flex shrink-0 items-center justify-between rounded-full bg-surface px-4 py-2.5 text-ui-sm text-muted"
              >
                Send a message
                <RiSendPlane2Line className="size-4" />
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3">
        <span aria-hidden="true" className="text-ui-sm text-paper/70 max-md:hidden">
          {clock} | {meeting}
        </span>
        <span aria-hidden="true" className="flex gap-2 max-md:mx-auto">
          <Control icon={RiMicOffLine} tone="off" />
          <Control icon={RiVideoOffLine} tone="off" />
          <Control icon={RiClosedCaptioningLine} tone="on" />
          <Control icon={RiEmotionHappyLine} />
          <span className="contents max-md:hidden">
            <Control icon={RiHand} />
            <Control icon={RiMore2Fill} />
          </span>
          <span className="center h-9 w-14 rounded-full bg-signal md:h-10">
            <RiPhoneFill className="size-4.5 rotate-135" />
          </span>
        </span>
        <span className="flex items-center gap-2 text-paper/70 max-md:hidden">
          <span aria-hidden="true" className="center size-9">
            <RiInformationLine className="size-5" />
          </span>
          <span aria-hidden="true" className="relative center size-9">
            <RiGroupLine className="size-5" />
            <span className="absolute top-0 right-0 center size-4 rounded-full bg-app-line text-ui-sm text-paper">
              {people.length + 1}
            </span>
          </span>
          <button
            type="button"
            onClick={chatOpen ? closeChat : openChat}
            aria-label={chatOpen ? "Close in-call messages" : "Open in-call messages"}
            aria-pressed={chatOpen}
            className={cn(
              "relative center size-9 rounded-full transition-colors duration-300 max-lg:hidden",
              chatOpen ? "bg-glint/15 text-glint" : "hover:bg-app-raised hover:text-paper",
            )}
          >
            <RiChat3Fill className="size-5" />
            {unread && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-signal ring-2 ring-app" />}
          </button>
        </span>
      </div>
    </div>
  );
}
