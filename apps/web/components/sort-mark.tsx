export function SortMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect
        width="40"
        height="40"
        rx="11"
        fill="var(--mark-bg, #171a21)"
      />
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        stroke="var(--mark-ring, rgba(255, 255, 255, 0.14))"
        strokeWidth="1.25"
      />
      {/* Open archival folio tray (Collect & Organize) */}
      <path
        d="M19.5 11H13.5C11.567 11 10 12.567 10 14.5V26.5C10 28.433 11.567 30 13.5 30H25.5C27.433 30 29 28.433 29 26.5V21"
        stroke="var(--mark-tile, #f2efe8)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Nested sorted project card */}
      <rect
        x="14.5"
        y="15.5"
        width="10"
        height="10"
        rx="2.6"
        fill="var(--accent, #e58d58)"
      />
      {/* Discovery compass spark entering the open folio (Find) */}
      <path
        d="M28.5 7L30.2 10.8L34 12.5L30.2 14.2L28.5 18L26.8 14.2L23 12.5L26.8 10.8L28.5 7Z"
        fill="var(--ok, #5fc497)"
      />
    </svg>
  );
}

export function SortArtwork() {
  return (
    <div className="sort-artwork" aria-hidden="true">
      <svg viewBox="0 0 260 196" fill="none">
        <rect
          x="18"
          y="16"
          width="224"
          height="164"
          rx="22"
          fill="var(--surface)"
          stroke="var(--line-strong)"
        />
        <rect x="38" y="38" width="80" height="54" rx="12" fill="var(--surface-2)" />
        <rect x="38" y="102" width="80" height="54" rx="12" fill="var(--accent-soft)" />
        <rect x="128" y="38" width="94" height="118" rx="12" fill="var(--surface-2)" />
        <path
          d="M66 54L69.5 61.5L77 65L69.5 68.5L66 76L62.5 68.5L55 65L62.5 61.5L66 54Z"
          fill="var(--ok)"
        />
        <path
          d="M84 65h22M52 129h10m8-9v18m8-14v10m8-16v22m8-15v8"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M146 66h56M146 82h40M146 98h48"
          stroke="var(--muted)"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />
        <rect x="146" y="114" width="58" height="26" rx="8" fill="var(--accent)" />
        <path
          d="M167 127h16"
          stroke="var(--accent-ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
