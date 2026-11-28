import { NotFoundView } from '@/components/not-found-view';
import { SiteHeader } from '@/components/site-header';

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <SiteHeader />
      <NotFoundView />
    </div>
  );
}
