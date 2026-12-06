/**
 * Curated 1-click telemetry scenarios for live demonstration.
 * Telemetry overrides merge into stationOverrides and clear cleanly on Reset Demo Data.
 */

export const MORNING_RUSH_SCENARIO = {
  id: 'morning-rush',
  city: 'Pune & PCMC',
  selectedStationId: 'cng-02',
  notice:
    'Scenario applied: Morning Rush — congested hubs flagged, >=220 bar alternates boosted.',
  overrides: {
    'cng-01': {
      pricePerKg: 99.0,
      pressureBar: 168,
      waitMins: 28,
      status: 'Low Pressure',
      lastVerifiedMinsAgo: 1,
    },
    'cng-02': {
      pricePerKg: 96.5,
      pressureBar: 222,
      waitMins: 4,
      status: 'Available',
      lastVerifiedMinsAgo: 1,
    },
    'cng-04': {
      pricePerKg: 98.2,
      pressureBar: 216,
      waitMins: 6,
      status: 'Available',
      lastVerifiedMinsAgo: 2,
    },
    'cng-05': {
      pricePerKg: 91.5,
      pressureBar: 172,
      waitMins: 25,
      status: 'Low Pressure',
      lastVerifiedMinsAgo: 1,
    },
    'cng-07': {
      pricePerKg: 91.5,
      pressureBar: 150,
      waitMins: 32,
      status: 'Maintenance',
      lastVerifiedMinsAgo: 1,
    },
    'cng-08': {
      pricePerKg: 86.98,
      pressureBar: 220,
      waitMins: 5,
      status: 'Available',
      lastVerifiedMinsAgo: 1,
    },
  },
}

export const EXPRESS_CORRIDOR_SCENARIO = {
  id: 'express-corridor',
  city: 'All',
  corridorCity: 'Pune & PCMC',
  maxDetourKm: 12,
  selectedStationId: 'cng-04',
  notice:
    'Scenario applied: Express Corridor (Shivajinagar → Magarpatta) with live express cascade pumps.',
  overrides: {
    'cng-01': {
      pricePerKg: 97.9,
      pressureBar: 214,
      waitMins: 7,
      status: 'Available',
      lastVerifiedMinsAgo: 1,
    },
    'cng-04': {
      pricePerKg: 95.8,
      pressureBar: 224,
      waitMins: 3,
      status: 'Available',
      lastVerifiedMinsAgo: 1,
    },
  },
}
