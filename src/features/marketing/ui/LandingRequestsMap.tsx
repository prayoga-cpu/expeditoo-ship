"use client";

import { useMemo } from "react";
import Map, { Layer, Source } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTheme } from "next-themes";
import { getMapStyle } from "@/lib/map-styles";
import type { RecentRequest } from "@/server/dto/recent-requests.dto";

type Point = { lat: number; lng: number };
type Drawn = RecentRequest & { pickupPoint: Point; dropoffPoint: Point };

/** A request with both towns placed; one without a pin has nothing to draw. */
export const isDrawable = (item: RecentRequest): item is Drawn =>
  item.pickupPoint !== null && item.dropoffPoint !== null;

/** `[[west, south], [east, north]]` around every town drawn. */
function boundsOf(items: Drawn[]): [[number, number], [number, number]] {
  const points = items.flatMap((item) => [item.pickupPoint, item.dropoffPoint]);
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

/**
 * The trajets of « Demandes récentes » on a small map
 * (landing_2026_11_spec.md §4.5). A picture, not a tool: no pan, no zoom, no
 * pin to press — each town is a point rounded to about ten kilometres, and the
 * cards beside it are where a visitor reads and opens a request.
 *
 * Loaded on its own (`next/dynamic`, no SSR) and only once the section is
 * near the screen, so the home page does not pay for MapLibre on first paint.
 */
export default function LandingRequestsMap({
  items,
  label,
}: {
  items: RecentRequest[];
  label: string;
}) {
  const { resolvedTheme } = useTheme();
  const drawn = useMemo(() => items.filter(isDrawable), [items]);

  const routes = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: drawn.map((item) => ({
        type: "Feature" as const,
        properties: {},
        geometry: {
          type: "LineString" as const,
          coordinates: [
            [item.pickupPoint.lng, item.pickupPoint.lat],
            [item.dropoffPoint.lng, item.dropoffPoint.lat],
          ],
        },
      })),
    }),
    [drawn]
  );

  const towns = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: drawn.flatMap((item) =>
        (["pickupPoint", "dropoffPoint"] as const).map((end) => ({
          type: "Feature" as const,
          properties: { end: end === "pickupPoint" ? "pickup" : "dropoff" },
          geometry: {
            type: "Point" as const,
            coordinates: [item[end].lng, item[end].lat],
          },
        }))
      ),
    }),
    [drawn]
  );

  if (drawn.length === 0) return null;

  return (
    <div
      role="img"
      aria-label={label}
      className="h-[220px] w-full overflow-hidden rounded-[22px] border border-[var(--h-line)] sm:h-[320px]"
    >
      <Map
        initialViewState={{
          bounds: boundsOf(drawn),
          // More room below: the credit sits on the bottom edge.
          fitBoundsOptions: { padding: { top: 40, right: 40, bottom: 56, left: 40 }, maxZoom: 7 },
        }}
        mapStyle={getMapStyle(resolvedTheme === "dark")}
        interactive={false}
        attributionControl={{ compact: true }}
        // The compact credit opens itself and closes on the first gesture —
        // which never comes on a map nobody can move, so on a phone it sat
        // over the southern towns. Folded here; its button still opens it.
        onLoad={(event) => {
          const credit = event.target.getContainer().querySelector(".maplibregl-ctrl-attrib");
          credit?.classList.remove("maplibregl-compact-show");
          credit?.removeAttribute("open");
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <Source id="recent-routes" type="geojson" data={routes}>
          <Layer
            id="recent-routes-line"
            type="line"
            paint={{ "line-color": "#076be3", "line-width": 2, "line-dasharray": [2, 2] }}
          />
        </Source>
        <Source id="recent-towns" type="geojson" data={towns}>
          <Layer
            id="recent-towns-dot"
            type="circle"
            paint={{
              "circle-radius": 5,
              "circle-color": ["match", ["get", "end"], "pickup", "#ffffff", "#076be3"],
              "circle-stroke-color": "#076be3",
              "circle-stroke-width": 2,
            }}
          />
        </Source>
      </Map>
    </div>
  );
}
