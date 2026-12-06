import {
  buildGoogleMapsUrl,
  calculateCorridorDetour,
  estimateRoadEta,
  haversineKm,
  isValidPoint,
} from './routing.js'
import { calculateSmartRefuelScore, calculateTankCostAndSavings } from './scoring.js'

export const STATUS_BADGE_CLASSES = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Low Pressure': 'bg-amber-50 text-amber-700 border-amber-200',
  Maintenance: 'bg-rose-50 text-rose-700 border-rose-200',
}

export function getScoreBadgeClasses(score) {
  const numeric = Number(score) || 0
  if (numeric >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (numeric >= 60) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-rose-50 text-rose-700 border-rose-200'
}

export function getPressureToneClass(pressureBar) {
  const numeric = Number(pressureBar) || 0
  if (numeric >= 200) return 'text-emerald-700'
  if (numeric >= 175) return 'text-amber-700'
  return 'text-rose-700'
}

export function getWaitToneClass(waitMins) {
  const numeric = Number(waitMins) || 0
  if (numeric <= 10) return 'text-emerald-700'
  if (numeric <= 20) return 'text-amber-700'
  return 'text-rose-700'
}

/**
 * Formats tank savings consistently so displays never show negative savings.
 */
export function formatTankSavingsLabel(tankEstimate) {
  const savings = Math.max(0, Math.round(Number(tankEstimate?.savingsVsPetrol) || 0))
  return savings > 0 ? `Save ₹${savings}` : 'Petrol parity'
}

/**
 * Validates price, cascade bar pressure, and queue wait inputs from report/admin forms.
 */
export function validateTelemetryInput({ price, pressure, wait }) {
  const parsedPrice = Number(price)
  const parsedPressure = Math.round(Number(pressure))
  const parsedWait = Math.round(Number(wait))

  if (
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 40 ||
    parsedPrice > 200 ||
    !Number.isFinite(parsedPressure) ||
    parsedPressure < 100 ||
    parsedPressure > 260 ||
    !Number.isFinite(parsedWait) ||
    parsedWait < 0 ||
    parsedWait > 90
  ) {
    return {
      ok: false,
      error: 'Enter valid telemetry: Price ₹40–200, Pressure 100–260 bar, Wait 0–90 mins.',
    }
  }

  return {
    ok: true,
    values: {
      pricePerKg: Number(parsedPrice.toFixed(2)),
      pressureBar: parsedPressure,
      waitMins: parsedWait,
    },
  }
}

function buildPriceLookup(stations) {
  if (!Array.isArray(stations) || stations.length === 0) {
    return { panIndiaAvg: 0, byCity: new Map() }
  }

  let totalSum = 0
  let totalCount = 0
  const cityTotals = new Map()

  for (const station of stations) {
    if (!station) continue
    const price = Number(station.pricePerKg)
    if (!Number.isFinite(price)) continue
    totalSum += price
    totalCount += 1
    if (station.city) {
      const entry = cityTotals.get(station.city) ?? { sum: 0, count: 0 }
      entry.sum += price
      entry.count += 1
      cityTotals.set(station.city, entry)
    }
  }

  if (totalCount === 0) {
    return { panIndiaAvg: 0, byCity: new Map() }
  }

  const panIndiaAvg = Number((totalSum / totalCount).toFixed(2))
  const byCity = new Map()
  for (const [city, { sum, count }] of cityTotals.entries()) {
    byCity.set(city, Number((sum / count).toFixed(2)))
  }

  return { panIndiaAvg, byCity }
}

/**
 * Computes geo ETA, optional corridor detour, Smart Refuel Score (O(N) city-avg lookup),
 * and Google Maps deep links without binding to a specific tank capacity.
 */
export function computeGeoScoredStations(
  stations,
  {
    origin = null,
    corridorEnabled = false,
    startPoint = null,
    destinationPoint = null,
    maxDetourKm = 12,
    allStationsForPricing = null,
  } = {},
) {
  if (!Array.isArray(stations)) return []
  const referenceList = allStationsForPricing ?? stations
  const priceLookup = buildPriceLookup(referenceList)

  return stations.filter(Boolean).map((rawStation) => {
    const safeLat = Number.isFinite(Number(rawStation.lat)) ? Number(rawStation.lat) : 0
    const safeLng = Number.isFinite(Number(rawStation.lng)) ? Number(rawStation.lng) : 0
    const safePrice = Number.isFinite(Number(rawStation.pricePerKg)) ? Number(rawStation.pricePerKg) : 0
    const safePressure = Number.isFinite(Number(rawStation.pressureBar)) ? Number(rawStation.pressureBar) : 0
    const safeWait = Number.isFinite(Number(rawStation.waitMins)) ? Math.max(0, Number(rawStation.waitMins)) : 0
    const safeNozzles = Number.isFinite(Number(rawStation.activeNozzles)) ? Math.max(0, Number(rawStation.activeNozzles)) : 0
    const safeVerified = Number.isFinite(Number(rawStation.lastVerifiedMinsAgo)) ? Math.max(0, Number(rawStation.lastVerifiedMinsAgo)) : 0

    const station = {
      ...rawStation,
      lat: safeLat,
      lng: safeLng,
      pricePerKg: safePrice,
      pressureBar: safePressure,
      waitMins: safeWait,
      activeNozzles: safeNozzles,
      lastVerifiedMinsAgo: safeVerified,
      payments: Array.isArray(rawStation.payments) ? rawStation.payments : ['UPI', 'Cash'],
      amenities: Array.isArray(rawStation.amenities) ? rawStation.amenities : [],
    }

    const distanceKm =
      origin && isValidPoint(origin) && isValidPoint(station) ? haversineKm(origin, station) : 0
    const eta = estimateRoadEta(distanceKm)
    const corridor =
      corridorEnabled && startPoint && destinationPoint
        ? calculateCorridorDetour(startPoint, destinationPoint, station, maxDetourKm)
        : null

    const cityAvg = station.city
      ? (priceLookup.byCity.get(station.city) ?? priceLookup.panIndiaAvg)
      : priceLookup.panIndiaAvg

    const scoreInfo = calculateSmartRefuelScore(station, {
      driveMins: eta.driveMins,
      detourMins: corridor?.isValid ? corridor.detourMins : null,
      averages: { panIndiaAvg: priceLookup.panIndiaAvg, cityAvg },
    })

    const mapsUrl = buildGoogleMapsUrl({
      origin,
      station,
      destination: corridorEnabled && destinationPoint ? destinationPoint : null,
    })

    return {
      ...station,
      distanceKm,
      eta,
      corridor,
      scoreInfo,
      mapsUrl,
    }
  })
}

/**
 * Attaches tank-capacity cost and petrol-savings estimates without re-running geo/scoring work.
 */
export function attachTankEstimates(stations, tankSizeKg = 10) {
  if (!Array.isArray(stations)) return []
  return stations.filter(Boolean).map((station) => ({
    ...station,
    tankEstimate: calculateTankCostAndSavings(station.pricePerKg, tankSizeKg, {
      pressureBar: station.pressureBar,
    }),
  }))
}

/**
 * Enriches station records with distance ETA, optional corridor detour,
 * Smart Refuel Score breakdown, tank cost/savings math, and Google Maps link.
 * Shared across the main dashboard and AI Assistant to guarantee consistent numbers.
 */
export function enrichStations(
  stations,
  {
    origin = null,
    corridorEnabled = false,
    startPoint = null,
    destinationPoint = null,
    maxDetourKm = 12,
    tankSizeKg = 10,
    allStationsForPricing = null,
  } = {},
) {
  const scored = computeGeoScoredStations(stations, {
    origin,
    corridorEnabled,
    startPoint,
    destinationPoint,
    maxDetourKm,
    allStationsForPricing,
  })
  return attachTankEstimates(scored, tankSizeKg)
}
