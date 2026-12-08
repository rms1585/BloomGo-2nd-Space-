// Low-poly models for the 3D hub scene, built from simple shapes so the bundle needs no 3D assets.
import * as THREE from 'three'

export const C = {
  primary: 0xff7729, primaryDark: 0xc15c23, primaryLight: 0xffc49f, primaryLighter: 0xfff0e7,
  slate900: 0x0f172a, slate800: 0x212b36, slate700: 0x334155, slate600: 0x475569, slate400: 0x8897a7, slate300: 0xcbd5e1, slate200: 0xe2e8f0, slate100: 0xf1f5f9,
  white: 0xffffff, success: 0x00ca5a, alert: 0xffab00, info: 0x4c66f0, ground: 0x0e1631, grass: 0x10283a, road: 0x1b2447,
}

const matCache = new Map()
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts)
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...opts }))
  return matCache.get(key)
}

export function box(w, h, d, color, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts))
  m.castShadow = true; m.receiveShadow = true
  return m
}
function cyl(rt, rb, h, color, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color)); m.castShadow = true; return m
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o }

// A canvas texture with the BloomGo logo on a dark rounded panel.
export function logoTexture(img, w = 512, h = 128, bg = '#0F172A') {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, 24); g.fill()
  if (img && img.complete && img.naturalWidth) { const lw = w * 0.78, lh = lw * 64 / 426; g.drawImage(img, (w - lw) / 2, (h - lh) / 2, lw, lh) }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

export function textTexture(text, { w = 256, h = 96, bg = '#FFFFFF', fg = '#0F172A', size = 44 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fill()
  g.fillStyle = fg; g.font = `700 ${size}px "Public Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t
}

// Main hub building: white walls, orange pitched roof, logo panel, roller doors.
export function hubBuilding(logoImg) {
  const g = new THREE.Group()
  const W = 16, D = 9, H = 4.2
  g.add(at(box(W, H, D, C.white), 0, H / 2, 0))
  // wall stripe
  g.add(at(box(W + 0.02, 0.5, D + 0.02, C.slate200), 0, 0.25, 0))
  // pitched roof made of two slabs
  const roofW = D / 2 + 0.6
  for (const s of [-1, 1]) {
    const r = box(W + 0.8, 0.25, roofW, C.primary)
    r.position.set(0, H + 0.75, s * roofW / 2 * 0.93)
    r.rotation.x = s * 0.32
    g.add(r)
  }
  g.add(at(box(W + 0.8, 0.3, 0.4, C.primaryDark), 0, H + 1.45, 0))
  // ribs on roof
  for (let i = -7; i <= 7; i += 1.75) for (const s of [-1, 1]) {
    const rib = box(0.08, 0.08, roofW, C.primaryDark); rib.position.set(i, H + 0.9, s * roofW / 2 * 0.93); rib.rotation.x = s * 0.32; g.add(rib)
  }
  // logo panel on front gable
  const tex = logoTexture(logoImg)
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
  panel.position.set(0, H - 0.9, D / 2 + 0.03); g.add(panel)
  // roller doors on the front
  for (const x of [-5.5, 5.5]) {
    g.add(at(box(2.6, 2.6, 0.1, C.slate300), x, 1.3, D / 2 + 0.05))
    for (let y = 0.3; y < 2.6; y += 0.3) g.add(at(box(2.6, 0.03, 0.12, C.slate400), x, y, D / 2 + 0.06))
  }
  // windows along the side
  for (let z = -3; z <= 3; z += 2) g.add(at(box(0.06, 0.8, 1.2, C.info, { roughness: 0.2, metalness: 0.3 }), W / 2 + 0.02, 3, z))
  // rooftop solar panels
  for (let x = -6; x <= 6; x += 2.4) {
    const p = box(2, 0.08, 1.3, C.slate800, { roughness: 0.3, metalness: 0.4 }); p.position.set(x, H + 1.15, -1.6); p.rotation.x = -0.32; g.add(p)
  }
  return g
}

// A swap bay: canopy on posts with a charging-locker cabinet at the back.
export function swapBay(label) {
  const g = new THREE.Group()
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) g.add(at(box(0.18, 3, 0.18, C.slate700), x, 1.5, z))
  g.add(at(box(3.8, 0.22, 3.8, C.primary), 0, 3.1, 0))
  g.add(at(box(3.9, 0.1, 3.9, C.primaryDark), 0, 2.98, 0))
  // floor marking
  g.add(at(box(3.2, 0.02, 3.4, C.primaryLighter), 0, 0.02, 0.2))
  // cabinet of charging lockers
  const cab = at(box(3, 2, 0.7, C.slate800), 0, 1, -1.35); g.add(cab)
  const leds = []
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const door = at(box(0.62, 0.52, 0.05, C.slate700), -1.05 + c * 0.7, 0.45 + r * 0.6, -0.98); g.add(door)
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.06), new THREE.MeshBasicMaterial({ color: C.success }))
    led.position.set(-0.85 + c * 0.7, 0.6 + r * 0.6, -0.95); g.add(led); leds.push(led)
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ map: textTexture(label, { size: 52 }) }))
  sign.position.set(0, 3.1, 1.92); g.add(sign)
  g.userData.leds = leds
  return g
}

export function batteryPack(scale = 1) {
  const g = new THREE.Group()
  g.add(at(box(0.7 * scale, 0.45 * scale, 0.5 * scale, C.slate800), 0, 0.225 * scale, 0))
  g.add(at(box(0.72 * scale, 0.08 * scale, 0.52 * scale, C.primary), 0, 0.46 * scale, 0))
  g.add(at(box(0.12 * scale, 0.08 * scale, 0.1 * scale, C.slate300), 0.2 * scale, 0.54 * scale, 0))
  return g
}

// A pallet with a block of battery packs, as stock on hand.
export function batteryPallet(rows = 2, cols = 3, layers = 2) {
  const g = new THREE.Group()
  g.add(at(box(cols * 0.8 + 0.2, 0.18, rows * 0.6 + 0.2, 0xc8a27a), 0, 0.09, 0))
  for (let l = 0; l < layers; l++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = batteryPack(1); p.position.set(-((cols - 1) * 0.8) / 2 + c * 0.8, 0.18 + l * 0.56, -((rows - 1) * 0.6) / 2 + r * 0.6); g.add(p)
  }
  return g
}

// Charging rack: shelves with packs and a status light per shelf.
export function chargingRack() {
  const g = new THREE.Group()
  for (const x of [-1.6, 1.6]) for (const z of [-0.45, 0.45]) g.add(at(box(0.1, 3, 0.1, C.slate600), x, 1.5, z))
  const lights = []
  for (let s = 0; s < 3; s++) {
    const y = 0.35 + s * 1
    g.add(at(box(3.3, 0.08, 1, C.slate300), 0, y, 0))
    for (let i = 0; i < 4; i++) { const p = batteryPack(0.9); p.position.set(-1.2 + i * 0.8, y + 0.04, 0); g.add(p) }
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: s === 2 ? C.alert : C.success }))
    l.position.set(1.55, y + 0.5, 0.53); g.add(l); lights.push(l)
  }
  g.userData.lights = lights
  return g
}

// Easy bike / auto rickshaw: three wheels, open cabin, canopy roof.
export function rickshaw(color) {
  const g = new THREE.Group()
  const body = new THREE.Group(); g.add(body)
  body.add(at(box(1.1, 0.35, 2.2, color), 0, 0.45, 0))
  body.add(at(box(1.1, 0.5, 0.5, color), 0, 0.85, -0.8))             // rear seat back
  body.add(at(box(1.0, 0.15, 0.8, C.slate800), 0, 0.72, -0.35))      // seat
  body.add(at(box(0.5, 0.6, 0.5, color), 0, 0.75, 0.85))             // front cowl
  body.add(at(box(0.9, 0.05, 0.05, C.slate700), 0, 1.15, 0.9))       // handlebar
  for (const [x, z] of [[-0.5, -1.0], [0.5, -1.0], [-0.5, 0.9], [0.5, 0.9]]) body.add(at(box(0.06, 1.1, 0.06, C.slate700), x, 1.35, z))
  body.add(at(box(1.25, 0.1, 2.3, C.slate100), 0, 1.92, -0.05))       // canopy
  body.add(at(box(1.27, 0.12, 0.12, color), 0, 1.86, 1.08))
  // battery slot (visible pack under the seat)
  const slot = batteryPack(0.8); slot.position.set(0, 0.62, -0.95); slot.rotation.y = Math.PI / 2; body.add(slot)
  const wheels = []
  for (const [x, z] of [[-0.55, -0.75], [0.55, -0.75], [0, 0.95]]) {
    const w = cyl(0.28, 0.28, 0.16, C.slate900); w.rotation.z = Math.PI / 2; w.position.set(x, 0.28, z); g.add(w); wheels.push(w)
    const hub = cyl(0.12, 0.12, 0.18, C.slate300); hub.rotation.z = Math.PI / 2; hub.position.set(x, 0.28, z); g.add(hub)
  }
  g.userData = { wheels, slot }
  return g
}

// Delivery truck with BloomGo livery.
export function truck(logoImg) {
  const g = new THREE.Group()
  g.add(at(box(2.1, 2.3, 4.2, C.white), 0, 1.65, -0.8))
  g.add(at(box(2.12, 0.35, 4.22, C.primary), 0, 0.65, -0.8))
  g.add(at(box(2.0, 1.6, 1.6, C.primary), 0, 1.3, 2.2))
  g.add(at(box(1.9, 0.6, 0.05, C.info, { roughness: 0.2, metalness: 0.3 }), 0, 1.75, 3.02))
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: logoTexture(logoImg, 512, 128, '#0F172A'), transparent: true }))
    p.position.set(s * 1.07, 1.95, -0.8); p.rotation.y = s * Math.PI / 2; g.add(p)
  }
  const wheels = []
  for (const [x, z] of [[-1, -2.2], [1, -2.2], [-1, 2.2], [1, 2.2], [-1, -1.2], [1, -1.2]]) { const w = cyl(0.42, 0.42, 0.3, C.slate900); w.rotation.z = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w); wheels.push(w) }
  g.userData = { wheels }
  return g
}

export function tree(s = 1) {
  const g = new THREE.Group()
  g.add(at(cyl(0.12 * s, 0.16 * s, 1.2 * s, 0x8a6a4a, 8), 0, 0.6 * s, 0))
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 12, 10), mat(0x7cc98f)); top.scale.y = 1.35; top.position.y = 1.9 * s; top.castShadow = true; g.add(top)
  return g
}

// Map pin marker that floats above an active bay.
export function pin(color) {
  const g = new THREE.Group()
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), mat(color, { roughness: 0.4 })); head.position.y = 1.0; g.add(head)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.8, 20), mat(color, { roughness: 0.4 })); tip.rotation.x = Math.PI; tip.position.y = 0.45; g.add(tip)
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); dot.position.set(0, 1.0, 0.3); g.add(dot)
  return g
}
