import type { ReactNode } from 'react';

export function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M8 5.5v13a1 1 0 0 0 1.54.84l10-6.5a1 1 0 0 0 0-1.68l-10-6.5A1 1 0 0 0 8 5.5Z" fill="currentColor" />
    </svg>
  );
}

export function IconPause() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </svg>
  );
}

export function IconRestart() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

function LineIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function IconBuild() {
  return (
    <LineIcon>
      <path d="M4 20h16" />
      <path d="M6 20V9l6-4 6 4v11" />
      <path d="M12 12v4" />
      <path d="M10 14h4" />
    </LineIcon>
  );
}

export function IconBox() {
  return (
    <LineIcon>
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z" />
      <path d="M4 8.5 12 13l8-4.5" />
      <path d="M12 13v7" />
    </LineIcon>
  );
}

export function IconMarket() {
  return (
    <LineIcon>
      <path d="M4 10v9h16v-9" />
      <path d="M3 10l2-6h14l2 6" />
      <path d="M8 19v-5h5v5" />
    </LineIcon>
  );
}

export function IconBank() {
  return (
    <LineIcon>
      <path d="M3 10 12 4l9 6" />
      <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
      <path d="M3 20h18" />
    </LineIcon>
  );
}

export function IconTech() {
  return (
    <LineIcon>
      <path d="M9 3h6" />
      <path d="M10 3v5L5 17a2.5 2.5 0 0 0 2.2 3.5h9.6A2.5 2.5 0 0 0 19 17l-5-9V3" />
      <path d="M7 14h10" />
    </LineIcon>
  );
}

export function IconTrophy() {
  return (
    <LineIcon>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" />
      <path d="M12 13v4M9 20h6M10 20l.5-3h3l.5 3" />
    </LineIcon>
  );
}

export function IconLog() {
  return (
    <LineIcon>
      <path d="M6 4h12v16H6z" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </LineIcon>
  );
}

export function IconClose() {
  return (
    <LineIcon>
      <path d="M6 6l12 12M18 6 6 18" />
    </LineIcon>
  );
}

export function IconLock() {
  return (
    <LineIcon>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V8a4 4 0 0 1 8 0v2" />
    </LineIcon>
  );
}

export function IconSound() {
  return (
    <LineIcon>
      <path d="M4 9.5h3l4-3.5v12l-4-3.5H4z" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
      <path d="M18 6.5a8 8 0 0 1 0 11" />
    </LineIcon>
  );
}

export function IconMute() {
  return (
    <LineIcon>
      <path d="M4 9.5h3l4-3.5v12l-4-3.5H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </LineIcon>
  );
}
