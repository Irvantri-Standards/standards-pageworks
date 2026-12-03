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
      className={`pw-launchpad-paper pointer-events-none ${className}`}
    >
      <g className="pw-launchpad-float">
        <rect x="58" y="58" width="220" height="311" fill="var(--is-color-text-mono)" fillOpacity="0.22" />
        <rect x="50" y="50" width="220" height="311" fill="var(--is-color-bg-surface)" />
        <rect x="50" y="50" width="53" height="5" fill="var(--is-color-brand-accent)" />
        <rect x="103" y="50" width="167" height="5" fill="var(--is-color-brand-deep)" />
        <rect x="72" y="82" width="120" height="12" fill="var(--is-color-brand-deep)" />
        <rect x="72" y="110" width="56" height="5" fill="var(--is-color-brand-primary)" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '300ms' }}
          x="72"
          y="126"
          width="176"
          height="4"
          fill="var(--is-color-border-default)"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '450ms' }}
          x="72"
          y="138"
          width="150"
          height="4"
          fill="var(--is-color-border-default)"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '600ms' }}
          x="72"
          y="150"
          width="164"
          height="4"
          fill="var(--is-color-border-default)"
        />
        <rect x="72" y="176" width="176" height="48" fill="var(--is-color-bg-tint)" />
        <rect x="72" y="176" width="4" height="48" fill="var(--is-color-brand-primary)" />
        <rect x="86" y="190" width="96" height="4" fill="var(--is-color-brand-primary)" />
        <rect x="86" y="202" width="140" height="4" fill="var(--is-color-text-muted)" fillOpacity="0.55" />
        <rect x="72" y="244" width="56" height="5" fill="var(--is-color-brand-primary)" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '750ms' }}
          x="72"
          y="260"
          width="176"
          height="4"
          fill="var(--is-color-border-default)"
        />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '900ms' }}
          x="72"
          y="272"
          width="130"
          height="4"
          fill="var(--is-color-border-default)"
        />
        <text
          x="248"
          y="344"
          textAnchor="end"
          fontFamily="var(--is-font-family-mono)"
          fontSize="11"
          fill="var(--is-color-text-muted)"
        >
          A4
        </text>
      </g>
      <g className="pw-launchpad-float pw-launchpad-float--slow">
        <rect
          x="150"
          y="14"
          width="140"
          height="36"
          rx="4"
          fill="var(--is-color-brand-secondary)"
          stroke="var(--is-color-status-informative-border)"
          strokeWidth="1"
        />
        <text x="164" y="37" fontFamily="var(--is-font-family-mono)" fontSize="12" fill="var(--is-color-border-subtle)">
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
      className={`pw-launchpad-paper pointer-events-none ${className}`}
    >
      <path
        d="M10 296H40V246"
        fill="none"
        stroke="var(--is-color-status-informative-border)"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <g className="pw-launchpad-float pw-launchpad-float--slow">
        <rect x="40" y="100" width="250" height="141" fill="var(--is-color-brand-primary)" />
        <rect x="62" y="124" width="120" height="12" fill="var(--is-color-text-inverse)" />
        <rect
          className="pw-launchpad-draw"
          style={{ animationDelay: '400ms' }}
          x="62"
          y="146"
          width="160"
          height="5"
          fill="var(--is-color-text-inverse)"
          fillOpacity="0.55"
        />
        <rect x="62" y="194" width="22" height="32" fill="var(--is-color-text-inverse)" fillOpacity="0.9" />
        <rect x="92" y="178" width="22" height="48" fill="var(--is-color-text-inverse)" fillOpacity="0.9" />
        <rect x="122" y="204" width="22" height="22" fill="var(--is-color-text-inverse)" fillOpacity="0.9" />
        <rect x="152" y="166" width="22" height="60" fill="var(--is-color-status-informative-border)" />
        <text
          x="272"
          y="230"
          textAnchor="end"
          fontFamily="var(--is-font-family-mono)"
          fontSize="11"
          fill="var(--is-color-border-default)"
        >
          16:9
        </text>
      </g>
      <g className="pw-launchpad-float">
        <rect
          x="200"
          y="262"
          width="60"
          height="60"
          fill="var(--is-color-status-success-bg)"
          stroke="var(--is-color-status-success)"
          strokeWidth="2"
        />
        <path
          d="M216 292l9 9 18-20"
          fill="none"
          stroke="var(--is-color-status-success)"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}
