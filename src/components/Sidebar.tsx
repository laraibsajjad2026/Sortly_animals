import React, { useEffect } from 'react';
import {
  Bird,
  Fish,
  LayoutGrid,
  PawPrint,
  Trees,
  X,
} from 'lucide-react';
import { CATEGORY_SHORT_LABELS } from '../config';
import { FilterKey } from '../types';

interface SidebarProps {
  activeFilter: FilterKey;
  counts: Record<FilterKey, number>;
  onSelectFilter: (filter: FilterKey) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { key: FilterKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'All', icon: LayoutGrid },
  { key: 'Pets', icon: PawPrint },
  { key: 'Birds', icon: Bird },
  { key: 'Ocean_Animals', icon: Fish },
  { key: 'Other', icon: Trees },
];

function SidebarContent({
  activeFilter,
  counts,
  onSelectFilter,
  onCloseMobile,
  showCloseButton,
}: Omit<SidebarProps, 'mobileOpen'> & { showCloseButton: boolean }) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#163026] px-4 py-6 text-[#E7EFE4]">
      {/* Subtle botanical silhouette tucked cleanly at bottom corner */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        fill="none"
        className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 text-[#93B89A]/10"
      >
        <path
          d="M28 168C48 118 86 68 154 22"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M52 130C28 116 14 114 4 120" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 108C92 104 114 108 134 118" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M84 86C62 72 44 68 28 72" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M104 64C126 62 146 66 164 74" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {/* Brand lockup */}
      <div className="relative z-10 mb-9 flex items-center justify-between px-2">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectFilter('All');
            onCloseMobile();
          }}
          className="inline-flex items-center gap-3 text-[23px] font-semibold tracking-[-0.02em] text-[#FFFFFF] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-85"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#255240] text-[#F2D086]"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M19.5 4.5C12.5 4.5 6.8 8.7 4.8 15.2C4.5 16.4 4.3 17.6 4.2 19C5.6 18.9 6.8 18.7 8 18.4C14.5 16.4 19.5 11.2 19.5 4.5Z"
                fill="currentColor"
                opacity="0.92"
              />
              <path
                d="M6.5 17.5C10.5 13 14.5 9.5 18.5 6.5"
                stroke="#163026"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-display">Sortly</span>
        </a>

        {showCloseButton && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[#B9CDBB] transition-colors duration-150 hover:bg-[#224437] hover:text-[#FFFFFF]"
          >
            <X className="h-4 w-4" strokeWidth={1.85} />
          </button>
        )}
      </div>

      {/* Category navigation */}
      <nav aria-label="Image categories" className="relative z-10 flex flex-1 flex-col gap-1.5">
        <div className="mb-1.5 px-3 text-[12px] font-medium text-[#9AB69E]">
          Habitats
        </div>
        {NAV_ITEMS.map(({ key, icon: Icon }) => {
          const isActive = activeFilter === key;
          const count = counts[key] ?? 0;

          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                onSelectFilter(key);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left text-[14px] transition-all duration-150 active:scale-[0.99] whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#285443] font-semibold text-[#FFFFFF]'
                  : 'font-normal text-[#C6D8C8] hover:bg-[#204235] hover:text-[#FFFFFF]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? 'text-[#F2D086]'
                      : 'text-[#8FAD94] group-hover:text-[#F2D086]'
                  }`}
                />
                <span className="truncate">{CATEGORY_SHORT_LABELS[key]}</span>
              </span>

              <span
                className={`ml-3 text-[13px] tabular-nums transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-[#F2D086]'
                    : 'text-[#95B29A] group-hover:text-[#E7EFE4]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom sanctuary note */}
      <div className="relative z-10 mt-6 border-t border-[#264739] pt-4 px-2">
        <div className="text-[12.5px] font-medium text-[#E7EFE4]">
          Automatic AI sorting
        </div>
        <p className="mt-1 text-[12px] leading-[1.5] text-[#9CB8A0]">
          Photos and categories stay saved in your browser via IndexedDB.
        </p>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  const { mobileOpen, onCloseMobile } = props;

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[258px] lg:bg-[#163026]">
        <SidebarContent {...props} showCloseButton={false} />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="animate-fade-in fixed inset-0 bg-[#0D1E17]/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="animate-drawer-enter fixed inset-y-0 left-0 w-[278px] max-w-[84vw] bg-[#163026]">
            <SidebarContent {...props} showCloseButton={true} />
          </aside>
        </div>
      )}
    </>
  );
}
