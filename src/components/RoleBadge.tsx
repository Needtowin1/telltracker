import { Crosshair, Radar, Shield, Sparkles, Wind } from 'lucide-react';
import React from 'react';
import { getPlayerVisual } from '../core/assets.ts';

export type PlayerRole = 'Duelist' | 'Controller' | 'Initiator' | 'Sentinel' | 'IGL';

interface RoleBadgeProps {
  role: PlayerRole | string;
  size?: 'sm' | 'md';
  tone?: 'dark' | 'light';
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, size = 'md', tone = 'dark' }) => {
  const iconCls = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';
  const boxCls = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const ringCls =
    tone === 'dark'
      ? 'border-[#151c28] text-[#151c28] bg-white/80'
      : 'border-white/70 text-white bg-white/10';

  const Icon =
    role === 'Duelist'
      ? Crosshair
      : role === 'Controller'
        ? Wind
        : role === 'Initiator'
          ? Radar
          : role === 'Sentinel'
            ? Shield
            : Sparkles;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] ${boxCls} ${ringCls}`}
      title={role}
    >
      <Icon className={iconCls} strokeWidth={2.4} />
    </span>
  );
};

interface PlayerAvatarProps {
  name: string;
  size?: number;
  ringColorOverride?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  size = 54,
  ringColorOverride,
}) => {
  const vis = getPlayerVisual(name);
  const ring = ringColorOverride ?? vis.ringColor;
  return (
    <div
      className="relative shrink-0 rounded-full p-[3px] shadow-[0_6px_14px_-6px_rgba(21,28,40,0.45)]"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${ring}, ${ring}bb)`,
      }}
    >
      <div className="h-full w-full overflow-hidden rounded-full bg-white p-[1.5px]">
        <img
          src={vis.portrait}
          alt={name}
          className="h-full w-full rounded-full object-cover object-top"
          loading="lazy"
        />
      </div>
    </div>
  );
};

interface SkewBarProps {
  valuePct: number;
  /** Optional relative fill override (0..100) for Overwatch-style normalized emphasis */
  fillPct?: number;
  color: 'orange' | 'blue' | 'red' | 'emerald';
  height?: number;
}

export const SkewBar: React.FC<SkewBarProps> = ({
  valuePct,
  fillPct,
  color,
  height = 14,
}) => {
  const width = Math.max(4, Math.min(100, fillPct ?? valuePct));
  const bg =
    color === 'orange'
      ? 'linear-gradient(90deg, #f06414 0%, #ff822e 100%)'
      : color === 'blue'
        ? 'linear-gradient(90deg, #005fcc 0%, #0a84ff 100%)'
        : color === 'red'
          ? 'linear-gradient(90deg, #d92638 0%, #ff4655 100%)'
          : 'linear-gradient(90deg, #059669 0%, #10b981 100%)';

  return (
    <div
      className="bar-track relative w-full overflow-hidden p-[2px]"
      style={{ height }}
    >
      <div
        className="bar-skew-right h-full transition-all duration-500"
        style={{ width: `${width}%`, background: bg }}
      />
    </div>
  );
};
