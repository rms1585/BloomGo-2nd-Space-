// Small, safe Markdown renderer (escapes all input). Supports headings, lists, tables, code, bold, italics.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function md(src) {
  const out = []; const lines = String(src || '').replace(/\r/g, '').split('\n'); let i = 0
  const inl = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
  while (i < lines.length) {
    const l = lines[i]
    if (/^```/.test(l)) { const b = []; i++; while (i < lines.length && !/^```/.test(lines[i])) b.push(lines[i++]); i++; out.push('<pre><code>' + esc(b.join('\n')) + '</code></pre>'); continue }
    const h = l.match(/^(#{1,3})\s+(.*)/); if (h) { out.push(`<h${h[1].length}>${inl(h[2])}</h${h[1].length}>`); i++; continue }
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const rows = []; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++])
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
      const body = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r))
      out.push('<table><thead><tr>' + cells(body[0]).map((c) => '<th>' + inl(c) + '</th>').join('') + '</tr></thead><tbody>' + body.slice(1).map((r) => '<tr>' + cells(r).map((c) => '<td>' + inl(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'); continue
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ol = /^\s*\d+\./.test(l); const it = []
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) it.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))
      out.push(`<${ol ? 'ol' : 'ul'}>` + it.map((x) => '<li>' + inl(x) + '</li>').join('') + `</${ol ? 'ol' : 'ul'}>`); continue
    }
    if (!l.trim()) { i++; continue }
    const p = []; while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|\s*([-*]|\d+\.)\s|\s*\|)/.test(lines[i])) p.push(lines[i++])
    out.push('<p>' + p.map(inl).join('<br>') + '</p>')
  }
  return out.join('')
}

export function htmlToMd(el) {
  return [...el.children].map((n) => {
    const t = n.innerText.trim(); const tg = n.tagName
    if (/^H[1-3]$/.test(tg)) return '#'.repeat(+tg[1]) + ' ' + t
    if (tg === 'UL') return [...n.children].map((li) => '- ' + li.innerText.trim()).join('\n')
    if (tg === 'OL') return [...n.children].map((li, i) => `${i + 1}. ` + li.innerText.trim()).join('\n')
    if (tg === 'TABLE') {
      const rs = [...n.rows].map((r) => '|' + [...r.cells].map((c) => c.innerText.trim()).join('|') + '|')
      rs.splice(1, 0, '|' + [...n.rows[0].cells].map(() => '---').join('|') + '|'); return rs.join('\n')
    }
    return t
  }).join('\n\n')
}
