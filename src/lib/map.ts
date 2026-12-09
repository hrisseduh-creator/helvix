export interface GeoPoint {
  lat: number;
  lng: number;
}

export const MADIUN_CENTER: GeoPoint = {
  lat: -7.6298,
  lng: 111.5239,
};

/**
 * Bounding box Kota Madiun (west, north, east, south) untuk pencarian Nominatim.
 */
export const MADIUN_VIEWBOX = "111.46,-7.57,111.58,-7.69";

const TILE_SIZE = 256;

export function latLngToWorldPixel(
  lat: number,
  lng: number,
  zoom: number
): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y =
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

export function worldPixelToLatLng(
  px: number,
  py: number,
  zoom: number
): GeoPoint {
  const scale = TILE_SIZE * 2 ** zoom;
  const lng = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

export function inferMadiunPickupArea(
  lat: number,
  lng: number
): "Kec. Kartoharjo" | "Kec. Manguharjo" | "Kec. Taman" {
  if (lat <= -7.6365) {
    return "Kec. Taman";
  }
  if (lng < 111.5215) {
    return "Kec. Manguharjo";
  }
  return "Kec. Kartoharjo";
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function isValidMadiunCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -8.3 &&
    lat <= -7.0 &&
    lng >= 110.8 &&
    lng <= 112.2
  );
}
