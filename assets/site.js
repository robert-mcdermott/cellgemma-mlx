const $ = (selector) => document.querySelector(selector)
const all = (selector) => [...document.querySelectorAll(selector)]
const mobile = $('.mobile')
document.addEventListener('click', (e) => {
  if (mobile.open && !mobile.contains(e.target)) mobile.open = false
})
for (const dialog of all('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
}
const viewer = $('#viewer')
for (const link of all('[data-zoom]'))
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const image = new Image()
    image.alt = link.dataset.zoom
    image.src = link.href
    image.onclick = (event) => {
      const rect = image.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      image.classList.toggle('zoomed')
      const box = image.parentElement
      box.scrollTo(x * image.width - box.clientWidth / 2, y * image.height - box.clientHeight / 2)
    }
    $('#viewer span').textContent = image.alt
    $('#viewer a').href = image.src
    $('.photo').replaceChildren(image)
    viewer.showModal()
    $('.photo').scrollTo(0, 0)
  })

for (const block of all('.code-block')) {
  const button = document.createElement('button')
  button.textContent = 'Copy'
  button.setAttribute('aria-live', 'polite')
  block.firstElementChild.append(button)
  button.onclick = async () => {
    const code = block.querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      button.textContent = 'Copied'
    } catch {
      getSelection().selectAllChildren(code)
      button.textContent = 'Selected · copy manually'
    }
    setTimeout(() => (button.textContent = 'Copy'), 1800)
  }
}

const sections = all('article h2')
if (sections.length) {
  const links = all('.toc a')
  function update() {
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 3
    const active = sections.findLastIndex((h) => h.getBoundingClientRect().top <= top)
    links.forEach((a, i) => a.classList.toggle('current', i === active))
  }
  addEventListener('scroll', update, { passive: true })
  update()
  for (const link of all('.jump a')) link.onclick = () => ($('.jump').open = false)
}

const search = $('#search'),
  query = $('#query'),
  results = $('#results'),
  count = $('#count')
const find = $('#find')
find.hidden = false
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K'
let index
find.onclick = async () => {
  mobile.open = false
  if (viewer.open) viewer.close()
  search.showModal()
  query.focus()
  query.select()
  if (!index) {
    count.textContent = 'Loading the search index…'
    try {
      const response = await fetch('assets/search.json')
      if (!response.ok) throw Error()
      index = await response.json()
    } catch {
      count.textContent = 'Search couldn’t load. Reopen to retry, or browse the documentation menu.'
      return
    }
  }
  render()
}
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (search.open) search.close()
    else find.click()
  }
  if (e.key === 'Escape' && mobile.open) {
    mobile.open = false
    mobile.querySelector('summary').focus()
  }
})

function render() {
  if (!index) return
  const q = query.value.trim().toLowerCase()
  const terms = q.split(/\s+/).filter(Boolean)
  const matches = []
  for (const item of index) {
    const title = item.title.toLowerCase(),
      body = item.body.toLowerCase(),
      page = item.page.toLowerCase()
    const root = !item.url.includes('#')
    if (!q && !root) continue
    if (!terms.every((t) => title.includes(t) || body.includes(t) || page.includes(t))) continue
    const score = terms.reduce(
      (n, t) =>
        n +
        (title.includes(t) ? 8 : 0) +
        (page.includes(t) && root ? 6 : 0) +
        (body.includes(t) ? 1 : 0),
      0,
    )
    matches.push({ item, score: score + (q && title.includes(q) ? 10 : 0) })
  }
  matches.sort((a, b) => b.score - a.score)
  count.textContent = !q
    ? 'Browse all guides'
    : matches.length
      ? `${matches.length} matching sections`
      : 'No matching sections. Try a shorter search.'
  results.replaceChildren()
  const escaped = terms.map((t) => t.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'))
  const pattern = terms.length ? new RegExp('(' + escaped.join('|') + ')', 'gi') : null
  for (const { item } of matches) {
    const li = document.createElement('li'),
      a = document.createElement('a')
    a.href = item.url
    a.onclick = () => search.close()
    const append = (tag, text) => {
      const line = document.createElement(tag)
      if (pattern)
        text.split(pattern).forEach((s, i) => {
          if (i % 2) {
            const mark = document.createElement('mark')
            mark.textContent = s
            line.append(mark)
          } else line.append(s)
        })
      else line.textContent = text
      a.append(line)
    }
    append('small', item.page)
    append('strong', item.title)
    if (q && item.body) {
      const start = Math.max(0, item.body.search(pattern) - 40)
      append(
        'span',
        (start ? '…' : '') +
          item.body.slice(start, start + 145) +
          (item.body.length > start + 145 ? '…' : ''),
      )
    }
    li.append(a)
    results.append(li)
  }
  results.scrollTop = 0
}
query.oninput = render
search.onkeydown = (e) => {
  const links = all('#results a')
  const i = links.indexOf(document.activeElement)
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (e.key === 'ArrowDown') links[Math.min(i + 1, links.length - 1)]?.focus()
    else (links[i - 1] || query).focus()
  } else if (e.key === 'Enter' && document.activeElement === query) links[0]?.click()
}
