'use client';

import { useState } from 'react';
import Link from 'next/link';

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: "Why can't I find you on Google?",
    a: 'Google only allows one location pin, not a pin in every state. Since we shoot weddings in most states, we don\u2019t always rank at the top in each one. Our reviews live on Google and right here on our website.',
  },
  {
    q: 'Why are most of your reviews from the last few weeks?',
    a: 'We recently started our Google reviews page and sent an email out to our past clients asking them to share their experience, so a lot of reviews came in at once. More keep pouring in and they\u2019re leveling out.',
  },
  {
    q: 'How long have you been in business?',
    a: 'We\u2019ve been shooting for over 10 years. Scroll our Instagram all the way back to 2016 and you\u2019ll see it. Early on we shot a bit of everything, then transitioned to focus solely on weddings, since that\u2019s what we were getting booked for most.',
  },
  {
    q: 'Why does your website look brand new?',
    a: 'We recently tweaked our name a little. We took \u201CFilms\u201D out and added \u201CTeam,\u201D since we now do both photography and videography, not just films. Same company, same team, fresh look.',
  },
  {
    q: 'Why are there gaps in your Instagram posts?',
    a: 'We\u2019ve been shooting for over 10 years, and our Instagram goes back to 2016. The gap is from the stretch where we stopped shooting other types of work and focused solely on weddings and engagements. Now we\u2019re back to posting regularly.',
  },
  {
    q: 'Where are you based?',
    a: 'We\u2019re incorporated in Nashville, Tennessee, but we shoot all over the country, so there\u2019s no single office to list, and Google Maps only allows one pin. Our teams come to you, and we cover our own travel.',
  },
  {
    q: 'Can we see work from photographers and videographers in our area?',
    a: (
      <>
        Absolutely. Browse full galleries on our{' '}
        <Link href="/portfolio" className="underline underline-offset-2">
          portfolio page
        </Link>
        . Scroll down to the couples and click a couple\u2019s name to expand their gallery.
      </>
    ),
  },
  {
    q: 'Can we see our team\u2019s work before we fully commit?',
    a: 'Yes. We can send your assigned team\u2019s galleries so you can see their work before you commit. Because our team stays busy on calls, the deposit is made before the onboarding call where you\u2019ll go over everything together.',
  },
  {
    q: 'What if we don\u2019t connect with our assigned shooter?',
    a: 'If the assigned team doesn\u2019t fit your vibe, we\u2019re flexible and can assign another. Getting the right fit matters to us.',
  },
  {
    q: 'Do you carry liability insurance? Can our venue get a certificate?',
    a: (
      <>
        Yes. We carry general and professional liability insurance, and we can send a
        certificate of insurance straight to your venue. You can also view our{' '}
        <Link href="/business-documents" className="underline underline-offset-2">
          business documents
        </Link>
        .
      </>
    ),
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="bg-[#f9f9f5] text-[#070707] px-4 md:px-8 lg:px-10 py-16 md:py-24">
      <div className="mx-auto max-w-3xl">
        <p className="text-center text-[11px] md:text-sm font-medium uppercase tracking-[0.25em] text-[#070707]/60">
          FAQ
        </p>
        <h2 className="mt-5 text-center font-serif text-4xl md:text-5xl leading-tight">
          Common Questions
        </h2>
        <p className="mt-5 text-center text-lg leading-relaxed text-[#070707]/75">
          The things couples ask us most before booking, answered straight.
        </p>

        <div className="mt-10 border-t border-[#070707]/10">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="border-b border-[#070707]/10">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-serif text-xl md:text-2xl">{item.q}</span>
                  <span
                    aria-hidden
                    className={`shrink-0 text-2xl leading-none text-[#070707]/50 transition-transform duration-300 ${
                      isOpen ? 'rotate-45' : ''
                    }`}
                  >
                    +
                  </span>
                </button>
                {isOpen && (
                  <p className="pb-6 pr-8 text-base md:text-lg leading-relaxed text-[#070707]/75">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-[#070707]/55">
          Still curious about something? Email{' '}
          <a href="mailto:hi@yourlovefilms.com" className="underline underline-offset-2">
            hi@yourlovefilms.com
          </a>
        </p>
      </div>
    </section>
  );
}
