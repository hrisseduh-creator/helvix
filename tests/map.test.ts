import assert from "node:assert/strict";
import test from "node:test";
import {
  MADIUN_CENTER,
  buildGoogleMapsPinUrl,
  inferMadiunPickupArea,
  isValidMadiunCoord,
  latLngToWorldPixel,
  worldPixelToLatLng,
} from "../src/lib/map";

test("latLngToWorldPixel dan worldPixelToLatLng round-trip di koordinat Madiun", () => {
  const px = latLngToWorldPixel(MADIUN_CENTER.lat, MADIUN_CENTER.lng, 15);
  const back = worldPixelToLatLng(px.x, px.y, 15);

  assert.ok(Math.abs(back.lat - MADIUN_CENTER.lat) < 0.0001);
  assert.ok(Math.abs(back.lng - MADIUN_CENTER.lng) < 0.0001);
});

test("inferMadiunPickupArea mendeteksi kecamatan Kota Madiun", () => {
  assert.equal(inferMadiunPickupArea(-7.6194, 111.5318), "Kec. Kartoharjo");
  assert.equal(inferMadiunPickupArea(-7.6298, 111.515), "Kec. Manguharjo");
  assert.equal(inferMadiunPickupArea(-7.6442, 111.5284), "Kec. Taman");
});

test("buildGoogleMapsPinUrl dan isValidMadiunCoord memvalidasi koordinat Madiun", () => {
  assert.equal(
    buildGoogleMapsPinUrl(-7.6298, 111.5239),
    "https://maps.google.com/?q=-7.629800,111.523900"
  );
  assert.equal(isValidMadiunCoord(-7.6298, 111.5239), true);
  assert.equal(isValidMadiunCoord(0, 0), false);
  assert.equal(isValidMadiunCoord("abc", 111.5), false);
});
