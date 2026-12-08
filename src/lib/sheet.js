// Tiny spreadsheet formula engine: =A1*B2, =SUM(B2:B9), AVERAGE, MIN, MAX, COUNT. Header is row 1.
const colN = (s) => s.split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1

export function cellVal(d, row, j, depth = 0) {
  const v = row[j]; if (typeof v !== 'string' || !v.startsWith('=')) return v
  if (depth > 20) return '#REF'
  const get = (c, r) => { const rr = d.rows[r - 2]; if (!rr) return 0; const x = cellVal(d, rr, colN(c), depth + 1); const n = parseFloat(String(x).replace(/,/g, '')); return isNaN(n) ? 0 : n }
  let ex = v.slice(1).toUpperCase().replace(/(SUM|AVERAGE|MIN|MAX|COUNT)\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)/g, (m, f, c1, r1, c2, r2) => {
    const vals = []; for (let c = colN(c1); c <= colN(c2); c++) for (let r = +r1; r <= +r2; r++) vals.push(get(String.fromCharCode(65 + c), r))
    const s = vals.reduce((a, b) => a + b, 0)
    return '(' + ({ SUM: s, AVERAGE: vals.length ? s / vals.length : 0, MIN: Math.min(...vals), MAX: Math.max(...vals), COUNT: vals.length }[f]) + ')'
  })
  ex = ex.replace(/([A-Z]+)(\d+)/g, (m, c, r) => '(' + get(c, +r) + ')')
  if (!/^[\d+\-*/().\se]*$/.test(ex)) return '#ERR'
  try { const r = Function('return ' + ex)(); return Number.isFinite(r) ? Math.round(r * 100) / 100 : '#ERR' } catch { return '#ERR' }
}

export const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : v)
