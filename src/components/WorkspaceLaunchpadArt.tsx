import React from 'react';

export function LaunchpadGridPattern({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      <defs>
        <pattern
          id="pw-launchpad-grid"
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path d="M40 0H0V40" fill="none" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pw-launchpad-grid)" />
    </svg>
  );
}

export function LaunchpadA4SheetArt({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 300 380"
      className={`pointer-events-none ${className}`}
    >
      <g className="pw-launchpad-float">
        <rect x="58" y="58" width="220" height="311" fill="#000000" fillOpacity="0.22" />
        <rect x="50" y="50" width="220" height="311" fill="#FFFFFF" />
        <rect x="50" y="50" width="53" height="5" fill="#DE0029" />
        <rect x="103" y="50" width="167" height="5" fill="#092B55" />
        <rect x="72" y="82" width="120" height="12" fill="#092B55" />
        <rect x="72" y="110" width="56" height="5" fill="#074C96" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '300ms' }}
          x="72"
          y="126"
          width="176"
          height="4"
          fill="#CBD5E1"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '450ms' }}
          x="72"
          y="138"
          width="150"
          height="4"
          fill="#CBD5E1"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '600ms' }}
          x="72"
          y="150"
          width="164"
          height="4"
          fill="#CBD5E1"
        />
        <rect x="72" y="176" width="176" height="48" fill="#EFF6FF" />
        <rect x="72" y="176" width="4" height="48" fill="#074C96" />
        <rect x="86" y="190" width="96" height="4" fill="#074C96" />
        <rect x="86" y="202" width="140" height="4" fill="#94A3B8" />
        <rect x="72" y="244" width="56" height="5" fill="#074C96" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '750ms' }}
          x="72"
          y="260"
          width="176"
          height="4"
          fill="#CBD5E1"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '900ms' }}
          x="72"
          y="272"
          width="130"
          height="4"
          fill="#CBD5E1"
        />
        <text
          x="248"
          y="344"
          textAnchor="end"
          fontFamily="Noto Sans Mono, monospace"
          fontSize="11"
          fill="#5F6C7E"
        >
          A4
        </text>
      </g>
      <g className="pw-launchpad-float pw-launchpad-float--slow">
        <rect x="150" y="14" width="140" height="36" rx="4" fill="#102F60" stroke="#66B2FF" strokeWidth="1" />
        <text x="164" y="37" fontFamily="Noto Sans Mono, monospace" fontSize="12" fill="#E2E8F0">
          DOC-001 · v1.0.0
        </text>
      </g>
    </svg>
  );
}

export function LaunchpadSlideArt({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 300 380"
      className={`pointer-events-none ${className}`}
    >
      <path d="M10 296H40V246" fill="none" stroke="#66B2FF" strokeWidth="2" strokeDasharray="4 4" />
      <g className="pw-launchpad-float pw-launchpad-float--slow">
        <rect x="40" y="100" width="250" height="141" fill="#074C96" />
        <rect x="62" y="124" width="120" height="12" fill="#FFFFFF" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '400ms' }}
          x="62"
          y="146"
          width="160"
          height="5"
          fill="#FFFFFF"
          fillOpacity="0.55"
        />
        <rect x="62" y="194" width="22" height="32" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="92" y="178" width="22" height="48" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="122" y="204" width="22" height="22" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="152" y="166" width="22" height="60" fill="#66B2FF" />
        <text
          x="272"
          y="230"
          textAnchor="end"
          fontFamily="Noto Sans Mono, monospace"
          fontSize="11"
          fill="#CBD5E1"
        >
          16:9
        </text>
      </g>
      <g className="pw-launchpad-float">
        <rect x="200" y="262" width="60" height="60" fill="#ECFDF3" stroke="#166534" strokeWidth="2" />
        <path d="M216 292l9 9 18-20" fill="none" stroke="#166534" strokeWidth="4" />
      </g>
    </svg>
  );
}
