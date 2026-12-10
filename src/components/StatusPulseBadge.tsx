/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export type AssetPulseStatus = 'ready' | 'rendering' | 'queued' | 'failed' | 'idle' | 'free';

interface StatusPulseBadgeProps {
  status?: string;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const STATUS_STYLE_MAP: Record<
  AssetPulseStatus,
  { wrap: string; ping: string; dot: string; defaultLabel: string; animate: boolean }
> = {
  ready: {
    wrap: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    ping: 'bg-emerald-400',
    dot: 'bg-emerald-400',
    defaultLabel: 'READY',
    animate: true,
  },
  rendering: {
    wrap: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
    ping: 'bg-amber-400',
    dot: 'bg-amber-400',
    defaultLabel: 'RENDERING',
    animate: true,
  },
  queued: {
    wrap: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    ping: 'bg-cyan-400',
    dot: 'bg-cyan-400',
    defaultLabel: 'QUEUED',
    animate: true,
  },
  failed: {
    wrap: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
    ping: 'bg-rose-400',
    dot: 'bg-rose-500',
    defaultLabel: 'FAILED',
    animate: false,
  },
  free: {
    wrap: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
    ping: 'bg-emerald-400',
    dot: 'bg-emerald-400',
    defaultLabel: '0 KČ · ZDARMA',
    animate: true,
  },
  idle: {
    wrap: 'border-zinc-700 bg-zinc-900/70 text-zinc-400',
    ping: 'bg-zinc-400',
    dot: 'bg-zinc-400',
    defaultLabel: 'IDLE',
    animate: false,
  },
};

export const StatusPulseBadge: React.FC<StatusPulseBadgeProps> = ({
  status = 'ready',
  label,
  size = 'sm',
  className = '',
}) => {
  const normalized = (status || 'ready').toLowerCase();
  const key: AssetPulseStatus =
    normalized === 'rendering'
      ? 'rendering'
      : normalized === 'queued'
      ? 'queued'
      : normalized === 'failed'
      ? 'failed'
      : normalized === 'free'
      ? 'free'
      : normalized === 'idle'
      ? 'idle'
      : 'ready';

  const cfg = STATUS_STYLE_MAP[key];

  return (
    <span
      data-testid={`status-pulse-${key}`}
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-bold uppercase tracking-wide shrink-0 ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${cfg.wrap} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {cfg.animate && (
          <span
            className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${cfg.ping}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${cfg.dot}`} />
      </span>
      <span>{label || cfg.defaultLabel}</span>
    </span>
  );
};
