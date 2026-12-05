import { AvatarOption, FrameOption } from '../types/game';

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'astrolabe',
    name: 'Brass Astrolabe',
    imageUrl: '/src/assets/images/avatar_astrolabe_1796455950993.jpg',
    accentHex: '#F59E0B',
    cost: 0,
  },
  {
    id: 'prism',
    name: 'Emerald Octahedron',
    imageUrl: '/src/assets/images/avatar_prism_1796455951277.jpg',
    accentHex: '#10B981',
    cost: 120,
  },
  {
    id: 'abacus',
    name: 'Clockwork Abacus',
    imageUrl: '/src/assets/images/avatar_abacus_1796455951403.jpg',
    accentHex: '#3B82F6',
    cost: 200,
  },
  {
    id: 'sigma',
    name: 'Sigma Crest',
    accentHex: '#EAB308',
    cost: 0,
  },
  {
    id: 'fibonacci',
    name: 'Golden Spiral',
    accentHex: '#F97316',
    cost: 150,
  },
  {
    id: 'tesseract',
    name: 'Obsidian Cube',
    accentHex: '#38BDF8',
    cost: 260,
  },
];

export const FRAME_OPTIONS: FrameOption[] = [
  {
    id: 'slate',
    name: 'Slate Rim',
    borderClass: 'border-slate-500/70',
    ringColor: '#64748B',
    cost: 0,
  },
  {
    id: 'brass',
    name: 'Gilded Brass',
    borderClass: 'border-amber-400',
    ringColor: '#F59E0B',
    cost: 100,
  },
  {
    id: 'emerald',
    name: 'Axiom Emerald',
    borderClass: 'border-emerald-400',
    ringColor: '#10B981',
    cost: 180,
  },
  {
    id: 'cobalt',
    name: 'Meridian Cobalt',
    borderClass: 'border-sky-400',
    ringColor: '#38BDF8',
    cost: 240,
  },
];

export const TITLE_TAGS: { id: string; label: string; cost: number }[] = [
  { id: 'Apprentice', label: 'Apprentice', cost: 0 },
  { id: 'Number Smith', label: 'Number Smith', cost: 80 },
  { id: 'Grand Calculator', label: 'Grand Calculator', cost: 160 },
  { id: 'Vault Architect', label: 'Vault Architect', cost: 280 },
  { id: 'Apex Theorist', label: 'Apex Theorist', cost: 400 },
];
