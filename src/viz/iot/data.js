// Sample IoT fleet for the admin questions in the Visualization section.
// Everything here is illustrative. Field names follow the telemetry keys in the spec.

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

export const ZONES = [
  { id: 'mirpur', name: 'Mirpur', lat: 23.807, lng: 90.368, radius: 1.6 },
  { id: 'uttara', name: 'Uttara', lat: 23.874, lng: 90.398, radius: 1.8 },
  { id: 'gulshan', name: 'Gulshan', lat: 23.792, lng: 90.415, radius: 1.3 },
]
export const SWAP_STAGES = ['Arrived', 'Old pack out', 'New pack in', 'Health check', 'Back on road']
export const KEYS = ['battery_level', 'charge_cycles', 'motor_temp', 'engine_temp', 'power_consumption', 'current', 'latitude', 'longitude', 'distance_today', 'fare_today']
export const KEY_LABEL = {
  battery_level: 'Battery level (%)', charge_cycles: 'Charge cycles', motor_temp: 'Motor temp (°C)', engine_temp: 'Engine temp (°C)',
  power_consumption: 'Power (units to confirm)', current: 'Current (units to confirm)', latitude: 'Latitude', longitude: 'Longitude',
  distance_today: 'Distance today (km, to confirm)', fare_today: 'Fare today (currency to confirm)',
}

const km2deg = (km) => km / 111

function makeFleet() {
  const r = rng(20261208)
  const list = []
  for (let i = 0; i < 24; i++) {
    const n = 101 + i
    const z = ZONES[i % 3]
    const never = n === 110 || n === 119
    const offline = !never && (n === 104 || n === 113 || n === 122)
    const status = never ? 'never' : offline ? 'offline' : 'online'
    const outside = !never && (n === 107 || n === 116)
    const noGps = !never && n === 121
    const ang = r() * Math.PI * 2
    const dist = outside ? z.radius * (1.25 + r() * 0.4) : z.radius * r() * 0.85
    const lat = z.lat + km2deg(dist) * Math.sin(ang)
    const lng = z.lng + km2deg(dist) * Math.cos(ang) / Math.cos(z.lat * Math.PI / 180)
    const noBattery = never || n === 118
    const battery = noBattery ? null : Math.round(n === 103 ? 12 : n === 111 ? 17 : n === 115 ? 9 : n === 108 ? 26 : n === 120 ? 33 : n === 124 ? 38 : 42 + r() * 55)
    const cyclesReported = !never && r() > 0.3
    const cycles = cyclesReported ? Math.round(n === 105 ? 1460 : n === 112 ? 1390 : 120 + r() * 1150) : null
    const hotMotor = n === 106 || n === 117
    const motorTemp = never ? null : Math.round(hotMotor ? 92 + r() * 8 : 48 + r() * 22)
    const engineTemp = never ? null : Math.round(hotMotor ? 85 + r() * 6 : 40 + r() * 18)
    const highPower = n === 109
    const power = never ? null : Math.round(highPower ? 3400 : 1100 + r() * 1300)
    const current = never ? null : Math.round((highPower ? 68 : 22 + r() * 24) * 10) / 10
    const lastSeenMin = never ? null : offline ? Math.round(n === 113 ? 60 * 31 : 40 + r() * 180) : Math.round(r() * 4)
    const idle = never ? 0 : Math.round(n === 114 ? 182 : n === 102 ? 141 : n === 123 ? 118 : r() * 90)
    const missing = never ? KEYS.slice() : [n === 118 && 'battery_level', !cyclesReported && 'charge_cycles', noGps && 'latitude', noGps && 'longitude', n === 123 && 'fare_today'].filter(Boolean)
    const dup = n === 101 || n === 108 || n === 120 ? ['battery', 'battery_level'] : []
    list.push({
      id: 'RK-' + n, name: 'Rickshaw #' + n, n, zone: z.id, status, lastSeenMin,
      lat, lng, gps: !noGps && !never, geofence: never ? null : outside ? 'Outside' : 'Inside',
      battery, cycles, swapStage: battery != null && battery < 40 ? Math.floor(r() * 5) : null,
      motorTemp, engineTemp, power, current,
      distance: never || offline ? 0 : Math.round(40 + r() * 70), fare: never || offline ? 0 : Math.round(600 + r() * 1100), passengers: never || offline ? 0 : Math.round(18 + r() * 30),
      idleMin: idle, avgSpeed: never ? 0 : Math.round((8 + r() * 14) * 10) / 10,
      missing, dup, lastData: never ? (n === 110 ? '23 Nov' : '2 Dec') : null,
      noHistory: never,
    })
  }
  return list
}

export const FLEET = makeFleet()
export const byId = (id) => FLEET.find((v) => v.id === id)

export function ago(min) {
  if (min == null) return 'Never'
  if (min < 1) return 'Just now'
  if (min < 60) return min + ' min ago'
  if (min < 1440) return Math.round(min / 60) + ' h ago'
  return Math.round(min / 1440) + ' d ago'
}

// 24h or 7d series for one key, deterministic per vehicle and key.
export function series(v, key, range) {
  if (v.noHistory) return []
  const r = rng(v.n * 97 + key.length * 13 + (range === '7d' ? 7 : 1))
  const N = range === '7d' ? 7 * 24 : 48
  const base = { battery_level: v.battery ?? 60, charge_cycles: v.cycles ?? 400, motor_temp: v.motorTemp ?? 55, engine_temp: v.engineTemp ?? 48, power_consumption: v.power ?? 1500, current: v.current ?? 30, latitude: v.lat, longitude: v.lng, distance_today: v.distance, fare_today: v.fare }[key]
  if (v.missing.includes(key)) return []
  const out = []
  for (let i = 0; i < N; i++) {
    const t = Date.now() - (N - i) * (range === '7d' ? 3600e3 : 1800e3)
    let val
    if (key === 'battery_level') { const ph = (i % 16) / 16; val = Math.max(5, Math.min(100, 100 - ph * 85 + (r() - 0.5) * 6)) }
    else if (key === 'charge_cycles') val = base - (N - i) * (range === '7d' ? 0.12 : 0.03)
    else if (key === 'latitude' || key === 'longitude') val = base + (r() - 0.5) * 0.01
    else if (key === 'distance_today' || key === 'fare_today') val = base * ((i % 48) / 48)
    else val = base * (0.8 + r() * 0.4)
    out.push({ t, v: Math.round(val * 100) / 100 })
  }
  return out
}

export function alarmsFor(v) {
  const list = []
  if (v.battery != null && v.battery < 20) list.push({ id: v.id + '-bat', sev: 'Critical', type: 'Low battery', dev: v, min: 8 + (v.n % 20), status: 'active' })
  if (v.motorTemp > 90) list.push({ id: v.id + '-mt', sev: 'Major', type: 'Motor overheating', dev: v, min: 22 + (v.n % 30), status: v.n === 117 ? 'acknowledged' : 'active' })
  if (v.power > 3000) list.push({ id: v.id + '-pw', sev: 'Major', type: 'Abnormal power draw', dev: v, min: 41, status: 'active' })
  if (v.geofence === 'Outside') list.push({ id: v.id + '-gf', sev: 'Warning', type: 'Left geofence', dev: v, min: 12 + (v.n % 15), status: 'active' })
  if (v.status === 'offline') list.push({ id: v.id + '-off', sev: 'Minor', type: 'Device offline', dev: v, min: v.lastSeenMin, status: v.n === 104 ? 'cleared' : 'active' })
  return list
}
export const SAMPLE_ALARMS = FLEET.flatMap(alarmsFor).sort((a, b) => a.min - b.min)
export const SEVERITIES = ['Critical', 'Major', 'Minor', 'Warning']

// Hourly fleet totals (for the trend cards) and the previous day.
export function hourly(metric, dayOffset = 0) {
  const r = rng(metric.length * 31 + dayOffset * 7)
  const total = { distance: FLEET.reduce((s, v) => s + v.distance, 0), fare: FLEET.reduce((s, v) => s + v.fare, 0), passengers: FLEET.reduce((s, v) => s + v.passengers, 0) }[metric] * (dayOffset ? 0.9 + r() * 0.08 : 1)
  const shape = [0, 0, 0, 0, 0, 1, 3, 6, 9, 8, 6, 5, 5, 6, 6, 7, 8, 9, 8, 6, 4, 2, 1, 0]
  const sum = shape.reduce((a, b) => a + b, 0)
  return shape.map((s) => Math.round((total * s) / sum * (0.9 + r() * 0.2)))
}
export function weekly(metric) {
  return Array.from({ length: 7 }, (_, i) => hourly(metric, 7 - i).reduce((a, b) => a + b, 0))
}
