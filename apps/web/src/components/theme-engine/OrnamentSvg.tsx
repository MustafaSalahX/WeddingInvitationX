import React from 'react';
import type { ThemeOrnaments } from '@re/shared';

interface DividerProps {
  style?: ThemeOrnaments['dividerStyle'];
  inverted?: boolean;
  small?: boolean;
  className?: string;
}

export function OrnateDivider({
  style = 'flourish',
  inverted = false,
  small = false,
  className = '',
}: DividerProps): React.JSX.Element {
  const baseClass = [
    'ornate-flourish',
    inverted ? 'ornate-flourish-inverted' : '',
    small ? 'ornate-flourish-sm' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (style === 'line') {
    return (
      <div className={baseClass} aria-hidden="true">
        <svg viewBox="0 0 320 16" fill="none">
          <line
            x1="16"
            y1="8"
            x2="304"
            y2="8"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.65"
          />
          <circle cx="160" cy="8" r="2.2" fill="currentColor" />
        </svg>
      </div>
    );
  }

  if (style === 'minimal') {
    return (
      <div className={baseClass} aria-hidden="true">
        <svg viewBox="0 0 260 20" fill="none">
          <line
            x1="10"
            y1="10"
            x2="112"
            y2="10"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.7"
          />
          <circle cx="122" cy="10" r="1.5" fill="currentColor" />
          <circle cx="130" cy="10" r="2.3" fill="currentColor" />
          <circle cx="138" cy="10" r="1.5" fill="currentColor" />
          <line
            x1="148"
            y1="10"
            x2="250"
            y2="10"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.7"
          />
        </svg>
      </div>
    );
  }

  if (style === 'diamond') {
    return (
      <div className={baseClass} aria-hidden="true">
        <svg viewBox="0 0 320 26" fill="none">
          <line x1="8" y1="13" x2="128" y2="13" stroke="currentColor" strokeWidth="1" />
          <path
            d="M138 13 L145 7 L152 13 L145 19 Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <path d="M160 4 L167 13 L160 22 L153 13 Z" fill="currentColor" />
          <path
            d="M168 13 L175 7 L182 13 L175 19 Z"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <line x1="192" y1="13" x2="312" y2="13" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  // Default: 'flourish' (matches legacy-static/index.html exact SVG)
  if (small) {
    return (
      <div className={baseClass} aria-hidden="true">
        <svg viewBox="0 0 260 24" fill="none">
          <line x1="0" y1="12" x2="96" y2="12" stroke="currentColor" strokeWidth="1" />
          <path
            d="M104 12 C112 4, 120 4, 130 12 C140 20, 148 20, 156 12"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M122 12 C126 7, 134 7, 138 12 C134 17, 126 17, 122 12 Z"
            fill="currentColor"
          />
          <line x1="164" y1="12" x2="260" y2="12" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  return (
    <div className={baseClass} aria-hidden="true">
      <svg viewBox="0 0 320 28" fill="none">
        <line x1="6" y1="16" x2="122" y2="16" stroke="currentColor" strokeWidth="1" />
        <circle cx="127" cy="16" r="1.8" fill="currentColor" />
        <path
          d="M132 16 C142 4, 152 4, 160 15 C168 4, 178 4, 188 16"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M148 16 C153 22, 167 22, 172 16"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path d="M160 5 L163 11 L160 17 L157 11 Z" fill="currentColor" />
        <circle cx="193" cy="16" r="1.8" fill="currentColor" />
        <line x1="198" y1="16" x2="314" y2="16" stroke="currentColor" strokeWidth="1" />
      </svg>
    </div>
  );
}

export function GeometricArchOverlay({
  opacity = 0.8,
}: {
  opacity?: number;
}): React.JSX.Element {
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-28 w-full"
      viewBox="0 0 460 112"
      preserveAspectRatio="none"
      fill="none"
      style={{ opacity, color: 'var(--champagne)' }}
      aria-hidden="true"
    >
      <path
        d="M12 108 C88 22, 170 18, 230 88 C290 18, 372 22, 448 108"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />
      <path
        d="M32 110 C102 38, 176 34, 230 96 C284 34, 358 38, 428 110"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="4 4"
        strokeOpacity="0.45"
      />
      <path
        d="M230 74 L236 86 L230 98 L224 86 Z"
        fill="currentColor"
        fillOpacity="0.7"
      />
    </svg>
  );
}
