import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { defaultPrivacy, paragraphs } from '@/lib/legal';

export const metadata = { title: 'Privacidad' };

export default async function Page() {
  const s = await getSettings();
  const text = s.privacy_text?.trim() || defaultPrivacy(s);
  const [title, ...rest] = paragraphs(text);
  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <Link href="/" className="inline-flex min-h-[44px] items-center text-sm font-bold underline">← Volver</Link>
      <h1 className="mb-4 mt-2 text-2xl">{title}</h1>
      <div className="space-y-4 leading-relaxed">
        {rest.map((p, i) => (<p key={i}>{p}</p>))}
      </div>
    </main>
  );
}
