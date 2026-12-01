import React from 'react';

export function IslamicCrest({className = 'w-6 h-6'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        transform="rotate(45 20 20)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <circle cx="20" cy="20" r="3.5" fill="#7A1724" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export function IslamicDivider({dark = false}: {dark?: boolean}) {
  const lineColor = dark ? 'bg-[#E8C86E]/35' : 'bg-[#0A2E22]/15';
  const iconColor = dark ? 'text-[#E8C86E]' : 'text-[#B88B28]';
  return (
    <div
      className="flex items-center justify-center gap-4 my-4"
      aria-hidden="true"
    >
      <div className={`h-px w-16 ${lineColor}`} />
      <IslamicCrest className={`w-5 h-5 ${iconColor}`} />
      <div className={`h-px w-16 ${lineColor}`} />
    </div>
  );
}

export function IslamicArchMotif({
  className = 'w-12 h-6',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 30C18 30 28 18 40 4C52 18 62 30 76 30"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="40" cy="18" r="2.4" fill="#7A1724" />
    </svg>
  );
}
