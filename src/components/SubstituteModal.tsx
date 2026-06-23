"use client";

import { getSubstitutionsFor } from "@/lib/mock";
import type { StoreKey } from "@/lib/storeConfig";
import type { TripItem } from "@/lib/types";

/**
 * Bottom-sheet substitution picker. Tap an item that's out of stock,
 * pick a replacement from the partner's catalogue. Defaults to other
 * items in the same category, with a fallback fill of the rest of the
 * shelf so the list is never empty.
 *
 * Selecting a candidate fires `onPick` with a patch the parent applies
 * to the item (name + price + barcode + aisle swap) before flipping the
 * status to "substituted".
 */
interface Props {
  partner: StoreKey;
  item:    TripItem;
  onPick:  (patch: Partial<TripItem>) => void;
  onClose: () => void;
}

export default function SubstituteModal({ partner, item, onPick, onClose }: Props) {
  const candidates = getSubstitutionsFor(partner, item, 6);

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-end" onClick={onClose}>
      <div
        className="w-full rounded-t-3xl bg-white shadow-2xl pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 flex justify-center">
          <span className="h-1.5 w-12 rounded-full bg-gray-300" />
        </div>

        <header className="px-5 pt-3 pb-2 flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Substitute</div>
            <div className="font-extrabold text-gray-900 truncate">{item.name}</div>
            <div className="text-xs text-gray-500 tabular-nums">${item.price.toFixed(2)} · {item.category}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 h-9 w-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center"
          >
            <CloseIcon />
          </button>
        </header>

        <ul className="px-3 pt-2 max-h-[60vh] overflow-y-auto">
          {candidates.length === 0 && (
            <li className="px-2 py-6 text-center text-sm text-gray-500">No substitutes available on the shelf.</li>
          )}
          {candidates.map((c) => (
            <li key={c.barcode ?? c.name}>
              <button
                type="button"
                onClick={() => onPick({
                  name:     c.name,
                  category: c.category,
                  price:    c.price,
                  barcode:  c.barcode,
                  aisle:    c.aisle,
                  status:   "substituted",
                })}
                className="w-full flex items-start gap-3 rounded-2xl px-3 py-3 hover:bg-gray-50 text-left"
              >
                <div className="shrink-0 h-12 w-12 rounded-xl bg-gray-100 flex items-center justify-center text-gray-300">
                  <BoxIcon />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-gray-900 truncate">{c.name}</div>
                  <div className="text-xs text-gray-500 tabular-nums">${c.price.toFixed(2)} · {c.category}</div>
                  {c.aisle && (
                    <div className="text-[11px] text-gray-400 truncate">{c.aisle}</div>
                  )}
                </div>
                <ChevronRight />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BoxIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 shrink-0" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
