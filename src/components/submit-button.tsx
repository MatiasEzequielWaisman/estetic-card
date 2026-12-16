'use client';
import { useFormStatus } from 'react-dom';
import { Spinner } from './icons';
import { btn } from './ui';

export function SubmitButton({ children, variant = 'primary', full = true, pendingText }: { children: React.ReactNode; variant?: Parameters<typeof btn>[0]; full?: boolean; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btn(variant, { full })} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner /> {pendingText ?? 'Un momento…'}
        </>
      ) : (
        children
      )}
    </button>
  );
}
