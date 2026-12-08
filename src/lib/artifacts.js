// Artifact kinds, JSON schemas the AI must follow, seed content and offline starter templates.
export const KINDS = { doc: 'Docs', slides: 'Slides', sheet: 'Sheets', data: 'Data' }

export const SCHEMA = {
  doc: '{"title":string,"markdown":string (a complete, well structured document in Markdown with headings, lists and tables where useful)}',
  slides: '{"title":string,"slides":[{"layout":"title"|"bullets"|"stat"|"split","title":string,"subtitle"?:string,"bullets"?:string[] (max 5, short),"stat"?:string,"statLabel"?:string,"aside"?:string}]} with 6 to 9 slides, first is layout "title"',
  sheet: '{"title":string,"columns":string[],"rows":(string|number)[][]} with a header-like first column, 6 to 20 rows; cells may be spreadsheet formulas like "=B2*C2" or "=SUM(B2:B9)" using A1 refs; use row numbers as displayed (header is row 1, first data row is row 2)',
  data: '{"title":string,"summary":string (one sentence finding),"kpis":[{"label":string,"value":string,"delta":string like "+12%" or "-3%"}] (3 or 4),"charts":[{"type":"bar"|"line","title":string,"labels":string[],"series":[{"name":string,"values":number[]}]}] (2 charts),"table"?:{"columns":string[],"rows":(string|number)[][]}}',
}

export const PLACEHOLDER = {
  doc: 'e.g. A driver safety guide in Bangla',
  slides: 'e.g. Investor pitch for BloomGo',
  sheet: 'e.g. Monthly swap log for 5 garages',
  data: 'e.g. Battery health across divisions',
}

export const SHARED = new Set(['s1', 's2', 's3', 's4'])

const day = 864e5
export const seed = () => [
  { id: 's1', kind: 'doc', title: 'Garage partner onboarding guide', updated: Date.now() - day, data: { markdown: `# Garage partner onboarding guide\n\nSample content. This guide walks a new garage owner from first visit to first battery swap.\n\n## 1. First visit\n- Check the garage's charging points and wiring.\n- Count rickshaws in the fleet and their current batteries.\n- Register the owner in the BloomGo app.\n\n## 2. Choose a plan\n| Plan | Upfront | Monthly | Notes |\n|---|---|---|---|\n| Buy | ৳95,000 per pack | none | 2-year warranty |\n| Lease | ৳15,000 deposit | ৳4,500 per pack | Service included |\n\n## 3. Install and train\n1. Fit packs and pair each with the app.\n2. Show drivers the charge level screen.\n3. Agree a swap point and service day.\n\n## 4. First month check\nReview cycle counts and any alerts in the app. Call the owner on day 30.` } },
  { id: 's2', kind: 'slides', title: 'Q4 sales review', updated: Date.now() - 2 * day, data: { slides: [
    { layout: 'title', title: 'Q4 sales review', subtitle: 'BloomGo · sample deck' },
    { layout: 'stat', title: 'Batteries sold this quarter', stat: '4,820', statLabel: 'up 31% on Q3 (sample)' },
    { layout: 'bullets', title: 'What drove growth', bullets: ['Garage bundles in Gazipur and Narayanganj', 'Lease plan for individual drivers', 'Swap points at 40 new garages', 'Word of mouth from fleet owners'] },
    { layout: 'split', title: 'Where we grew', bullets: ['Dhaka division leads volume', 'Chattogram is fastest growing', 'Rajshahi pilot starts in January'], aside: 'Dhaka 52% · Chattogram 21% · Khulna 11% · Others 16%' },
    { layout: 'bullets', title: 'Next quarter', bullets: ['Open Bogura hub', 'Train 120 garage mechanics', 'Launch Bangla in-app support'] }] } },
  { id: 's3', kind: 'sheet', title: 'Garage battery tracker', updated: Date.now() - 3 * day, data: { columns: ['Garage', 'Area', 'Rickshaws', 'Packs', 'Price per pack (৳)', 'Total (৳)'], rows: [
    ['Rahim Motors', 'Mirpur', 24, 24, 95000, '=D2*E2'], ['Karim Garage', 'Tongi', 18, 12, 95000, '=D3*E3'], ['Sumon Easy Bike', 'Narayanganj', 30, 30, 92000, '=D4*E4'], ['Hasan Auto', 'Cumilla', 12, 8, 95000, '=D5*E5'], ['Nur Garage', 'Gazipur', 40, 36, 90000, '=D6*E6'], ['Total', '', '=SUM(C2:C6)', '=SUM(D2:D6)', '', '=SUM(F2:F6)']] } },
  { id: 's4', kind: 'data', title: 'Battery sales dashboard', updated: Date.now() - 4 * day, data: { summary: 'Sales grew every month this year, led by Dhaka division (sample data).',
    kpis: [{ label: 'Batteries sold', value: '4,820', delta: '+31%' }, { label: 'Active garages', value: '612', delta: '+18%' }, { label: 'Avg. battery health', value: '94%', delta: '-1%' }, { label: 'Swaps per day', value: '2,140', delta: '+22%' }],
    charts: [{ type: 'line', title: 'Batteries sold per month', labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], series: [{ name: 'Garages', values: [420, 480, 530, 610, 690, 760] }, { name: 'Drivers', values: [180, 210, 260, 300, 350, 410] }] },
      { type: 'bar', title: 'Sales by division, Q4', labels: ['Dhaka', 'Chattogram', 'Khulna', 'Rajshahi', 'Sylhet'], series: [{ name: 'Packs', values: [2510, 1010, 530, 420, 350] }] }] } },
]

export function fallbackArt(k, q) {
  if (k === 'doc') return { title: q.slice(0, 60), markdown: `# ${q}\n\nStarter template (AI off).\n\n## Purpose\nWrite the goal here.\n\n## Steps\n1. First step\n2. Second step\n\n## Owner and date\n| Owner | Due |\n|---|---|\n| | |` }
  if (k === 'slides') return { title: q.slice(0, 60), slides: [{ layout: 'title', title: q.slice(0, 60), subtitle: 'BloomGo' }, { layout: 'bullets', title: 'Key points', bullets: ['Point one', 'Point two', 'Point three'] }, { layout: 'stat', title: 'Headline number', stat: '0', statLabel: 'add the figure' }] }
  if (k === 'sheet') return { title: q.slice(0, 60), columns: ['Item', 'Qty', 'Price (৳)', 'Total (৳)'], rows: [['Battery pack', 1, 95000, '=B2*C2'], ['Charger', 1, 8000, '=B3*C3'], ['Total', '', '', '=SUM(D2:D3)']] }
  return { title: q.slice(0, 60), summary: 'Starter dashboard with sample numbers.', kpis: [{ label: 'Batteries sold', value: '1,200', delta: '+10%' }, { label: 'Garages', value: '140', delta: '+4%' }, { label: 'Swaps per day', value: '620', delta: '+8%' }], charts: [{ type: 'bar', title: 'Sample', labels: ['A', 'B', 'C', 'D'], series: [{ name: 'Value', values: [4, 7, 5, 9] }] }] }
}

export function when(t) {
  const m = Math.round((Date.now() - t) / 6e4)
  if (m < 1) return 'Just now'; if (m < 60) return m + 'm ago'; if (m < 1440) return Math.round(m / 60) + 'h ago'
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export const uid = () => Math.random().toString(36).slice(2, 10)
