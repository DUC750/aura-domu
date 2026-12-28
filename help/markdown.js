// Small Markdown reader for the help pages: only what docs/*.md uses (headings, tables, lists, code, quotes, links, pictures).
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = s => s.toLowerCase().replace(/[^\p{L}\p{N}\- ]/gu, '').trim().replace(/ /g, '-');

function inline(text, link) {
  const code = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0001${code.push(c) - 1}\u0001`);
  s = esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `<img src="${link(url)}" alt="${alt}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${link(url)}">${label}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(„“"–—:])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0001(\d+)\u0001/g, (_, i) => `<code>${esc(code[i])}</code>`);
}
const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));

export function markdown(source, link = url => url) {
  const lines = source.replace(/\r\n/g, '\n').split('\n'), out = [], heads = [];
  const list = /^( *)(-|\d+\.) (.*)$/;
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith('```')) {
      const body = [];
      while (++i < lines.length && !lines[i].startsWith('```')) body.push(lines[i]);
      i++; out.push(`<pre><code>${esc(body.join('\n'))}</code></pre>`); continue;
    }
    const h = /^(#{1,4}) (.*)$/.exec(line);
    if (h) { const id = slug(h[2]); heads.push({level: h[1].length, id, text: h[2].replace(/[`*]/g, '')}); out.push(`<h${h[1].length} id="${id}">${inline(h[2], link)}</h${h[1].length}>`); i++; continue; }
    if (line.startsWith('|') && /^\|[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      const head = cells(line), rows = [];
      for (i += 2; i < lines.length && lines[i].startsWith('|'); i++) rows.push(cells(lines[i]));
      const pictures = rows.flat().every(c => !c || /^!\[/.test(c));
      out.push(`<div class="${pictures ? 'pictures' : 'table'}"><table><thead><tr>${head.map(c => `<th>${inline(c, link)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c, link)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (line.startsWith('>')) {
      const body = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) body.push(lines[i].replace(/^> ?/, ''));
      out.push(`<blockquote>${inline(body.join(' '), link)}</blockquote>`); continue;
    }
    if (list.test(line)) {
      const tag = /\d/.test(list.exec(line)[2]) ? 'ol' : 'ul', items = [];
      for (; i < lines.length && lines[i].trim() && (list.test(lines[i]) || /^ +/.test(lines[i])); i++) {
        const m = list.exec(lines[i]);
        if (m) items.push(m[3]); else items[items.length - 1] += ` ${lines[i].trim()}`;
      }
      out.push(`<${tag}>${items.map(t => `<li>${inline(t, link)}</li>`).join('')}</${tag}>`); continue;
    }
    const body = [];
    for (; i < lines.length && lines[i].trim() && !/^(#{1,4} |```|\||>)/.test(lines[i]) && !(body.length && list.test(lines[i])); i++) body.push(lines[i].trim());
    if (!body.length) body.push(lines[i++]);
    out.push(`<p>${inline(body.join(' '), link)}</p>`);
  }
  return {html: out.join('\n'), heads};
}
