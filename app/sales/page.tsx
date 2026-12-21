import type { Metadata } from 'next';
import { SalesTraining } from '@/components/blocks/sales-training';

export const metadata: Metadata = {
  title: 'Sales Training | The Love Team',
  description: 'Internal sales training for The Love Team.',
  robots: { index: false, follow: false },
};

export default function SalesPage() {
  return <SalesTraining />;
}
