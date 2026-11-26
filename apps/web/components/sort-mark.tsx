export function SortMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#263c73" />
      <rect x="9" y="9" width="9" height="9" rx="2.5" fill="#ffcc79" />
      <rect x="22" y="9" width="9" height="9" rx="2.5" fill="#d7e0ff" />
      <rect x="9" y="22" width="9" height="9" rx="2.5" fill="#d7e0ff" />
      <circle cx="26.5" cy="26.5" r="4.5" fill="#ff9e83" />
    </svg>
  );
}

export function SortArtwork() {
  return (
    <div className="sort-artwork" aria-hidden="true">
      <svg viewBox="0 0 260 214" fill="none">
        <rect x="21" y="25" width="218" height="163" rx="23" fill="#fefcff" stroke="#bfcbea" />
        <rect x="40" y="46" width="76" height="57" rx="12" fill="#dce5fc" />
        <rect x="40" y="111" width="76" height="57" rx="12" fill="#f9e3b9" />
        <rect x="124" y="46" width="96" height="122" rx="12" fill="#e9edf8" />
        <path d="M60 85l13-17 12 12 11-8 8 13H60Z" fill="#465d99" />
        <circle cx="94" cy="65" r="5" fill="#f7ab82" />
        <path d="M57 140h7m6-11v22m8-17v12m8-21v30m8-22v14m8-7h4" stroke="#76501e" strokeWidth="3" strokeLinecap="round" />
        <path d="M145 81h51m-51 12h35" stroke="#778ab7" strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(-11 184 134)">
          <rect x="154" y="110" width="60" height="49" rx="12" fill="#263c73" />
          <path d="M184 121v26m-13-13h26" stroke="#ffcc79" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M229 25v15m-7-7h15M24 169v18m-9-9h18" stroke="#a6523d" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
