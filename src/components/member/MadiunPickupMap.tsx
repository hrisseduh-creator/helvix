"use client";

import { useMemo, useRef, useState } from "react";
import {
  Crosshair,
  ExternalLink,
  Loader2,
  Minus,
  Plus,
  Search,
} from "lucide-react";
import {
  MADIUN_CENTER,
  MADIUN_VIEWBOX,
  buildGoogleMapsPinUrl,
  inferMadiunPickupArea,
  latLngToWorldPixel,
  worldPixelToLatLng,
  type GeoPoint,
} from "@/lib/map";

interface SearchSuggestion {
  placeId: number;
  label: string;
  lat: number;
  lng: number;
}

interface MadiunPickupMapProps {
  selectedPoint: GeoPoint | null;
  onSelectLocation: (payload: {
    lat: number;
    lng: number;
    area: "Kec. Kartoharjo" | "Kec. Manguharjo" | "Kec. Taman";
    suggestedAddress?: string;
  }) => void;
}

const TILE_SIZE = 256;
const MIN_ZOOM = 12;
const MAX_ZOOM = 18;

export function MadiunPickupMap({
  selectedPoint,
  onSelectLocation,
}: MadiunPickupMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    centerPxX: number;
    centerPxY: number;
    moved: boolean;
  } | null>(null);

  const [zoom, setZoom] = useState(15);
  const [mapCenter, setMapCenter] = useState<GeoPoint>(
    selectedPoint ?? MADIUN_CENTER
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);

  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState<number | null>(
    null
  );
  const [lookingUpAddr, setLookingUpAddr] = useState(false);
  const [mapNote, setMapNote] = useState<string | null>(null);
  const [failedTiles, setFailedTiles] = useState<Record<string, boolean>>({});

  const centerWorld = useMemo(
    () => latLngToWorldPixel(mapCenter.lat, mapCenter.lng, zoom),
    [mapCenter.lat, mapCenter.lng, zoom]
  );

  // Grid tile lebar (-3..+3 horizontal, -2..+2 vertikal) agar desktop maupun mobile terisi penuh
  const tiles = useMemo(() => {
    const centerTileX = Math.floor(centerWorld.x / TILE_SIZE);
    const centerTileY = Math.floor(centerWorld.y / TILE_SIZE);
    const maxTile = 2 ** zoom;
    const list: Array<{
      key: string;
      offsetX: number;
      offsetY: number;
      url: string;
    }> = [];

    for (let dx = -3; dx <= 3; dx += 1) {
      for (let dy = -2; dy <= 2; dy += 1) {
        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        if (tx < 0 || ty < 0 || tx >= maxTile || ty >= maxTile) continue;
        const offsetX = tx * TILE_SIZE - centerWorld.x;
        const offsetY = ty * TILE_SIZE - centerWorld.y;
        const key = `${zoom}/${tx}/${ty}`;
        list.push({
          key,
          offsetX,
          offsetY,
          url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
        });
      }
    }
    return list;
  }, [centerWorld.x, centerWorld.y, zoom]);

  const pinOffset = useMemo(() => {
    if (!selectedPoint) return null;
    const px = latLngToWorldPixel(selectedPoint.lat, selectedPoint.lng, zoom);
    return {
      dx: px.x - centerWorld.x,
      dy: px.y - centerWorld.y,
    };
  }, [selectedPoint, centerWorld.x, centerWorld.y, zoom]);

  async function reverseGeocodeAndEmit(
    lat: number,
    lng: number,
    fallbackAddress?: string
  ) {
    const area = inferMadiunPickupArea(lat, lng);
    onSelectLocation({
      lat,
      lng,
      area,
      suggestedAddress: fallbackAddress,
    });

    if (fallbackAddress) {
      return;
    }

    setLookingUpAddr(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=id`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          display_name?: string;
          address?: {
            house_number?: string;
            road?: string;
            residential?: string;
            suburb?: string;
            village?: string;
            neighbourhood?: string;
            city_district?: string;
          };
        };
        const a = data.address;
        const streetPart =
          a?.road && a?.house_number
            ? `${a.road} No. ${a.house_number}`
            : a?.road ?? a?.residential;
        const parts = [
          streetPart,
          a?.neighbourhood,
          a?.village ?? a?.suburb,
          a?.city_district,
          "Kota Madiun",
        ].filter(Boolean);
        const formatted =
          parts.length >= 2
            ? parts.join(", ")
            : data.display_name?.split(",").slice(0, 4).join(", ");
        if (formatted) {
          onSelectLocation({
            lat,
            lng,
            area,
            suggestedAddress: formatted,
          });
        }
      }
    } catch {
      // Abaikan jika offline/timeout; koordinat & area tetap terekam akurat.
    } finally {
      clearTimeout(timer);
      setLookingUpAddr(false);
    }
  }

  async function handleSearchAddress() {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setMapNote(null);
    setSuggestions([]);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        `${q}, Madiun`
      )}&viewbox=${MADIUN_VIEWBOX}&bounded=1&limit=5&addressdetails=1&accept-language=id`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          place_id: number;
          display_name: string;
          lat: string;
          lon: string;
        }>;
        const parsed = rows
          .map((row) => ({
            placeId: row.place_id,
            label: row.display_name.split(",").slice(0, 3).join(", "),
            lat: Number(row.lat),
            lng: Number(row.lon),
          }))
          .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));

        if (parsed.length === 0) {
          setMapNote(
            "Jalan/lokasi tidak ditemukan. Geser dan klik langsung di peta Kota Madiun."
          );
        } else if (parsed.length === 1) {
          const only = parsed[0];
          setMapCenter({ lat: only.lat, lng: only.lng });
          setZoom(17);
          setGpsAccuracyMeters(null);
          void reverseGeocodeAndEmit(only.lat, only.lng, only.label);
        } else {
          setSuggestions(parsed);
        }
      }
    } catch {
      setMapNote("Pencarian alamat gagal terhubung. Klik titik di peta secara manual.");
    } finally {
      clearTimeout(timer);
      setSearching(false);
    }
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button, a, input")) return;
    dragOriginRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      centerPxX: centerWorld.x,
      centerPxY: centerWorld.y,
      moved: false,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragOriginRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.clientX;
    const dy = event.clientY - drag.clientY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    const nextCenter = worldPixelToLatLng(
      drag.centerPxX - dx,
      drag.centerPxY - dy,
      zoom
    );
    setMapCenter(nextCenter);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragOriginRef.current;
    dragOriginRef.current = null;
    if (!drag || drag.moved) return;

    const el = containerRef.current;
    if (!el) return;
    // Hitung tepat relatif terhadap area padding-box (menghindari pergeseran border 1px)
    const rect = el.getBoundingClientRect();
    const innerCenterX = rect.left + el.clientLeft + el.clientWidth / 2;
    const innerCenterY = rect.top + el.clientTop + el.clientHeight / 2;
    const offsetX = event.clientX - innerCenterX;
    const offsetY = event.clientY - innerCenterY;

    const clicked = worldPixelToLatLng(
      centerWorld.x + offsetX,
      centerWorld.y + offsetY,
      zoom
    );
    setMapNote(null);
    setGpsAccuracyMeters(null);
    setSuggestions([]);
    void reverseGeocodeAndEmit(clicked.lat, clicked.lng);
  }

  function handleUseGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMapNote("Browser tidak mendukung GPS. Silakan klik titik di peta.");
      return;
    }
    setLocatingGps(true);
    setMapNote(null);
    setSuggestions([]);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        setGpsAccuracyMeters(acc > 0 ? acc : null);
        setMapCenter({ lat, lng });
        setZoom(acc > 500 ? 15 : 17);
        setLocatingGps(false);
        if (acc > 300) {
          setMapNote(
            `Akurasi GPS perangkat ±${acc} m (perkiraan jaringan/Wi-Fi). Geser dan klik tepat di lokasi rumah Anda pada peta agar akurat.`
          );
        }
        void reverseGeocodeAndEmit(lat, lng);
      },
      () => {
        setLocatingGps(false);
        setMapNote(
          "Izin lokasi GPS ditolak/tidak tersedia. Gunakan kolom cari jalan atau klik langsung titik lokasi Anda di peta."
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-slate-300">
          Pilih Titik Lokasi di Peta Kota Madiun (cari jalan, geser &amp; ketuk
          tepat di lokasi Anda)
        </p>

        {/* Pencarian Alamat / Nama Jalan di Kota Madiun */}
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="mapSearchInput"
              type="text"
              placeholder="Cari nama jalan / kelurahan di Madiun..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearchAddress();
                }
              }}
              className="min-h-[40px] w-full rounded-xl border border-slate-600 bg-[#0F172A] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#10B981] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSearchAddress()}
            disabled={searching}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-[#10B981] hover:text-[#10B981] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              "Cari"
            )}
          </button>
        </div>

        {suggestions.length > 0 ? (
          <div className="divide-y divide-slate-800 rounded-xl border border-slate-600 bg-[#0F172A] text-xs">
            {suggestions.map((s) => (
              <button
                key={s.placeId}
                type="button"
                onClick={() => {
                  setMapCenter({ lat: s.lat, lng: s.lng });
                  setZoom(17);
                  setSuggestions([]);
                  setGpsAccuracyMeters(null);
                  setMapNote(null);
                  void reverseGeocodeAndEmit(s.lat, s.lng, s.label);
                }}
                className="block w-full px-3 py-2 text-left text-slate-200 hover:bg-[#1E293B] hover:text-[#10B981]"
              >
                📍 {s.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Viewport Peta Interaktif */}
      <div
        ref={containerRef}
        id="madiunPickupMap"
        role="application"
        aria-label="Peta interaktif lokasi pickup Kota Madiun"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragOriginRef.current = null;
        }}
        className="relative h-64 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-2xl border border-slate-600 bg-[#0B1324]"
      >
        {/* Grid fallback saat tile offline/lambat */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 [background-image:linear-gradient(to_right,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.18)_1px,transparent_1px)] [background-size:32px_32px]"
        />

        {/* Tile Layer OpenStreetMap */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
          {tiles.map((t) =>
            failedTiles[t.key] ? null : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={t.key}
                src={t.url}
                alt=""
                draggable={false}
                onError={() =>
                  setFailedTiles((prev) => ({ ...prev, [t.key]: true }))
                }
                style={{
                  position: "absolute",
                  left: `${t.offsetX}px`,
                  top: `${t.offsetY}px`,
                  width: `${TILE_SIZE}px`,
                  height: `${TILE_SIZE}px`,
                  maxWidth: "none",
                }}
              />
            )
          )}
        </div>

        {/* Overlay Dark Tint tipis agar pin jelas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-slate-950/10"
        />

        {/* Pin Presisi (ujung jarum tepat di pixel terpilih) */}
        {pinOffset ? (
          <div
            aria-hidden="true"
            style={{
              left: `calc(50% + ${pinOffset.dx}px)`,
              top: `calc(50% + ${pinOffset.dy}px)`,
            }}
            className="pointer-events-none absolute z-10 h-0 w-0"
          >
            {/* Titik persis koordinat */}
            <span className="absolute -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-slate-950 ring-2 ring-[#10B981]" />
            {/* Ujung pin tepat menyentuh (0,0) */}
            <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-full flex flex-col items-center">
              <span className="mb-0.5 whitespace-nowrap rounded-full bg-slate-950/90 px-2 py-0.5 text-[10px] font-bold text-[#10B981] shadow ring-1 ring-[#10B981]">
                Titik Jemput
              </span>
              <svg
                width="30"
                height="38"
                viewBox="0 0 30 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 37C15 37 28 24.4 28 14.5C28 7.04416 22.1797 1 15 1C7.8203 1 2 7.04416 2 14.5C2 24.4 15 37 15 37Z"
                  fill="#10B981"
                  stroke="#020617"
                  strokeWidth="2"
                />
                <circle cx="15" cy="14" r="5" fill="#020617" />
              </svg>
            </div>
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-x-0 bottom-9 flex justify-center px-3">
            <span className="rounded-full bg-slate-950/85 px-3 py-1 text-center text-[11px] font-semibold text-white ring-1 ring-slate-700">
              Ketuk peta untuk menandai lokasi jemput secara akurat
            </span>
          </div>
        )}

        {/* Kontrol Zoom +/- */}
        <div className="absolute right-2.5 top-2.5 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Perbesar peta"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-600 bg-[#0F172A]/95 text-white hover:border-[#10B981]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Perkecil peta"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-600 bg-[#0F172A]/95 text-white hover:border-[#10B981]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Zoom Level & Credit */}
        <div className="pointer-events-none absolute bottom-1.5 left-2.5 rounded bg-slate-950/75 px-2 py-0.5 text-[10px] text-slate-300">
          Zoom {zoom}x • © OpenStreetMap
        </div>
      </div>

      {/* Tombol Gunakan Lokasi Saya persis di bawah peta */}
      <button
        id="gpsLocateBtn"
        type="button"
        onClick={handleUseGps}
        disabled={locatingGps}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#10B981]/50 bg-[#10B981]/15 px-4 py-2 text-xs font-bold text-[#10B981] transition-colors hover:bg-[#10B981]/25 disabled:opacity-60"
      >
        {locatingGps ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Mengambil Lokasi GPS...
          </>
        ) : (
          <>
            <Crosshair className="h-4 w-4" aria-hidden="true" />
            Gunakan Lokasi Saya (GPS)
          </>
        )}
      </button>

      {/* Info Koordinat Pin Terpilih */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-[#0F172A] px-3 py-2 text-[11px]">
        {selectedPoint ? (
          <>
            <span className="font-mono text-emerald-300">
              Pin: {selectedPoint.lat.toFixed(6)}, {selectedPoint.lng.toFixed(6)}
              {gpsAccuracyMeters !== null ? ` (±${gpsAccuracyMeters} m)` : ""}
              {lookingUpAddr ? " • mengambil alamat..." : ""}
            </span>
            <a
              href={buildGoogleMapsPinUrl(selectedPoint.lat, selectedPoint.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#10B981] hover:underline"
            >
              Cek di Google Maps
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </>
        ) : (
          <span className="text-slate-400">
            Ketuk peta atau klik Gunakan Lokasi Saya untuk akurasi tinggi.
          </span>
        )}
      </div>

      {mapNote ? (
        <p className="text-[11px] leading-relaxed text-amber-300">{mapNote}</p>
      ) : null}
    </div>
  );
}
