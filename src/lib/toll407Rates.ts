// Official Highway 407 ETR Light Vehicle Rate Engine (2026 & 2027)
// Sources:
// - 2026: https://www.407etr.com/en/rate-chart-light
// - 2027: https://www.407etr.com/en/2027-rates-and-fees-for-light-vehicles
// - Ontario Toll-Free Highway 407 East Regulation: https://www.ontario.ca/laws/regulation/r25076
//
// Business timezone: America/Toronto
// All per-km rates stored in CAD/km with 4 decimal places (exact cent/km precision, e.g. 79.13¢ = 0.7913).

export type Highway407Direction = "eastbound" | "westbound";
export type Official407VehicleClass = "light" | "heavy_single" | "heavy_multiple" | "unknown";

export interface Toll407TimeBand {
  label: string;
  startMinute: number; // minutes from midnight in America/Toronto (e.g., 5:00 a.m. = 300)
  endMinute: number; // exclusive end minute (e.g., 7:00 a.m. = 420; overnight wraps past 1440)
  // Exact 12-zone per-km rates in CAD (index 0 = Zone 1 .. index 11 = Zone 12)
  zoneRatesCadPerKm: number[];
}

export interface Annual407RateTable {
  year: number;
  version: string;
  effectiveStartDate: string; // YYYY-MM-DD (inclusive)
  effectiveEndDate: string; // YYYY-MM-DD (inclusive)
  sourceUrl: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  tripTollChargeCad: number; // Per trip entry onto 407 ETR (with or without transponder)
  cameraChargeCad: number; // Per trip entry WITHOUT transponder ($0 with transponder)
  heavySingleMultiplier: number; // Official 407 ETR heavy single unit multiplier (2x light)
  heavyMultipleMultiplier: number; // Official 407 ETR heavy multiple unit multiplier (3x light)
  westboundWeekday: Toll407TimeBand[];
  westboundWeekendHoliday: Toll407TimeBand[];
  eastboundWeekday: Toll407TimeBand[];
  eastboundWeekendHoliday: Toll407TimeBand[];
}

export interface Zone407Definition {
  zoneNumber: number; // 1..12
  name: string;
  fromInterchange: string;
  toInterchange: string;
  officialLengthKm: number;
  // Ordered West -> East coordinates tracing Highway 407 ETR inside this zone
  vertices: Array<[number, number]>; // [lat, lng]
}

// Official 12 Highway 407 ETR Zones (West to East, QEW Burlington to Brock Rd Pickering)
// Strictly ends at Brock Rd (lng ~ -79.0942). East of Brock Rd is Highway 407 East
// which is statutorily toll-free effective June 1, 2025 under Ontario Regulation 76/25.
export const HWY_407_ETR_ZONES: Zone407Definition[] = [
  {
    zoneNumber: 1,
    name: "Zone 1",
    fromInterchange: "QEW",
    toInterchange: "Dundas St",
    officialLengthKm: 8.49,
    vertices: [
      [43.36651, -79.80582],
      [43.36846, -79.81345],
      [43.36543, -79.82108],
      [43.37072, -79.83017],
      [43.37592, -79.83719],
      [43.38175, -79.83528],
      [43.3855, -79.83343],
      [43.39303, -79.83399],
      [43.40105, -79.83216],
      [43.40775, -79.82814],
      [43.41174, -79.82435],
    ],
  },
  {
    zoneNumber: 2,
    name: "Zone 2",
    fromInterchange: "Dundas St",
    toInterchange: "Neyagawa Blvd",
    officialLengthKm: 8.39,
    vertices: [
      [43.41174, -79.82435],
      [43.42592, -79.80807],
      [43.43378, -79.79906],
      [43.44101, -79.79247],
      [43.44783, -79.78859],
      [43.45517, -79.78639],
      [43.46373, -79.78516],
      [43.47111, -79.78211],
      [43.47657, -79.77657],
    ],
  },
  {
    zoneNumber: 3,
    name: "Zone 3",
    fromInterchange: "Neyagawa Blvd",
    toInterchange: "Highway 403",
    officialLengthKm: 6.64,
    vertices: [
      [43.47657, -79.77657],
      [43.48453, -79.76567],
      [43.49104, -79.76024],
      [43.49852, -79.75819],
      [43.51365, -79.74209],
      [43.52167, -79.73251],
      [43.5243, -79.72986],
    ],
  },
  {
    zoneNumber: 4,
    name: "Zone 4",
    fromInterchange: "Highway 403",
    toInterchange: "Highway 401",
    officialLengthKm: 16.54,
    vertices: [
      [43.5243, -79.72986],
      [43.53135, -79.73176],
      [43.53566, -79.73979],
      [43.54638, -79.75572],
      [43.55257, -79.76302],
      [43.55778, -79.77132],
      [43.56709, -79.78405],
      [43.57324, -79.79213],
      [43.58281, -79.8055],
      [43.58909, -79.81021],
      [43.59585, -79.80453],
      [43.60101, -79.79614],
      [43.60764, -79.78807],
      [43.61208, -79.78007],
      [43.61435, -79.77062],
      [43.6184, -79.76097],
      [43.6273, -79.75071],
    ],
  },
  {
    zoneNumber: 5,
    name: "Zone 5",
    fromInterchange: "Highway 401",
    toInterchange: "Highway 410",
    officialLengthKm: 8.34,
    vertices: [
      [43.6273, -79.75071],
      [43.63524, -79.74367],
      [43.64203, -79.73536],
      [43.64789, -79.72464],
      [43.65315, -79.71686],
      [43.65975, -79.70908],
      [43.66587, -79.70262],
      [43.6725, -79.69709],
      [43.68072, -79.69324],
      [43.68675, -79.69127],
    ],
  },
  {
    zoneNumber: 6,
    name: "Zone 6",
    fromInterchange: "Highway 410",
    toInterchange: "Highway 427",
    officialLengthKm: 10.7,
    vertices: [
      [43.68675, -79.69127],
      [43.70613, -79.67928],
      [43.71328, -79.67554],
      [43.72242, -79.67496],
      [43.7295, -79.67115],
      [43.74124, -79.65225],
      [43.75059, -79.64059],
      [43.75831, -79.61565],
    ],
  },
  {
    zoneNumber: 7,
    name: "Zone 7",
    fromInterchange: "Highway 427",
    toInterchange: "Highway 400",
    officialLengthKm: 5.96,
    vertices: [
      [43.75831, -79.61565],
      [43.76124, -79.60403],
      [43.76484, -79.59403],
      [43.76794, -79.58495],
      [43.77605, -79.56513],
      [43.77909, -79.55568],
      [43.78063, -79.54851],
    ],
  },
  {
    zoneNumber: 8,
    name: "Zone 8",
    fromInterchange: "Highway 400",
    toInterchange: "Yonge St",
    officialLengthKm: 11.75,
    vertices: [
      [43.78063, -79.54851],
      [43.78439, -79.53065],
      [43.7866, -79.5207],
      [43.79242, -79.49683],
      [43.79625, -79.48776],
      [43.80292, -79.4813],
      [43.81261, -79.47955],
      [43.81972, -79.47489],
      [43.82444, -79.46561],
      [43.82781, -79.4519],
      [43.83158, -79.4364],
      [43.83236, -79.43341],
    ],
  },
  {
    zoneNumber: 9,
    name: "Zone 9",
    fromInterchange: "Yonge St",
    toInterchange: "Highway 404",
    officialLengthKm: 4.66,
    vertices: [
      [43.83236, -79.43341],
      [43.83649, -79.42315],
      [43.83854, -79.4134],
      [43.83771, -79.40328],
      [43.83666, -79.39245],
      [43.8369, -79.38159],
      [43.83739, -79.37762],
    ],
  },
  {
    zoneNumber: 10,
    name: "Zone 10",
    fromInterchange: "Highway 404",
    toInterchange: "McCowan Rd",
    officialLengthKm: 7.72,
    vertices: [
      [43.83739, -79.37762],
      [43.84134, -79.35277],
      [43.84281, -79.34224],
      [43.8452, -79.32958],
      [43.84734, -79.31971],
      [43.85544, -79.28472],
    ],
  },
  {
    zoneNumber: 11,
    name: "Zone 11",
    fromInterchange: "McCowan Rd",
    toInterchange: "York Durham Line",
    officialLengthKm: 8.54,
    vertices: [
      [43.85544, -79.28472],
      [43.85766, -79.27323],
      [43.86275, -79.25862],
      [43.86671, -79.24752],
      [43.86983, -79.23556],
      [43.87631, -79.20531],
      [43.87992, -79.19635],
      [43.88635, -79.18952],
    ],
  },
  {
    zoneNumber: 12,
    name: "Zone 12",
    fromInterchange: "York Durham Line",
    toInterchange: "Brock Rd",
    officialLengthKm: 13.5,
    vertices: [
      [43.88635, -79.18952],
      [43.89287, -79.18399],
      [43.89761, -79.17547],
      [43.9003, -79.16401],
      [43.90701, -79.13515],
      [43.91197, -79.11371],
      [43.91451, -79.1039],
      [43.91604, -79.09561],
      [43.90665, -79.09754],
      [43.89326, -79.09352],
      [43.88183, -79.08886],
      [43.87732, -79.09238],
      [43.87683, -79.09451],
    ],
  },
];

// Highway 407 East corridor (Brock Rd east to Hwy 35/115) — TOLL-FREE effective June 1, 2025 (O. Reg. 76/25)
export const HWY_407_EAST_TOLL_FREE_VERTICES: Array<[number, number]> = [
  [43.8738, -79.0942],
  [43.8842, -79.021],
  [43.9145, -78.948],
  [43.9465, -78.868],
  [43.9682, -78.775],
  [43.9875, -78.665],
];

// Statutory toll-free effective date for Highway 407 East (Ontario Regulation 76/25)
export const HWY_407_EAST_TOLL_FREE_EFFECTIVE = "2025-06-01";

function centsToCad(cents: number[]): number[] {
  return cents.map((c) => Number((c / 100).toFixed(4)));
}

// =========================================================================
// OFFICIAL 2026 HIGHWAY 407 ETR LIGHT VEHICLE RATE TABLE
// Extracted verbatim from https://www.407etr.com/en/rate-chart-light
// Effective January 1, 2026 – December 31, 2026
// =========================================================================
export const OFFICIAL_2026_407_RATE_TABLE: Annual407RateTable = {
  year: 2026,
  version: "407ETR-2026-Light-v1",
  effectiveStartDate: "2026-01-01",
  effectiveEndDate: "2026-12-31",
  sourceUrl: "https://www.407etr.com/en/rate-chart-light",
  lastVerifiedDate: "2026-12-02",
  tripTollChargeCad: 1.0,
  cameraChargeCad: 5.3,
  heavySingleMultiplier: 2,
  heavyMultipleMultiplier: 3,
  westboundWeekday: [
    {
      label: "5:00 a.m. – 6:59 a.m.",
      startMinute: 300,
      endMinute: 420,
      zoneRatesCadPerKm: centsToCad([79.13, 65.16, 66.61, 61.18, 79.08, 71.55, 76.23, 72.83, 72.83, 56.49, 64.05, 64.05]),
    },
    {
      label: "7:00 a.m. – 9:29 a.m. (AM Peak)",
      startMinute: 420,
      endMinute: 570,
      zoneRatesCadPerKm: centsToCad([97.39, 65.17, 67.47, 69.59, 85.35, 100.12, 108.79, 108.79, 108.79, 62.30, 99.24, 99.24]),
    },
    {
      label: "9:30 a.m. – 10:29 a.m.",
      startMinute: 570,
      endMinute: 630,
      zoneRatesCadPerKm: centsToCad([79.08, 65.16, 66.59, 61.18, 79.08, 71.55, 76.23, 72.83, 72.83, 62.29, 66.50, 66.50]),
    },
    {
      label: "10:30 a.m. – 2:29 p.m. (Midday)",
      startMinute: 630,
      endMinute: 870,
      zoneRatesCadPerKm: centsToCad([79.07, 65.15, 66.58, 61.17, 79.07, 71.54, 76.22, 72.82, 72.82, 56.48, 62.27, 64.04]),
    },
    {
      label: "2:30 p.m. – 3:29 p.m.",
      startMinute: 870,
      endMinute: 930,
      zoneRatesCadPerKm: centsToCad([99.81, 65.17, 67.48, 69.59, 79.08, 71.55, 76.23, 72.83, 72.83, 62.28, 62.28, 64.05]),
    },
    {
      label: "3:30 p.m. – 5:59 p.m. (PM Peak)",
      startMinute: 930,
      endMinute: 1080,
      zoneRatesCadPerKm: centsToCad([99.81, 65.18, 67.49, 69.60, 85.36, 100.13, 108.80, 108.79, 108.79, 62.29, 70.76, 70.76]),
    },
    {
      label: "6:00 p.m. – 8:59 p.m.",
      startMinute: 1080,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([79.08, 65.17, 66.59, 69.48, 79.08, 71.55, 76.23, 72.83, 72.83, 62.28, 62.28, 64.05]),
    },
    {
      label: "9:00 p.m. – 4:59 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1740, // wraps to 05:00 next day
      zoneRatesCadPerKm: centsToCad([50.66, 50.56, 50.53, 50.49, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56]),
    },
  ],
  westboundWeekendHoliday: [
    {
      label: "8:30 a.m. – 9:59 a.m.",
      startMinute: 510,
      endMinute: 600,
      zoneRatesCadPerKm: centsToCad([63.43, 59.31, 50.54, 50.50, 50.57, 50.57, 71.91, 71.91, 55.99, 50.57, 50.57, 71.91]),
    },
    {
      label: "10:00 a.m. – 6:59 p.m.",
      startMinute: 600,
      endMinute: 1140,
      zoneRatesCadPerKm: centsToCad([63.44, 59.32, 50.55, 50.51, 59.61, 83.19, 87.27, 78.86, 87.27, 50.58, 50.58, 83.99]),
    },
    {
      label: "7:00 p.m. – 8:59 p.m.",
      startMinute: 1140,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([63.43, 58.29, 50.54, 50.50, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57]),
    },
    {
      label: "9:00 p.m. – 8:29 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1950, // wraps to 08:30 next day
      zoneRatesCadPerKm: centsToCad([50.66, 50.56, 50.53, 50.49, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56]),
    },
  ],
  eastboundWeekday: [
    {
      label: "5:00 a.m. – 6:59 a.m.",
      startMinute: 300,
      endMinute: 420,
      zoneRatesCadPerKm: centsToCad([56.49, 57.32, 62.52, 60.70, 68.25, 81.32, 82.76, 80.83, 82.79, 67.79, 73.08, 77.87]),
    },
    {
      label: "7:00 a.m. – 9:29 a.m. (AM Peak)",
      startMinute: 420,
      endMinute: 570,
      zoneRatesCadPerKm: centsToCad([62.90, 62.54, 62.54, 62.55, 69.33, 106.58, 112.79, 112.79, 112.79, 95.60, 95.60, 95.60]),
    },
    {
      label: "9:30 a.m. – 10:29 a.m.",
      startMinute: 570,
      endMinute: 630,
      zoneRatesCadPerKm: centsToCad([62.52, 62.53, 62.53, 62.52, 68.95, 81.32, 82.76, 80.83, 82.79, 67.79, 73.08, 78.02]),
    },
    {
      label: "10:30 a.m. – 2:29 p.m. (Midday)",
      startMinute: 630,
      endMinute: 870,
      zoneRatesCadPerKm: centsToCad([56.48, 57.31, 62.51, 60.69, 68.24, 81.31, 82.75, 80.82, 82.78, 67.78, 73.07, 77.86]),
    },
    {
      label: "2:30 p.m. – 3:29 p.m.",
      startMinute: 870,
      endMinute: 930,
      zoneRatesCadPerKm: centsToCad([62.84, 62.52, 62.52, 62.53, 69.31, 81.32, 82.76, 80.83, 82.79, 69.40, 73.08, 97.06]),
    },
    {
      label: "3:30 p.m. – 5:59 p.m. (PM Peak)",
      startMinute: 930,
      endMinute: 1080,
      zoneRatesCadPerKm: centsToCad([62.89, 62.53, 62.53, 62.54, 69.32, 106.59, 119.21, 119.21, 119.21, 102.73, 116.90, 116.87]),
    },
    {
      label: "6:00 p.m. – 8:59 p.m.",
      startMinute: 1080,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([62.88, 62.52, 62.52, 62.37, 68.25, 81.32, 82.76, 80.83, 82.79, 67.79, 73.08, 77.87]),
    },
    {
      label: "9:00 p.m. – 4:59 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1740,
      zoneRatesCadPerKm: centsToCad([49.93, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56]),
    },
  ],
  eastboundWeekendHoliday: [
    {
      label: "8:30 a.m. – 9:59 a.m.",
      startMinute: 510,
      endMinute: 600,
      zoneRatesCadPerKm: centsToCad([49.94, 50.57, 50.57, 50.57, 50.57, 71.91, 71.91, 71.91, 71.91, 56.14, 50.57, 71.90]),
    },
    {
      label: "10:00 a.m. – 6:59 p.m.",
      startMinute: 600,
      endMinute: 1140,
      zoneRatesCadPerKm: centsToCad([49.95, 50.58, 50.58, 50.58, 50.58, 79.01, 87.27, 87.27, 87.27, 56.15, 52.84, 84.04]),
    },
    {
      label: "7:00 p.m. – 8:59 p.m.",
      startMinute: 1140,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([49.94, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 50.57, 71.91]),
    },
    {
      label: "9:00 p.m. – 8:29 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1950,
      zoneRatesCadPerKm: centsToCad([49.93, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56, 50.56]),
    },
  ],
};

// =========================================================================
// OFFICIAL 2027 HIGHWAY 407 ETR LIGHT VEHICLE RATE TABLE
// Extracted verbatim from https://www.407etr.com/en/2027-rates-and-fees-for-light-vehicles
// Effective January 1, 2027 – December 31, 2027
// =========================================================================
export const OFFICIAL_2027_407_RATE_TABLE: Annual407RateTable = {
  year: 2027,
  version: "407ETR-2027-Light-v1",
  effectiveStartDate: "2027-01-01",
  effectiveEndDate: "2027-12-31",
  sourceUrl: "https://www.407etr.com/en/2027-rates-and-fees-for-light-vehicles",
  lastVerifiedDate: "2026-12-02",
  tripTollChargeCad: 1.0,
  cameraChargeCad: 5.4,
  heavySingleMultiplier: 2,
  heavyMultipleMultiplier: 3,
  westboundWeekday: [
    {
      label: "5:00 a.m. – 6:59 a.m.",
      startMinute: 300,
      endMinute: 420,
      zoneRatesCadPerKm: centsToCad([94.95, 74.94, 76.61, 70.36, 94.89, 78.71, 87.66, 83.75, 83.75, 67.79, 70.46, 70.46]),
    },
    {
      label: "7:00 a.m. – 9:29 a.m. (AM Peak)",
      startMinute: 420,
      endMinute: 570,
      zoneRatesCadPerKm: centsToCad([116.86, 74.95, 77.60, 80.03, 98.16, 110.14, 130.54, 130.54, 130.54, 74.76, 119.08, 119.08]),
    },
    {
      label: "9:30 a.m. – 10:29 a.m.",
      startMinute: 570,
      endMinute: 630,
      zoneRatesCadPerKm: centsToCad([90.95, 74.94, 76.58, 70.36, 90.95, 78.71, 83.86, 80.12, 80.12, 74.75, 73.15, 73.15]),
    },
    {
      label: "10:30 a.m. – 12:29 p.m.",
      startMinute: 630,
      endMinute: 750,
      zoneRatesCadPerKm: centsToCad([90.94, 74.93, 76.57, 70.35, 90.94, 78.70, 83.85, 80.11, 80.11, 67.78, 68.50, 70.45]),
    },
    {
      label: "12:30 p.m. – 2:29 p.m.",
      startMinute: 750,
      endMinute: 870,
      zoneRatesCadPerKm: centsToCad([90.95, 74.94, 76.58, 70.36, 90.95, 78.71, 83.86, 80.12, 80.12, 67.78, 68.51, 70.46]),
    },
    {
      label: "2:30 p.m. – 3:29 p.m.",
      startMinute: 870,
      endMinute: 930,
      zoneRatesCadPerKm: centsToCad([119.76, 74.95, 77.61, 80.03, 94.89, 78.72, 83.87, 80.13, 80.13, 74.74, 68.52, 70.47]),
    },
    {
      label: "3:30 p.m. – 5:59 p.m. (PM Peak)",
      startMinute: 930,
      endMinute: 1080,
      zoneRatesCadPerKm: centsToCad([119.77, 74.96, 77.62, 80.04, 99.63, 120.15, 130.56, 130.54, 130.54, 74.75, 77.84, 77.84]),
    },
    {
      label: "6:00 p.m. – 8:59 p.m.",
      startMinute: 1080,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([90.95, 74.95, 76.58, 80.03, 90.95, 78.71, 83.86, 80.12, 80.12, 74.74, 68.51, 70.46]),
    },
    {
      label: "9:00 p.m. – 4:59 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1740,
      zoneRatesCadPerKm: centsToCad([55.73, 55.62, 55.59, 55.54, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62]),
    },
  ],
  westboundWeekendHoliday: [
    {
      label: "8:30 a.m. – 9:59 a.m.",
      startMinute: 510,
      endMinute: 600,
      zoneRatesCadPerKm: centsToCad([76.11, 65.25, 55.60, 60.60, 55.63, 55.63, 86.29, 86.29, 61.59, 55.63, 55.63, 79.11]),
    },
    {
      label: "10:00 a.m. – 6:59 p.m.",
      startMinute: 600,
      endMinute: 1140,
      zoneRatesCadPerKm: centsToCad([76.12, 65.26, 55.61, 60.61, 70.97, 99.82, 104.72, 94.63, 104.72, 55.64, 55.64, 100.78]),
    },
    {
      label: "7:00 p.m. – 8:59 p.m.",
      startMinute: 1140,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([76.11, 64.12, 55.60, 55.55, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63]),
    },
    {
      label: "9:00 p.m. – 8:29 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1950,
      zoneRatesCadPerKm: centsToCad([55.73, 55.62, 55.59, 55.54, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62]),
    },
  ],
  eastboundWeekday: [
    {
      label: "5:00 a.m. – 6:59 a.m.",
      startMinute: 300,
      endMinute: 420,
      zoneRatesCadPerKm: centsToCad([64.97, 65.92, 71.90, 69.81, 78.49, 89.46, 95.17, 92.95, 95.21, 74.57, 80.39, 89.55]),
    },
    {
      label: "7:00 a.m. – 9:29 a.m. (AM Peak)",
      startMinute: 420,
      endMinute: 570,
      zoneRatesCadPerKm: centsToCad([72.34, 71.93, 71.93, 71.94, 79.73, 127.89, 135.34, 135.34, 135.34, 114.72, 114.72, 114.72]),
    },
    {
      label: "9:30 a.m. – 10:29 a.m.",
      startMinute: 570,
      endMinute: 630,
      zoneRatesCadPerKm: centsToCad([71.90, 71.91, 71.91, 71.90, 79.30, 89.46, 92.10, 88.92, 91.07, 74.57, 80.39, 89.72]),
    },
    {
      label: "10:30 a.m. – 12:29 p.m.",
      startMinute: 630,
      endMinute: 750,
      zoneRatesCadPerKm: centsToCad([64.96, 65.91, 71.89, 69.80, 78.48, 89.45, 92.09, 88.91, 91.06, 74.56, 80.38, 86.51]),
    },
    {
      label: "12:30 p.m. – 2:29 p.m.",
      startMinute: 750,
      endMinute: 870,
      zoneRatesCadPerKm: centsToCad([64.97, 65.92, 71.90, 69.81, 78.49, 89.46, 95.16, 88.92, 91.07, 74.57, 80.39, 89.54]),
    },
    {
      label: "2:30 p.m. – 3:29 p.m.",
      startMinute: 870,
      endMinute: 930,
      zoneRatesCadPerKm: centsToCad([72.27, 71.90, 71.91, 71.91, 79.71, 89.47, 95.17, 88.93, 91.08, 76.34, 80.40, 111.62]),
    },
    {
      label: "3:30 p.m. – 5:59 p.m. (PM Peak)",
      startMinute: 930,
      endMinute: 1080,
      zoneRatesCadPerKm: centsToCad([72.33, 71.91, 71.92, 71.93, 79.72, 127.90, 143.05, 143.05, 143.05, 123.27, 140.28, 140.24]),
    },
    {
      label: "6:00 p.m. – 8:59 p.m.",
      startMinute: 1080,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([72.32, 71.90, 71.90, 71.73, 78.49, 89.46, 92.10, 88.92, 91.07, 74.57, 80.39, 89.55]),
    },
    {
      label: "9:00 p.m. – 4:59 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1740,
      zoneRatesCadPerKm: centsToCad([54.93, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62]),
    },
  ],
  eastboundWeekendHoliday: [
    {
      label: "8:30 a.m. – 9:59 a.m.",
      startMinute: 510,
      endMinute: 600,
      zoneRatesCadPerKm: centsToCad([54.94, 55.63, 55.63, 55.63, 55.63, 86.29, 86.29, 86.29, 86.29, 61.76, 55.63, 86.28]),
    },
    {
      label: "10:00 a.m. – 6:59 p.m.",
      startMinute: 600,
      endMinute: 1140,
      zoneRatesCadPerKm: centsToCad([54.95, 55.64, 55.64, 55.64, 55.64, 94.81, 104.72, 104.72, 104.72, 61.77, 58.13, 100.84]),
    },
    {
      label: "7:00 p.m. – 8:59 p.m.",
      startMinute: 1140,
      endMinute: 1260,
      zoneRatesCadPerKm: centsToCad([54.94, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 55.63, 86.29]),
    },
    {
      label: "9:00 p.m. – 8:29 a.m. (Off-Peak)",
      startMinute: 1260,
      endMinute: 1950,
      zoneRatesCadPerKm: centsToCad([54.93, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62, 55.62]),
    },
  ],
};

export const DEFAULT_ANNUAL_407_RATE_TABLES: Annual407RateTable[] = [
  OFFICIAL_2026_407_RATE_TABLE,
  OFFICIAL_2027_407_RATE_TABLE,
];

// =========================================================================
// TIMEZONE (America/Toronto) & ONTARIO STATUTORY HOLIDAY UTILITIES
// =========================================================================

export interface TorontoDateTimeParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  weekday: number; // 0=Sun..6=Sat
  dateStr: string; // YYYY-MM-DD
  minuteOfDay: number; // 0..1439
}

export function getTorontoDateTimeParts(date: Date): TorontoDateTimeParts {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }

  const year = parseInt(map.year || "2026", 10);
  const month = parseInt(map.month || "1", 10);
  const day = parseInt(map.day || "1", 10);
  let hour = parseInt(map.hour || "0", 10);
  if (hour === 24) hour = 0;
  const minute = parseInt(map.minute || "0", 10);

  const wdMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekday = wdMap[map.weekday || "Mon"] ?? 1;
  const dateStr = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  return {
    year,
    month,
    day,
    hour,
    minute,
    weekday,
    dateStr,
    minuteOfDay: hour * 60 + minute,
  };
}

/**
 * Convert a Toronto local date (YYYY-MM-DD) + time (HH:mm) string into an exact UTC Date object,
 * correctly handling EST (UTC-5) and EDT (UTC-4) daylight saving transitions.
 */
export function parseTorontoLocalDateTime(dateStr?: string | null, timeStr?: string | null): Date {
  const now = new Date();
  const fallback = getTorontoDateTimeParts(now);

  const dMatch = (dateStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const tMatch = (timeStr || "").trim().match(/^(\d{1,2}):(\d{2})/);

  const year = dMatch ? parseInt(dMatch[1], 10) : fallback.year;
  const month = dMatch ? parseInt(dMatch[2], 10) : fallback.month;
  const day = dMatch ? parseInt(dMatch[3], 10) : fallback.day;
  const hour = tMatch ? Math.min(23, Math.max(0, parseInt(tMatch[1], 10))) : fallback.hour;
  const minute = tMatch ? Math.min(59, Math.max(0, parseInt(tMatch[2], 10))) : fallback.minute;

  // First approximation assuming UTC-5, then refine via Intl comparison
  const approxUtcMs = Date.UTC(year, month - 1, day, hour + 5, minute, 0, 0);
  const candidate = new Date(approxUtcMs);
  const actual = getTorontoDateTimeParts(candidate);

  // Compute signed minute offset between desired Toronto wall time and candidate Toronto wall time
  const desiredSerial = Date.UTC(year, month - 1, day, hour, minute);
  const actualSerial = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute);
  const diffMs = desiredSerial - actualSerial;

  return new Date(approxUtcMs + diffMs);
}

// Compute Easter Sunday (Gregorian) to derive Good Friday for any year
function getEasterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): string {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const offset = (weekday - firstDow + 7) % 7;
  const day = 1 + offset + (nth - 1) * 7;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function lastMondayBeforeMay25(year: number): string {
  const may24 = new Date(Date.UTC(year, 4, 24));
  const dow = may24.getUTCDay(); // 0=Sun..6=Sat
  const daysBack = (dow + 6) % 7; // 0 if Mon, 6 if Sun
  const day = 24 - daysBack;
  return `${year}-05-${String(day).padStart(2, "0")}`;
}

/**
 * Returns the 9 official Ontario Statutory Holidays recognized by 407 ETR:
 * New Year's Day, Family Day, Good Friday, Victoria Day, Canada Day,
 * Labour Day, Thanksgiving Day, Christmas Day, Boxing Day.
 */
export function getOntarioStatutoryHolidays(year: number): Set<string> {
  const easter = getEasterSunday(year);
  const easterDate = new Date(Date.UTC(year, easter.month - 1, easter.day));
  const goodFridayDate = new Date(easterDate.getTime() - 2 * 86400_000);
  const gfStr = `${goodFridayDate.getUTCFullYear()}-${String(goodFridayDate.getUTCMonth() + 1).padStart(2, "0")}-${String(goodFridayDate.getUTCDate()).padStart(2, "0")}`;

  return new Set([
    `${year}-01-01`, // New Year's Day
    nthWeekdayOfMonth(year, 2, 1, 3), // Family Day (3rd Monday in February)
    gfStr, // Good Friday
    lastMondayBeforeMay25(year), // Victoria Day (Monday preceding May 25)
    `${year}-07-01`, // Canada Day
    nthWeekdayOfMonth(year, 9, 1, 1), // Labour Day (1st Monday in September)
    nthWeekdayOfMonth(year, 10, 1, 2), // Thanksgiving Day (2nd Monday in October)
    `${year}-12-25`, // Christmas Day
    `${year}-12-26`, // Boxing Day
  ]);
}

export function isWeekendOrOntarioHoliday(parts: TorontoDateTimeParts): {
  isWeekendOrHoliday: boolean;
  reason: string;
} {
  if (parts.weekday === 0 || parts.weekday === 6) {
    return { isWeekendOrHoliday: true, reason: parts.weekday === 0 ? "Sunday" : "Saturday" };
  }
  const holidays = getOntarioStatutoryHolidays(parts.year);
  if (holidays.has(parts.dateStr)) {
    return { isWeekendOrHoliday: true, reason: "Ontario Statutory Holiday" };
  }
  return { isWeekendOrHoliday: false, reason: "Weekday" };
}

export function selectRateTableForDate(
  dateStr: string,
  tables: Annual407RateTable[] = DEFAULT_ANNUAL_407_RATE_TABLES
): Annual407RateTable | null {
  for (const t of tables) {
    if (dateStr >= t.effectiveStartDate && dateStr <= t.effectiveEndDate) {
      return t;
    }
  }
  return null;
}

export function selectTimeBand(bands: Toll407TimeBand[], minuteOfDay: number): Toll407TimeBand {
  for (const band of bands) {
    if (band.endMinute <= 1440) {
      if (minuteOfDay >= band.startMinute && minuteOfDay < band.endMinute) {
        return band;
      }
    } else {
      // Overnight wrapping band (e.g., 21:00..04:59 => startMinute 1260, endMinute 1740)
      const wrappedEnd = band.endMinute - 1440;
      if (minuteOfDay >= band.startMinute || minuteOfDay < wrappedEnd) {
        return band;
      }
    }
  }
  // Fallback to off-peak last band if malformed custom table
  return bands[bands.length - 1];
}

// =========================================================================
// GOOGLE POLYLINE DECODER & GEOMETRY UTILITIES
// =========================================================================

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export function decodePolyline(encoded: string): LatLngPoint[] {
  const points: LatLngPoint[] = [];
  if (!encoded) return points;

  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

export function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371.0088;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Approximate planar distance in km from point P to segment A-B (accurate at GTA latitude ~43.7°)
function pointToSegmentDistanceKm(
  p: LatLngPoint,
  a: [number, number],
  b: [number, number]
): { distKm: number; headingDeg: number } {
  const cosLat = Math.cos((43.7 * Math.PI) / 180);
  const kmPerLat = 111.132;
  const kmPerLng = 111.32 * cosLat;

  const px = (p.lng - a[1]) * kmPerLng;
  const py = (p.lat - a[0]) * kmPerLat;
  const bx = (b[1] - a[1]) * kmPerLng;
  const by = (b[0] - a[0]) * kmPerLat;

  const lenSq = bx * bx + by * by;
  let t = 0;
  if (lenSq > 1e-12) {
    t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  }
  const dx = px - t * bx;
  const dy = py - t * by;
  const distKm = Math.sqrt(dx * dx + dy * dy);
  const headingDeg = ((Math.atan2(by, bx) * 180) / Math.PI + 360) % 360;
  return { distKm, headingDeg };
}

function segmentHeadingDeg(a: LatLngPoint, b: LatLngPoint): number {
  const cosLat = Math.cos((43.7 * Math.PI) / 180);
  const dx = (b.lng - a.lng) * cosLat;
  const dy = b.lat - a.lat;
  return ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
}

function angleDiffDeg(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// Match a point + travel heading against the 12 official 407 ETR zones OR toll-free 407 East
function classifyPointOnHighway407(
  mid: LatLngPoint,
  travelHeading: number
): {
  on407Etr: boolean;
  on407EastTollFree: boolean;
  zoneNumber: number | null;
  direction: Highway407Direction | null;
} {
  // Quick bounding box pre-filter for 407 corridor (QEW Burlington to Hwy 35/115)
  if (mid.lat < 43.34 || mid.lat > 44.02 || mid.lng < -79.84 || mid.lng > -78.62) {
    return { on407Etr: false, on407EastTollFree: false, zoneNumber: null, direction: null };
  }

  // Strictly check Highway 407 East (east of Brock Rd, lng > -79.0942)
  if (mid.lng > -79.0942) {
    let bestEastDist = Infinity;
    let bestEastHeading = 0;
    for (let i = 0; i < HWY_407_EAST_TOLL_FREE_VERTICES.length - 1; i++) {
      const { distKm, headingDeg } = pointToSegmentDistanceKm(
        mid,
        HWY_407_EAST_TOLL_FREE_VERTICES[i],
        HWY_407_EAST_TOLL_FREE_VERTICES[i + 1]
      );
      if (distKm < bestEastDist) {
        bestEastDist = distKm;
        bestEastHeading = headingDeg;
      }
    }
    if (bestEastDist <= 0.45) {
      const ebDiff = angleDiffDeg(travelHeading, bestEastHeading);
      const wbDiff = angleDiffDeg(travelHeading, (bestEastHeading + 180) % 360);
      if (Math.min(ebDiff, wbDiff) <= 38) {
        return {
          on407Etr: false,
          on407EastTollFree: true,
          zoneNumber: null,
          direction: ebDiff <= wbDiff ? "eastbound" : "westbound",
        };
      }
    }
    return { on407Etr: false, on407EastTollFree: false, zoneNumber: null, direction: null };
  }

  // Check the 12 tolled Highway 407 ETR zones (west of Brock Rd)
  let bestDist = Infinity;
  let bestZone: number | null = null;
  let bestCorridorHeading = 0;

  for (const zone of HWY_407_ETR_ZONES) {
    for (let i = 0; i < zone.vertices.length - 1; i++) {
      const { distKm, headingDeg } = pointToSegmentDistanceKm(
        mid,
        zone.vertices[i],
        zone.vertices[i + 1]
      );
      if (distKm < bestDist) {
        bestDist = distKm;
        bestZone = zone.zoneNumber;
        bestCorridorHeading = headingDeg;
      }
    }
  }

  // Must be within 450 m of 407 ETR centerline AND moving parallel (<= 38°) to avoid false positives on bridges/underpasses
  if (bestZone !== null && bestDist <= 0.45) {
    const ebDiff = angleDiffDeg(travelHeading, bestCorridorHeading);
    const wbDiff = angleDiffDeg(travelHeading, (bestCorridorHeading + 180) % 360);
    if (Math.min(ebDiff, wbDiff) <= 38) {
      return {
        on407Etr: true,
        on407EastTollFree: false,
        zoneNumber: bestZone,
        direction: ebDiff <= wbDiff ? "eastbound" : "westbound",
      };
    }
  }

  return { on407Etr: false, on407EastTollFree: false, zoneNumber: null, direction: null };
}

export interface ZoneChargeBreakdown {
  zoneNumber: number;
  zoneName: string;
  interchanges: string;
  distanceKm: number;
  rateCadPerKm: number;
  chargeCad: number;
}

export interface Highway407TripSegment {
  segmentIndex: number;
  direction: Highway407Direction;
  entryOffsetFraction: number; // fraction of route distance before entering 407 ETR
  entryTimeIso: string;
  entryTimeTorontoLabel: string;
  dayScheduleType: "Weekday" | "Weekend / Ontario Statutory Holiday";
  timeBandLabel: string;
  total407Km: number;
  zones: ZoneChargeBreakdown[];
  distanceTollCad: number;
  tripTollChargeCad: number;
  cameraChargeCad: number;
  segmentTotalCad: number;
}

export interface Official407CalculationResult {
  status: "verified" | "no_407_etr" | "pending_confirmation";
  uses407Etr: boolean;
  uses407EastTollFree: boolean;
  tollFree407EastKm: number;
  total407EtrKm: number;
  totalTollCad: number | null;
  distanceTollCad: number;
  tripTollChargesCad: number;
  cameraChargesCad: number;
  entryCount: number;
  rateTableVersion: string | null;
  rateSourceUrl: string | null;
  rateLastVerifiedDate: string | null;
  vehicleClass: Official407VehicleClass;
  hasTransponder: boolean;
  segments: Highway407TripSegment[];
  reason?: string;
}

/**
 * Inspect an encoded Google route polyline and calculate the exact official Highway 407 ETR toll
 * using effective-dated 2026/2027 published rate tables, entry-time-on-407 calculation,
 * zone-by-zone distance summation, multiple entry/exit handling, and statutory 407 East exclusion.
 */
export function calculateOfficial407TollFromPolyline(params: {
  encodedPolyline: string;
  scheduledPickupDate: Date;
  totalRouteDurationSeconds: number;
  vehicleClass: Official407VehicleClass;
  hasTransponder: boolean;
  rateTables?: Annual407RateTable[];
  routeStepHints?: string[];
}): Official407CalculationResult {
  const rateTables = params.rateTables || DEFAULT_ANNUAL_407_RATE_TABLES;
  const rawPoints = decodePolyline(params.encodedPolyline);

  if (rawPoints.length < 2) {
    return {
      status: "pending_confirmation",
      uses407Etr: false,
      uses407EastTollFree: false,
      tollFree407EastKm: 0,
      total407EtrKm: 0,
      totalTollCad: null,
      distanceTollCad: 0,
      tripTollChargesCad: 0,
      cameraChargesCad: 0,
      entryCount: 0,
      rateTableVersion: null,
      rateSourceUrl: null,
      rateLastVerifiedDate: null,
      vehicleClass: params.vehicleClass,
      hasTransponder: params.hasTransponder,
      segments: [],
      reason: "Route geometry unavailable for 407 ETR zone calculation.",
    };
  }

  // Resample polyline into steps <= 0.25 km for high-precision zone boundary attribution
  const subSegments: Array<{
    mid: LatLngPoint;
    lenKm: number;
    heading: number;
    cumDistBeforeKm: number;
  }> = [];

  let totalPolyKm = 0;
  for (let i = 0; i < rawPoints.length - 1; i++) {
    const a = rawPoints[i];
    const b = rawPoints[i + 1];
    const segLen = haversineKm(a, b);
    if (segLen < 0.002) continue;

    const pieces = Math.max(1, Math.ceil(segLen / 0.25));
    const heading = segmentHeadingDeg(a, b);
    for (let k = 0; k < pieces; k++) {
      const f0 = k / pieces;
      const f1 = (k + 1) / pieces;
      const mid: LatLngPoint = {
        lat: a.lat + (b.lat - a.lat) * ((f0 + f1) / 2),
        lng: a.lng + (b.lng - a.lng) * ((f0 + f1) / 2),
      };
      const pieceLen = segLen / pieces;
      subSegments.push({
        mid,
        lenKm: pieceLen,
        heading,
        cumDistBeforeKm: totalPolyKm,
      });
      totalPolyKm += pieceLen;
    }
  }

  // Classify every resampled sub-segment
  const classified = subSegments.map((s) => ({
    ...s,
    match: classifyPointOnHighway407(s.mid, s.heading),
  }));

  // Track toll-free Highway 407 East distance (Ontario Reg. 76/25)
  let tollFree407EastKm = 0;
  for (const c of classified) {
    if (c.match.on407EastTollFree) {
      tollFree407EastKm += c.lenKm;
    }
  }

  // Group contiguous Highway 407 ETR sub-segments into distinct entry/exit runs.
  // Allow brief GPS/ramp gaps up to 0.7 km within the same run; gaps > 0.7 km start a separate 407 entry.
  interface RawRun {
    startDistKm: number;
    ebKm: number;
    wbKm: number;
    totalKm: number;
    zoneKm: Map<number, number>;
  }

  const runs: RawRun[] = [];
  let currentRun: RawRun | null = null;
  let off407GapKm = 0;

  for (const c of classified) {
    if (c.match.on407Etr && c.match.zoneNumber !== null) {
      if (!currentRun || off407GapKm > 0.7) {
        if (currentRun) runs.push(currentRun);
        currentRun = {
          startDistKm: c.cumDistBeforeKm,
          ebKm: 0,
          wbKm: 0,
          totalKm: 0,
          zoneKm: new Map(),
        };
      }
      off407GapKm = 0;
      currentRun.totalKm += c.lenKm;
      if (c.match.direction === "eastbound") currentRun.ebKm += c.lenKm;
      else currentRun.wbKm += c.lenKm;

      currentRun.zoneKm.set(
        c.match.zoneNumber,
        (currentRun.zoneKm.get(c.match.zoneNumber) || 0) + c.lenKm
      );
    } else if (currentRun) {
      off407GapKm += c.lenKm;
    }
  }
  if (currentRun) runs.push(currentRun);

  // Filter out micro-glances/overpass artefacts (< 1.2 km contiguous travel on 407 ETR)
  const validRuns = runs.filter((r) => r.totalKm >= 1.2);

  // Also check if Google route step instructions explicitly mention "407 ETR" when geometry missed it
  const stepText = (params.routeStepHints || []).join(" ").toLowerCase();
  const mentions407EtrInSteps =
    /\b407\s*etr\b/.test(stepText) ||
    (/\bhwy\s*407\b|\bhighway\s*407\b|\b407\s*express\b/.test(stepText) &&
      tollFree407EastKm < 1.2);

  if (validRuns.length === 0) {
    if (mentions407EtrInSteps && tollFree407EastKm < 1.2) {
      return {
        status: "pending_confirmation",
        uses407Etr: true,
        uses407EastTollFree: tollFree407EastKm >= 1.2,
        tollFree407EastKm: Number(tollFree407EastKm.toFixed(2)),
        total407EtrKm: 0,
        totalTollCad: null,
        distanceTollCad: 0,
        tripTollChargesCad: 0,
        cameraChargesCad: 0,
        entryCount: 0,
        rateTableVersion: null,
        rateSourceUrl: null,
        rateLastVerifiedDate: null,
        vehicleClass: params.vehicleClass,
        hasTransponder: params.hasTransponder,
        segments: [],
        reason:
          "Route instructions reference Highway 407 ETR, but chargeable zone geometry could not be verified automatically.",
      };
    }

    return {
      status: "no_407_etr",
      uses407Etr: false,
      uses407EastTollFree: tollFree407EastKm >= 1.2,
      tollFree407EastKm: Number(tollFree407EastKm.toFixed(2)),
      total407EtrKm: 0,
      totalTollCad: 0,
      distanceTollCad: 0,
      tripTollChargesCad: 0,
      cameraChargesCad: 0,
      entryCount: 0,
      rateTableVersion: null,
      rateSourceUrl: null,
      rateLastVerifiedDate: null,
      vehicleClass: params.vehicleClass,
      hasTransponder: params.hasTransponder,
      segments: [],
      reason:
        tollFree407EastKm >= 1.2
          ? "Route uses Highway 407 East (east of Brock Rd), which is statutorily toll-free under Ontario Regulation 76/25."
          : "Route does not travel on tolled Highway 407 ETR.",
    };
  }

  // If physical vehicle class is unknown, do NOT guess a toll — require admin verification
  if (params.vehicleClass === "unknown") {
    const total407Km = validRuns.reduce((acc, r) => acc + r.totalKm, 0);
    return {
      status: "pending_confirmation",
      uses407Etr: true,
      uses407EastTollFree: tollFree407EastKm >= 1.2,
      tollFree407EastKm: Number(tollFree407EastKm.toFixed(2)),
      total407EtrKm: Number(total407Km.toFixed(2)),
      totalTollCad: null,
      distanceTollCad: 0,
      tripTollChargesCad: 0,
      cameraChargesCad: 0,
      entryCount: validRuns.length,
      rateTableVersion: null,
      rateSourceUrl: null,
      rateLastVerifiedDate: null,
      vehicleClass: params.vehicleClass,
      hasTransponder: params.hasTransponder,
      segments: [],
      reason: "Assigned vehicle toll classification is unknown and requires admin verification.",
    };
  }

  // Calculate toll for each contiguous Highway 407 ETR entry/exit segment
  const segments: Highway407TripSegment[] = [];
  let totalDistanceToll = 0;
  let totalTripTollCharges = 0;
  let totalCameraCharges = 0;
  let total407Km = 0;
  let usedRateVersion: string | null = null;
  let usedRateSource: string | null = null;
  let usedRateVerified: string | null = null;

  for (let idx = 0; idx < validRuns.length; idx++) {
    const run = validRuns[idx];
    const entryFraction = totalPolyKm > 0 ? Math.min(0.95, Math.max(0, run.startDistKm / totalPolyKm)) : 0;
    // Compute ESTIMATED ENTRY TIME ONTO 407 ETR (NOT pickup time when pre-407 travel exists!)
    const preHighwayDurationSec = Math.round(
      Math.max(0, params.totalRouteDurationSeconds) * entryFraction
    );
    const entryDate = new Date(params.scheduledPickupDate.getTime() + preHighwayDurationSec * 1000);
    const torontoParts = getTorontoDateTimeParts(entryDate);

    // Select effective-dated official rate table — NEVER silently use expired/unverified rates!
    const table = selectRateTableForDate(torontoParts.dateStr, rateTables);
    if (!table) {
      return {
        status: "pending_confirmation",
        uses407Etr: true,
        uses407EastTollFree: tollFree407EastKm >= 1.2,
        tollFree407EastKm: Number(tollFree407EastKm.toFixed(2)),
        total407EtrKm: Number(validRuns.reduce((a, r) => a + r.totalKm, 0).toFixed(2)),
        totalTollCad: null,
        distanceTollCad: 0,
        tripTollChargesCad: 0,
        cameraChargesCad: 0,
        entryCount: validRuns.length,
        rateTableVersion: null,
        rateSourceUrl: null,
        rateLastVerifiedDate: null,
        vehicleClass: params.vehicleClass,
        hasTransponder: params.hasTransponder,
        segments: [],
        reason: `No verified official 407 ETR rate table covers scheduled entry date ${torontoParts.dateStr}.`,
      };
    }

    usedRateVersion = table.version;
    usedRateSource = table.sourceUrl;
    usedRateVerified = table.lastVerifiedDate;

    const direction: Highway407Direction = run.ebKm >= run.wbKm ? "eastbound" : "westbound";
    const holidayCheck = isWeekendOrOntarioHoliday(torontoParts);

    const scheduleBands =
      direction === "eastbound"
        ? holidayCheck.isWeekendOrHoliday
          ? table.eastboundWeekendHoliday
          : table.eastboundWeekday
        : holidayCheck.isWeekendOrHoliday
          ? table.westboundWeekendHoliday
          : table.westboundWeekday;

    const activeBand = selectTimeBand(scheduleBands, torontoParts.minuteOfDay);

    const vehicleMultiplier =
      params.vehicleClass === "heavy_multiple"
        ? table.heavyMultipleMultiplier
        : params.vehicleClass === "heavy_single"
          ? table.heavySingleMultiplier
          : 1;

    // Sum Distance Toll = SUM(chargeable zone km × applicable zone rate)
    const zoneBreakdowns: ZoneChargeBreakdown[] = [];
    let segDistToll = 0;

    const sortedZoneNums = Array.from(run.zoneKm.keys()).sort((a, b) =>
      direction === "eastbound" ? a - b : b - a
    );

    for (const zNum of sortedZoneNums) {
      const zKm = run.zoneKm.get(zNum) || 0;
      if (zKm < 0.05) continue;
      const zDef = HWY_407_ETR_ZONES[zNum - 1];
      const baseRate = activeBand.zoneRatesCadPerKm[zNum - 1] ?? 0;
      const effectiveRate = Number((baseRate * vehicleMultiplier).toFixed(4));
      const zoneCharge = zKm * effectiveRate;
      segDistToll += zoneCharge;

      zoneBreakdowns.push({
        zoneNumber: zNum,
        zoneName: zDef.name,
        interchanges: `${zDef.fromInterchange} ↔ ${zDef.toInterchange}`,
        distanceKm: Number(zKm.toFixed(2)),
        rateCadPerKm: effectiveRate,
        chargeCad: Math.round((zoneCharge + Number.EPSILON) * 100) / 100,
      });
    }

    const roundedSegDistToll = Math.round((segDistToll + Number.EPSILON) * 100) / 100;
    const tripCharge = table.tripTollChargeCad;
    const cameraCharge = params.hasTransponder ? 0 : table.cameraChargeCad;
    const segTotal =
      Math.round((roundedSegDistToll + tripCharge + cameraCharge + Number.EPSILON) * 100) / 100;

    totalDistanceToll += roundedSegDistToll;
    totalTripTollCharges += tripCharge;
    totalCameraCharges += cameraCharge;
    total407Km += run.totalKm;

    const hh = String(torontoParts.hour).padStart(2, "0");
    const mm = String(torontoParts.minute).padStart(2, "0");

    segments.push({
      segmentIndex: idx + 1,
      direction,
      entryOffsetFraction: Number(entryFraction.toFixed(3)),
      entryTimeIso: entryDate.toISOString(),
      entryTimeTorontoLabel: `${torontoParts.dateStr} ${hh}:${mm} ET`,
      dayScheduleType: holidayCheck.isWeekendOrHoliday
        ? "Weekend / Ontario Statutory Holiday"
        : "Weekday",
      timeBandLabel: activeBand.label,
      total407Km: Number(run.totalKm.toFixed(2)),
      zones: zoneBreakdowns,
      distanceTollCad: roundedSegDistToll,
      tripTollChargeCad: tripCharge,
      cameraChargeCad: cameraCharge,
      segmentTotalCad: segTotal,
    });
  }

  const grandTotal =
    Math.round(
      (totalDistanceToll + totalTripTollCharges + totalCameraCharges + Number.EPSILON) * 100
    ) / 100;

  return {
    status: "verified",
    uses407Etr: true,
    uses407EastTollFree: tollFree407EastKm >= 1.2,
    tollFree407EastKm: Number(tollFree407EastKm.toFixed(2)),
    total407EtrKm: Number(total407Km.toFixed(2)),
    totalTollCad: grandTotal,
    distanceTollCad: Math.round((totalDistanceToll + Number.EPSILON) * 100) / 100,
    tripTollChargesCad: Math.round((totalTripTollCharges + Number.EPSILON) * 100) / 100,
    cameraChargesCad: Math.round((totalCameraCharges + Number.EPSILON) * 100) / 100,
    entryCount: validRuns.length,
    rateTableVersion: usedRateVersion,
    rateSourceUrl: usedRateSource,
    rateLastVerifiedDate: usedRateVerified,
    vehicleClass: params.vehicleClass,
    hasTransponder: params.hasTransponder,
    segments,
  };
}
