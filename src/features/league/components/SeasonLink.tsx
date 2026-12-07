import { Link } from 'react-router';

/** Header button from a month to the season page (money table, season points vs FPL average, Hall of fame). */
export function SeasonLink() {
  return (
    <Link
      to="/league/season"
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:h-8"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        // Text only on phones: the month picker needs the room.
        className="hidden h-4 w-4 sm:block"
        aria-hidden
      >
        <path d="M3 3v18h18M7 15l4-4 3 3 6-6" />
      </svg>
      Season
    </Link>
  );
}
