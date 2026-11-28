import { redirect } from 'next/navigation';

/** The agenda now lives in My schedule (same filters); old links and QR codes keep working. */
export default async function AgendaPage({
  params,
  searchParams,
}: PageProps<'/[locale]/e/[slug]/agenda'>) {
  const { locale, slug } = await params;
  const room = (await searchParams).room;
  const query = typeof room === 'string' ? `?room=${encodeURIComponent(room)}` : '';
  redirect(`/${locale}/e/${encodeURIComponent(slug)}/my${query}`);
}
