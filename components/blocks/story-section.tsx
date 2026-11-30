import Link from 'next/link';

export function StorySection() {
  return (
    <section className="bg-[#f9f9f5] text-[#070707] px-4 md:px-8 lg:px-10 py-16 md:py-24">
      <div className="mx-auto max-w-3xl">
        <p className="text-center text-[11px] md:text-sm font-medium uppercase tracking-[0.25em] text-[#070707]/60">
          The History
        </p>
        <h2 className="mt-5 text-center font-serif text-4xl md:text-5xl leading-tight">
          Our Story
        </h2>

        <div className="mt-10 space-y-6 text-lg leading-relaxed text-[#070707]/80">
          <p>
            We&rsquo;ve been behind the camera for over 10 years. Scroll our Instagram
            back to 2016 and you&rsquo;ll find us there, shooting a bit of everything
            back then: events, portraits, brands, whatever came our way.
          </p>
          <p>
            Weddings kept finding us. Couple after couple trusted us with the biggest
            day of their lives, and somewhere along the way we realized weddings
            weren&rsquo;t just part of what we did, they were the whole point. So we
            made a decision: weddings and engagements only. That&rsquo;s the gap
            you&rsquo;ll see in our feed, the stretch where we went quiet in public
            while we focused on the couples right in front of us.
          </p>
          <p>
            For most of that time, we were a films company. Then couples started
            asking for photography too, and it stopped making sense to send them
            somewhere else for half their day. So we became a team: photographers,
            videographers, and content creators under one roof. The name followed,
            and &ldquo;Films&rdquo; became &ldquo;Team.&rdquo; It&rsquo;s why the
            website looks brand new. In a way it is. The company behind it has a
            decade behind it.
          </p>
          <p>
            We&rsquo;re incorporated in Nashville, Tennessee, but there&rsquo;s no
            single studio to pin on a map. Our teams shoot all over the country and
            cover their own travel, which is also why Google shows one pin for a
            company that works in almost every state.
          </p>
          <p>
            These days, our past couples are finding their way to Google. We only
            recently opened our reviews page and asked them to share their
            experience, which is why so many kind words landed all at once. We&rsquo;re
            registered, fully insured, and happy to send your venue our{' '}
            <Link href="/business-documents" className="underline underline-offset-2">
              business documents
            </Link>
            . And when you book, you can see your own team&rsquo;s galleries before
            you fully commit, over on our{' '}
            <Link href="/portfolio" className="underline underline-offset-2">
              portfolio page
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
