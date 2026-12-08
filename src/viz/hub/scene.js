// 3D isometric BloomGo battery hub: rickshaws arrive, swap or buy packs at swap bays, trucks restock.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import logoUrl from '../../assets/bloomgo-logo.svg'
import { batteryPack, batteryPallet, box, C, chargingRack, hubBuilding, pin, rickshaw, swapBay, tree, truck } from './models.js'

const RICKSHAW_COLORS = [0x00a84b, 0x4c66f0, 0xdc2626, 0x00a3a3, 0xffab00, 0x7c3aed]
const BAY_X = [-8, -3.5, 1]
const BAY_Z = 0
const LANE_E = 7.2, LANE_W = 9.4, APRON = 4.4
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const plate = () => `DHK-${pick(['METRO', 'GAZI', 'NGJ', 'TONGI'])}-${10 + Math.floor(Math.random() * 80)}-${1000 + Math.floor(Math.random() * 8999)}`
const packId = () => `BAT-${20000 + Math.floor(Math.random() * 79999)}`
const V = (x, z) => new THREE.Vector3(x, 0, z)

export const fmtClock = (m) => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}` }

// An agent follows a list of legs. Each leg is a polyline, optionally driven in reverse, then an optional pause.
class Agent {
  constructor(obj, legs, speed, onLeg) { this.obj = obj; this.legs = legs; this.speed = speed; this.leg = 0; this.d = 0; this.wait = 0; this.done = false; this.onLeg = onLeg; this.prep() }
  prep() {
    const L = this.legs[this.leg]; if (!L) { this.done = true; return }
    L.len = 0; L.segs = []
    for (let i = 1; i < L.pts.length; i++) { const l = L.pts[i - 1].distanceTo(L.pts[i]); L.segs.push(l); L.len += l }
    this.d = 0
  }
  pos(L, d) {
    let i = 0; while (i < L.segs.length - 1 && d > L.segs[i]) { d -= L.segs[i]; i++ }
    const a = L.pts[i], b = L.pts[i + 1], u = Math.min(1, d / (L.segs[i] || 1))
    return { p: a.clone().lerp(b, u), dir: b.clone().sub(a).normalize() }
  }
  step(dt) {
    if (this.done) return
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.leg++; this.prep(); this.onLeg && this.onLeg(this, this.leg) } return }
    const L = this.legs[this.leg]
    this.d = Math.min(L.len, this.d + this.speed * dt)
    const { p, dir } = this.pos(L, this.d)
    this.obj.position.x = p.x; this.obj.position.z = p.z
    const head = L.reverse ? dir.clone().negate() : dir
    const target = Math.atan2(head.x, head.z)
    let diff = target - this.obj.rotation.y; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI
    this.obj.rotation.y += diff * Math.min(1, dt * 10)
    for (const w of this.obj.userData.wheels || []) w.rotation.x += (L.reverse ? -1 : 1) * this.speed * dt * 3
    if (this.d >= L.len) {
      if (L.pause) { this.wait = L.pause; L.pause = 0; this.onLeg && this.onLeg(this, this.leg, 'pause') }
      else { this.leg++; this.prep(); this.onLeg && this.onLeg(this, this.leg) }
    }
  }
}

export class HubEngine {
  constructor(container, { onStats, onEvent } = {}) {
    this.el = container; this.onStats = onStats; this.onEvent = onEvent
    this.speed = 1; this.playing = true; this.active = true
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false })
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.canvas = this.renderer.domElement; container.appendChild(this.canvas)
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x070b18)
    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300)
    this.home = { pos: new THREE.Vector3(32, 30, 34), target: new THREE.Vector3(-1, 0, -3), zoom: 1 }
    this.camera.position.copy(this.home.pos)
    this.controls = new OrbitControls(this.camera, this.canvas)
    this.controls.target.copy(this.home.target); this.controls.enableDamping = true
    this.controls.minPolarAngle = 0.55; this.controls.maxPolarAngle = 1.15; this.controls.minZoom = 0.6; this.controls.maxZoom = 3
    this.controls.screenSpacePanning = true
    this.logo = new Image(); this.logo.src = logoUrl
    this.clock = new THREE.Clock()
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(container)
    this.logo.onload = () => this.build(); if (this.logo.complete) this.build()
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop)
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.controls.dispose(); this.renderer.dispose(); this.canvas.remove() }

  fit() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return
    this.renderer.setSize(w, h)
    const view = 30, a = w / h
    const half = a > 1.2 ? view / 2 : view / 2 / Math.max(0.55, a / 1.2)
    this.camera.left = -half * a; this.camera.right = half * a; this.camera.top = half; this.camera.bottom = -half
    this.camera.updateProjectionMatrix()
  }

  zoom(f) { this.camera.zoom = Math.max(0.6, Math.min(3, this.camera.zoom * f)); this.camera.updateProjectionMatrix() }
  resetView() { this.camera.position.copy(this.home.pos); this.controls.target.copy(this.home.target); this.camera.zoom = 1; this.camera.updateProjectionMatrix(); this.controls.update() }
  rotate(deg) {
    const t = this.controls.target, p = this.camera.position.clone().sub(t)
    p.applyAxisAngle(new THREE.Vector3(0, 1, 0), (deg * Math.PI) / 180); this.camera.position.copy(t.clone().add(p)); this.controls.update()
  }

  build() {
    if (this.built) return; this.built = true
    const s = this.scene
    s.add(new THREE.HemisphereLight(0xc9d6ff, 0x0a1022, 1.25))
    const sun = new THREE.DirectionalLight(0xfff1e6, 2.0); sun.position.set(18, 30, 12); sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); sun.shadow.bias = -0.0005
    s.add(sun)
    // ground, grass, roads
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground)
    const lot = box(34, 0.04, 22, 0x2a3458); lot.position.set(-1, 0.02, -5); s.add(lot)
    for (const [x, z, w, d] of [[-30, -10, 18, 26], [26, -14, 16, 18], [-30, 20, 30, 12], [28, 20, 26, 12]]) { const gr = box(w, 0.05, d, C.grass); gr.position.set(x, 0.025, z); s.add(gr) }
    const road = box(140, 0.05, 5.2, C.road); road.position.set(0, 0.03, 8.3); s.add(road)
    for (let x = -66; x < 70; x += 4) { const m = box(2, 0.06, 0.18, 0xffffff); m.position.set(x, 0.05, 8.3); s.add(m) }
    // lot markings: apron lane and bay guides
    for (let x = -12; x < 8; x += 1.6) { const m = box(0.8, 0.06, 0.12, C.alert); m.position.set(x, 0.05, APRON + 1.4); s.add(m) }
    // building
    const b = hubBuilding(this.logo); b.position.set(-1, 0, -10); s.add(b)
    // bays
    this.bays = BAY_X.map((x, i) => { const g = swapBay(`BAY ${i + 1}`); g.position.set(x, 0, BAY_Z); s.add(g); return { i, g, status: 'free', x } })
    // stock yard: pallets and charging racks
    this.pallets = []
    for (const [x, z] of [[-15, -6], [-15, -2.5], [-12, -6]]) { const p = batteryPallet(2, 3, 2); p.position.set(x, 0, z); s.add(p); this.pallets.push(p) }
    this.racks = [[11.5, -4], [11.5, -0.5]].map(([x, z]) => { const r = chargingRack(); r.position.set(x, 0, z); r.rotation.y = -Math.PI / 2; s.add(r); return r })
    // dock for trucks on the right
    const dock = box(4, 0.06, 9, 0x4a3a2a); dock.position.set(8.5, 0.04, -4.5); s.add(dock)
    // trees
    for (const [x, z, k] of [[-24, -14, 1.2], [-27, -8, 1], [-22, -4, 0.9], [-26, 0, 1.1], [18, -16, 1.2], [22, -10, 1], [20, -4, 0.9], [-20, 16, 1], [-12, 15, 0.9], [14, 16, 1.1], [24, 14, 1], [4, -20, 1.2], [-8, -21, 1]]) { const t = tree(k); t.position.set(x, 0, z); s.add(t) }
    // street lamps along the road
    for (let x = -30; x <= 30; x += 12) { const l = box(0.12, 3.2, 0.12, C.slate600); l.position.set(x, 1.6, 5.4); s.add(l); const h = box(0.8, 0.15, 0.3, C.slate700); h.position.set(x, 3.2, 5.6); s.add(h) }
    this.pins = []; this.agents = []; this.flying = []
    this.fit(); this.reset()
  }

  // ---------- simulation ----------
  load(spec) { this.spec = spec; if (this.built) this.reset() }

  reset() {
    if (!this.spec || !this.built) return
    for (const a of this.agents) this.scene.remove(a.obj)
    for (const p of this.pins) this.scene.remove(p.obj)
    for (const f of this.flying) this.scene.remove(f.obj)
    this.agents = []; this.pins = []; this.flying = []
    const sp = this.spec
    this.t = sp.startMinutes ?? 9 * 60 + 40
    this.st = { swaps: sp.startSwaps ?? 0, sold: sp.startSold ?? 0, ready: sp.stock?.ready ?? 400, capacity: sp.stock?.capacity ?? 600, charging: sp.stock?.charging ?? 60, onSite: 0, waiting: 0, served: 0, deliveries: 0, swapSecs: [] }
    this.inv = (sp.inventory || []).map((x) => ({ ...x }))
    this.bays.forEach((b) => { b.status = 'free'; b.plate = ''; b.kind = ''; b.progress = 0; b.leds = b.g.userData.leds })
    this.trucks = []; this.track = null
    this.nextArrival = 0.05; this.nextPass = 0.2; this.nextTruck = sp.truckEvery ? 2 : 999; this.statT = 0; this.chargeAcc = 0
    this.log(`Shift view started at ${sp.hub?.name || 'the hub'}`, 'info')
    this.emit()
  }

  log(text, kind = 'info') { this.onEvent && this.onEvent({ t: fmtClock(this.t ?? 0), text, kind, id: Math.random() }) }

  spawnPass(dir) {
    const r = rickshaw(pick(RICKSHAW_COLORS)); r.position.y = 0
    const legs = dir > 0 ? [{ pts: [V(-45, LANE_E), V(45, LANE_E)] }] : [{ pts: [V(45, LANE_W), V(-45, LANE_W)] }]
    this.scene.add(r); this.agents.push(new Agent(r, legs, rand(4.5, 6.5)))
  }

  spawnCustomer() {
    const bay = this.bays.find((b) => b.status === 'free')
    if (!bay) { this.st.waiting = Math.min(9, this.st.waiting + 1); return }
    const kind = Math.random() < (this.spec.swapShare ?? 0.75) ? 'swap' : 'sale'
    bay.status = 'arriving'; bay.plate = plate(); bay.kind = kind; bay.progress = 0
    const r = rickshaw(pick(RICKSHAW_COLORS)); this.scene.add(r)
    const x = bay.x, enterZ = BAY_Z + 0.9
    const legs = [
      { pts: [V(-42, LANE_E), V(x - 2.4, LANE_E), V(x, LANE_E - 2.2), V(x, enterZ)], pause: 0.01 },
      { pts: [V(x, enterZ), V(x, APRON)], reverse: true },
      { pts: [V(x, APRON), V(5.5, APRON), V(7.5, LANE_E), V(45, LANE_E)] },
    ]
    const id = packId(), oldId = packId(), start = this.t
    this.st.onSite++
    this.track = { plate: bay.plate, bay: bay.i + 1, kind, pack: id, old: oldId, steps: [{ label: 'Arrived', at: fmtClock(this.t), done: true }, { label: kind === 'swap' ? 'Old pack out' : 'Pack chosen' }, { label: 'New pack in' }, { label: 'Health check' }, { label: 'Back on road' }] }
    const tr = this.track
    const agent = new Agent(r, legs, 6.5, (ag, leg, ev) => {
      if (leg === 0 && ev === 'pause') {
        // start the swap
        bay.status = 'swapping'; ag.wait = 999
        this.log(`${bay.plate} pulled into Bay ${bay.i + 1}`, 'arrive')
        const dur = rand(3.2, 4.6)
        const pk = pin(kind === 'swap' ? C.success : C.primary); pk.position.set(bay.x, 3.6, BAY_Z); this.scene.add(pk)
        const pinRec = { obj: pk, t: 0 }; this.pins.push(pinRec)
        bay.leds.forEach((l, i) => i % 4 === bay.i % 4 && l.material.color.setHex(C.alert))
        const slot = r.userData.slot
        const from = new THREE.Vector3(bay.x, 1.4, BAY_Z - 1)
        const to = new THREE.Vector3(); slot.getWorldPosition(to)
        if (kind === 'swap') { slot.visible = false; this.fly(to.clone(), from.clone(), 0.9, 0) }
        if (tr === this.track) tr.steps[1] = { ...tr.steps[1], done: true, at: fmtClock(this.t) }
        this.fly(from.clone(), to.clone(), 0.9, kind === 'swap' ? 1.0 : 0.2, () => {
          slot.visible = true
          if (tr === this.track) tr.steps[2] = { ...tr.steps[2], done: true, at: fmtClock(this.t) }
        })
        bay.t0 = 0; bay.dur = dur
        bay.finish = () => {
          if (tr === this.track) tr.steps[3] = { ...tr.steps[3], done: true, at: fmtClock(this.t) }
          this.scene.remove(pk); this.pins = this.pins.filter((p) => p !== pinRec)
          bay.leds.forEach((l) => l.material.color.setHex(C.success))
          bay.status = 'leaving'; ag.wait = 0.001
          this.st.ready = Math.max(0, this.st.ready - 1)
          this.st.swapSecs.push(this.t - start); if (this.st.swapSecs.length > 30) this.st.swapSecs.shift()
          if (kind === 'swap') { this.st.swaps++; this.st.charging++; this.log(`${bay.plate} swapped a pack at Bay ${bay.i + 1}`, 'swap') }
          else { this.st.sold++; this.log(`${bay.plate} bought a new pack at Bay ${bay.i + 1}`, 'sale') }
          const inv = this.inv.find((x) => x.kind === 'pack'); if (inv) inv.count = Math.max(0, inv.count - 1)
        }
      }
      if (leg === 2) {
        bay.status = 'free'; bay.plate = ''; bay.kind = ''; bay.progress = 0
        if (tr === this.track) tr.steps[4] = { ...tr.steps[4], done: true, at: fmtClock(this.t) }
        if (this.st.waiting > 0) { this.st.waiting--; this.nextArrival = Math.min(this.nextArrival, 0.6) }
      }
      if (ag.done) this.st.onSite--
    })
    agent.bay = bay
    this.agents.push(agent)
  }

  spawnTruck() {
    const t = truck(this.logo); this.scene.add(t)
    const rec = { id: `TRK-${100 + Math.floor(Math.random() * 899)}`, status: 'En route', packs: this.spec.truckPacks ?? 48 }
    this.trucks.push(rec)
    const legs = [
      { pts: [V(45, LANE_W), V(11, LANE_W), V(8.5, LANE_E - 1), V(8.5, -5)], pause: 5 },
      { pts: [V(8.5, -5), V(8.5, LANE_E - 1)], reverse: true },
      { pts: [V(8.5, LANE_E - 1), V(8.5, LANE_E), V(-45, LANE_W)] },
    ]
    const ag = new Agent(t, legs, 4.5, (a, leg, ev) => {
      if (leg === 0 && ev === 'pause') { rec.status = 'Unloading'; this.log(`${rec.id} unloading ${rec.packs} packs at the dock`, 'supply') }
      if (leg === 1 && !ev) {
        rec.status = 'Done'; this.st.ready = Math.min(this.st.capacity, this.st.ready + rec.packs); this.st.deliveries++
        const inv = this.inv.find((x) => x.kind === 'pack'); if (inv) inv.count += rec.packs
      }
      if (a.done) this.trucks = this.trucks.filter((x) => x !== rec)
    })
    this.agents.push(ag); rec.agent = ag
  }

  fly(from, to, dur, delay, done) {
    const p = batteryPack(0.8); p.position.copy(from); this.scene.add(p)
    this.flying.push({ obj: p, from, to, dur, t: -delay, done })
  }

  tick(dt) {
    // sim minutes advance 0.5 per real second at 1x
    const sdt = dt * this.speed
    this.t += sdt * 0.5
    const perMin = (this.spec.arrivalsPerHour ?? 60) / 60
    this.nextArrival -= sdt * 0.5 * perMin; if (this.nextArrival <= 0) { this.spawnCustomer(); this.nextArrival = rand(0.6, 1.4) }
    this.nextPass -= sdt; if (this.nextPass <= 0) { this.spawnPass(-1); this.nextPass = rand(1.2, 3) }
    this.nextTruck -= sdt * 0.5; if (this.nextTruck <= 0 && this.trucks.length === 0) { this.spawnTruck(); this.nextTruck = this.spec.truckEvery ?? 30 }
    // charging packs become ready
    this.chargeAcc += sdt * 0.5; if (this.chargeAcc > 2 && this.st.charging > 0) { this.chargeAcc = 0; this.st.charging--; this.st.ready = Math.min(this.st.capacity, this.st.ready + 1) }
    for (const a of this.agents) a.step(sdt)
    for (const a of this.agents) if (a.done) this.scene.remove(a.obj)
    this.agents = this.agents.filter((a) => !a.done)
    for (const b of this.bays) if (b.status === 'swapping') { b.t0 += sdt; b.progress = Math.min(1, b.t0 / b.dur); if (b.t0 >= b.dur && b.finish) { const f = b.finish; b.finish = null; f() } }
    for (const f of this.flying) {
      f.t += sdt; const u = Math.max(0, Math.min(1, f.t / f.dur))
      f.obj.position.lerpVectors(f.from, f.to, u); f.obj.position.y += Math.sin(u * Math.PI) * 1.2
      if (u >= 1) { this.scene.remove(f.obj); f.dead = true; f.done && f.done() }
    }
    this.flying = this.flying.filter((f) => !f.dead)
    for (const p of this.pins) { p.t += dt; p.obj.position.y = 3.6 + Math.sin(p.t * 3) * 0.25; p.obj.rotation.y += dt }
    for (const r of this.racks) r.userData.lights.forEach((l, i) => l.material.color.setHex((Math.floor(this.t * 2) + i) % 5 === 0 ? C.alert : C.success))
  }

  emit() {
    if (!this.onStats || !this.st) return
    const st = this.st, busy = this.bays.filter((b) => b.status !== 'free').length
    const avg = st.swapSecs.length ? st.swapSecs.reduce((a, b) => a + b, 0) / st.swapSecs.length : 0
    this.onStats({
      clock: fmtClock(this.t), swaps: st.swaps, sold: st.sold, ready: st.ready, capacity: st.capacity, charging: st.charging,
      onSite: st.onSite, waiting: st.waiting, deliveries: st.deliveries, avgSwapMin: avg, busy, bays: this.bays.map((b) => ({ n: b.i + 1, status: b.status, plate: b.plate, kind: b.kind, progress: b.progress })),
      trucks: this.trucks.map((t) => ({ id: t.id, status: t.status, packs: t.packs })), inv: this.inv.map((x) => ({ ...x })), track: this.track ? JSON.parse(JSON.stringify(this.track)) : null,
    })
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(0.1, this.clock.getDelta())
    if (!this.active || !this.built) return
    if (this.playing && this.spec) { this.tick(dt); this.statT += dt; if (this.statT > 0.25) { this.statT = 0; this.emit() } }
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}
