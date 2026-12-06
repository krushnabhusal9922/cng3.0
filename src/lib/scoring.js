export const FULL_PRESSURE_BAR = 200
export const TANK_SIZES_KG = [8, 10, 14]
export const DEFAULT_PETROL_PRICE_PER_LITRE = 104.5
export const PETROL_EQUIV_LITRES_PER_KG = 1.39

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const toFiniteNumber = (value, fallback = 0) => {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

/**
 * Estimates achievable tank fill percentage from dispenser cascade pressure.
 * Dispenser pressures >= 200 bar achieve 100% tank fill; lower pressures scale proportionally.
 */
export function calculateTankFillByPressure(pressureBar) {
  const pressure = Math.max(0, toFiniteNumber(pressureBar, 0))
  const fillPercent = clamp(Math.round((pressure / FULL_PRESSURE_BAR) * 100), 0, 100)
  const isFullPressure = pressure >= FULL_PRESSURE_BAR

  let label = 'Partial Fill'
  if (isFullPressure) {
    label = 'Full Fill (100%)'
  } else if (pressure >= 180) {
    label = 'Near-Full Fill'
  } else if (pressure < 155) {
    label = 'Low Pressure Fill'
  }

  return {
    pressureBar: pressure,
    fillPercent,
    isFullPressure,
    label,
  }
}

/**
 * Calculates full-tank CNG cost and savings vs petrol for a given tank capacity (kg).
 */
export function calculateTankCostAndSavings(
  pricePerKg,
  tankKg,
  {
    pressureBar = FULL_PRESSURE_BAR,
    petrolPricePerLitre = DEFAULT_PETROL_PRICE_PER_LITRE,
    petrolEquivLitresPerKg = PETROL_EQUIV_LITRES_PER_KG,
  } = {},
) {
  const safePricePerKg = Math.max(0, toFiniteNumber(pricePerKg, 0))
  const safeTankKg = Math.max(0, toFiniteNumber(tankKg, 10))
  const safePetrolPrice = Math.max(0, toFiniteNumber(petrolPricePerLitre, DEFAULT_PETROL_PRICE_PER_LITRE))
  const safeEquiv = Math.max(0, toFiniteNumber(petrolEquivLitresPerKg, PETROL_EQUIV_LITRES_PER_KG))

  const { fillPercent } = calculateTankFillByPressure(pressureBar)
  const actualFillKg = Number(((safeTankKg * fillPercent) / 100).toFixed(2))

  const fullTankCost = Number((safeTankKg * safePricePerKg).toFixed(2))
  const pressureAdjustedCost = Number((actualFillKg * safePricePerKg).toFixed(2))

  const petrolEquivalentCost = Number((safeTankKg * safeEquiv * safePetrolPrice).toFixed(2))
  const actualPetrolEquivalentCost = Number((actualFillKg * safeEquiv * safePetrolPrice).toFixed(2))

  // Invalid or zero fuel tariff cannot yield real savings against petrol
  const hasValidTariff = safePricePerKg > 0 && safeTankKg > 0
  const rawSavingsVsPetrol = hasValidTariff
    ? Number((petrolEquivalentCost - fullTankCost).toFixed(2))
    : 0
  const savingsVsPetrol = Math.max(0, rawSavingsVsPetrol)
  const rawActualSavingsVsPetrol = hasValidTariff
    ? Number((actualPetrolEquivalentCost - pressureAdjustedCost).toFixed(2))
    : 0
  const actualSavingsVsPetrol = Math.max(0, rawActualSavingsVsPetrol)
  const savingsPercent =
    hasValidTariff && petrolEquivalentCost > 0
      ? Math.max(0, Math.round((savingsVsPetrol / petrolEquivalentCost) * 100))
      : 0

  return {
    tankKg: safeTankKg,
    fillPercent,
    actualFillKg,
    fullTankCost,
    pressureAdjustedCost,
    petrolEquivalentCost,
    actualPetrolEquivalentCost,
    savingsVsPetrol,
    actualSavingsVsPetrol,
    savingsPercent,
  }
}

/**
 * Calculates full-tank cost & savings vs petrol across 8kg, 10kg, and 14kg CNG tanks.
 */
export function calculateAllTankEstimates(pricePerKg, options = {}) {
  return TANK_SIZES_KG.map((tankKg) =>
    calculateTankCostAndSavings(pricePerKg, tankKg, options),
  )
}

/**
 * Computes pan-India and selected-city average CNG ₹/kg prices.
 */
export function computePriceAverages(stations, selectedCity = 'All') {
  if (!Array.isArray(stations) || stations.length === 0) {
    return { panIndiaAvg: 0, cityAvg: 0, cityName: selectedCity }
  }

  const validStations = stations.filter((s) => s && Number.isFinite(Number(s.pricePerKg)))
  if (validStations.length === 0) {
    return { panIndiaAvg: 0, cityAvg: 0, cityName: selectedCity }
  }

  const panIndiaAvg = Number(
    (
      validStations.reduce((sum, station) => sum + Number(station.pricePerKg), 0) /
      validStations.length
    ).toFixed(2),
  )

  const cityStations =
    selectedCity && selectedCity !== 'All'
      ? validStations.filter((station) => station.city === selectedCity)
      : validStations

  const cityAvg = cityStations.length
    ? Number(
        (
          cityStations.reduce((sum, station) => sum + Number(station.pricePerKg), 0) /
          cityStations.length
        ).toFixed(2),
      )
    : panIndiaAvg

  return {
    panIndiaAvg,
    cityAvg,
    cityName: selectedCity,
  }
}

/**
 * Compares a station's price/kg against its city average and the pan-India average.
 */
export function compareStationPrice(station, allStationsOrAverages, selectedCity = null) {
  const safePrice = toFiniteNumber(station?.pricePerKg, 0)
  const stationsList = Array.isArray(allStationsOrAverages) ? allStationsOrAverages : null
  const panIndiaAvg = stationsList
    ? computePriceAverages(stationsList).panIndiaAvg
    : toFiniteNumber(allStationsOrAverages?.panIndiaAvg, safePrice)

  const targetCity = selectedCity && selectedCity !== 'All' ? selectedCity : station?.city
  const cityAvg = stationsList
    ? computePriceAverages(stationsList, targetCity).cityAvg
    : toFiniteNumber(allStationsOrAverages?.cityAvg, panIndiaAvg)

  const diffVsCity = Number((safePrice - cityAvg).toFixed(2))
  const diffVsPanIndia = Number((safePrice - panIndiaAvg).toFixed(2))

  const formatDiff = (diff, scope) => {
    if (Math.abs(diff) < 0.05) return `At ${scope} avg`
    const abs = Math.abs(diff).toFixed(2)
    return diff < 0 ? `₹${abs}/kg below ${scope}` : `₹${abs}/kg above ${scope}`
  }

  return {
    pricePerKg: safePrice,
    cityAvg,
    panIndiaAvg,
    diffVsCity,
    diffVsPanIndia,
    isCheaperThanCity: diffVsCity <= 0,
    isCheaperThanPanIndia: diffVsPanIndia <= 0,
    vsCityLabel: formatDiff(diffVsCity, 'city avg'),
    vsPanIndiaLabel: formatDiff(diffVsPanIndia, 'India avg'),
  }
}

function pickReasonTag({
  station,
  totalTimeMins,
  fillInfo,
  priceComparison,
  score,
}) {
  if (station.status === 'Maintenance' || station.activeNozzles === 0) {
    return 'Closed • Maintenance'
  }
  if (station.status === 'Low Pressure') {
    return 'Low Pressure Alert'
  }
  if (station.lastVerifiedMinsAgo > 30) {
    return 'Stale Telemetry'
  }
  if (fillInfo.isFullPressure && totalTimeMins <= 14) {
    return 'Fastest 100% Fill'
  }
  if (priceComparison.diffVsCity <= -0.5 && fillInfo.isFullPressure) {
    return 'Best Value • Full Bar'
  }
  if (priceComparison.diffVsCity <= -0.5) {
    return 'Cheapest in City'
  }
  if (station.waitMins <= 6) {
    return 'Quick No-Queue Stop'
  }
  if (fillInfo.isFullPressure) {
    return 'High Pressure 100%'
  }
  if (score >= 75) {
    return 'Balanced Smart Pick'
  }
  return 'Moderate Wait'
}

/**
 * Computes Smart Refuel Score (0–100) from 5 weighted factors:
 * - Total Time (30 pts): drive/detour ETA + queue wait (<=5m = 30, >=50m = 0)
 * - Cascade Pressure (25 pts): dispenser bar (>=200 bar full fill = 25, <=140 bar = 0)
 * - Fuel Price (20 pts): blended city delta (65%) + national price benchmark (35%)
 * - Operational Status (15 pts): Available = 15, Low Pressure = 6, Maintenance = 0
 * - Telemetry Freshness (10 pts): recency of verified telemetry (<=5m = 10, >=45m = 0)
 * Stations under Maintenance or with 0 active nozzles are capped at 15 overall.
 */
export function calculateSmartRefuelScore(
  station,
  {
    driveMins = 0,
    detourMins = null,
    allStations = null,
    averages = null,
  } = {},
) {
  const safeStation = station ?? {}
  const safeWaitMins = Math.max(0, toFiniteNumber(safeStation.waitMins, 0))
  const safePressureBar = Math.max(0, toFiniteNumber(safeStation.pressureBar, 0))
  const safePricePerKg = Math.max(0, toFiniteNumber(safeStation.pricePerKg, 100))
  const safeActiveNozzles = Math.max(0, toFiniteNumber(safeStation.activeNozzles, 0))
  const safeFreshnessMins = Math.max(0, toFiniteNumber(safeStation.lastVerifiedMinsAgo, 30))

  const travelMins =
    detourMins !== null && detourMins !== undefined
      ? Math.max(0, toFiniteNumber(detourMins, 0))
      : Math.max(0, toFiniteNumber(driveMins, 0))
  const totalTimeMins = Math.max(0, Math.round(travelMins + safeWaitMins))

  // 1. Total Time (0–30 pts)
  const timeScore = Math.round(clamp(((50 - totalTimeMins) / 45) * 30, 0, 30))

  // 2. Pressure (0–25 pts)
  const fillInfo = calculateTankFillByPressure(safePressureBar)
  const pressureScore = fillInfo.isFullPressure
    ? 25
    : Math.round(clamp(((safePressureBar - 140) / 60) * 25, 0, 25))

  // 3. Price/kg (0–20 pts)
  const priceComparison = compareStationPrice(
    { ...safeStation, pricePerKg: safePricePerKg },
    allStations ?? averages ?? { panIndiaAvg: 100, cityAvg: safePricePerKg },
  )
  const cityDeltaScore = clamp(12 + (priceComparison.cityAvg - safePricePerKg) * 2.5, 2, 20)
  const nationalRangeScore = clamp(((116 - safePricePerKg) / 30) * 20, 2, 20)
  const priceScore = Math.round(cityDeltaScore * 0.65 + nationalRangeScore * 0.35)

  // 4. Status (0–15 pts)
  let statusScore = 0
  if (safeStation.status === 'Available' && safeActiveNozzles > 0) {
    statusScore = 15
  } else if (safeStation.status === 'Low Pressure' && safeActiveNozzles > 0) {
    statusScore = 6
  }

  // 5. Freshness (0–10 pts)
  const freshnessScore = Math.round(clamp(((45 - safeFreshnessMins) / 40) * 10, 0, 10))

  let rawScore = timeScore + pressureScore + priceScore + statusScore + freshnessScore
  if (safeStation.status === 'Maintenance' || safeActiveNozzles === 0) {
    rawScore = Math.min(rawScore, 15)
  }

  const score = clamp(Math.round(rawScore), 0, 100)
  const reasonTag = pickReasonTag({
    station: {
      ...safeStation,
      waitMins: safeWaitMins,
      activeNozzles: safeActiveNozzles,
      lastVerifiedMinsAgo: safeFreshnessMins,
    },
    totalTimeMins,
    fillInfo,
    priceComparison,
    score,
  })

  return {
    score,
    reasonTag,
    totalTimeMins,
    fillInfo,
    priceComparison,
    breakdown: {
      timeScore,
      pressureScore,
      priceScore,
      statusScore,
      freshnessScore,
    },
  }
}
