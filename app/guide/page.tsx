import type { Metadata } from 'next';
import { GuideContent } from '@/components/blocks/guide-content';

export const metadata: Metadata = {
  title: 'Wedding Experience Guide | The Love Team',
  description:
    'Our Wedding Experience Guide: how we work, what couples ask us, and what to expect from booking to delivery.',
  robots: { index: false, follow: false },
};

export default function GuidePage() {
  return <GuideContent />;
}
