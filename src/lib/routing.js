const EARTH_RADIUS_KM = 6371
const DEFAULT_ROAD_TORTUOSITY = 1.32
const DEFAULT_CITY_SPEED_KMH = 26
export const DEFAULT_NEARBY_RADIUS_KM = 50

const toRad = (deg) => (deg * Math.PI) / 180

export function isValidPoint(point) {
  return Boolean(
    point &&
      typeof point.lat === 'number' &&
      typeof point.lng === 'number' &&
      Number.isFinite(point.lat) &&
      Number.isFinite(point.lng),
  )
}

function normalizePoint(point) {
  if (!isValidPoint(point)) {
    throw new TypeError('Coordinate must be an object with numeric lat and lng properties')
  }
  return { lat: point.lat, lng: point.lng }
}

/**
 * Great-circle Haversine distance in kilometers between two coordinates.
 */
export function haversineKm(from, to) {
  const a = normalizePoint(from)
  const b = normalizePoint(to)

  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)

  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)

  const h = Math.min(
    1,
    Math.max(0, sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng),
  )

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  const km = EARTH_RADIUS_KM * c
  return Number.isFinite(km) ? Number(km.toFixed(2)) : 0
}

/**
 * Filters stations within maxRadiusKm of origin and sorts strictly ascending by numeric distanceKm.
 */
export function filterStationsWithinRadius(
  stations,
  origin,
  maxRadiusKm = DEFAULT_NEARBY_RADIUS_KM,
) {
  if (!Array.isArray(stations) || !isValidPoint(origin)) return []
  const radius = Math.max(0, Number(maxRadiusKm) || DEFAULT_NEARBY_RADIUS_KM)
  return stations
    .filter(isValidPoint)
    .map((station) => {
      const distanceKm = haversineKm(origin, station)
      return { ...station, distanceKm }
    })
    .filter((station) => Number(station.distanceKm) <= radius)
    .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm))
}

/**
 * Estimates urban road distance and driving ETA from straight-line distance.
 */
export function estimateRoadEta(
  from,
  to,
  {
    tortuosity = DEFAULT_ROAD_TORTUOSITY,
    avgSpeedKmh = DEFAULT_CITY_SPEED_KMH,
  } = {},
) {
  const safeTortuosity = Number.isFinite(Number(tortuosity)) && Number(tortuosity) > 0
    ? Number(tortuosity)
    : DEFAULT_ROAD_TORTUOSITY
  const safeSpeed = Number.isFinite(Number(avgSpeedKmh)) && Number(avgSpeedKmh) > 0
    ? Number(avgSpeedKmh)
    : DEFAULT_CITY_SPEED_KMH

  let straightKm = 0
  if (typeof from === 'number') {
    straightKm = Number.isFinite(from) ? Math.max(0, from) : 0
  } else if (isValidPoint(from) && isValidPoint(to)) {
    straightKm = haversineKm(from, to)
  }

  const roadKm = Number((straightKm * safeTortuosity).toFixed(2))
  const driveMins = roadKm === 0 ? 0 : Math.max(1, Math.round((roadKm / safeSpeed) * 60))

  return {
    straightKm: Number(straightKm.toFixed(2)),
    roadKm,
    driveMins,
  }
}

/**
 * Calculates route corridor detour metrics for stopping at a station between
 * start and destination, and checks against maxDetourKm.
 */
export function calculateCorridorDetour(
  start,
  destination,
  station,
  maxDetourKm = 5,
  etaOptions = {},
) {
  if (!isValidPoint(start) || !isValidPoint(destination) || !isValidPoint(station)) {
    return {
      isValid: false,
      directKm: 0,
      viaKm: 0,
      leg1Km: 0,
      leg2Km: 0,
      detourKm: 0,
      roadDetourKm: 0,
      directRoadKm: 0,
      viaRoadKm: 0,
      detourMins: 0,
      leg1DriveMins: 0,
      withinCorridor: false,
      maxDetourKm,
      corridorProgress: 0,
    }
  }

  const origin = normalizePoint(start)
  const dest = normalizePoint(destination)
  const stop = normalizePoint(station)
  const safeMaxDetourKm = Number.isFinite(Number(maxDetourKm)) ? Math.max(0, Number(maxDetourKm)) : 5
  const avgSpeedKmh =
    Number.isFinite(Number(etaOptions.avgSpeedKmh)) && Number(etaOptions.avgSpeedKmh) > 0
      ? Number(etaOptions.avgSpeedKmh)
      : DEFAULT_CITY_SPEED_KMH

  const directKm = haversineKm(origin, dest)
  const leg1Km = haversineKm(origin, stop)
  const leg2Km = haversineKm(stop, dest)
  const viaKm = Number((leg1Km + leg2Km).toFixed(2))

  // Extra straight-line distance added by detouring through station vs direct Start -> Destination
  const detourKm = Number(Math.max(0, viaKm - directKm).toFixed(2))
  const directEta = estimateRoadEta(directKm, null, etaOptions)
  const leg1Eta = estimateRoadEta(leg1Km, null, etaOptions)
  const leg2Eta = estimateRoadEta(leg2Km, null, etaOptions)

  const viaRoadKm = Number((leg1Eta.roadKm + leg2Eta.roadKm).toFixed(2))
  const roadDetourKm = Number(Math.max(0, viaRoadKm - directEta.roadKm).toFixed(2))
  const detourMins =
    roadDetourKm < 0.2 ? 0 : Math.max(1, Math.round((roadDetourKm / avgSpeedKmh) * 60))

  const corridorProgress =
    leg1Km + leg2Km === 0 ? 0 : Number((leg1Km / (leg1Km + leg2Km)).toFixed(2))

  return {
    isValid: true,
    directKm,
    viaKm,
    leg1Km,
    leg2Km,
    detourKm,
    roadDetourKm,
    directRoadKm: directEta.roadKm,
    viaRoadKm,
    detourMins,
    leg1DriveMins: leg1Eta.driveMins,
    withinCorridor: detourKm <= safeMaxDetourKm,
    maxDetourKm: safeMaxDetourKm,
    corridorProgress,
  }
}

/**
 * Filters and annotates stations lying within the allowed route corridor detour.
 */
export function findStationsInCorridor(
  stations,
  start,
  destination,
  maxDetourKm = 5,
  etaOptions = {},
) {
  if (!Array.isArray(stations) || !isValidPoint(start) || !isValidPoint(destination)) {
    return []
  }
  return stations
    .map((station) => ({
      station,
      corridor: calculateCorridorDetour(start, destination, station, maxDetourKm, etaOptions),
    }))
    .filter((entry) => entry.corridor.isValid && entry.corridor.withinCorridor)
    .sort((a, b) => a.corridor.detourKm - b.corridor.detourKm)
}

/**
 * Builds a Google Maps turn-by-turn driving directions URL.
 * Supports either direct navigation to a station or a corridor stopover
 * (origin -> station -> destination).
 */
export function buildGoogleMapsUrl({ origin = null, station, destination = null }) {
  if (!isValidPoint(station)) {
    return 'https://www.google.com/maps'
  }
  const stop = normalizePoint(station)
  const params = new URLSearchParams({
    api: '1',
    travelmode: 'driving',
  })

  if (isValidPoint(origin)) {
    const start = normalizePoint(origin)
    params.set('origin', `${start.lat},${start.lng}`)
  }

  if (isValidPoint(destination)) {
    const dest = normalizePoint(destination)
    params.set('destination', `${dest.lat},${dest.lng}`)
    params.set('waypoints', `${stop.lat},${stop.lng}`)
  } else {
    params.set('destination', `${stop.lat},${stop.lng}`)
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`
}
