'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import content from './sales-content.json';

type Chapter = { timestamp: string; heading: string; summary: string };
type Lesson = {
  driveId: string;
  title: string;
  duration: string;
  driveViewUrl: string;
  oneLineSummary: string;
  chapters: Chapter[];
  keySteps: string[];
  transcript: string;
};

const lessons = content as Lesson[];
const byTitle = (title: string) => lessons.find((l) => l.title === title);

const MODULES: { name: string; blurb: string; titles: string[]; written?: string }[] = [
  {
    name: 'Start Here',
    blurb: 'Watch this first. It walks through how a sales call is run, start to finish.',
    titles: ['Script Breakdown 2'],
  },
  {
    name: 'HoneyBook Essentials',
    blurb: 'The five things you will do in HoneyBook on almost every call.',
    titles: [
      'How to Add a Contact',
      'Adding Their Wedding Date',
      'How to Customize Your HoneyBook Signature',
      'How to Send a Proposal',
      'Custom Payment Plan',
    ],
  },
  {
    name: 'Your Automated Texts',
    blurb: 'You never send booking texts by hand. They go out automatically from your own number. This lesson is a read, not a video.',
    titles: [],
    written: 'automated-texts',
  },
  {
    name: 'Your Schedule',
    blurb: 'Keep your Calendly availability current so couples can book you.',
    titles: ['How to Adjust Your Calendly Schedule'],
  },
];

const PASSWORD = 'TLT';
const GATE_KEY = 'tlt-sales-unlocked';
const DONE_KEY = 'tlt-sales-done';

function LessonCard({
  lesson,
  index,
  done,
  onToggleDone,
}: {
  lesson: Lesson;
  index: number;
  done: boolean;
  onToggleDone: () => void;
}) {
  const [open, setOpen] = useState(index === 0);
  return (
    <article className="rounded-2xl border border-[#E8DED2] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left"
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-sans ${
            done
              ? 'border-[#8b8370] bg-[#8b8370] text-white'
              : 'border-[#E8DED2] text-[#8b8370]'
          }`}
        >
          {done ? '✓' : index + 1}
        </span>
        <span className="flex-1">
          <span className="block font-serif text-lg md:text-xl text-neutral-900 leading-snug">
            {lesson.title}
          </span>
          <span className="block text-sm font-sans text-neutral-500 mt-0.5">
            {lesson.oneLineSummary}
          </span>
        </span>
        <span className="shrink-0 rounded-full border border-[#E8DED2] bg-[#faf9f7] px-3 py-1 text-xs font-sans text-[#5C5548]">
          {lesson.duration}
        </span>
        <span className="shrink-0 text-[#8b8370] text-lg">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="border-t border-[#E8DED2] px-5 py-5">
          <div
            className="relative w-full overflow-hidden bg-black -mx-5 w-[calc(100%+2.5rem)] sm:mx-0 sm:w-full sm:rounded-xl"
            style={{ paddingTop: '56.25%' }}
          >
            <iframe
              src={`https://drive.google.com/file/d/${lesson.driveId}/preview`}
              className="absolute inset-0 h-full w-full"
              allow="autoplay; fullscreen"
              allowFullScreen
              title={lesson.title}
            />
          </div>
          <a
            href={lesson.driveViewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex w-full items-center justify-center rounded-full bg-[#8b8370] px-5 py-3 font-sans text-sm text-white sm:inline-flex sm:w-auto"
          >
            Watch full screen
          </a>
          <p className="mt-3 text-xs font-sans leading-relaxed text-neutral-500">
            On a phone, tap Watch full screen, then turn your phone sideways. That is the only
            way the screens in these recordings are big enough to read. Video still not playing?{' '}
            <a
              href={lesson.driveViewUrl}
              target="_blank"
              rel="noreferrer"
              className="underline text-[#8b8370]"
            >
              Open it in Google Drive
            </a>
            .
          </p>

          <h3 className="mt-6 font-serif text-lg text-neutral-900">Chapters</h3>
          <ol className="mt-2 space-y-2">
            {lesson.chapters.map((ch) => (
              <li key={ch.timestamp + ch.heading} className="flex gap-3 text-sm font-sans">
                <span className="shrink-0 w-10 text-[#8b8370] font-medium">{ch.timestamp}</span>
                <span>
                  <span className="font-semibold text-neutral-800">{ch.heading}. </span>
                  <span className="text-neutral-600">{ch.summary}</span>
                </span>
              </li>
            ))}
          </ol>

          <h3 className="mt-6 font-serif text-lg text-neutral-900">Key steps</h3>
          <ul className="mt-2 space-y-1.5">
            {lesson.keySteps.map((step) => (
              <li key={step} className="flex gap-2 text-sm font-sans text-neutral-700">
                <span className="text-[#8b8370]">•</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>

          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-sans font-semibold text-[#5C5548]">
              Read the full transcript
            </summary>
            <p className="mt-3 whitespace-pre-wrap text-sm font-sans leading-relaxed text-neutral-600">
              {lesson.transcript}
            </p>
          </details>

          <button
            type="button"
            onClick={onToggleDone}
            className={`mt-6 rounded-full px-5 py-2 text-sm font-sans ${
              done
                ? 'border border-[#E8DED2] text-[#5C5548]'
                : 'bg-[#8b8370] text-white'
            }`}
          >
            {done ? 'Watched, tap to undo' : 'Mark as watched'}
          </button>
        </div>
      )}
    </article>
  );
}

function WrittenTextsCard({
  done,
  onToggleDone,
}: {
  done: boolean;
  onToggleDone: () => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <article className="rounded-2xl border border-[#E8DED2] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left"
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-sans ${
            done
              ? 'border-[#8b8370] bg-[#8b8370] text-white'
              : 'border-[#E8DED2] text-[#8b8370]'
          }`}
        >
          {done ? '✓' : 1}
        </span>
        <span className="flex-1">
          <span className="block font-serif text-lg md:text-xl text-neutral-900 leading-snug">
            The Texts That Send Themselves
          </span>
          <span className="block text-sm font-sans text-neutral-500 mt-0.5">
            What goes out from your number before and after every call, automatically. You never
            send these by hand.
          </span>
        </span>
        <span className="shrink-0 rounded-full border border-[#E8DED2] bg-[#faf9f7] px-3 py-1 text-xs font-sans text-[#5C5548]">
          Read
        </span>
        <span className="shrink-0 text-[#8b8370] text-lg">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="border-t border-[#E8DED2] px-5 py-5">
          <h3 className="font-serif text-lg text-neutral-900">Before the call: the pre-call opener</h3>
          <p className="mt-2 text-sm font-sans leading-relaxed text-neutral-600">
            Before every call, two texts send automatically from your own Quo phone number, in
            this order. The couple thinks they came from you, because they did, your number sent
            them.
          </p>
          <blockquote className="mt-3 rounded-xl bg-[#faf9f7] border border-[#E8DED2] px-4 py-3 text-sm font-sans leading-relaxed text-neutral-700">
            This is {'{HostFirstName}'} from The Love Team. Thank you for scheduling an
            appointment! Please be sure to watch this video
            https://www.theloveteams.com/call-confirmed. It gives you a lot of important info
            about our call. Also, just a reminder, we add a big add-on to your package for
            showing up to our voice call 😊
          </blockquote>
          <blockquote className="mt-2 rounded-xl bg-[#faf9f7] border border-[#E8DED2] px-4 py-3 text-sm font-sans leading-relaxed text-neutral-700">
            Is this {'{LeadFirstName}'}?
          </blockquote>
          <p className="mt-3 text-sm font-sans leading-relaxed text-neutral-600">
            There is no separate guide text. The guide lives inside the call-confirmed page in
            that first message, so never send a guide on your own.
          </p>

          <h3 className="mt-6 font-serif text-lg text-neutral-900">After the call: the notes page text</h3>
          <p className="mt-2 text-sm font-sans leading-relaxed text-neutral-600">
            About 44 hours after the call, if the couple has not paid the $100 deposit or signed,
            one more text sends automatically from your number:
          </p>
          <blockquote className="mt-3 rounded-xl bg-[#faf9f7] border border-[#E8DED2] px-4 py-3 text-sm font-sans leading-relaxed text-neutral-700">
            Hey {'{LeadFirst}'}! I put together a page with your call notes, answers to common
            questions, and portfolios from our local team: theloveteams.com/{'{slug}'}. Your
            bonuses are on there too. Take a look and let me know what you think!
          </blockquote>
          <p className="mt-3 text-sm font-sans leading-relaxed text-neutral-600">
            The link is that couple&apos;s own notes page, built from your call. Their bonuses
            expire 48 hours after the call, which is why this text lands just before that.
          </p>

          <h3 className="mt-6 font-serif text-lg text-neutral-900">Your only job</h3>
          <ul className="mt-2 space-y-1.5">
            <li className="flex gap-2 text-sm font-sans text-neutral-700">
              <span className="text-[#8b8370]">•</span>
              <span>Know these texts go out on your number, so you are not surprised when a couple replies to one.</span>
            </li>
            <li className="flex gap-2 text-sm font-sans text-neutral-700">
              <span className="text-[#8b8370]">•</span>
              <span>Never send these by hand, and never send a second copy. Duplicates make it look automated.</span>
            </li>
            <li className="flex gap-2 text-sm font-sans text-neutral-700">
              <span className="text-[#8b8370]">•</span>
              <span>If a couple replies, just answer them normally on that same thread.</span>
            </li>
          </ul>

          <button
            type="button"
            onClick={onToggleDone}
            className={`mt-6 rounded-full px-5 py-2 text-sm font-sans ${
              done
                ? 'border border-[#E8DED2] text-[#5C5548]'
                : 'bg-[#8b8370] text-white'
            }`}
          >
            {done ? 'Read, tap to undo' : 'Mark as read'}
          </button>
        </div>
      )}
    </article>
  );
}

export function SalesTraining() {
  const [unlocked, setUnlocked] = useState(false);
  const [entry, setEntry] = useState('');
  const [error, setError] = useState(false);
  const [doneIds, setDoneIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(GATE_KEY) === '1') setUnlocked(true);
      const saved = localStorage.getItem(DONE_KEY);
      if (saved) setDoneIds(JSON.parse(saved));
    } catch {
      // storage unavailable, page still works
    }
  }, []);

  const toggleDone = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(DONE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalMinutes = useMemo(() => {
    const inCourse = new Set(MODULES.flatMap((m) => m.titles));
    const secs = lessons
      .filter((l) => inCourse.has(l.title))
      .reduce((sum, l) => {
      const [m, s] = l.duration.split(':').map(Number);
      return sum + m * 60 + (s || 0);
    }, 0);
    return Math.round(secs / 60);
  }, []);

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center px-4">
        <form
          className="w-full max-w-sm rounded-2xl border border-[#E8DED2] bg-white p-8 text-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (entry === PASSWORD) {
              try {
                sessionStorage.setItem(GATE_KEY, '1');
              } catch {
                // ignore
              }
              setUnlocked(true);
            } else {
              setError(true);
            }
          }}
        >
          <Image
            src="/TLTText.png"
            alt="The Love Team"
            width={280}
            height={87}
            className="mx-auto h-10 w-auto object-contain"
            priority
          />
          <h1 className="mt-6 font-serif text-2xl text-neutral-900">Sales Training</h1>
          <p className="mt-2 text-sm font-sans text-neutral-500">
            Team only. Enter the password to continue.
          </p>
          <input
            type="password"
            value={entry}
            onChange={(e) => {
              setEntry(e.target.value);
              setError(false);
            }}
            className="mt-5 w-full rounded-lg border border-[#E8DED2] px-4 py-2.5 text-center font-sans text-neutral-800 outline-none focus:border-[#8b8370]"
            placeholder="Password"
            autoFocus
          />
          {error && (
            <p className="mt-2 text-sm font-sans text-red-600">That password is not right.</p>
          )}
          <button
            type="submit"
            className="mt-4 w-full rounded-full bg-[#8b8370] px-5 py-2.5 font-sans text-sm text-white"
          >
            Enter
          </button>
        </form>
      </div>
    );
  }

  const courseLessons = MODULES.flatMap((m) => m.titles)
    .map((t) => byTitle(t))
    .filter((l): l is Lesson => Boolean(l));
  const totalItems = courseLessons.length + 1;
  const doneCount =
    courseLessons.filter((l) => doneIds.includes(l.driveId)).length +
    (doneIds.includes('automated-texts') ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#faf9f7] text-neutral-800">
      <div className="border-b border-[#E8DED2] bg-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <Image
            src="/TLTText.png"
            alt="The Love Team"
            width={280}
            height={87}
            className="h-9 w-auto object-contain md:h-11"
            priority
          />
          <span className="inline-flex w-fit rounded-full border border-[#E8DED2] bg-[#d9d4c8]/50 px-4 py-1.5 text-xs font-sans uppercase tracking-wide text-[#5C5548] md:text-sm">
            Sales Training
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 py-10 md:py-12">
        <header className="mb-8 text-center">
          <h1 className="mb-3 font-serif text-3xl leading-tight text-neutral-900 md:text-[2.5rem]">
            New Salesperson Training
          </h1>
          <p className="mx-auto max-w-2xl font-sans text-base leading-relaxed text-neutral-600">
            {courseLessons.length} short videos, about {totalMinutes} minutes of video, plus one
            short read. Work through them in order, top to bottom. Each video has chapters, the
            key steps in writing, and the full transcript if you would rather read. On a phone,
            use the Watch full screen button under each video and turn your phone sideways so you
            can read the screens.
          </p>
          <div className="mx-auto mt-6 max-w-md">
            <div className="flex justify-between text-xs font-sans text-neutral-500">
              <span>
                {doneCount} of {totalItems} done
              </span>
              <span>{Math.round((doneCount / totalItems) * 100)}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E8DED2]">
              <div
                className="h-full bg-[#8b8370] transition-all"
                style={{ width: `${(doneCount / totalItems) * 100}%` }}
              />
            </div>
          </div>
        </header>

        {MODULES.map((mod, mi) => (
          <section key={mod.name} className="mb-10">
            <h2 className="font-serif text-2xl text-neutral-900">
              <span className="text-[#8b8370]">Module {mi + 1}:</span> {mod.name}
            </h2>
            <p className="mt-1 font-sans text-sm text-neutral-500">{mod.blurb}</p>
            <div className="mt-4 space-y-4">
              {mod.titles.map((title, li) => {
                const lesson = byTitle(title);
                if (!lesson) return null;
                return (
                  <LessonCard
                    key={lesson.driveId}
                    lesson={lesson}
                    index={li}
                    done={doneIds.includes(lesson.driveId)}
                    onToggleDone={() => toggleDone(lesson.driveId)}
                  />
                );
              })}
              {mod.written === 'automated-texts' && (
                <WrittenTextsCard
                  done={doneIds.includes('automated-texts')}
                  onToggleDone={() => toggleDone('automated-texts')}
                />
              )}
            </div>
          </section>
        ))}

        <p className="pb-6 text-center font-sans text-sm text-neutral-500">
          Finished all of them? Tell Eliana in Slack and she will get you set up for your first
          calls.
        </p>
      </main>
    </div>
  );
}
