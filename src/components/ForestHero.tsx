import React from 'react';
import { ImagePlus, Leaf } from 'lucide-react';
import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS, HERO_BANNER_IMAGE } from '../config';
import { FilterKey } from '../types';

interface ForestHeroProps {
  activeFilter: FilterKey;
  activeCount: number;
  totalCount: number;
  isProcessing: boolean;
  onAddClick: () => void;
}

const FIREFLIES = [
  { left: '16%', top: '28%', size: 4, delay: '0s', duration: '5.5s' },
  { left: '34%', top: '62%', size: 3, delay: '1.2s', duration: '6.4s' },
  { left: '54%', top: '24%', size: 5, delay: '0.6s', duration: '5.2s' },
  { left: '68%', top: '52%', size: 3.5, delay: '2.1s', duration: '6.8s' },
  { left: '79%', top: '32%', size: 4, delay: '1.7s', duration: '5.9s' },
  { left: '88%', top: '66%', size: 3, delay: '0.3s', duration: '6.1s' },
];

export function ForestHero({
  activeFilter,
  activeCount,
  totalCount,
  isProcessing,
  onAddClick,
}: ForestHeroProps) {
  const isAll = activeFilter === 'All';
  const itemWord = activeCount === 1 ? 'photo' : 'photos';

  return (
    <section
      aria-label="Sanctuary overview"
      className="relative overflow-hidden rounded-[20px] bg-[#163026] text-[#F7F9F5]"
    >
      {/* Background forest photography with slow Ken Burns breathe */}
      <img
        src={HERO_BANNER_IMAGE}
        alt="Sunlit emerald pine and fern forest sanctuary"
        referrerPolicy="no-referrer"
        className="animate-canopy-breathe pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
      />

      {/* Measured contrast scrim for crisp AA legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0F241C]/92 via-[#163026]/72 to-[#163026]/28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F241C]/75 via-transparent to-[#0F241C]/20"
      />

      {/* Drifting botanical leaves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        className="animate-leaf-1 pointer-events-none absolute right-[24%] top-0 h-6 w-6 text-[#D8E8C8]"
      >
        <path
          fill="currentColor"
          d="M23 5C15 5 8 10 5 18c-.5 1.3-.8 2.6-1 4 1.4-.2 2.7-.5 4-1 8-3 13-10 15-16Z"
          opacity="0.72"
        />
        <path
          stroke="#163026"
          strokeWidth="1.2"
          strokeLinecap="round"
          d="M6 21c4-4.5 9-8.5 14-12"
          opacity="0.5"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        style={{ animationDelay: '4.2s' }}
        className="animate-leaf-2 pointer-events-none absolute right-[12%] top-0 h-5 w-5 text-[#F0C882]"
      >
        <path
          fill="currentColor"
          d="M22 6c-7 1-13 6-15 13-.3 1-.5 2-.6 3 1-.1 2-.3 3-.6 7-2 12-8 12.6-15.4Z"
          opacity="0.65"
        />
      </svg>

      {/* Subtle gliding forest bird silhouette */}
      <div
        aria-hidden="true"
        className="animate-bird-glide pointer-events-none absolute left-[28%] top-[18%] hidden sm:block"
      >
        <svg
          width="32"
          height="16"
          viewBox="0 0 32 16"
          fill="none"
          className="animate-wing-flap text-[#F3E9D2]"
        >
          <path
            d="M2 10C6.5 4 12 4 16 9.5C20 4 25.5 4 30 10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      </div>

      {/* Floating sunlit fireflies / forest pollen motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {FIREFLIES.map((dot, idx) => (
          <span
            key={idx}
            style={{
              left: dot.left,
              top: dot.top,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              animationDelay: dot.delay,
              animationDuration: dot.duration,
            }}
            className="animate-firefly absolute rounded-full bg-[#F5D68E]"
          />
        ))}
      </div>

      {/* Subtle swaying fern accent bottom-right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 90"
        fill="none"
        className="animate-fern-sway pointer-events-none absolute -bottom-3 right-3 hidden h-24 w-32 text-[#CBE0C2]/25 md:block"
      >
        <path
          d="M58 88C56 62 66 36 92 10"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M62 72C48 66 38 68 30 74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M64 60C76 58 88 60 96 66" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M68 48C54 42 44 43 36 48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M74 36C86 35 96 38 104 43" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M80 26C69 21 60 21 54 25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>

      {/* Foreground content */}
      <div className="relative z-10 flex flex-col gap-6 px-6 py-8 sm:px-9 sm:py-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[560px]">
          <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#D6E5CE]">
            <Leaf className="h-3.5 w-3.5 text-[#F0C882]" strokeWidth={2} />
            <span>
              {isAll ? 'Forest Wildlife Archive' : 'Filtered Habitat'}
            </span>
            <span aria-hidden="true" className="text-[#9AB59C]">
              ·
            </span>
            <span className="tabular-nums text-[#F4F7F1]">
              {activeCount} {itemWord}
            </span>
          </div>

          <h1 className="font-display mt-3 text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#FFFFFF] text-balance sm:text-[42px]">
            {isAll
              ? 'Every creature, effortlessly sorted.'
              : CATEGORY_LABELS[activeFilter]}
          </h1>

          <p className="mt-3 max-w-[490px] text-[14.5px] leading-[1.6] text-[#DCE7D7]">
            {isAll
              ? 'Drop photos of pets, birds, sea life, or woodland scenes. Sortly identifies every subject and places each shot in its matching habitats.'
              : CATEGORY_DESCRIPTIONS[activeFilter]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#F5F2EA] px-5 py-3 text-[14px] font-semibold text-[#142920] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFFFFF] active:translate-y-0 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <ImagePlus className="h-4 w-4 text-[#1D4D3E]" strokeWidth={2} />
            <span>{isProcessing ? 'Add more photos' : 'Add wildlife photos'}</span>
          </button>

          {totalCount > 0 && (
            <span className="text-[12.5px] text-[#CBE0C2]">
              Saved in browser · {totalCount} total
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
