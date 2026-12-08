"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";
import type { Complaint } from "@/backend/lib/types";

interface MapViewProps {
  complaints: Complaint[];
  onSelectComplaint?: (complaint: Complaint) => void;
}

const STATUS_PIN_COLORS: Record<Complaint["status"], { fill: string; stroke: string }> = {
  Reported: { fill: "#DC2626", stroke: "#991B1B" },
  "In Progress": { fill: "#D97706", stroke: "#92400E" },
  Resolved: { fill: "#16A34A", stroke: "#166534" },
};

export function MapView({ complaints, onSelectComplaint }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!containerRef.current || mapRef.current) return;

    import("leaflet").then((L) => {
      if (!mounted || !containerRef.current) return;

      const defaultCenter: [number, number] =
        complaints.length > 0 ? [complaints[0].lat, complaints[0].lng] : [12.9716, 77.5946];

      const map = L.map(containerRef.current, {
        center: defaultCenter,
        zoom: 13,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    });

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    import("leaflet").then((L) => {
      if (!active || !mapRef.current || !layerGroupRef.current) return;
      const group = layerGroupRef.current;
      group.clearLayers();

      const bounds: [number, number][] = [];
      for (const c of complaints) {
        const colors = STATUS_PIN_COLORS[c.status] ?? STATUS_PIN_COLORS.Reported;
        const marker = L.circleMarker([c.lat, c.lng], {
          radius: 9,
          color: "#FFFFFF",
          weight: 2.5,
          fillColor: colors.fill,
          fillOpacity: 0.95,
        });

        marker.bindPopup(
          `<div style="min-width:190px;font-family:sans-serif;">
            <div style="font-size:11px;color:#64748b;margin-bottom:2px;">${c.ticket_id} · ${c.category}</div>
            <div style="font-weight:600;font-size:13px;color:#0f172a;margin-bottom:4px;">${c.title}</div>
            <div style="font-size:12px;color:${colors.stroke};font-weight:600;margin-bottom:6px;">${c.status} (${c.severity})</div>
            <a href="/complaint/${c.id}" style="font-size:12px;color:#1d4ed8;text-decoration:underline;">View complaint details</a>
          </div>`
        );

        marker.on("click", () => {
          onSelectComplaint?.(c);
        });

        marker.addTo(group);
        bounds.push([c.lat, c.lng]);
      }

      if (bounds.length > 1) {
        mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      } else if (bounds.length === 1) {
        mapRef.current.setView(bounds[0], 14);
      }
    });

    return () => {
      active = false;
    };
  }, [complaints, onSelectComplaint]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 text-xs">
        <span className="font-semibold text-slate-900">Public Civic Issue Map</span>
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            Reported
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            In Progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Resolved
          </span>
        </div>
      </div>
      <div ref={containerRef} className="h-[340px] sm:h-[420px] w-full z-10" />
    </div>
  );
}
