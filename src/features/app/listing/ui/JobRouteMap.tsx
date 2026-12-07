"use client";

import { useMemo, useRef } from "react";
import Map, {
  Layer,
  Marker,
  NavigationControl,
  Source,
  type MapRef,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { getMapStyle } from "@/lib/map-styles";

export interface RoutePins {
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  pickupCity: string;
  dropoffCity: string;
}

/**
 * The job's route, drawn: pickup and delivery pinned on a map with the line
 * between them (ticket #NCBCGEFJ, « the mission on the left, a map with the
 * route on the right »). A straight line, not a road: it answers « how far, and
 * which way », which is what a driver weighing a bid wants from it, and costs
 * no routing call.
 *
 * The pins are whatever the viewer's projection allows — rounded to about a
 * kilometre for a driver who is not yet approved (`listing-view.ts`) — so this
 * never needs to know who is looking. A job with no pin has nothing to draw and
 * the page does not mount this at all.
 */
export function JobRouteMap({ pins, className }: { pins: RoutePins; className?: string }) {
  const t = useTranslations("myJobs.detail.map");
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const mapRef = useRef<MapRef>(null);

  const frame = () =>
    mapRef.current?.fitBounds(
      [
        [Math.min(pins.pickupLng, pins.dropoffLng), Math.min(pins.pickupLat, pins.dropoffLat)],
        [Math.max(pins.pickupLng, pins.dropoffLng), Math.max(pins.pickupLat, pins.dropoffLat)],
      ],
      { padding: 48, maxZoom: 12, duration: 0 }
    );

  const route = useMemo(
    () => ({
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [pins.pickupLng, pins.pickupLat],
          [pins.dropoffLng, pins.dropoffLat],
        ],
      },
    }),
    [pins]
  );

  return (
    <div
      className={cn("relative overflow-hidden rounded-lg border", className)}
      role="img"
      aria-label={t("label", { from: pins.pickupCity, to: pins.dropoffCity })}
    >
      <Map
        ref={mapRef}
        initialViewState={{ longitude: pins.pickupLng, latitude: pins.pickupLat, zoom: 6 }}
        mapStyle={getMapStyle(isDark)}
        style={{ width: "100%", height: "100%" }}
        attributionControl={{ compact: true }}
        onLoad={frame}
      >
        <NavigationControl position="top-right" showCompass={false} />
        <Source id="job-route" type="geojson" data={route}>
          <Layer
            id="job-route-line"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{
              "line-color": isDark ? "#7aa7ff" : "#2563eb",
              "line-width": 3,
              "line-dasharray": [2, 1.5],
            }}
          />
        </Source>
        <Marker longitude={pins.pickupLng} latitude={pins.pickupLat} anchor="bottom">
          <EndTag tone="from" label={pins.pickupCity} />
        </Marker>
        <Marker longitude={pins.dropoffLng} latitude={pins.dropoffLat} anchor="bottom">
          <EndTag tone="to" label={pins.dropoffCity} />
        </Marker>
      </Map>
    </div>
  );
}

function EndTag({ tone, label }: { tone: "from" | "to"; label: string }) {
  return (
    <span
      className={cn(
        "block max-w-[9rem] truncate rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm",
        tone === "from"
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background text-foreground"
      )}
    >
      {label}
    </span>
  );
}
