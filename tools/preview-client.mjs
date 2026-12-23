import { showcase, escape } from '../showcase.mjs'
import { listing } from '../validation.mjs'
import { iconSvg } from '../public/icon-preview.js'

const main = document.querySelector('main')
try {
  const data = JSON.parse(document.getElementById('draft').textContent)
  const project = listing(data)
  document.title = project.name + ' · Local preview'
  const images = data.images.map(({ name, data }) => {
    const mime = name.split('.').at(-1).toLowerCase().replace(/^jpg$/, 'jpeg')
    return { name, url: 'data:image/' + mime + ';base64,' + data }
  })
  const media = { cover: data.cover, screenshots: data.screenshots, images }
  const { cover, gallery, notes } = showcase({ ...project, media, readmeFormat: data.readmeFormat })
  main.innerHTML = '<section class="intro project-intro"><div class="project-copy">' + iconSvg(project.icon) +
    '<span class="author">/p/you/' + escape(project.slug) + '</span><h1>' + escape(project.name) + '</h1><p>' +
    escape(project.description) + '</p><div class="tags">' + project.tags.map(tag => '<a>' + escape(tag) + '</a>').join('') +
    '</div><div class="actions"><a class="btn" rel="noreferrer" href="' + escape(project.repo) + '">Repository ↗</a>' +
    (project.demo ? '<a class="live" rel="noreferrer" href="' + escape(project.demo) + '">Live demo ↗</a>' : '') +
    '</div></div>' + cover + '</section>' + gallery + notes
  main.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) {
      const problem = document.createElement('p')
      problem.textContent = 'Cannot display ' + event.target.alt
      event.target.replaceWith(problem)
    }
  }, true)
} catch (error) {
  main.textContent = 'Cannot preview listing. ' + error.message
}
