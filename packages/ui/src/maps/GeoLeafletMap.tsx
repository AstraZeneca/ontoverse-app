"use client";

import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import Box from "@mui/material/Box";
import {
  CircleMarker,
  MapContainer,
  Pane,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import type {
  GeoMapMarker,
  GeoMapDirectedConnection,
} from "@ontoverse/core";

export type { GeoMapDirectedConnection } from "@ontoverse/core";
import "leaflet/dist/leaflet.css";

/** Whole-world default view when the host does not supply center/zoom. */
const DEFAULT_CENTER: [number, number] = [20, 0];
const DEFAULT_ZOOM = 2;

const CONNECTION_EDGE_COLOR = "#8c0f61";
const CONNECTION_EDGE_SELECTED_COLOR = "#2563eb";

const MARKER_COLORS = [
  "#7e57c2",
  "#5c6bc0",
  "#26a69a",
  "#42a5f5",
  "#ec407a",
  "#ff7043",
  "#66bb6a",
  "#ffca28",
];

function markerColorFor(marker: GeoMapMarker): string {
  const raw = marker.itemID ?? marker.id ?? 0;
  const k = Math.abs(
    typeof raw === "number" && Number.isFinite(raw)
      ? Math.floor(raw)
      : Number.parseInt(String(raw), 10) || 0
  );
  const n = k % MARKER_COLORS.length;
  return MARKER_COLORS[n];
}

/** Leaflet measures the container before layout finishes; resize + fit after paint. */
function MapLayoutSync({ markers }: { markers: GeoMapMarker[] }) {
  const map = useMap();

  useEffect(() => {
    const run = () => {
      map.invalidateSize({ animate: false });
      if (markers.length === 0) return;
      const latLngs = markers.map((m) => L.latLng(m.lat, m.lng));
      const b = L.latLngBounds(latLngs);
      if (b.isValid()) {
        map.fitBounds(b, { padding: [40, 40], maxZoom: 12, animate: false });
      }
    };

    let innerRaf = 0;
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(run);
    });
    const onResize = () => {
      map.invalidateSize({ animate: false });
    };
    window.addEventListener("resize", onResize);
    const container = map.getContainer();
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          });
    if (ro && container) {
      ro.observe(container);
    }

    return () => {
      cancelAnimationFrame(outerRaf);
      cancelAnimationFrame(innerRaf);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [map, markers]);

  return null;
}

export type GeoLeafletMapProps = {
  markers: GeoMapMarker[];
  connections?: GeoMapDirectedConnection[];
  selectedConnection?: GeoMapDirectedConnection | null;
  selectedMarkerItemIds?: number[];
  onMarkerSelect?: (marker: GeoMapMarker) => void;
  /** Initial map center; defaults to a whole-world view. */
  center?: [number, number];
  /** Initial map zoom; defaults to a whole-world view. */
  zoom?: number;
  className?: string;
  style?: CSSProperties;
};

function DirectedConnectionArrow({
  from,
  to,
  color = CONNECTION_EDGE_COLOR,
}: Readonly<{
  from: [number, number];
  to: [number, number];
  color?: string;
}>) {
  const map = useMap();
  const [triangle, setTriangle] = useState<[number, number][]>([]);

  useEffect(() => {
    const compute = () => {
      const fromLL = L.latLng(from[0], from[1]);
      const toLL = L.latLng(to[0], to[1]);
      const p0 = map.latLngToLayerPoint(fromLL);
      const p1 = map.latLngToLayerPoint(toLL);
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy);
      if (!Number.isFinite(len) || len < 4) {
        setTriangle([]);
        return;
      }

      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      const tipBackOffsetPx = Math.min(12, len * 0.35);
      const arrowLengthPx = Math.min(16, Math.max(10, len * 0.22));
      const arrowWidthPx = Math.min(14, arrowLengthPx * 0.85);

      const tip = L.point(
        p1.x - ux * tipBackOffsetPx,
        p1.y - uy * tipBackOffsetPx
      );
      const base = L.point(
        tip.x - ux * arrowLengthPx,
        tip.y - uy * arrowLengthPx
      );
      const left = L.point(
        base.x + nx * (arrowWidthPx / 2),
        base.y + ny * (arrowWidthPx / 2)
      );
      const right = L.point(
        base.x - nx * (arrowWidthPx / 2),
        base.y - ny * (arrowWidthPx / 2)
      );

      setTriangle(
        [tip, left, right].map((p) => {
          const ll = map.layerPointToLatLng(p);
          return [ll.lat, ll.lng];
        })
      );
    };

    compute();
    map.on("zoom move zoomend moveend viewreset", compute);
    return () => {
      map.off("zoom move zoomend moveend viewreset", compute);
    };
  }, [map, from, to]);

  if (triangle.length !== 3) return null;
  return (
    <Polygon
      positions={triangle}
      pathOptions={{
        color,
        weight: 0,
        fillColor: color,
        fillOpacity: 0.95,
      }}
    />
  );
}

export default function GeoLeafletMap({
  markers,
  connections = [],
  selectedConnection = null,
  selectedMarkerItemIds = [],
  onMarkerSelect,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  className,
  style,
}: Readonly<GeoLeafletMapProps>) {
  const selectedItems = useMemo(
    () => new Set(selectedMarkerItemIds),
    [selectedMarkerItemIds]
  );
  const markerById = useMemo(() => {
    const m = new Map<number, GeoMapMarker>();
    for (const marker of markers) {
      m.set(marker.id, marker);
    }
    return m;
  }, [markers]);
  const visibleConnections = useMemo(() => {
    const uniq = new Set<string>();
    return connections.filter((edge) => {
      const key = `${edge.sourceId}->${edge.targetId}`;
      if (uniq.has(key)) return false;
      uniq.add(key);
      return markerById.has(edge.sourceId) && markerById.has(edge.targetId);
    });
  }, [connections, markerById]);

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        borderRadius: 2,
        overflow: "hidden",
        boxShadow: "0 6px 20px rgba(30, 41, 59, 0.12)",
        "& .leaflet-container": {
          height: "100%",
          width: "100%",
          background: "#d6dbe0",
        },
        "& .leaflet-control-container .leaflet-control": {
          border: "1px solid rgba(17, 24, 39, 0.1)",
          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.12)",
          borderRadius: 8,
        },
        "& .leaflet-control-zoom a": {
          color: "#111827",
          backgroundColor: "rgba(255,255,255,0.92)",
        },
        "& .leaflet-control-attribution": {
          background: "rgba(255,255,255,0.72)",
          backdropFilter: "blur(2px)",
          borderRadius: 6,
          margin: 8,
        },
      }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        className={className}
        style={{ height: "100%", width: "100%", ...style }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
          subdomains={["a", "b", "c", "d"]}
          maxZoom={20}
        />
        <MapLayoutSync markers={markers} />
        {markers.map((m) => {
          const markerColor = markerColorFor(m);
          const selected = selectedItems.has(m.itemID);
          return (
            <CircleMarker
              key={`${m.itemID}-${m.id}`}
              center={[m.lat, m.lng]}
              radius={selected ? 10 : 8}
              eventHandlers={{
                click: () => {
                  onMarkerSelect?.(m);
                },
              }}
              pathOptions={{
                color: selected ? "#7c2d12" : "#0f172a",
                weight: selected ? 2.4 : 1.25,
                opacity: selected ? 0.95 : 0.85,
                fillColor: markerColor,
                fillOpacity: selected ? 1 : 0.92,
              }}
            >
              <Popup>
                <div style={{ maxWidth: 260 }}>
                  <strong>{m.title || m.label || "Item"}</strong>
                  {m.label && m.title !== m.label ? (
                    <div style={{ marginTop: 6, fontSize: 12 }}>{m.label}</div>
                  ) : null}
                  {m.city ? (
                    <div style={{ marginTop: 6, fontSize: 12 }}>{m.city}</div>
                  ) : null}
                  {m.hospital ? (
                    <div style={{ marginTop: 4, fontSize: 12, opacity: 0.85 }}>
                      {m.hospital}
                    </div>
                  ) : null}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
        <Pane name="geo-connections" style={{ zIndex: 650, pointerEvents: "none" }}>
          {visibleConnections.map((edge) => {
            const source = markerById.get(edge.sourceId);
            const target = markerById.get(edge.targetId);
            if (!source || !target) return null;
            const isSelected =
              selectedConnection != null &&
              selectedConnection.sourceId === edge.sourceId &&
              selectedConnection.targetId === edge.targetId;
            const edgeColor = isSelected
              ? CONNECTION_EDGE_SELECTED_COLOR
              : CONNECTION_EDGE_COLOR;
            const positions: [number, number][] = [
              [source.lat, source.lng],
              [target.lat, target.lng],
            ];
            return (
              <Fragment key={`edge-${edge.sourceId}-${edge.targetId}`}>
                <Polyline
                  positions={positions}
                  pathOptions={{
                    color: edgeColor,
                    weight: isSelected ? 4.5 : 3,
                    opacity: isSelected ? 1 : 0.82,
                  }}
                />
                <DirectedConnectionArrow
                  from={[source.lat, source.lng]}
                  to={[target.lat, target.lng]}
                  color={edgeColor}
                />
              </Fragment>
            );
          })}
        </Pane>
      </MapContainer>
    </Box>
  );
}
