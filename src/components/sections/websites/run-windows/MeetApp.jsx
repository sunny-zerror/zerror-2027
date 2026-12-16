"use client";

import {
  RiClosedCaptioningFill,
  RiClosedCaptioningLine,
  RiEmotionHappyLine,
  RiFileList3Line,
  RiMicLine,
  RiMicOffLine,
  RiPhoneFill,
  RiVideoOffLine,
  RiVideoOnLine,
} from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";

const { clock, people, script, reactions } = runWindows.meet;

/** How long each line of the call is up (ms) */
const LINE_TIME = 3400;

/** The bars that show who's talking */
function Talking({ className }) {
  return (
    <span aria-hidden="true" className={cn("flex h-3.5 items-center gap-0.5", className)}>
      {[0, 0.2, 0.4].map((delay) => (
        <span
          key={delay}
          className="h-full w-1 animate-listen rounded-full bg-paper"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}

/** A round button in the call's bar: neutral, lit (on) or red (off) */
function Control({ label, tone = "neutral", className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "center size-11 shrink-0 rounded-full transition-colors duration-200 md:size-12",
        tone === "neutral" && "bg-app-raised text-paper hover:bg-app-line",
        tone === "lit" && "bg-glint text-ink",
        tone === "off" && "bg-signal text-paper",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * One person's square: their initials (the team's in the brand blue, Kiln's in the pale blue, yours
 * in grey), name, and the bars while they talk
 */
function Tile({ person, talking, muted, camera, videoRef }) {
  const isYou = person.id === "you";
  return (
    <div
      className={cn(
        "relative min-h-0 overflow-hidden rounded-lg bg-app-raised ring-2 transition-shadow duration-300",
        talking ? "ring-glint" : "ring-transparent",
      )}
    >
      <div className="center h-full">
        <span
          className={cn(
            "center size-14 rounded-full text-h6 transition-transform duration-300 md:size-20 md:text-h5",
            isYou ? "bg-app-line text-paper" : person.team ? "bg-brand text-paper" : "bg-glint text-ink",
            talking && "scale-110",
          )}
        >
          {person.initial}
        </span>
      </div>
      {isYou && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={cn("absolute inset-0 cover -scale-x-100", !camera && "hidden")}
        />
      )}
      <span className="absolute inset-x-2 bottom-2 flex">
        <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-void/60 px-2 py-1 text-ui-sm backdrop-blur-sm">
          <span className="truncate">{person.name}</span>
          <span className="truncate text-paper/55 max-lg:hidden">· {person.role}</span>
        </span>
      </span>
      <span className="absolute top-2 right-2 center size-7 rounded-full bg-void/60 backdrop-blur-sm">
        {talking ? <Talking /> : muted ? <RiMicOffLine className="size-3.5" /> : <Talking className="opacity-40" />}
      </span>
    </div>
  );
}

/**
 * Mon, week 1 — the kickoff call: Kiln's founder and four of the team, the questions asked and
 * answered in the captions, and the brief filling in beside them as the call goes. The bar works:
 * the mic, the camera (yours, in your square), captions, reactions, the notes, and leaving.
 */
export default function MeetApp() {
  const [step, setStep] = useState(0);
  const [muted, setMuted] = useState(true);
  const [camera, setCamera] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [notesOpen, setNotesOpen] = useState(null); // null: open from md up, shut on phones
  const [picker, setPicker] = useState(false);
  const [floating, setFloating] = useState([]);
  const [left, setLeft] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const sent = useRef(0);

  const line = script[step];
  const notes = script.slice(0, step + 1).filter((item) => item.note);

  // The call runs line by line, then holds on the last
  useEffect(() => {
    if (left || step >= script.length - 1) return;
    const id = setTimeout(() => setStep((current) => current + 1), LINE_TIME);
    return () => clearTimeout(id);
  }, [step, left]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCamera(false);
  };

  // The window closing takes the camera with it
  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  const toggleCamera = async () => {
    if (camera) return stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamera(true);
    } catch {
      stopCamera();
    }
  };

  // Each reaction rises from its own spot along the foot of the grid
  const react = (emoji) => {
    const id = ++sent.current;
    setFloating((current) => [...current, { id, emoji, x: 8 + ((id * 37) % 34) }]);
    setPicker(false);
    setTimeout(() => setFloating((current) => current.filter((item) => item.id !== id)), 2600);
  };

  const leave = () => {
    stopCamera();
    setPicker(false);
    setLeft(true);
  };

  const rejoin = () => {
    setStep(0);
    setLeft(false);
  };

  if (left) {
    return (
      <div className="center h-full flex-col gap-5 bg-app p-6 text-center">
        <p className="h4">You left the call.</p>
        <p className="max-w-md text-body text-mist">
          The real one takes about 45 minutes. We ask, you talk, and the proposal follows two days later.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={rejoin}
            className="h-10 rounded-full border border-app-line px-5 text-ui transition-colors hover:bg-app-raised"
          >
            Rejoin
          </button>
          <Button href={siteConfig.menuActions.bookCall}>Book a call</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-app">
      <div className="relative flex min-h-0 flex-1 gap-3 p-3 md:gap-4 md:p-4">
        <div className="relative grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-2 md:grid-cols-3 md:grid-rows-2 md:gap-3">
          {people.map((person) => (
            <Tile
              key={person.id}
              person={person}
              talking={line.who === person.id}
              muted={person.id === "you" ? muted : line.who !== person.id}
              camera={camera}
              videoRef={person.id === "you" ? videoRef : undefined}
            />
          ))}

          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {floating.map((item) => (
              <span
                key={item.id}
                className="absolute bottom-16 animate-float-up text-h4"
                style={{ left: `${item.x}%` }}
              >
                {item.emoji}
              </span>
            ))}
          </div>
        </div>

        <aside
          aria-label="Brief"
          className={cn(
            "flex-col rounded-xl border border-app-line bg-app-panel p-4 md:w-80 md:p-5",
            "max-md:absolute max-md:inset-x-3 max-md:bottom-3 max-md:z-10 max-md:h-1/2 max-md:shadow-2xl",
            notesOpen === null ? "hidden md:flex" : notesOpen ? "flex" : "hidden",
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-ui font-medium">The brief</p>
            <span className="flex items-center gap-1.5 text-ui-sm text-mist">
              <span className="size-1.5 animate-caret rounded-full bg-signal" />
              Taking notes
            </span>
          </div>
          <ol className="mt-4 no-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
            {notes.length === 0 && <li className="text-ui text-paper/50">Notes land here as we talk.</li>}
            {notes.map(({ note }) => (
              <li key={note.label} className="animate-rise rounded-lg bg-app-raised p-3">
                <p className="text-label text-mist">{note.label}</p>
                <p className="mt-1 text-ui">{note.text}</p>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <div aria-live="polite" className="flex min-h-16 shrink-0 items-center justify-center px-4 md:min-h-18">
        {captions && (
          <p key={step} className="max-w-2xl animate-rise text-center text-ui md:text-body">
            <span className="mr-2 text-glint">{people.find((person) => person.id === line.who).name}</span>
            {line.line}
          </p>
        )}
      </div>

      <div className="relative flex h-18 shrink-0 items-center justify-center px-3 md:h-20 md:justify-between md:px-6">
        <p className="text-ui text-paper/70 max-md:hidden">
          {clock} <span className="mx-2 text-paper/30">|</span> Kickoff
        </p>

        <div className="flex items-center gap-2 md:gap-3">
          <Control
            label={muted ? "Turn on microphone" : "Turn off microphone"}
            tone={muted ? "off" : "neutral"}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <RiMicOffLine className="size-5" /> : <RiMicLine className="size-5" />}
          </Control>
          <Control
            label={camera ? "Turn off camera" : "Turn on camera"}
            tone={camera ? "neutral" : "off"}
            onClick={toggleCamera}
          >
            {camera ? <RiVideoOnLine className="size-5" /> : <RiVideoOffLine className="size-5" />}
          </Control>
          <Control
            label={captions ? "Turn off captions" : "Turn on captions"}
            tone={captions ? "lit" : "neutral"}
            onClick={() => setCaptions(!captions)}
          >
            {captions ? <RiClosedCaptioningFill className="size-5" /> : <RiClosedCaptioningLine className="size-5" />}
          </Control>
          <div className="relative">
            <Control label="Send a reaction" tone={picker ? "lit" : "neutral"} onClick={() => setPicker(!picker)}>
              <RiEmotionHappyLine className="size-5" />
            </Control>
            {picker && (
              <div className="absolute bottom-full left-1/2 mb-3 flex -translate-x-1/2 animate-pop gap-1 rounded-full bg-app-raised p-1.5 shadow-2xl">
                {reactions.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => react(emoji)}
                    className="center size-10 rounded-full text-h6 transition-transform hover:scale-125"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Control
            label={notesOpen === false || notesOpen === null ? "Show the brief" : "Hide the brief"}
            tone={notesOpen ? "lit" : "neutral"}
            onClick={() =>
              setNotesOpen(notesOpen === null ? !window.matchMedia("(width >= 48rem)").matches : !notesOpen)
            }
            className="md:hidden"
          >
            <RiFileList3Line className="size-5" />
          </Control>
          <button
            type="button"
            onClick={leave}
            aria-label="Leave the call"
            title="Leave the call"
            className="center h-11 w-16 rounded-full bg-signal text-paper transition-opacity hover:opacity-85 md:h-12 md:w-18"
          >
            <RiPhoneFill className="size-5 rotate-135" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setNotesOpen(notesOpen === null ? false : !notesOpen)}
          className={cn(
            "flex h-10 items-center gap-2 rounded-full px-4 text-ui transition-colors max-md:hidden",
            notesOpen === false ? "hover:bg-app-raised" : "bg-app-raised",
          )}
        >
          <RiFileList3Line className="size-4" />
          The brief
          <span className="rounded-full bg-brand px-1.5 text-ui-sm">{notes.length}</span>
        </button>
      </div>
    </div>
  );
}
