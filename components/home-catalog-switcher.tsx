'use client';

import { useState } from 'react';
import { FilmPlate } from '@/components/film-plate';
import type { TitleWithStats } from '@/lib/types';

interface ShelfTab {
  id: string;
  label: string;
  items: TitleWithStats[];
}

export function HomeCatalogSwitcher({ tabs }: { tabs: ShelfTab[] }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? 'top');
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <div>
      <div className="tablist" role="tablist" aria-label="Catalog shelf view">
        {tabs.map((tab) => {
          const selected = tab.id === active?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              className={`btn btn--quiet${selected ? ' btn--active' : ''}`}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {active && (
        <div
          id={`panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${active.id}`}
          className="plate-grid"
        >
          {active.items.map((item) => (
            <FilmPlate key={item.id} title={item} />
          ))}
        </div>
      )}
    </div>
  );
}
