import { MapId, TeamId } from './types.ts';

export const HERO_BANNER_SRC = '/assets/hero-banner.jpg';

export const MAP_BANNERS: Record<MapId, string> = {
  ascent: '/assets/map-ascent.jpg',
  haven: '/assets/map-haven.jpg',
  bind: '/assets/map-bind.jpg',
};

export interface PlayerVisual {
  portrait: string;
  ringColor: string;
  label: string;
}

export const TEAM_VISUALS: Record<TeamId, { color: string; bgGradient: string; tagline: string; banner: string }> = {
  nova: {
    color: '#ff4655',
    bgGradient: 'linear-gradient(135deg, #d92638 0%, #7d1523 100%)',
    tagline: 'Fake-Heavy Controller Squad',
    banner: '/assets/map-ascent.jpg',
  },
  vipers: {
    color: '#f59e0b',
    bgGradient: 'linear-gradient(135deg, #d97706 0%, #78350f 100%)',
    tagline: 'Operator-Centric Slow Defaults',
    banner: '/assets/map-haven.jpg',
  },
  lotus: {
    color: '#ec4899',
    bgGradient: 'linear-gradient(135deg, #c026d3 0%, #6b21a8 100%)',
    tagline: 'Hyper-Tempo Site Executions',
    banner: '/assets/map-bind.jpg',
  },
};

export const PLAYER_VISUALS: Record<string, PlayerVisual> = {
  Vexx: { portrait: '/assets/vexx.jpg', ringColor: '#ff4655', label: 'Duelist' },
  Kestrel: { portrait: '/assets/kestrel.jpg', ringColor: '#9333ea', label: 'Controller' },
  Sable: { portrait: '/assets/sable.jpg', ringColor: '#00aeef', label: 'Initiator' },
  Orin: { portrait: '/assets/orin.jpg', ringColor: '#10b981', label: 'Sentinel' },
  Mako: { portrait: '/assets/kael.jpg', ringColor: '#f59e0b', label: 'IGL' },
  Kael: { portrait: '/assets/kael.jpg', ringColor: '#f59e0b', label: 'Duelist' },
  Rina: { portrait: '/assets/mina.jpg', ringColor: '#10b981', label: 'Controller' },
  Dusk: { portrait: '/assets/vexx.jpg', ringColor: '#0284c7', label: 'Initiator' },
  Taro: { portrait: '/assets/orin.jpg', ringColor: '#6366f1', label: 'Sentinel' },
  Lyra: { portrait: '/assets/kestrel.jpg', ringColor: '#ea580c', label: 'IGL' },
  Mina: { portrait: '/assets/mina.jpg', ringColor: '#f06414', label: 'Duelist' },
  Sora: { portrait: '/assets/kestrel.jpg', ringColor: '#f97316', label: 'Controller' },
  Zoe: { portrait: '/assets/sable.jpg', ringColor: '#06b6d4', label: 'Initiator' },
  Jules: { portrait: '/assets/orin.jpg', ringColor: '#14b8a6', label: 'Sentinel' },
  Nia: { portrait: '/assets/kael.jpg', ringColor: '#a855f7', label: 'IGL' },
};

export function getPlayerVisual(name: string): PlayerVisual {
  return (
    PLAYER_VISUALS[name] ?? {
      portrait: '/assets/vexx.jpg',
      ringColor: '#006ce0',
      label: 'Agent',
    }
  );
}
