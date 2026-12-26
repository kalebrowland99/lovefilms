import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { LeadNotesPage } from '@/components/blocks/lead-notes';
import { notesBySlug, type LeadNotes } from '@/lib/notes';
import { db } from '@/lib/firebase';
import { ledger } from '@/lib/quick-call/ledger.mjs';
import { isPrivateSlug, loadPrivateNotes } from '@/lib/quick-call/pages.mjs';

export const dynamicParams = true;
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Per-request memoization only. The production ledger remains authoritative
// for every new visit, including after revocation.
const resolveNotes = cache(async (slug: string): Promise<LeadNotes | null> => {
  if (!isPrivateSlug(slug)) return notesBySlug(slug) ?? null;
  if (!db) return null;
  try {
    return await loadPrivateNotes(ledger(db), slug);
  } catch {
    console.error('Private Quick Call notes unavailable');
    return null;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ notesSlug: string }>;
}): Promise<Metadata> {
  const { notesSlug } = await params;
  if (isPrivateSlug(notesSlug)) {
    return {
      title: 'Your Call Notes | The Love Team',
      robots: { index: false, follow: false, noarchive: true, nosnippet: true },
      referrer: 'no-referrer',
    };
  }
  const notes = await resolveNotes(notesSlug);
  if (!notes) return { title: 'The Love Team' };
  return {
    title: `Your Call Notes | ${notes.coupleTitle} | The Love Team`,
    description:
      'Your call notes, your package, your bonuses, and recent work from your local team.',
    robots: { index: false, follow: false },
  };
}

export default async function NotesPage({
  params,
}: {
  params: Promise<{ notesSlug: string }>;
}) {
  const { notesSlug } = await params;
  const notes = await resolveNotes(notesSlug);
  if (!notes) notFound();
  return <LeadNotesPage notes={notes} />;
}
