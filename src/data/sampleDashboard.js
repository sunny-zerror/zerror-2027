/**
 * "See one in action" on /expertise/software-and-tools: Minutes, a sample meeting notetaker shown
 * as a dashboard to click around in (components/sections/software-and-tools/sample-dashboard/).
 * Everything in it — people, meetings, tasks, answers — is made up.
 */

const ME = "Aanya Shah";

export const sampleDashboard = {
  product: "Minutes",
  user: { name: ME, email: "aanya@example.com" },
  greeting: "Good afternoon",
  today: "Wednesday 22 October",
  setup: { done: 2, total: 4 },

  /** The card at the top of Home; "Open the room" starts a session for it */
  next: {
    title: "Northgate acquisition — diligence review",
    where: "In person · Board room",
    time: "15:30",
    in: "In 40 min",
    people: [ME, "Yara A.", "Rami K.", "Maya S.", "Lina F."],
    thread: "From the thread: offer held at AED 42m on 14 Oct · 2 actions still open",
  },

  /** Ways to start taking notes; each opens the consent dialog of its `kind` */
  ways: [
    { title: "In-person meeting", text: "Everyone gets the notes.", icon: "room", kind: "room" },
    { title: "Online meeting", text: "Zoom, Teams or Meet.", icon: "call", kind: "call", tag: "Paste a link" },
    { title: "Personal notes", text: "Speak, type or scan.", icon: "notes", kind: "room" },
    { title: "Live translate", text: "Read it in your language.", icon: "translate", kind: "room" },
  ],

  /** What a session says before it captures anything — read out in the room, or posted in the call */
  consent: {
    room: {
      title: "Tell the room first",
      text: "Read this out loud, then confirm. Nothing is captured before that.",
      script: "I'm using Minutes to take notes of this meeting. Everyone gets the notes afterwards.",
      where: "In person",
    },
    call: {
      title: "Minutes joins the call",
      text: "It joins as a guest and posts this in the chat. Nothing is captured before that.",
      script: "Hi all, Minutes is taking notes for Aanya. Everyone here gets them afterwards.",
      where: "Online · Google Meet",
    },
    promises: [
      { title: "Audio is deleted", text: "Only the notes are kept, unless you keep the audio.", icon: "audio" },
      { title: "Everyone gets the notes", text: "People who check in are named in the record.", icon: "people" },
    ],
  },

  /**
   * Records, newest first. A summary point with `verify` is flagged for a human to check; a record
   * is "To verify" while any are left, then "To review" until it's sent to the room.
   */
  meetings: [
    {
      id: "q3-board",
      title: "Q3 board pre-read",
      where: "In person · Board room",
      date: "21 Oct",
      time: "07:52",
      when: "Tue 21 Oct · 07:52–08:40",
      people: [ME, "Yara A.", "Rami K.", "Maya S.", "Lina F.", "Karim A."],
      languages: "EN, AR",
      summary: [
        { at: "07:56", text: "Board reviewed Q3 against plan: revenue ahead, costs in line." },
        { at: "07:58", text: "Northgate pricing held at the agreed range." },
        { at: "08:05", text: "Al Masraf can offer a facility of AED 4.2m.", verify: "Verify number" },
        { at: "08:12", text: "Data room access to be shared by Lina F.", verify: "Verify name" },
      ],
      decisions: ["Hold Northgate pricing within the agreed range.", "Present the revised budget at the next board."],
      actions: [
        { text: "Send the revised term sheet", owner: "Yara A.", due: "Fri 24 Oct" },
        { text: "Share data room access", owner: "Lina F.", due: "Thu 23 Oct" },
      ],
      transcript: [
        { name: ME, at: "08:04", text: "Let's confirm the facility size before the board sees it." },
        {
          name: "Rami K.",
          at: "08:05",
          lang: "ar",
          text: "المبلغ الذي يمكننا تقديمه هو 4.2 مليون درهم",
          translation: "The facility we can offer is 4.2 million dirhams.",
        },
        { name: "Yara A.", at: "08:08", text: "We can hold the pricing range as agreed." },
        { name: "Lina F.", at: "08:12", text: "I'll share the data room access today." },
      ],
    },
    {
      id: "lender-call",
      title: "Lender call, Al Masraf",
      where: "Online · Zoom",
      date: "21 Oct",
      time: "11:20",
      when: "Tue 21 Oct · 11:20–11:45",
      people: [ME, "Karim A."],
      languages: "EN",
      summary: [
        { at: "11:24", text: "Al Masraf can offer AED 4.2 million, subject to the covenant review." },
        { at: "11:31", text: "The covenant pack goes back to the bank by Monday." },
        { at: "11:38", text: "Karim confirms the amount with the board before anything is signed." },
      ],
      actions: [{ text: "Confirm facility amount with Al Masraf", owner: ME, due: "Tue 21 Oct" }],
    },
    {
      id: "budget",
      title: "Budget approvals",
      where: "In person · Finance room",
      date: "20 Oct",
      time: "16:05",
      when: "Mon 20 Oct · 16:05–16:50",
      people: [ME, "Maya S.", "Priya V."],
      languages: "EN, HI",
      sent: true,
      summary: [
        { at: "16:12", text: "The Q4 budget is approved, with marketing held at last year's level." },
        { at: "16:31", text: "Travel moves to a quarterly sign-off from November." },
      ],
    },
    {
      id: "difc",
      title: "DIFC lease renewal",
      where: "In person · Gate Village",
      date: "20 Oct",
      time: "10:30",
      when: "Mon 20 Oct · 10:30–11:05",
      people: [ME, "Hassan A."],
      languages: "EN",
      sent: true,
      summary: [
        { at: "10:36", text: "The landlord offers a three-year renewal at the current rate." },
        { at: "10:52", text: "Legal reviews the break clause before Friday." },
      ],
    },
    {
      id: "northgate",
      title: "Northgate diligence review",
      where: "In person · Board room",
      date: "17 Oct",
      time: "15:30",
      when: "Fri 17 Oct · 15:30–16:15",
      people: [ME, "Yara A.", "Rami K."],
      languages: "EN",
      sent: true,
      summary: [
        { at: "15:41", text: "The data room index is complete; the financials are still to come." },
        { at: "15:58", text: "A site visit is planned for the week of 27 October." },
      ],
    },
    {
      id: "finance-sync",
      title: "Weekly finance sync",
      where: "Online · Teams",
      date: "17 Oct",
      time: "09:00",
      when: "Fri 17 Oct · 09:00–09:30",
      people: [ME, "Maya S."],
      languages: "EN",
      sent: true,
      summary: [
        { at: "09:06", text: "Cash position steady; no draw on the facility this month." },
        { at: "09:19", text: "Month-end close moves to the third working day." },
      ],
    },
  ],

  /** Home's "Upcoming" list */
  upcoming: [
    {
      title: "Northgate acquisition — diligence review",
      where: "In person · Board room",
      date: "Today",
      time: "15:30",
      people: [ME, "Yara A.", "Rami K.", "Maya S."],
      status: "In 40 min",
    },
    {
      title: "Weekly finance sync",
      where: "Online · Teams",
      date: "24 Oct",
      time: "09:00",
      people: [ME, "Maya S."],
      status: "Scheduled",
    },
  ],

  /** Tasks the notes picked up, in their groups; `meeting` is the record each came from */
  tasks: [
    {
      id: "facility",
      text: "Confirm facility amount with Al Masraf",
      group: "Overdue",
      due: "Tue 21 Oct",
      meeting: "lender-call",
      quote: {
        name: "Karim A.",
        at: "11:38",
        text: "Can you confirm the 4.2 million with Al Masraf before the board?",
      },
    },
    {
      id: "deck",
      text: "Share the board deck with Yara",
      group: "Overdue",
      due: "Tue 21 Oct",
      meeting: "q3-board",
      quote: { name: "Yara A.", at: "08:15", text: "Send me the deck tonight and I'll mark it up." },
    },
    {
      id: "minutes",
      text: "Circulate the budget minutes",
      group: "Today",
      due: "Today",
      meeting: "budget",
      quote: { name: "Maya S.", at: "16:44", text: "Can the minutes go out today, so finance can start?" },
    },
    {
      id: "follow-up",
      text: "Book a follow-up with DIFC",
      group: "This week",
      due: "Fri 24 Oct",
      meeting: "difc",
      quote: { name: "Hassan A.", at: "10:58", text: "Let's meet again once legal has read the break clause." },
    },
    {
      id: "covenant",
      text: "Review the covenant summary",
      group: "This week",
      due: "Fri 24 Oct",
      meeting: "lender-call",
      quote: { name: "Karim A.", at: "11:41", text: "I'll send the covenant summary. Have a look before Friday." },
    },
    {
      id: "index",
      text: "Read the Northgate data room index",
      group: "No date",
      meeting: "northgate",
      quote: { name: "Rami K.", at: "15:44", text: "The index is up. Worth a read before the site visit." },
    },
  ],

  /** Ask Minutes: the questions on offer, each answered from the records it cites */
  questions: [
    {
      question: "What did Al Masraf offer?",
      answer:
        "A facility of AED 4.2 million, subject to the covenant review. Karim is confirming the amount before it goes to the board.",
      sources: [
        { meeting: "lender-call", at: "11:24" },
        { meeting: "q3-board", at: "08:05" },
      ],
    },
    {
      question: "What's still open on Northgate?",
      answer:
        "Two actions: Yara sends the revised term sheet by Friday, and Lina shares data room access. Pricing holds within the agreed range.",
      sources: [
        { meeting: "q3-board", at: "07:58" },
        { meeting: "northgate", at: "15:41" },
      ],
    },
    {
      question: "Summarise my week",
      answer:
        "Six meetings, four already sent to the room. The Q4 budget is approved, the DIFC lease is up for renewal, and two records wait for your check.",
      sources: [
        { meeting: "budget", at: "16:12" },
        { meeting: "difc", at: "10:36" },
      ],
    },
  ],

  /** A live session: notes land `after` so many seconds, people check in, and it writes up a record */
  live: {
    when: "Wed 22 Oct · 15:30",
    date: "22 Oct",
    time: "15:30",
    notes: [
      { after: 3, text: "Kick-off: Yara walked through the diligence timeline; the data room opens on Monday." },
      {
        after: 8,
        text: "Al Masraf can offer a facility of AED 4.2 million, subject to the covenant review.",
        verify: "Verify number",
      },
      { after: 13, text: "Maya S. to circulate the revised term sheet before Friday.", verify: "Verify name" },
      { after: 18, text: "Pricing stays within the agreed range until the board meets." },
    ],
    people: [
      { name: "Yara A.", after: 1 },
      { name: "Rami K.", after: 2 },
      { name: "Maya S.", after: 6 },
    ],
    actions: [{ text: "Circulate the revised term sheet", owner: "Maya S.", due: "Fri 24 Oct" }],
  },
};
