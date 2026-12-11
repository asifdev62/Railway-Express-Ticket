export function RailwayMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path
        d="M13 2h22a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"
        className="fill-rail-blue"
      />
      <path d="M15 2h18l3 6H12z" className="fill-rail-blue-dark" />
      <path d="M10 20l14 7 14-7v7l-14 7-14-7z" className="fill-rail-gold" />
      <circle cx="24" cy="22" r="6" className="fill-rail-red" />
      <circle cx="24" cy="22" r="4.5" className="fill-none stroke-white" strokeWidth="1.2" />
      <circle cx="24" cy="22" r="1.4" className="fill-white" />
      <circle cx="14" cy="30" r="1.8" className="fill-rail-gold" />
      <circle cx="34" cy="30" r="1.8" className="fill-rail-gold" />
      <path d="M12 35h24v3H12z" className="fill-rail-red" />
      <circle cx="16" cy="41" r="3.2" className="fill-rail-ink" />
      <circle cx="32" cy="41" r="3.2" className="fill-rail-ink" />
      <path d="M8 46h32" className="stroke-rail-ink" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
