import { Suspense } from 'react';
import { MySchedule } from '@/features/schedule/my-schedule';

export default function MySchedulePage() {
  // AgendaView inside reads ?room= with useSearchParams.
  return (
    <Suspense>
      <MySchedule />
    </Suspense>
  );
}
