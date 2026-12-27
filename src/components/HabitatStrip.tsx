import React from 'react';
import { CATEGORY_SHORT_LABELS, HABITAT_IMAGES, HABITAT_SUBTITLES } from '../config';
import { CategoryKey, FilterKey } from '../types';

interface HabitatStripProps {
  activeFilter: FilterKey;
  counts: Record<FilterKey, number>;
  onSelectFilter: (filter: FilterKey) => void;
}

const HABITATS: CategoryKey[] = ['Pets', 'Birds', 'Ocean_Animals', 'Other'];

export function HabitatStrip({
  activeFilter,
  counts,
  onSelectFilter,
}: HabitatStripProps) {
  return (
    <section aria-label="Explore habitats" className="mt-7">
      <div className="mb-3.5 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[#14211B]">
          Explore habitats
        </h2>
        {activeFilter !== 'All' && (
          <button
            type="button"
            onClick={() => onSelectFilter('All')}
            className="text-[13px] font-medium text-[#1F4A3A] underline-offset-4 transition-opacity duration-150 hover:underline whitespace-nowrap shrink-0"
          >
            Show all ({counts.All})
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {HABITATS.map((habitat, idx) => {
          const isActive = activeFilter === habitat;
          const count = counts[habitat];

          return (
            <button
              key={habitat}
              type="button"
              onClick={() => onSelectFilter(isActive ? 'All' : habitat)}
              aria-pressed={isActive}
              style={{ animationDelay: `${idx * 55}ms` }}
              className={`animate-card-reveal group relative flex aspect-[16/11] w-full flex-col justify-end overflow-hidden rounded-[14px] text-left transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] ${
                isActive
                  ? 'ring-2 ring-[#1F4A3A] ring-offset-2 ring-offset-[#F3F5F0]'
                  : 'border border-[#DCE2D8] hover:border-[#1F4A3A]/45'
              }`}
            >
              <img
                src={HABITAT_IMAGES[habitat]}
                alt={CATEGORY_SHORT_LABELS[habitat]}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />

              {/* Rich measured bottom scrim for effortless contrast */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0D1E17]/90 via-[#0D1E17]/32 to-transparent transition-opacity duration-200 group-hover:from-[#0D1E17]/95"
              />

              <div className="relative z-10 flex w-full items-end justify-between gap-2 p-3.5 sm:p-4">
                <div className="min-w-0">
                  <div className="font-display truncate text-[16px] font-semibold leading-[1.15] text-[#FFFFFF] sm:text-[18px]">
                    {CATEGORY_SHORT_LABELS[habitat]}
                  </div>
                  <div className="mt-0.5 truncate text-[11.5px] text-[#DCE7D7] sm:text-[12px]">
                    {HABITAT_SUBTITLES[habitat]}
                  </div>
                </div>

                <span className="shrink-0 text-[18px] font-semibold leading-none text-[#F5E0A9] tabular-nums sm:text-[20px]">
                  {count}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
