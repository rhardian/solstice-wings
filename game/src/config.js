// Core simulation constants, playable airframes, runways, atmospheric biomes, and 6 distinct flight sorties.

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
  CALDERA_CENTER: { x: 940, z: -480, radius: 370 },
};

export const AIRCRAFT_SPEC = {
  NAME: 'Kestrel Mk-IV',
  CALLSIGN: 'SW-04',
  MASS_KG: 2650,
  WING_AREA_M2: 19.5,
  MAX_THRUST_N: 27600,
  AFTERBURNER_THRUST_N: 34800,
  CRUISE_SPEED_MPS: 78,
  STALL_SPEED_CLEAN_MPS: 33,
  STALL_SPEED_FLAPS_MPS: 25,
  REDLINE_SPEED_MPS: 138,
  CRITICAL_AOA_RAD: 17.5 * (Math.PI / 180),
  FUEL_CAPACITY_KG: 420,
  FUEL_BURN_IDLE_KGPS: 0.22,
  FUEL_BURN_CRUISE_KGPS: 1.25,
  FUEL_BURN_MAX_KGPS: 3.15,
  MAX_SAFE_SINK_MPS: 5.4,
  SOFT_TOUCHDOWN_SINK_MPS: 2.6,
  OVER_G_LIMIT: 6.8,
  WHEEL_HEIGHT_M: 1.75,
};

export const AIRFRAMES = [
  {
    id: 'kestrel', name: 'Kestrel Mk-IV', callsign: 'SW-04', role: 'Balanced Interceptor',
    primaryHex: '#f2f0ea', accentHex: '#e64922', hasPropeller: true, wingSpanScale: 1.0,
    massKg: 2650, wingAreaM2: 19.5, maxThrustN: 27600, afterburnerThrustN: 34800,
    fuelCapacityKg: 420, stallCleanMps: 33, redlineMps: 138,
  },
  {
    id: 'albatross', name: 'Albatross C-12', callsign: 'AL-12', role: 'Storm Bush Lifter',
    primaryHex: '#dde5ec', accentHex: '#e89b24', hasPropeller: true, wingSpanScale: 1.18,
    massKg: 3100, wingAreaM2: 24.5, maxThrustN: 28800, afterburnerThrustN: 33500,
    fuelCapacityKg: 580, stallCleanMps: 27, redlineMps: 122,
  },
  {
    id: 'shearwater', name: 'Shearwater F-9', callsign: 'SH-09', role: 'Carrier Naval Jet',
    primaryHex: '#cfd8e3', accentHex: '#256bd6', hasPropeller: false, wingSpanScale: 0.90,
    massKg: 2550, wingAreaM2: 17.8, maxThrustN: 31800, afterburnerThrustN: 41200,
    fuelCapacityKg: 390, stallCleanMps: 36, redlineMps: 162,
  },
];

export const FLAP_MODES = [
  { id: 0, label: 'UP', angleRad: 0.0, liftBonus: 0.0, dragPenalty: 0.0 },
  { id: 1, label: 'T/O', angleRad: 0.32, liftBonus: 0.34, dragPenalty: 0.022 },
  { id: 2, label: 'LAND', angleRad: 0.62, liftBonus: 0.66, dragPenalty: 0.056 },
];

export const RUNWAYS = [
  { id: 'solstice-09', name: 'Solstice Airfield RWY 09', shortName: 'RWY 09', type: 'airfield', centerX: 0, centerZ: 0, elevation: 14.0, headingDeg: 90, length: 440, width: 38, glideslopeDeg: 4.5 },
  { id: 'summit-27', name: 'Alpine Summit Strip RWY 27', shortName: 'RWY 27', type: 'mountain', centerX: 160, centerZ: -1780, elevation: 124.0, headingDeg: 270, length: 360, width: 30, glideslopeDeg: 5.2 },
  { id: 'cvn-42', name: 'CVN-42 Tidebreaker Deck', shortName: 'CVN-42', type: 'carrier', centerX: 1260, centerZ: 740, elevation: 18.2, headingDeg: 0, length: 256, width: 48, glideslopeDeg: 4.2, arrestingWires: true },
];

export const BIOMES = {
  golden: {
    id: 'golden', label: 'GOLDEN HOUR', sunDirection: [0.76, 0.24, -0.60], sunColor: 0xffc67d, sunIntensity: 2.95,
    hemiSky: 0x7cb8e8, hemiGround: 0x4b4a3d, hemiIntensity: 1.05, zenithColor: '#123e73', horizonColor: '#f5a562',
    sunsetGlowColor: '#ff7a38', fogColor: 0xd99e72, fogDensity: 0.00018, waterDeep: '#09344f', waterShallow: '#1b858d',
    cloudTint: 0xffe4c4, cloudShadow: 0x867085, windX: 2.2, windZ: -1.4, turbulence: 0.14, rainIntensity: 0,
  },
  storm: {
    id: 'storm', label: 'ALPINE STORM', sunDirection: [-0.52, 0.22, -0.82], sunColor: 0xffe0b2, sunIntensity: 1.85,
    hemiSky: 0x5c7791, hemiGround: 0x26313d, hemiIntensity: 0.95, zenithColor: '#172638', horizonColor: '#6d8399',
    sunsetGlowColor: '#d99e6c', fogColor: 0x5b7085, fogDensity: 0.00035, waterDeep: '#0c2334', waterShallow: '#215463',
    cloudTint: 0x9ab0c4, cloudShadow: 0x3b4959, windX: -7.6, windZ: 3.4, turbulence: 0.62, rainIntensity: 1.0,
  },
  dawn: {
    id: 'dawn', label: 'DAWN PATROL', sunDirection: [0.68, 0.18, 0.71], sunColor: 0xffb88c, sunIntensity: 2.95,
    hemiSky: 0x6c88bd, hemiGround: 0x323347, hemiIntensity: 1.0, zenithColor: '#131f47', horizonColor: '#eb8d78',
    sunsetGlowColor: '#ff6954', fogColor: 0xa67982, fogDensity: 0.00022, waterDeep: '#0c213d', waterShallow: '#22657c',
    cloudTint: 0xffcdb8, cloudShadow: 0x574c6e, windX: 4.1, windZ: -2.8, turbulence: 0.26, rainIntensity: 0,
  },
};

export const SORTIES = [
  {
    id: 'caldera-run', code: 'SORTIE 01', title: 'Caldera Ring Run', weatherLabel: 'GOLDEN HOUR', biome: 'golden',
    description: 'Thread 8 glowing rings through the Basalt Sea Arch and Caldera rim, manage energy & fuel, and land on Solstice RWY 09.',
    fuelStartRatio: 0.92, spawn: { x: -1120, y: 128, z: 36, headingDeg: 90, speedMps: 76, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'rings-and-land',
  },
  {
    id: 'alpine-relief', code: 'SORTIE 02', title: 'Alpine Storm Relief', weatherLabel: 'CROSSWIND STORM', biome: 'storm',
    description: 'Brave 15 KT alpine fjord crosswinds, parachute 3 supply crates onto glacier camp flares, and land on Summit Strip RWY 27.',
    fuelStartRatio: 0.78, spawn: { x: -1160, y: 185, z: -1520, headingDeg: 86, speedMps: 72, gearDown: false },
    landingRunwayId: 'summit-27', goalType: 'drops-and-land',
  },
  {
    id: 'dawn-intercept', code: 'SORTIE 03', title: 'Dawn Patrol Intercept', weatherLabel: 'DAWN OVER SEA', biome: 'dawn',
    description: 'Climb and energy-match 5 orbiting high-altitude recon drones, guard bingo fuel, and trap an arresting wire on CVN-42.',
    fuelStartRatio: 0.84, spawn: { x: 420, y: 165, z: 1240, headingDeg: 35, speedMps: 84, gearDown: false },
    landingRunwayId: 'cvn-42', goalType: 'drones-and-carrier',
  },
  {
    id: 'thermal-glider', code: 'SORTIE 04', title: 'Volcanic Thermal Climb', weatherLabel: 'CALDERA UPDRAFTS', biome: 'golden',
    description: 'Ride rising volcanic thermal columns above Caldera Crater at low throttle to save fuel, tag 5 high gates, and glide to RWY 09.',
    fuelStartRatio: 0.36, spawn: { x: 520, y: 200, z: -180, headingDeg: 48, speedMps: 66, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'thermal-climb',
  },
  {
    id: 'flameout-glide', code: 'SORTIE 05', title: 'Bingo Flameout Glide', weatherLabel: 'DEAD-STICK', biome: 'dawn',
    description: 'Emergency fuel starvation at 1,850 ft! Manage best-glide airspeed, flaps, and gear timing with zero power onto RWY 09.',
    fuelStartRatio: 0.03, spawn: { x: -1560, y: 560, z: 220, headingDeg: 98, speedMps: 68, gearDown: false },
    landingRunwayId: 'solstice-09', goalType: 'flameout-glide',
  },
  {
    id: 'free-flight', code: 'SANDBOX', title: 'Archipelago Free Flight', weatherLabel: 'LIVE WEATHER (T)', biome: 'golden',
    description: 'Cold & ready on Solstice RWY 09. Practice takeoffs, volcanic thermals, carrier traps, and cycle weather anytime with T.',
    fuelStartRatio: 1.0, spawn: { x: -165, y: 15.75, z: 0, headingDeg: 90, speedMps: 0, gearDown: true, onGround: true },
    landingRunwayId: 'solstice-09', goalType: 'sandbox',
  },
];
