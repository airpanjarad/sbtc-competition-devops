// สร้างไฟล์ PDF จาก docs/*.md → docs/pdf/*.pdf (เนื้อหาเดียวกันครบทุกบรรทัด)
// วิธีใช้:  cd scripts/pdf && npm install && npx playwright install chromium && npm run build
// - แผนภาพ ```mermaid วาดเป็นรูปจริง
// - ลิงก์ไปไฟล์ .md อื่นเปลี่ยนเป็น .pdf · ลิงก์ไป examples/ เปลี่ยนเป็น URL บน GitHub
// - <details> ถูกกางออกเสมอ (PDF กดพับไม่ได้)
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve, relative, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Marked } from 'marked'
import { chromium } from 'playwright'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const DOCS = join(ROOT, 'docs')
const OUT = join(DOCS, 'pdf')
const REPO_URL = 'https://github.com/airpanjarad/sbtc-competition-devops/tree/main'

// slug แบบเดียวกับ GitHub เพื่อให้ลิงก์ #anchor เดิมใช้ได้ใน PDF
function slugify(text) {
  return text.trim().toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-')
}

// srcDir = โฟลเดอร์ของไฟล์ .md ต้นทาง (เทียบกับ docs/) — โครงสร้าง docs/pdf/ เหมือน docs/ จึงใช้ path สัมพัทธ์เดิมได้
function rewriteHref(href, srcDir) {
  if (/^(https?:|mailto:)/.test(href) || href.startsWith('#')) return href
  const [path, hash] = href.split('#')
  if (path.endsWith('.md')) {
    const dir = posix.dirname(path)
    const base = posix.basename(path)
    const pdf = base === 'README.md' ? '00-README.pdf' : base.replace(/\.md$/, '.pdf')
    return (dir === '.' ? '' : `${dir}/`) + pdf + (hash ? `#${hash}` : '')
  }
  // ลิงก์ไปไฟล์/โฟลเดอร์อื่นใน repo (examples/, scripts/, pdf/) → URL บน GitHub
  const repoPath = relative(ROOT, resolve(DOCS, srcDir, path)).split('\\').join('/')
  return `${REPO_URL}/${repoPath}`
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function makeMarked(srcDir) {
  const used = new Map()
  const marked = new Marked({ gfm: true })
  marked.use({
    renderer: {
      heading({ tokens, depth, text }) {
        let id = slugify(text)
        const n = used.get(id) || 0
        used.set(id, n + 1)
        if (n) id = `${id}-${n}`
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`
      },
      code({ text, lang }) {
        if (lang === 'mermaid') return `<pre class="mermaid">${escapeHtml(text)}</pre>\n`
        const label = lang ? `<span class="lang">${escapeHtml(lang)}</span>` : ''
        const ascii = !lang && /[│├└┌┐┘┴┬─]/.test(text) ? ' class="ascii"' : ''
        return `<div class="code">${label}<pre${ascii}><code>${escapeHtml(text)}</code></pre></div>\n`
      },
      link({ href, title, tokens }) {
        const t = title ? ` title="${escapeHtml(title)}"` : ''
        return `<a href="${rewriteHref(href, srcDir)}"${t}>${this.parser.parseInline(tokens)}</a>`
      }
    }
  })
  return marked
}

const CSS = `
@page { size: A4; margin: 16mm 14mm 18mm 14mm; }
* { box-sizing: border-box; }
body { font-family: 'Sarabun', 'Sukhumvit Set', 'Thonburi', 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif; font-size: 10.5pt; line-height: 1.55; color: #1f2328; }
h1 { font-size: 20pt; border-bottom: 3px solid #1565c0; padding-bottom: 6px; color: #0d47a1; margin-top: 0; }
h2 { font-size: 15pt; border-bottom: 1px solid #d0d7de; padding-bottom: 4px; margin-top: 22px; color: #0d47a1; break-after: avoid; }
h3 { font-size: 12.5pt; margin-top: 16px; break-after: avoid; }
h4, h5 { font-size: 11pt; break-after: avoid; }
a { color: #0969da; text-decoration: none; }
code { font-family: 'Menlo', 'Consolas', 'Sukhumvit Set', monospace; font-size: 8.8pt; background: #eff1f3; padding: 1px 4px; border-radius: 4px; }
.code { position: relative; margin: 8px 0; }
.code .lang { position: absolute; top: 0; right: 0; font-size: 7pt; color: #57606a; background: #e1e4e8; padding: 1px 6px; border-radius: 0 6px 0 6px; }
pre { background: #f6f8fa; border: 1px solid #d0d7de; border-radius: 6px; padding: 9px 11px; white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; }
pre code { background: none; padding: 0; font-size: 8.4pt; line-height: 1.45; }
pre.mermaid { background: #fff; text-align: center; border: 1px solid #e1e4e8; white-space: normal; padding: 6px; }
pre.mermaid svg { max-width: 100% !important; max-height: 225mm; width: auto !important; height: auto; }
table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 9pt; }
th, td { border: 1px solid #d0d7de; padding: 4px 7px; vertical-align: top; word-break: break-word; }
th { background: #eaf2fb; }
tr:nth-child(even) td { background: #fafbfc; }
blockquote { margin: 8px 0; padding: 6px 12px; border-left: 4px solid #1565c0; background: #f1f6fd; color: #24292f; }
blockquote p { margin: 4px 0; }
details { border: 1px solid #d0d7de; border-radius: 6px; padding: 6px 10px; }
summary { font-weight: bold; }
hr { border: 0; border-top: 1px solid #d0d7de; margin: 18px 0; }
li { margin: 2px 0; }
input[type=checkbox] { margin-right: 6px; }
tr, pre, blockquote, img, svg { break-inside: avoid; }
.badge { display: inline-block; font-size: 7.5pt; font-weight: 600; padding: 0 5px; border-radius: 8px; color: #fff; vertical-align: 1px; margin-right: 2px; }
.badge.click { background: #1565c0; }
.badge.cmd { background: #424a53; }
p:has(+ .code), p:has(+ table), p:has(+ ul), p:has(+ ol) { break-after: avoid; }
.code:has(pre.ascii) pre { white-space: pre; overflow-wrap: normal; word-break: normal; font-size: 7.4pt; }
.cover-note { font-size: 8.5pt; color: #57606a; margin-bottom: 14px; }
`

function htmlPage(title, body, source) {
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="cover-note">ที่มา: docs/${source} · คู่มือซ้อมแข่งขันรายการที่ 58 DevOps (ปวส.) · สร้าง PDF เมื่อ ${new Date().toLocaleDateString('th-TH', { dateStyle: 'long' })}</div>
${body}
<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs'
  mermaid.initialize({ startOnLoad: false, theme: 'default', fontFamily: 'Sarabun, sans-serif', htmlLabels: false, flowchart: { htmlLabels: false, useMaxWidth: true }, class: { htmlLabels: false }, er: { useMaxWidth: true } })
  try { await mermaid.run({ querySelector: 'pre.mermaid' }) } catch (e) { console.error('mermaid', e) }
  window.__ready = true
</script></body></html>`
}

// docs/*.md → docs/pdf/*.pdf · docs/labs/*.md → docs/pdf/labs/*.pdf
const files = ['.', 'labs'].flatMap((dir) =>
  readdirSync(join(DOCS, dir)).filter((f) => f.endsWith('.md')).sort().map((f) => ({ dir, file: f })))

const browser = await chromium.launch()
// กว้างเท่าพื้นที่พิมพ์ A4 เพื่อให้แผนภาพคำนวณขนาดตามหน้ากระดาษ
const page = await browser.newPage({ viewport: { width: 760, height: 1100 } })
page.on('console', (m) => { if (m.type() === 'error') console.error(`  [browser] ${m.text()}`) })

for (const { dir, file } of files) {
  let md = readFileSync(join(DOCS, dir, file), 'utf8')
  const source = dir === '.' ? file : `${dir}/${file}`
  md = md.replace(/<details>/g, '<details open>')
  // บังคับให้สัญลักษณ์แสดงเป็น emoji สี (ไม่งั้นบางฟอนต์ไม่มี glyph)
  md = md.replace(/🖱(?!\uFE0F)/g, '🖱\uFE0F').replace(/⌨(?!\uFE0F)/g, '⌨\uFE0F')
  const title = (md.match(/^#\s+(.+)$/m) || [, file])[1]
  // ใน PDF emoji 🖱 / ⌨ ของฟอนต์ Apple สีจางจนอ่านไม่ออก → เปลี่ยนเป็นป้ายข้อความ
  const body = makeMarked(dir).parse(md)
    .replace(/🖱\uFE0F/g, '<span class="badge click">คลิก</span>')
    .replace(/⌨\uFE0F/g, '<span class="badge cmd">คำสั่ง</span>')
  const html = htmlPage(title, body, source)
  if (process.env.SAVE_HTML) writeFileSync(join(process.env.SAVE_HTML, source.replace(/\//g, '_').replace(/\.md$/, '.html')), html)
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 })
  await page.evaluate(() => document.fonts.ready)
  const outName = file === 'README.md' ? '00-README.pdf' : file.replace(/\.md$/, '.pdf')
  const outDir = join(OUT, dir)
  mkdirSync(outDir, { recursive: true })
  const label = dir === '.' ? outName : `${dir}/${outName}`
  await page.pdf({
    path: join(outDir, outName),
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font-size:8px;color:#888;padding:0 14mm;display:flex;justify-content:space-between;font-family:sans-serif">
      <span>${escapeHtml(label)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' }
  })
  const mermaidCount = (md.match(/```mermaid/g) || []).length
  const svgCount = await page.locator('pre.mermaid svg').count()
  if (process.env.DEBUG_SVG) console.log(await page.evaluate(() => [...document.querySelectorAll('pre.mermaid svg')].map((s) => { const r = s.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}` }).join(' ')))
  console.log(`✓ ${label}${mermaidCount ? `  (mermaid ${svgCount}/${mermaidCount})` : ''}`)
}

await browser.close()
