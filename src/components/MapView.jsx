import { memo, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { buildGoogleMapsUrl } from '../lib/routing.js'
import { calculateSmartRefuelScore } from '../lib/scoring.js'

const INDIA_CENTER = [21.1458, 79.0882]
const INDIA_ZOOM = 5

const MARKER_COLORS = {
  fullPressure: '#059669', // Emerald green: Available & >= 200 bar
  availableLower: '#65a30d', // Fresh leaf green: Available & < 200 bar
  lowPressure: '#f59e0b', // Amber: Low Pressure
  maintenance: '#ef4444', // Red: Maintenance
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getMarkerAppearance(station) {
  if (station.status === 'Maintenance' || station.activeNozzles === 0) {
    return { color: MARKER_COLORS.maintenance, label: 'Maintenance' }
  }
  if (station.status === 'Low Pressure') {
    return { color: MARKER_COLORS.lowPressure, label: 'Low Pressure' }
  }
  if (station.pressureBar >= 200) {
    return { color: MARKER_COLORS.fullPressure, label: 'Full Pressure (>=200 bar)' }
  }
  return { color: MARKER_COLORS.availableLower, label: 'Available (<200 bar)' }
}

function createPinIcon(label, bgColor, ringColor) {
  return L.divIcon({
    className: 'cng-custom-pin',
    html: `<div style="
      display:flex;align-items:center;justify-content:center;
      width:28px;height:28px;border-radius:9999px;
      background:${bgColor};color:#ffffff;font-weight:700;font-size:11px;
      border:2.5px solid ${ringColor};
      box-shadow:0 4px 12px rgba(15,23,42,0.45);
    ">${escapeHtml(label)}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  })
}

function buildPopupHtml({
  station,
  scoreInfo,
  mapsUrl,
  corridorInfo,
}) {
  const { color } = getMarkerAppearance(station)
  const scoreColor =
    scoreInfo.score >= 80
      ? '#059669'
      : scoreInfo.score >= 60
        ? '#d97706'
        : '#dc2626'

  const detourBadge =
    corridorInfo && typeof corridorInfo.detourKm === 'number'
      ? `<div style="font-size:11px;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;padding:2px 6px;border-radius:4px;margin-bottom:6px;display:inline-block;">
           +${corridorInfo.detourKm.toFixed(1)} km detour (+${corridorInfo.detourMins ?? 0} min)
         </div>`
      : ''

  return `
    <div style="min-width:220px;max-width:260px;color:#0f172a;font-family:system-ui,-apple-system,sans-serif;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <div>
          <div style="font-weight:700;font-size:13px;line-height:1.25;">${escapeHtml(station.name)}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(station.city)} • ${escapeHtml(station.operator)}</div>
        </div>
        <div style="flex-shrink:0;text-align:center;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:3px 7px;">
          <div style="font-size:13px;font-weight:800;color:${scoreColor};line-height:1.1;">${scoreInfo.score}</div>
          <div style="font-size:9px;font-weight:600;color:#64748b;text-transform:uppercase;">Score</div>
        </div>
      </div>

      ${detourBadge}

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:6px;text-align:center;">
        <div>
          <div style="font-size:10px;color:#64748b;">Price</div>
          <div style="font-size:12px;font-weight:700;color:#0f172a;">₹${station.pricePerKg.toFixed(2)}/kg</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;">Pressure</div>
          <div style="font-size:12px;font-weight:700;color:${color};">${station.pressureBar} bar</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;">Wait</div>
          <div style="font-size:12px;font-weight:700;color:#0f172a;">${station.waitMins} min</div>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;">
        <span style="font-size:11px;font-weight:600;color:#334155;">${escapeHtml(scoreInfo.reasonTag)}</span>
        <a
          href="${escapeHtml(mapsUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          style="display:inline-flex;align-items:center;gap:4px;background:#059669;color:#ffffff;text-decoration:none;font-size:11px;font-weight:600;padding:5px 10px;border-radius:6px;"
        >
          Directions ↗
        </a>
      </div>
    </div>
  `
}

function MapView({
  stations = [],
  selectedStationId = null,
  onSelectStation,
  selectedCity = 'All',
  corridorMode = false,
  nearbyMode = false,
  startPoint = null,
  destinationPoint = null,
  userLocation = null,
  maxDetourKm = null,
  className = '',
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const originPoint = startPoint ?? userLocation
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const stationLayerRef = useRef(null)
  const routeLayerRef = useRef(null)
  const markersByIdRef = useRef(new Map())

  const prevCityRef = useRef(selectedCity)
  const prevCorridorKeyRef = useRef('')
  const prevNearbyRef = useRef(nearbyMode)
  const prevOriginKeyRef = useRef(
    originPoint ? `${originPoint.lat},${originPoint.lng}` : 'none',
  )
  const hasInitialFitRef = useRef(false)
  const prevSelectedIdRef = useRef(selectedStationId)

  const enrichedStations = useMemo(() => {
    return stations.map((station) => {
      const scoreInfo =
        station.scoreInfo ??
        calculateSmartRefuelScore(station, {
          driveMins: station.eta?.driveMins ?? 0,
          detourMins: station.corridor?.detourMins ?? null,
          allStations: stations,
        })
      return { station, scoreInfo }
    })
  }, [stations])

  // Initialize Leaflet + OpenStreetMap once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: INDIA_CENTER,
      zoom: INDIA_ZOOM,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)

    routeLayerRef.current = L.layerGroup().addTo(map)
    stationLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    let rafId = null
    const scheduleInvalidate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        rafId = null
        map.invalidateSize()
      })
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleInvalidate)
        : null
    resizeObserver?.observe(containerRef.current)
    window.addEventListener('resize', scheduleInvalidate)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', scheduleInvalidate)
      resizeObserver?.disconnect()
      map.remove()
      mapRef.current = null
      stationLayerRef.current = null
      routeLayerRef.current = null
      markersByIdRef.current.clear()
    }
  }, [])

  // Render station markers, corridor route line, and start/destination pins
  useEffect(() => {
    const map = mapRef.current
    const stationLayer = stationLayerRef.current
    const routeLayer = routeLayerRef.current
    if (!map || !stationLayer || !routeLayer) return

    stationLayer.clearLayers()
    routeLayer.clearLayers()
    markersByIdRef.current.clear()

    // Route corridor line & pins
    if (corridorMode && startPoint && destinationPoint) {
      L.polyline(
        [
          [startPoint.lat, startPoint.lng],
          [destinationPoint.lat, destinationPoint.lng],
        ],
        {
          color: '#059669',
          weight: 4,
          opacity: 0.75,
          dashArray: '8 6',
        },
      ).addTo(routeLayer)

      const selectedEntry = enrichedStations.find(
        ({ station }) => station.id === selectedStationId,
      )
      if (selectedEntry) {
        L.polyline(
          [
            [startPoint.lat, startPoint.lng],
            [selectedEntry.station.lat, selectedEntry.station.lng],
            [destinationPoint.lat, destinationPoint.lng],
          ],
          {
            color: '#047857',
            weight: 3.5,
            opacity: 0.9,
          },
        ).addTo(routeLayer)
      }
    }

    if (originPoint && typeof originPoint.lat === 'number' && typeof originPoint.lng === 'number') {
      const startMarker = L.marker([originPoint.lat, originPoint.lng], {
        icon: createPinIcon(corridorMode ? 'A' : 'U', '#059669', '#d1fae5'),
        zIndexOffset: 500,
      })
      startMarker.bindPopup(
        `<div style="color:#0f172a;font-size:12px;">
          <strong>${corridorMode ? 'Route Start' : 'Your Location'}</strong>
          ${originPoint.label ? `<div>${escapeHtml(originPoint.label)}</div>` : ''}
        </div>`,
      )
      startMarker.addTo(routeLayer)
    }

    if (
      corridorMode &&
      destinationPoint &&
      typeof destinationPoint.lat === 'number' &&
      typeof destinationPoint.lng === 'number'
    ) {
      const destMarker = L.marker([destinationPoint.lat, destinationPoint.lng], {
        icon: createPinIcon('B', '#7c3aed', '#ede9fe'),
        zIndexOffset: 500,
      })
      destMarker.bindPopup(
        `<div style="color:#0f172a;font-size:12px;">
          <strong>Destination</strong>
          ${destinationPoint.label ? `<div>${escapeHtml(destinationPoint.label)}</div>` : ''}
          ${maxDetourKm != null ? `<div style="color:#475569;">Max detour: ${maxDetourKm} km</div>` : ''}
        </div>`,
      )
      destMarker.addTo(routeLayer)
    }

    // Station markers
    enrichedStations.forEach(({ station, scoreInfo }) => {
      const { color } = getMarkerAppearance(station)
      const isSelected = station.id === selectedStationId

      const marker = L.circleMarker([station.lat, station.lng], {
        radius: isSelected ? 11 : 7.5,
        color: isSelected ? '#0f172a' : '#ffffff',
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.94,
      })

      const mapsUrl = buildGoogleMapsUrl({
        origin: originPoint,
        station,
        destination: corridorMode ? destinationPoint : null,
      })

      marker.bindPopup(
        buildPopupHtml({
          station,
          scoreInfo,
          mapsUrl,
          corridorInfo: corridorMode ? station.corridor : null,
        }),
        { maxWidth: 280 },
      )

      marker.on('click', () => {
        onSelectStation?.(station.id)
      })

      marker.addTo(stationLayer)
      markersByIdRef.current.set(station.id, marker)
    })
  }, [
    enrichedStations,
    selectedStationId,
    onSelectStation,
    corridorMode,
    startPoint,
    destinationPoint,
    originPoint,
    maxDetourKm,
  ])

  // Smooth auto-pan / fitBounds when changing cities or activating Route Corridor mode
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const corridorKey = corridorMode
      ? `${startPoint?.lat ?? ''},${startPoint?.lng ?? ''}->${destinationPoint?.lat ?? ''},${destinationPoint?.lng ?? ''}`
      : 'off'

    const originKey = originPoint ? `${originPoint.lat},${originPoint.lng}` : 'none'
    const cityChanged = prevCityRef.current !== selectedCity
    const corridorChanged = prevCorridorKeyRef.current !== corridorKey
    const nearbyChanged = prevNearbyRef.current !== nearbyMode
    const originChanged = prevOriginKeyRef.current !== originKey
    const needsInitialFit = !hasInitialFitRef.current

    prevCityRef.current = selectedCity
    prevCorridorKeyRef.current = corridorKey
    prevNearbyRef.current = nearbyMode
    prevOriginKeyRef.current = originKey
    hasInitialFitRef.current = true

    if (
      !needsInitialFit &&
      !cityChanged &&
      !corridorChanged &&
      !nearbyChanged &&
      !originChanged
    ) {
      return
    }

    if (corridorMode && startPoint && destinationPoint) {
      const points = [
        [startPoint.lat, startPoint.lng],
        [destinationPoint.lat, destinationPoint.lng],
        ...stations.map((s) => [s.lat, s.lng]),
      ]
      const bounds = L.latLngBounds(points)
      map.flyToBounds(bounds.pad(0.25), { maxZoom: 13, duration: 0.75 })
      return
    }

    if ((selectedCity !== 'All' || nearbyMode) && stations.length > 0) {
      const points = stations.map((s) => [s.lat, s.lng])
      if (originPoint) points.push([originPoint.lat, originPoint.lng])
      const bounds = L.latLngBounds(points)
      map.flyToBounds(bounds.pad(0.3), { maxZoom: 12, duration: 0.75 })
      return
    }

    if (nearbyMode && originPoint) {
      map.flyTo([originPoint.lat, originPoint.lng], 10, { duration: 0.75 })
      return
    }

    if (selectedCity === 'All' && !nearbyMode) {
      map.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 0.75 })
    }
  }, [selectedCity, corridorMode, nearbyMode, startPoint, destinationPoint, originPoint, stations])

  // Sync pan & popup when selectedStationId changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const selectionChanged = prevSelectedIdRef.current !== selectedStationId
    prevSelectedIdRef.current = selectedStationId
    if (!selectionChanged || !selectedStationId) return

    const target = stations.find((s) => s.id === selectedStationId)
    const marker = markersByIdRef.current.get(selectedStationId)
    if (!target || !marker) return

    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 12), {
      duration: 0.6,
    })
    marker.openPopup()
  }, [selectedStationId, stations])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 150)

    if (!isExpanded) return () => clearTimeout(timer)
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsExpanded(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isExpanded])

  return (
    <>
      {isExpanded && (
        <div
          className="fixed inset-0 z-[940] bg-slate-900/35 cng-animate-backdrop"
          onClick={() => setIsExpanded(false)}
        />
      )}

      <div className={`w-full lg:w-auto flex flex-col gap-2 ${className}`}>
        <div
          className={
            isExpanded
              ? 'fixed inset-4 sm:inset-8 z-[950] rounded-2xl overflow-hidden border border-white/80 ring-1 ring-emerald-200/70 bg-white shadow-2xl'
              : 'relative isolate w-full h-[220px] sm:h-[260px] lg:w-[300px] lg:h-[300px] rounded-2xl overflow-hidden border border-white/80 ring-1 ring-emerald-100/80 bg-white shadow-[0_10px_28px_-12px_rgba(5,150,105,0.18)]'
          }
        >
          <div ref={containerRef} className="w-full h-full" />

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="absolute top-2.5 right-2.5 z-[450] inline-flex min-h-[36px] sm:min-h-0 items-center rounded-lg border border-white/80 ring-1 ring-emerald-200/70 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-md backdrop-blur-md hover:bg-emerald-50/90 active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            {isExpanded ? 'Collapse Map' : 'Expand Map'}
          </button>
        </div>

        {/* Compact frosted legend directly beneath the mini-map */}
        <div className="w-full lg:w-[300px] flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/80 ring-1 ring-emerald-100/70 bg-white/82 backdrop-blur-md px-3 py-2 text-[11px] text-slate-700 shadow-[0_8px_20px_-12px_rgba(15,23,42,0.1)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            &ge;200 bar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-lime-600" />
            &lt;200 bar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Low Pressure
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            Maintenance
          </span>
          {corridorMode && (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="h-0.5 w-4 bg-emerald-600" />
              Corridor
            </span>
          )}
        </div>
      </div>
    </>
  )
}

export default memo(MapView)
