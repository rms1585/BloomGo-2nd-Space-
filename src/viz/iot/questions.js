// The 11 admin questions from the IoT demo spec, and a loose matcher from typed prompts to a question.
export const QUESTIONS = [
  { id: 1, q: 'How many devices are online right now, and which are silent?', visual: 'KPI cards with a map overlay', priority: 'Must have', ready: 'Needs fresh data' },
  { id: 2, q: 'Where is every vehicle, and is it inside its zone?', visual: 'Live map with pins', priority: 'Must have', ready: 'Needs fresh data' },
  { id: 3, q: 'Which batteries are low and need a swap or charge soon?', visual: 'Heat strip plus swap-stage stepper', priority: 'Must have', ready: 'Needs fresh data' },
  { id: 4, q: 'Which vehicles are overheating or drawing abnormal power?', visual: 'Gauges with outlier highlight', priority: 'Should have', ready: 'Needs fresh data' },
  { id: 5, q: 'Which alarms are active right now, and how severe?', visual: 'Alarm feed list', priority: 'Must have', ready: 'Needs alarm rules' },
  { id: 6, q: 'How much did the fleet cover and earn today?', visual: 'Trend cards', priority: 'Should have', ready: 'Needs fresh data' },
  { id: 7, q: 'Which vehicles sit idle too long?', visual: 'Ranked bar chart', priority: 'Nice to have', ready: 'Needs fresh data' },
  { id: 8, q: 'Which batteries are nearing end of life?', visual: 'Histogram plus top-10 list', priority: 'Nice to have', ready: 'Needs fresh data' },
  { id: 9, q: 'Is the data fresh and trustworthy?', visual: 'Status panel', priority: 'Should have', ready: 'Ready' },
  { id: 10, q: 'Can I drill from the fleet to one device and its history?', visual: 'Side panel with line charts', priority: 'Must have', ready: 'Needs fresh data' },
  { id: 11, q: 'How does a low-battery alarm reach a field tech?', visual: 'Isometric flow diagram', priority: 'Should have', ready: 'Needs alarm rules' },
]

// Checked in this order, so the more specific questions win.
const RULES = [
  [11, /field ?tech|reach (a|the) (field|tech)|escalat|rule engine|alarm (flow|pipeline|journey)|how does .*alarm .*(reach|travel|flow|get)|dedup/],
  [8, /end.of.life|\beol\b|charge.cycle|cycle count|nearing (the )?end|degrad|battery (health|wear|life)|wear(ing)? out|old(est)? (batter|pack)/],
  [9, /fresh|trust|data (health|quality)|stale|missing key|duplicate|reliab|last.seen age/],
  [10, /drill|history|one device|single device|time.?series|device detail|telemetry of|per.device chart/],
  [3, /low batter|batter(y|ies) .*low|need(s)? (a )?(swap|charg)|charge soon|swap soon|battery level|which batter.*(swap|charg)/],
  [4, /overheat|too hot|temperature|\btemp\b|abnormal power|power (draw|consumption)|\bcurrent\b|gauge|drawing/],
  [6, /cover(ed)?|earn|distance|\bfare|revenue|income|passenger|how (far|much).*today|kilomet|\bkm\b/],
  [7, /idle|sit(ting)? (idle|still)|parked too|stationary|not moving|sit idle/],
  [5, /alarm|alert|severity|severe|incident/],
  [1, /online|offline|silent|never report|how many devices|devices? (status|connected)|connected devices|which are silent|device count/],
  [2, /where is (every|each|the)|vehicle(s)? location|geofence|geo.fence|inside (its|their) zone|outside (its|their|the) zone|\bzones?\b|\bgps\b|where are (the|my|all)? ?(vehicle|rickshaw|bike)/],
]

export function matchQuestion(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' '
  for (const [id, re] of RULES) if (re.test(t)) return id
  return null
}
