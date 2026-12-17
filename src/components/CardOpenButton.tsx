import React from 'react';

/**
 * KEYBOARD DOOR FOR CLICKABLE CARDS
 *
 * The market cards are clickable `<div>`s (there are buttons inside — the
 * watchlist star — so turning the whole card into a `<button>` would nest
 * interactive elements and break both HTML and screen readers).
 *
 * The accessible solution keeps the card a container and adds a real button that
 * is invisible until it is focused: mouse users click anywhere, keyboard users
 * Tab to "เปิดรายละเอียด …" and press Enter. Nothing else about the card changes.
 */
export const CardOpenButton: React.FC<{
  label: string;
  onActivate: () => void;
}> = ({ label, onActivate }) => (
  <button
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      onActivate();
    }}
    aria-label={label}
    data-testid="card-open-button"
    className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-20 focus:rounded-lg focus:border focus:border-[#7C6CFF]/60 focus:bg-[#0F1117] focus:px-2 focus:py-1 focus:text-[11px] focus:font-bold focus:text-[#ECEAF4] focus:outline-none focus:ring-2 focus:ring-[#7C6CFF]"
  >
    {label}
  </button>
);
