// Core simulation constants, playable airframes, runways, atmospheric biomes, and 6 flight sorties.

export const UNITS = {
  METERS_TO_FEET: 3.28084,
  MPS_TO_KNOTS: 1.94384,
  MPS_TO_FPM: 196.8504,
  DEG_TO_RAD: Math.PI / 180,
  RAD_TO_DEG: 180 / Math.PI,
};

export const WORLD = {
  EXTENT: 6400,
  HALF_EXTENT: 3200,
  OCEAN_EXTENT: 22000,
  TERRAIN_SEGMENTS: 256,
  GRAVITY: 9.81,
  CALDERA_CENTER: { x: 940, z: -480, radius: 380 },
};

export const AIRCRAFT_SPEC = {
  NAME: 'Kestrel Mk-V',
  CALLSIGN: 'SW-05',
  MASS_KG: 2650,
  WING_AREA_M2: 19.8,
  MAX_THRUST_N: 28200,
  AFTERBURNER_THRUST_N: 36200,
  CRUISE_SPEED_MPS: 80,
  STALL_SPEED_CLEAN_MPS: 33,
  STALL_SPEED_FLAPS_MPS: 25,
  REDLINE_SPEED_MPS: 146,
  CRITICAL_AOA_RAD: 17.5 * (Math.PI / 180),
  FUEL_CAPACITY_KG: 420,
  FUEL_BURN_IDLE_KGPS: 0.22,
  FUEL_BURN_CRUISE_KGPS: 1.22,
  FUEL_BURN_MAX_KGPS: 3.10,
  MAX_SAFE_SINK_MPS: 5.5,
  SOFT_TOUCHDOWN_SINK_MPS: 2.6,
  OVER_G_LIMIT: 7.2,
  WHEEL_HEIGHT_M: 1.75,
};

export const AIRFRAMES = [
  {
    id: 'kestrel', name: 'Kestrel Mk-V', callsign: 'SW-05', role: 'Multi-Role Strike Trainer',
    primaryHex: '#f3f1eb', accentHex: '#e64820', trimHex: '#1d2b3a', hasPropeller: true, wingSpanScale: 1.0,
    massKg: 2650, wingAreaM2: 19.8, maxThrustN: 28200, afterburnerThrustN: 36200,
    fuelCapacityKg: 420, stallCleanMps: 33, redlineMps: 146, missiles: 4,
  },
  {
    id: 'shearwater', name: 'Shearwater F-9', callsign: 'SH-09', role: 'Carrier Fleet Interceptor',
    primaryHex: '#d8e1eb', accentHex: '#1f6feb', trimHex: '#182433', hasPropeller: false, wingSpanScale: 0.94,
    massKg: 2520, wingAreaM2: 18.2, maxThrustN: 32600, afterburnerThrustN: 42800,
    fuelCapacityKg: 400, stallCleanMps: 35, redlineMps: 168, missiles: 6,
  },
  {
    id: 'albatross', name: 'Albatross C-12', callsign: 'AL-12', role: 'Alpine Tactical Lifter',
    primaryHex: '#e5eaef', accentHex: '#eb961e', trimHex: '#22303c', hasPropeller: true, wingSpanScale: 1.16,
    massKg: 3080, wingAreaM2: 24.6, maxThrustN: 29200, afterburnerThrustN: 34200,
    fuelCapacityKg: 580, stallCleanMps: 27, redlineMps: 126, missiles: 2,
  },
];

export const FLAP_MODES = [
  { id: 0, label: 'UP', angleRad: 0.0, liftBonus: 0.0, dragPenalty: 0.0 },
  { id: 1, label: 'T/O', angleRad: 0.32, liftBonus: 0.35, dragPenalty: 0.022 },
  { id: 2, label: 'LAND', angleRad: 0.62, liftBonus: 0.68, dragPenalty: 0.056 },
];

export const RUNWAYS = [
  { id: 'solstice-09', name: 'Solstice Airfield RWY 09', shortName: 'RWY 09', type: 'airfield', centerX: 0, centerZ: 0, elevation: 14.0, headingDeg: 90, length: 440, width: 38, glideslopeDeg: 4.2 },
  { id: 'summit-27', name: 'Alpine Summit Strip RWY 27', shortName: 'RWY 27', type: 'mountain', centerX: 160, centerZ: -1780, elevation: 124.0, headingDeg: 270, length: 360, width: 30, glideslopeDeg: 5.0 },
  { id: 'cvn-42', name: 'CVN-42 Tidebreaker Deck', shortName: 'CVN-42', type: 'carrier', centerX: 1260, centerZ: 740, elevation: 18.2, headingDeg: 0, length: 256, width: 48, glideslopeDeg: 4.0, arrestingWires: true },
];

export const BIOMES = {
  golden: {
    id: 'golden', label: 'GOLDEN HOUR', sunDirection: [0.74, 0.25, -0.62], sunColor: 0xffcc88, sunIntensity: 3.15,
    hemiSky: 0x84c2f2, hemiGround: 0x524e3f, zenithColor: '#104487', horizonColor: '#f8b472',
    sunsetGlowColor: '#ff8438', fogColor: 0xe2b285, fogDensity: 0.00016, waterDeep: '#083656', waterShallow: '#1ca6ad',
    windX: 2.2, windZ: -1.4, turbulence: 0.14, rainIntensity: 0,
  },
  storm: {
    id: 'storm', label: 'FJORD FRONT', sunDirection: [-0.58, 0.34, -0.74], sunColor: 0xffe4bd, sunIntensity: 2.55,
    hemiSky: 0x7ba4cc, hemiGround: 0x2c3b4a, zenithColor: '#162f4d', horizonColor: '#8baac4',
    sunsetGlowColor: '#f2b87e', fogColor: 0x7894ad, fogDensity: 0.00028, waterDeep: '#0b2d44', waterShallow: '#21788a',
    windX: -7.2, windZ: 3.2, turbulence: 0.56, rainIntensity: 1.0,
  },
  dawn: {
    id: 'dawn', label: 'CARRIER DAWN', sunDirection: [-0.72, 0.26, 0.64], sunColor: 0xffc28f, sunIntensity: 3.25,
    hemiSky: 0x85a4db, hemiGround: 0x3d3b4f, zenithColor: '#182b63', horizonColor: '#f5a282',
    sunsetGlowColor: '#ff7b54', fogColor: 0xd49d96, fogDensity: 0.00018, waterDeep: '#0c2c4d', waterShallow: '#247f96',
    windX: 4.1, windZ: -2.8, turbulence: 0.24, rainIntensity: 0,
  },
};

export const SORTIES = [
  {
    id: 'caldera-run', code: 'SORTIE 01', title: 'Caldera Ring Run', weatherLabel: 'GOLDEN HOUR', biome: 'golden',
    description: 'Thread 8 precision gates through the Basalt Sea Arch and volcanic Caldera rim, manage fuel, and land on Solstice RWY 09.',
    fuelStartRatio: 0.92, spawn: { x: -1120, y: 128, z: 36, headingDeg: 90, speedMps: 78, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'rings-and-land',
  },
  {
    id: 'fjord-intercept', code: 'SORTIE 02', title: 'Fjord Rogue Intercept', weatherLabel: 'FJORD FRONT', biome: 'storm',
    description: 'Dogfight 5 armed rogue recon drones through snow-capped alpine fjords using rotary cannon or IR missiles, then land RWY 27.',
    fuelStartRatio: 0.82, spawn: { x: -1120, y: 195, z: -1520, headingDeg: 84, speedMps: 86, gearDown: false },
    landingRunwayId: 'summit-27', goalType: 'drones-and-land',
  },
  {
    id: 'dawn-carrier', code: 'SORTIE 03', title: 'Dawn Fleet Defense', weatherLabel: 'CARRIER DAWN', biome: 'dawn',
    description: 'Splash 5 low-skimming sea drones threatening CVN-42 Tidebreaker, watch bingo fuel, and catch an arresting wire on deck.',
    fuelStartRatio: 0.80, spawn: { x: 420, y: 165, z: 1240, headingDeg: 35, speedMps: 88, gearDown: false },
    landingRunwayId: 'cvn-42', goalType: 'drones-and-carrier',
  },
  {
    id: 'alpine-relief', code: 'SORTIE 04', title: 'Alpine Supply Drop', weatherLabel: 'CROSSWIND', biome: 'storm',
    description: 'Brave 15 KT canyon crosswinds, parachute 3 supply crates onto glacier camp flares at low speed, and land on Summit RWY 27.',
    fuelStartRatio: 0.78, spawn: { x: -1160, y: 185, z: -1520, headingDeg: 86, speedMps: 72, gearDown: false },
    landingRunwayId: 'summit-27', goalType: 'drops-and-land',
  },
  {
    id: 'thermal-climb', code: 'SORTIE 05', title: 'Volcanic Thermal Soar', weatherLabel: 'UPDRAFTS', biome: 'golden',
    description: 'Ride rising volcanic thermal columns above Caldera Crater at idle throttle to save scarce fuel, clear 5 high gates, and land RWY 09.',
    fuelStartRatio: 0.34, spawn: { x: 520, y: 205, z: -180, headingDeg: 48, speedMps: 68, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'thermal-climb',
  },
  {
    id: 'flameout-glide', code: 'SORTIE 06', title: 'Bingo Dead-Stick Glide', weatherLabel: 'FLAMEOUT', biome: 'dawn',
    description: 'Emergency fuel starvation at 1,850 ft! Hold best-glide AoA, time flaps & gear, and dead-stick safely onto Solstice RWY 09.',
    fuelStartRatio: 0.02, spawn: { x: -1560, y: 560, z: 220, headingDeg: 98, speedMps: 68, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'flameout-glide',
  },
];
