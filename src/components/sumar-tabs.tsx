'use client';
import { useState } from 'react';
import { Scanner } from './scanner';
import { ClientSearch } from './client-search';

export function SumarTabs() {
  const [tab, setTab] = useState<'scan' | 'search'>('scan');
  const tabs = [
    { id: 'scan', label: 'Escanear QR' },
    { id: 'search', label: 'Buscar' },
  ] as const;
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Cómo encontrar a la clienta" className="grid grid-cols-2 gap-1 rounded-full bg-beige p-1">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`min-h-[44px] rounded-full font-bold transition ${tab === t.id ? 'bg-brown text-cream shadow-soft' : 'text-brown-soft'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === 'scan' ? <Scanner /> : <ClientSearch />}</div>
    </div>
  );
}
