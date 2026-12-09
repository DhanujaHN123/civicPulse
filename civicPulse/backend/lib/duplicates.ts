import type { ComplaintLocation } from './types.js';

const EARTH_RADIUS_METERS = 6_371_000;

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function distanceMeters(a: Pick<ComplaintLocation, 'lat' | 'lng'>, b: Pick<ComplaintLocation, 'lat' | 'lng'>): number {
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function findDuplicate(
  incoming: Pick<ComplaintLocation, 'category' | 'lat' | 'lng'>,
  existing: ComplaintLocation[],
  radiusMeters = 50,
): ComplaintLocation | null {
  return existing.find((item) =>
    item.category === incoming.category && distanceMeters(incoming, item) < radiusMeters,
  ) ?? null;
}
