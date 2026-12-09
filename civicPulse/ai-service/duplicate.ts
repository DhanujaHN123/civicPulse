const EARTH_RADIUS_METERS = 6_371_000;
const DUPLICATE_RADIUS_METERS = 50;

/**
 * Converts degrees to radians.
 *
 * @param degrees - Angle in degrees.
 * @returns Angle in radians.
 */
function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes the great-circle distance in meters between two geographic
 * coordinates using the Haversine formula.
 *
 * @param lat1 - Latitude of the first point in decimal degrees.
 * @param lng1 - Longitude of the first point in decimal degrees.
 * @param lat2 - Latitude of the second point in decimal degrees.
 * @param lng2 - Longitude of the second point in decimal degrees.
 * @returns Distance between the two coordinates in meters.
 */
function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const rLat1 = toRadians(lat1);
  const rLat2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) *
      Math.cos(rLat2) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Checks whether a newly submitted complaint is a spatial and categorical duplicate
 * of any existing complaint within 50 meters.
 *
 * @param newComplaint - New complaint's category and geographic coordinates.
 * @param existing - Array of existing complaints with id, category, and coordinates.
 * @returns The `id` of the first matching duplicate within 50 meters, or `null` if none match.
 */
export function checkDuplicate(
  newComplaint: { category: string; lat: number; lng: number },
  existing: Array<{ id: string; category: string; lat: number; lng: number }>
): string | null {
  if (
    !Number.isFinite(newComplaint.lat) ||
    !Number.isFinite(newComplaint.lng) ||
    !Array.isArray(existing)
  ) {
    return null;
  }

  for (const item of existing) {
    if (item.category !== newComplaint.category) {
      continue;
    }
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) {
      continue;
    }

    const distance = haversineMeters(
      newComplaint.lat,
      newComplaint.lng,
      item.lat,
      item.lng
    );
    if (distance <= DUPLICATE_RADIUS_METERS) {
      return item.id;
    }
  }

  return null;
}
