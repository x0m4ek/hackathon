import { SessionDetail } from '@/features/session/session-detail';

export default async function SessionPage({
  params,
}: PageProps<'/[locale]/e/[slug]/sessions/[id]'>) {
  const { id } = await params;
  return <SessionDetail sessionId={id} />;
}
