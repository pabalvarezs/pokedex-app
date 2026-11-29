interface DexNavigationIconProps {
  /** Tamaño del icono dentro del enlace (tailwind: `h-5 w-5`). */
  className?: string;
}

const SHARED_STYLE = `
    .dex-icon .dex-arrow, .dex-icon .dex-core, .dex-icon .dex-ring { transform-box: fill-box; transform-origin: center; transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), filter 220ms ease; }
`;

/** Flecha anterior: Pokéball con la punta mirando a la izquierda. */
export function DexPreviousIcon({ className = "" }: DexNavigationIconProps) {
  return (
    <svg
      className={`dex-icon dex-previous ${className}`.trim()}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      overflow="visible"
    >
      <style>{`
    ${SHARED_STYLE}
    .dex-icon:hover .dex-arrow, .dex-btn:hover .dex-previous .dex-arrow { transform: translateX(-4px); filter: drop-shadow(0 0 3px #FFFFFF); }
    .dex-icon:hover .dex-core, .dex-btn:hover .dex-previous .dex-core { transform: scale(1.12); filter: drop-shadow(0 0 6px #00E5FF); }
    .dex-icon:hover .dex-ring, .dex-btn:hover .dex-previous .dex-ring { transform: rotate(-5deg); }
      `}</style>
      <g className="dex-ring" fill="none" strokeLinecap="round">
        <path d="M39 8 A24 24 0 0 1 62 27" stroke="#DC0A2D" strokeWidth="4" />
        <path d="M62 37 A24 24 0 0 1 39 56" stroke="#DC0A2D" strokeWidth="4" />
        <path d="M39 56 A24 24 0 0 1 16 37" stroke="#74747C" strokeWidth="4" />
        <path d="M16 27 A24 24 0 0 1 39 8" stroke="#74747C" strokeWidth="4" />
        <path d="M51 12 L55 16" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M23 48 L27 52" stroke="#DC0A2D" strokeWidth="1.5" />
      </g>
      <g className="dex-core">
        <circle cx="39" cy="32" r="14" fill="#2A2A2E" stroke="#DC0A2D" strokeWidth="2" />
        <circle cx="39" cy="32" r="9" fill="#17191E" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="39" cy="32" r="5" fill="#00E5FF" />
        <circle cx="37.5" cy="30.5" r="1.6" fill="#FFFFFF" />
      </g>
      <g className="dex-arrow">
        <path
          d="M9 32 L27 18 L27 26 L35 26 L35 38 L27 38 L27 46 Z"
          fill="#FFFFFF"
          stroke="#2A2A2E"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M12 32 L25 22" fill="none" stroke="#DC0A2D" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Flecha siguiente: el mismo icono reflejado, con la punta a la derecha. */
export function DexNextIcon({ className = "" }: DexNavigationIconProps) {
  return (
    <svg
      className={`dex-icon dex-next ${className}`.trim()}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      overflow="visible"
    >
      <style>{`
    ${SHARED_STYLE}
    .dex-icon:hover .dex-arrow, .dex-btn:hover .dex-next .dex-arrow { transform: translateX(4px); filter: drop-shadow(0 0 3px #FFFFFF); }
    .dex-icon:hover .dex-core, .dex-btn:hover .dex-next .dex-core { transform: scale(1.12); filter: drop-shadow(0 0 6px #00E5FF); }
    .dex-icon:hover .dex-ring, .dex-btn:hover .dex-next .dex-ring { transform: rotate(5deg); }
      `}</style>
      <g transform="translate(64 0) scale(-1 1)">
        <g className="dex-ring" fill="none" strokeLinecap="round">
          <path d="M39 8 A24 24 0 0 1 62 27" stroke="#DC0A2D" strokeWidth="4" />
          <path d="M62 37 A24 24 0 0 1 39 56" stroke="#DC0A2D" strokeWidth="4" />
          <path d="M39 56 A24 24 0 0 1 16 37" stroke="#74747C" strokeWidth="4" />
          <path d="M16 27 A24 24 0 0 1 39 8" stroke="#74747C" strokeWidth="4" />
          <path d="M51 12 L55 16" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M23 48 L27 52" stroke="#DC0A2D" strokeWidth="1.5" />
        </g>
        <g className="dex-core">
          <circle cx="39" cy="32" r="14" fill="#2A2A2E" stroke="#DC0A2D" strokeWidth="2" />
          <circle cx="39" cy="32" r="9" fill="#17191E" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx="39" cy="32" r="5" fill="#00E5FF" />
          <circle cx="37.5" cy="30.5" r="1.6" fill="#FFFFFF" />
        </g>
        <g className="dex-arrow">
          <path
            d="M9 32 L27 18 L27 26 L35 26 L35 38 L27 38 L27 46 Z"
            fill="#FFFFFF"
            stroke="#2A2A2E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 32 L25 22" fill="none" stroke="#DC0A2D" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  );
}
