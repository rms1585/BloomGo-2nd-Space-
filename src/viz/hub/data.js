// Hub scenarios for the 3D view. All figures are sample data until the BloomGo app is connected.
const inv = (packs) => [
  { name: 'Li-ion pack 48V 100Ah', count: packs, threshold: 80, kind: 'pack', unit: 'packs' },
  { name: 'Li-ion pack 60V 120Ah', count: Math.round(packs * 0.35), threshold: 60, unit: 'packs' },
  { name: 'Smart charger 10A', count: 34, threshold: 20, unit: 'units' },
  { name: 'BMS board (spare)', count: 12, threshold: 15, unit: 'units' },
]

export const HUBS = {
  gazipur: { code: 'GZP-01', name: 'Gazipur Hub', area: 'Board Bazar, Gazipur', division: 'Dhaka' },
  mirpur: { code: 'DHK-03', name: 'Mirpur Swap Point', area: 'Mirpur 10, Dhaka', division: 'Dhaka' },
  chattogram: { code: 'CTG-01', name: 'Chattogram Hub', area: 'Bahaddarhat, Chattogram', division: 'Chattogram' },
}

export function demoHubSpec(q = '') {
  const s = q.toLowerCase()
  if (/evening|peak|rush|busy/.test(s)) return { title: 'Evening swap rush', hub: HUBS.mirpur, startMinutes: 18 * 60 + 5, arrivalsPerHour: 110, swapShare: 0.9, stock: { ready: 168, capacity: 260, charging: 74 }, startSwaps: 612, startSold: 9, truckEvery: 45, truckPacks: 36, inventory: inv(168) }
  if (/chattogram|ctg/.test(s)) return { title: 'A morning at Chattogram hub', hub: HUBS.chattogram, startMinutes: 8 * 60 + 30, arrivalsPerHour: 60, swapShare: 0.7, stock: { ready: 288, capacity: 420, charging: 46 }, startSwaps: 141, startSold: 22, truckEvery: 30, truckPacks: 48, inventory: inv(288) }
  if (/sale|sell|buy|new pack|purchase/.test(s)) return { title: 'New pack sales day', hub: HUBS.gazipur, startMinutes: 11 * 60, arrivalsPerHour: 55, swapShare: 0.35, stock: { ready: 520, capacity: 640, charging: 30 }, startSwaps: 233, startSold: 71, truckEvery: 25, truckPacks: 60, inventory: inv(520) }
  return { title: 'Live at Gazipur hub', hub: HUBS.gazipur, startMinutes: 9 * 60 + 40, arrivalsPerHour: 70, swapShare: 0.75, stock: { ready: 412, capacity: 600, charging: 58 }, startSwaps: 286, startSold: 34, truckEvery: 30, truckPacks: 48, inventory: inv(412) }
}

export const HUB_SCHEMA = `{"mode":"hub","title":string (short),"hub":{"code":string like "GZP-01","name":string,"area":string,"division":string},"startMinutes":number (minutes after midnight, Dhaka time),"arrivalsPerHour":number 20 to 140,"swapShare":number 0 to 1 (share of visitors swapping; the rest buy a new pack),"stock":{"ready":number,"capacity":number,"charging":number},"startSwaps":number,"startSold":number,"truckEvery":number minutes 15 to 60,"truckPacks":number 24 to 80,"inventory":[{"name":string,"count":number,"threshold":number,"unit":string,"kind"?:"pack" (exactly one item, the main swap pack)}] (3 to 5 items)}`

export const HUB_PRESETS = [
  'Show a live morning at the Gazipur hub: rickshaws swapping and buying batteries.',
  'Show the evening swap rush at the Mirpur swap point.',
  'Show a new pack sales day at the Gazipur hub.',
]

export const wantsMap = (q) => /map|across bangladesh|division|district|region|compare|from the factory|where/i.test(q)
