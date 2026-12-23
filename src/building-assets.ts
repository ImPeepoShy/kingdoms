import lumberUrl from '../assets/castle/lumber-I-4x4.png';
import lumberDetail from '../assets/castle/lumber-I-4x4-hi.png';
import lumberShadow from '../assets/castle/lumber-I-4x4-shadow.png';
import quarryUrl from '../assets/castle/quarry-I-4x4.png';
import quarryDetail from '../assets/castle/quarry-I-4x4-hi.png';
import quarryShadow from '../assets/castle/quarry-I-4x4-shadow.png';
import farmUrl from '../assets/castle/farm-I-4x4.png';
import farmDetail from '../assets/castle/farm-I-4x4-hi.png';
import farmShadow from '../assets/castle/farm-I-4x4-shadow.png';
import keepOne from '../assets/castle/keep-nordic-I-12x12.png';
import keepIDetail from '../assets/castle/keep-nordic-I-12x12-hi.png';
import keepIShadow from '../assets/castle/keep-nordic-I-12x12-shadow.png';
import barracksUrl from '../assets/castle/barracks-I-4x4.png';
import barracksDetail from '../assets/castle/barracks-I-4x4-hi.png';
import barracksShadow from '../assets/castle/barracks-I-4x4-shadow.png';
import houseUrl from '../assets/castle/house-I-4x4.png';
import houseDetail from '../assets/castle/house-I-4x4-hi.png';
import houseShadow from '../assets/castle/house-I-4x4-shadow.png';
import keepTwo from '../assets/castle/keep-nordic-II-12x12.png';
import keepIIDetail from '../assets/castle/keep-nordic-II-12x12-hi.png';
import keepIIShadow from '../assets/castle/keep-nordic-II-12x12-shadow.png';
import crops from '../assets/castle/building-details.json';
import type { SpriteCrop } from './sprite-frame.ts';

interface BuildingSprite {
  /** Original compact artwork for menus. */
  url: string;
  detailUrl: string;
  shadowUrl: string;
  crop: SpriteCrop;
  span: number;
  elevation: number;
}

function asset(key: keyof typeof crops, url: string, detailUrl: string, shadowUrl: string): BuildingSprite {
  const keep = key.startsWith('keep');
  return { url, detailUrl, shadowUrl, crop: crops[key], span: keep ? 38 : 9, elevation: keep ? 5.5 : 1.7 };
}

export const buildingSprites = [
  asset('lumber', lumberUrl, lumberDetail, lumberShadow),
  asset('quarry', quarryUrl, quarryDetail, quarryShadow),
  asset('farm', farmUrl, farmDetail, farmShadow),
  asset('keep-I', keepOne, keepIDetail, keepIShadow),
  asset('barracks', barracksUrl, barracksDetail, barracksShadow),
  asset('house', houseUrl, houseDetail, houseShadow),
];
export const upgradedKeep = asset('keep-II', keepTwo, keepIIDetail, keepIIShadow);

export function buildingSprite(type: number, level: number) {
  return type === 3 && level >= 2 ? upgradedKeep : buildingSprites[type];
}
