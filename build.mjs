import { existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs'
import { posix } from 'node:path'
import { execFileSync } from 'node:child_process'
import { Marked, Renderer } from 'marked'
import Slugger from 'github-slugger'
import hljs from 'highlight.js'
import { repo, base, pages, esc, home, layout, documentPage } from './layout.mjs'

const git = (...args) =>
  execFileSync('git', args, { cwd: process.env.SOURCE_REPO || '.', maxBuffer: 32 * 1024 ** 2 })
const rev = git('rev-parse', '--verify', (process.argv[2] || 'main') + '^{commit}')
  .toString()
  .trim()
const files = git('ls-tree', '-r', '--name-only', rev).toString().trim().split('\n')
const read = (file) => git('show', rev + ':' + file)
const source = (id) => (id === 'guide' ? 'README.md' : 'docs/' + id + '.md')
const routes = new Map(pages.map(([id]) => [source(id), id + '.html']))
const write = (name, text) => writeFileSync(name, text.trimEnd() + '\n')
mkdirSync('images', { recursive: true })
for (const name of files.filter((n) => n.startsWith('docs/images/')))
  writeFileSync(name.slice(5), read(name))
writeFileSync('LICENSE', read('LICENSE'))
for (const family of ['newsreader', 'dm-sans']) {
  const dir = 'node_modules/@fontsource-variable/' + family + '/'
  copyFileSync(dir + 'LICENSE', 'assets/' + family + '-LICENSE.txt')
  for (const style of family === 'newsreader' ? ['normal', 'italic'] : ['normal']) {
    copyFileSync(
      dir + 'files/' + family + '-latin-standard-' + style + '.woff2',
      'assets/' + family + '-' + style + '.woff2',
    )
  }
}

function resolve(from, href) {
  if (href.startsWith(base)) return href.slice(base.length)
  if (/^(?:https?:|mailto:|#)/.test(href)) return href
  const [path, hash] = href.split('#')
  const file = posix.join(posix.dirname(from), path)
  const frag = hash ? '#' + hash : ''
  if (routes.has(file)) return routes.get(file) + frag
  if (file.startsWith('docs/images/')) return file.slice(5)
  const type = files.includes(file) ? 'blob' : 'tree'
  if (type === 'tree' && !files.some((f) => f.startsWith(file + '/')))
    throw Error('Missing link: ' + file)
  return [repo, type, rev, file].join('/') + frag
}

const plain = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(
      /&(#39|#x27|amp|quot|gt|lt);/g,
      (_, k) => ({ '#39': "'", '#x27': "'", amp: '&', quot: '"', gt: '>', lt: '<' })[k],
    )
    .replace(/\s+/g, ' ')
    .trim()
const search = []
for (const [id, name, , description] of pages) {
  const from = source(id)
  const markdown = id === 'tutorial' ? readFileSync('tutorial.md', 'utf8') : read(from).toString()
  const [first, ...lines] = markdown.split('\n')
  const title = first.replace(/^# /, '')
  const slugger = new Slugger()
  const toc = []
  const renderer = new Renderer()
  renderer.heading = function ({ tokens, depth }) {
    const inner = this.parser.parseInline(tokens)
    const label = plain(inner)
    const slug = slugger.slug(label)
    if (depth === 2) toc.push(`<a href="#${slug}">${esc(label)}</a>`)
    return `<h${depth} id="${slug}">${inner}<a class="anchor" href="#${slug}" aria-label="Link to ${esc(label)}">#</a></h${depth}>\n`
  }
  renderer.link = function (token) {
    return Renderer.prototype.link.call(this, { ...token, href: resolve(from, token.href) })
  }
  renderer.image = function ({ href, text }) {
    const path = resolve(from, href)
    const data = readFileSync(path)
    const dims = path.endsWith('.png')
      ? `width="${data.readUInt32BE(16)}" height="${data.readUInt32BE(20)}"`
      : ''
    return `<a data-zoom="${esc(text)}" href="${path}"><img loading="lazy" ${dims} src="${path}" alt="${esc(text)}"></a>`
  }
  renderer.table = function (token) {
    return (
      '<div class="table-wrap" tabindex="0">' +
      Renderer.prototype.table.call(this, token) +
      '</div>'
    )
  }
  renderer.code = ({ text, lang }) => {
    // Accessible equivalents of the repository's two Mermaid diagrams.
    if (lang === 'mermaid') {
      if (id === 'background')
        return '<p>The diagram above shows the two stages. Each dataset’s 12 KB expression decoder runs in milliseconds on the CPU.</p>'
      if (id === 'guide')
        return `<dl class="architecture"><dt>Browser, R or curl</dt><dd>CellGemma web app (127.0.0.1:18792) → MLX model server (127.0.0.1:18790)</dd><dt>Python, notebooks or command line</dt><dd>cellgemma_kit → MLX model server, or MLX in the same process when the app is off</dd></dl>`
      throw Error('Unhandled diagram in ' + id)
    }
    const content =
      lang && hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }).value : esc(text)
    return `<div class="code-block"><div>${lang || 'text'}</div><pre tabindex="0"><code>${content}</code></pre></div>\n`
  }
  // Replace the README's HTML image and duplicate hand-written contents lists.
  const body = lines
    .join('\n')
    .replace(/<p align="center"><img src="([^"]+)" width="\d+" alt="([^"]+)"><\/p>/, '![$2]($1)')
    .replace(/^(?:## Contents\n\n)?(?:- \[[^\n]+\]\(#[^)]+\)\n){3,}/gm, '')
  const html = new Marked({ renderer }).parse(body)
  const src =
    id === 'tutorial' ? repo + '/blob/gh-pages/tutorial.md' : repo + '/blob/' + rev + '/' + from
  write(
    id + '.html',
    layout(id, title, description, documentPage(id, title, html, toc.join(''), src), rev),
  )
  const sections = html.split(/(?=<h[2-6] id=)/)
  for (const part of sections) {
    const header = part.match(/^<h\d id="([^"]+)">(.*?)<a class="anchor".*?<\/h\d>/s)
    search.push({
      page: name,
      title: header ? plain(header[2]) : title,
      url: id + '.html' + (header ? '#' + header[1] : ''),
      body: plain(header ? part.slice(header[0].length) : description + ' ' + part),
    })
  }
}
write('assets/search.json', JSON.stringify(search))
write(
  'index.html',
  layout(
    'index',
    'CellGemma on Mac',
    'Run CellGemma locally on Apple silicon with MLX. Explore the model, installation guide, worked tutorial, notebooks and API reference.',
    home,
    rev,
  ),
)
write(
  'sitemap.xml',
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...pages.map((p) => p[0] + '.html')].map((path) => '<url><loc>' + base + path + '</loc></url>').join('')}</urlset>`,
)
console.log('Built', pages.length + 1, 'pages from', rev)

// Check generated destinations, including search entries and section permalinks.
const ids = new Map()
const targets = search.map((item) => new URL(item.url, base))
for (const id of ['index', ...pages.map(([id]) => id)]) {
  const file = id + '.html'
  const html = readFileSync(file, 'utf8')
  const names = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  ids.set(file, new Set(names))
  if (ids.get(file).size !== names.length) throw Error('Duplicate ID in ' + file)
  for (const [, href] of html.matchAll(/ (?:href|src)="([^"]+)"/g)) {
    if (!/^(?:https?:|mailto:)/.test(href)) targets.push(new URL(href, base + file))
  }
}
for (const url of targets) {
  const file = url.pathname.slice(new URL(base).pathname.length) || 'index.html'
  if (
    !url.href.startsWith(base) ||
    !existsSync(file) ||
    (url.hash && !ids.get(file)?.has(decodeURIComponent(url.hash.slice(1))))
  ) {
    throw Error('Broken destination ' + url.href)
  }
}
