import {
  RiAccountBoxLine,
  RiAddBoxLine,
  RiArrowDownSLine,
  RiArrowUpLine,
  RiChat3Line,
  RiHandHeartFill,
  RiHeartFill,
  RiLayoutGridLine,
  RiMenuLine,
  RiMessage2Line,
  RiMovie2Fill,
  RiMovie2Line,
  RiRepeatLine,
  RiSearchLine,
  RiSendPlaneLine,
  RiThumbUpFill,
  RiThumbUpLine,
} from "@remixicon/react";
import Image from "next/image";
import { monthScreens } from "@/data/howAMonthRuns";
import { cn } from "@/utils/cn";

/*
 * The phone's four screens (MonthPhone), one per tab, from src/data/howAMonthRuns.js. Each fills
 * the screen, clears the status bar at the top and runs on under the floating tab bar. The phone
 * is hidden from screen readers — the steps beside it say what it shows — so its pictures have no
 * alt text.
 */

/** A picture filling its frame (which is `relative`) */
function Picture({ src, sizes }) {
  return <Image src={src} alt="" fill sizes={sizes} className="object-cover" />;
}

/** Calendar and Report: the buttons over the sheet — a plain one, the month, the action in blue */
function Toolbar({ left, month, action }) {
  return (
    <div className="flex items-center justify-between px-4 pb-3">
      <span className="rounded-full bg-paper px-3.5 py-1.5 text-phone-xs font-medium shadow-sm ring-1 shadow-ink/5 ring-ink/5">
        {left}
      </span>
      <span className="flex items-center gap-0.5 text-phone-xs font-medium">
        {month}
        <RiArrowDownSLine className="size-3.5 text-ink/50" />
      </span>
      <span className="rounded-full bg-brand px-3.5 py-1.5 text-phone-xs font-medium text-paper">{action}</span>
    </div>
  );
}

/** …and the sheet under them: its grabber, a title with a small note beside it, then what it holds */
function Sheet({ title, note, children }) {
  return (
    <div className="flex-1 rounded-t-4xl bg-paper px-4 pt-2 shadow-sm shadow-ink/5">
      <span className="mx-auto block h-1 w-9 rounded-full bg-brand/15" />
      <div className="mb-3 flex items-baseline gap-2 border-b border-brand/10 py-3">
        <p className="text-phone-xl">{title}</p>
        <p className="text-phone-2xs tracking-wider text-ink/45 uppercase">{note}</p>
      </div>
      {children}
    </div>
  );
}

/** Calendar: the month's content plan — this week's dates, then its posts */
export function CalendarScreen() {
  const { month, title, total, week, posts } = monthScreens.calendar;

  return (
    <div className="flex h-full flex-col bg-surface pt-13">
      <Toolbar left="Today" month={month} action="Approve" />
      <Sheet title={title} note={total}>
        {/* The week: today in blue, a dot under each day with posts */}
        <ol className="grid grid-cols-7 text-center">
          {week.map((day) => (
            <li key={day.date} className="flex flex-col items-center gap-1">
              <span className="text-phone-2xs text-ink/40">{day.day}</span>
              <span className={cn("center size-8 rounded-full text-phone-sm", day.today && "bg-brand text-paper")}>
                {day.date}
              </span>
              <span className={cn("size-1 rounded-full", day.today ? "bg-brand" : day.posts && "bg-ink/30")} />
            </li>
          ))}
        </ol>

        <div className="mt-4 flex items-baseline justify-between">
          <p className="text-phone-xs font-medium">This week</p>
          <p className="text-phone-2xs tracking-wider text-ink/45 uppercase">{posts.length} posts</p>
        </div>
        <ul className="mt-2.5 grid grid-cols-2 gap-2.5">
          {posts.map((post) => (
            <li key={post.title} className="rounded-2xl bg-paper p-1.5 ring-1 ring-brand/10">
              <div className="relative aspect-4/5 overflow-hidden rounded-xl">
                <Picture src={post.image} sizes="12rem" />
                <span className="absolute top-1.5 left-1.5 rounded-full bg-paper px-2 py-0.5 text-phone-2xs font-medium">
                  {post.channel}
                </span>
              </div>
              <p className="mt-2 px-1 text-phone-xs font-medium">{post.title}</p>
              <p className="px-1 pb-1 text-phone-2xs text-ink/45">{post.when}</p>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}

/** Posts: the brand's Instagram profile — its story ring, figures, bio, highlights and grid */
export function PostsScreen() {
  const { handle, name, bio, link, avatar, stats, highlights, grid } = monthScreens.posts;

  return (
    <div className="h-full bg-paper pt-13">
      <div className="flex items-center justify-between px-4 pb-2">
        <p className="flex items-center gap-0.5 text-phone-lg font-bold">
          {handle}
          <RiArrowDownSLine className="size-4" />
        </p>
        <span className="flex gap-4">
          <RiAddBoxLine className="size-6" />
          <RiMenuLine className="size-6" />
        </span>
      </div>

      <div className="flex items-center gap-5 px-4 pt-1">
        <span className="shrink-0 rounded-full bg-linear-to-tr from-social-yellow via-social-pink to-brand p-0.75">
          <span className="block rounded-full bg-paper p-0.75">
            <span className="relative block size-20 overflow-hidden rounded-full">
              <Picture src={avatar} sizes="6rem" />
            </span>
          </span>
        </span>
        <dl className="grid flex-1 grid-cols-3 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-phone-xs">{stat.label}</dt>
              <dd className="text-phone font-semibold">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="px-4 pt-3 text-phone-xs">
        <p className="font-semibold">{name}</p>
        <p>{bio}</p>
        <p className="font-medium text-brand">{link}</p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 px-4 pt-3 text-center text-phone-xs font-semibold">
        <span className="rounded-lg bg-ink/6 py-1.5">Edit profile</span>
        <span className="rounded-lg bg-ink/6 py-1.5">Share profile</span>
      </div>

      <ul className="flex justify-between px-4 pt-4">
        {highlights.map((highlight) => (
          <li key={highlight.label} className="flex flex-col items-center gap-1 text-phone-2xs">
            <span className="rounded-full p-0.75 ring-1 ring-ink/15">
              <span className="relative block size-14 overflow-hidden rounded-full">
                <Picture src={highlight.image} sizes="4rem" />
              </span>
            </span>
            {highlight.label}
          </li>
        ))}
      </ul>

      {/* Posts, Reels, Tagged — Posts open */}
      <div className="mt-3 grid grid-cols-3 border-b border-ink/10 text-ink/40">
        <span className="center border-b-2 border-ink py-2 text-ink">
          <RiLayoutGridLine className="size-5" />
        </span>
        <span className="center py-2">
          <RiMovie2Line className="size-5" />
        </span>
        <span className="center py-2">
          <RiAccountBoxLine className="size-5" />
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-0.5">
        {grid.map((post) => (
          <li key={post.image} className="relative aspect-4/5">
            <Picture src={post.image} sizes="8rem" />
            {post.reel && <RiMovie2Fill className="absolute top-1.5 right-1.5 size-3.5 text-paper drop-shadow-sm" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** LinkedIn's reactions under a post: like, love, support */
const REACTIONS = [
  { icon: RiThumbUpFill, color: "bg-brand" },
  { icon: RiHeartFill, color: "bg-social-pink" },
  { icon: RiHandHeartFill, color: "bg-social-green" },
];

const ACTIONS = [
  { label: "Like", icon: RiThumbUpLine },
  { label: "Comment", icon: RiMessage2Line },
  { label: "Repost", icon: RiRepeatLine },
  { label: "Send", icon: RiSendPlaneLine },
];

/** A LinkedIn picture for someone without one: their initials on blue */
function Initials({ children, className }) {
  return (
    <span className={cn("center shrink-0 rounded-full bg-brand font-semibold text-paper", className)}>{children}</span>
  );
}

/** Insights: the founder's LinkedIn post and how it's doing, the company page's update next in the feed */
export function InsightsScreen() {
  const { author, text, image, reactions, replies, next } = monthScreens.insights;

  return (
    <div className="h-full bg-paper pt-13">
      <div className="flex items-center gap-2.5 px-4 pb-2.5">
        <Initials className="size-8 text-phone-2xs">{author.initials}</Initials>
        <span className="flex h-8 flex-1 items-center gap-1.5 rounded-md bg-brand/5 px-2.5 text-phone-xs text-ink/50">
          <RiSearchLine className="size-4" />
          Search
        </span>
        <RiChat3Line className="size-5 text-ink/60" />
      </div>
      <div className="h-1.5 bg-surface" />

      <div className="flex items-start gap-2.5 px-4 pt-3">
        <Initials className="size-11 text-phone-sm">{author.initials}</Initials>
        <div className="flex-1">
          <p className="text-phone-sm font-semibold">{author.name}</p>
          <p className="text-phone-2xs text-ink/50">{author.role}</p>
          <p className="text-phone-2xs text-ink/50">{author.time}</p>
        </div>
        <span className="text-phone-xs font-semibold text-brand">+ Follow</span>
      </div>
      <p className="px-4 pt-3 text-phone-xs">
        {text} <span className="text-ink/45">…more</span>
      </p>
      <div className="relative mt-3 aspect-square">
        <Picture src={image} sizes="24rem" />
      </div>

      <div className="flex items-center justify-between px-4 py-2 text-phone-2xs text-ink/50">
        <span className="flex items-center gap-1">
          <span className="flex -space-x-1">
            {REACTIONS.map(({ icon: Icon, color }) => (
              <span key={color} className={cn("center size-4 rounded-full ring-1 ring-paper", color)}>
                <Icon className="size-2.5 text-paper" />
              </span>
            ))}
          </span>
          {reactions}
        </span>
        {replies}
      </div>
      <ul className="mx-4 grid grid-cols-4 border-t border-ink/10 pt-2 text-phone-2xs text-ink/60">
        {ACTIONS.map(({ label, icon: Icon }) => (
          <li key={label} className="flex flex-col items-center gap-0.5">
            <Icon className="size-4.5" />
            {label}
          </li>
        ))}
      </ul>

      <div className="mt-3 h-1.5 bg-surface" />
      <div className="flex items-center gap-2.5 px-4 pt-3">
        <span className="center size-11 shrink-0 rounded-md bg-ink text-phone-sm font-semibold text-paper">
          {next.initials}
        </span>
        <div>
          <p className="text-phone-sm font-semibold">{next.name}</p>
          <p className="text-phone-2xs text-ink/50">{next.meta}</p>
        </div>
      </div>
    </div>
  );
}

/** Report: last month's figures, organic traffic week by week, and what's next */
export function ReportScreen() {
  const { month, title, sent, stats, traffic, next } = monthScreens.report;
  const last = traffic.weeks.length - 1;

  return (
    <div className="flex h-full flex-col bg-surface pt-13">
      <Toolbar left="Share" month={month} action="Export" />
      <Sheet title={title} note={sent}>
        <dl className="grid grid-cols-2 gap-2.5">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-surface p-3.5">
              <dt className="text-phone-2xs text-ink/50">{stat.label}</dt>
              <dd className="mt-1.5 text-phone-xl">{stat.value}</dd>
              <dd className="mt-0.5 flex items-center gap-0.5 text-phone-2xs text-brand">
                <RiArrowUpLine className="size-2.5" />
                {stat.change}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-2.5 rounded-2xl bg-surface p-3">
          <p className="text-phone-xs font-medium">{traffic.title}</p>
          <p className="text-phone-2xs tracking-wider text-ink/45 uppercase">{traffic.period}</p>
          {/* A bar a week, the latest in blue */}
          <div className="mt-3 flex h-44 items-end gap-2">
            {traffic.weeks.map((share, week) => (
              <span
                key={week}
                style={{ height: `${share}%` }}
                className={cn("flex-1 rounded-md", week === last ? "bg-brand" : "bg-brand/15")}
              />
            ))}
          </div>
        </div>

        <div className="mt-2.5 rounded-2xl bg-surface p-3">
          <p className="text-phone-xs font-medium">{next.title}</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-phone-2xs text-ink/60">
            {next.plans.map((plan) => (
              <li key={plan} className="flex items-center gap-1.5">
                <span className="size-1 shrink-0 rounded-full bg-brand" />
                {plan}
              </li>
            ))}
          </ul>
        </div>
      </Sheet>
    </div>
  );
}
