import { Suspense } from 'react';
import { VenueMap } from '@/features/map/venue-map';

export default function MapPage() {
  return (
    <Suspense>
      <VenueMap />
    </Suspense>
  );
}
