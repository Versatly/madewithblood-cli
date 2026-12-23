// Shared by server-rendered listings and the self-contained CLI preview.
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ html: false, maxNesting: 20 })
export const escape = md.utils.escapeHtml
function external(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password
  } catch { return false }
}

md.renderer.rules.link_open = (tokens, i) => {
  const href = tokens[i].attrGet('href')
  return external(href) ? '<a rel="ugc nofollow noreferrer" href="' + escape(href) + '">' : '<span>'
}
md.renderer.rules.link_close = (tokens, i) => {
  for (let j = i - 1; j >= 0; j--) {
    if (tokens[j].type === 'link_open' && tokens[j].level === tokens[i].level)
      return external(tokens[j].attrGet('href')) ? '</a>' : '</span>'
  }
  return ''
}
md.renderer.rules.image = (tokens, i, opts, env, renderer) => {
  const token = tokens[i]
  const name = token.attrGet('src').replace(/^\.\//, '')
  const image = env.images.get(name)
  const alt = renderer.renderInlineAsText(token.children, opts, env)
  return image ? picture(image, alt || name) : escape(alt)
}
for (const type of ['heading_open', 'heading_close']) {
  md.renderer.rules[type] = (tokens, i) =>
    '<' + (type === 'heading_close' ? '/' : '') + 'h' + Math.min(6, Number(tokens[i].tag[1]) + 2) + '>'
}
// Table alignment from the Markdown parser is inline CSS. Use a fixed class
// instead so the site can retain its existing content security policy.
for (const type of ['th_open', 'td_open']) {
  md.renderer.rules[type] = (tokens, i) => {
    const align = tokens[i].attrGet('style')?.split(':')[1]
    return '<' + tokens[i].tag + (['right', 'center'].includes(align) ? ' class="align-' + align + '"' : '') + '>'
  }
}

function picture(image, alt, eager = false) {
  const size = image.width && image.height ? ' width="' + Number(image.width) + '" height="' + Number(image.height) + '"' : ''
  return '<img src="' + escape(image.url) + '" alt="' + escape(alt) + '"' + size +
    (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">'
}
function slide(image, alt, cover = false) {
  return '<a class="' + (cover ? 'project-cover' : 'project-shot') + '" data-slide href="' +
    escape(image.url) + '" aria-label="Enlarge ' + escape(alt) + '">' + picture(image, alt, cover) + '</a>'
}

export function showcase({ name, media = {}, readme = '', readmeFormat, curated }) {
  const images = new Map((media.images || []).map(image => [image.name, image]))
  const hero = images.get(media.cover)
  const cover = hero ? slide(hero, name + ' cover', true) : ''
  const shots = (media.screenshots || []).map(file => images.get(file)).filter(Boolean)
  const gallery = shots.length ? '<section class="project-gallery" aria-label="Screenshots"><h2>Screenshots <b>' +
    shots.length + '</b></h2><div>' + shots.map((img, index) =>
      slide(img, name + ' screenshot ' + (index + 1) + ' — ' + img.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '))
    ).join('') + '</div></section>' : ''
  const viewer = cover || gallery ? '<dialog class="project-viewer" aria-label="Image viewer"><img alt=""><div>' +
    '<button type="button" data-prev aria-label="Previous image">←</button><span aria-live="polite"></span>' +
    '<button type="button" data-next aria-label="Next image">→</button><button type="button" data-close>Close ×</button></div></dialog>' : ''
  const content = readmeFormat === 'text' ? '<pre>' + escape(readme) + '</pre>' : md.render(readme, { images })
  const notes = readme ? '<section class="project-notes"><h2>' + (curated ? 'Editor notes' : 'README') +
    '</h2><div class="markdown">' + content + '</div></section>' : ''
  return { cover, gallery: gallery + viewer, notes }
}
