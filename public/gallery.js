// Thumbnails are direct links when scripting or dialog support is unavailable.
const viewer = document.querySelector('.project-viewer')
if (viewer?.showModal) {
  const slides = [...document.querySelectorAll('[data-slide] img')]
  const current = viewer.querySelector('img')
  let index = 0
  function show(next) {
    index = (next + slides.length) % slides.length
    current.src = slides[index].src
    current.alt = slides[index].alt
    viewer.querySelector('span').textContent = (index + 1) + ' / ' + slides.length
  }
  slides.forEach((slide, i) => slide.closest('a').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    show(i)
    viewer.showModal()
  }))
  const prev = viewer.querySelector('[data-prev]')
  const next = viewer.querySelector('[data-next]')
  prev.hidden = next.hidden = slides.length < 2
  prev.onclick = () => show(index - 1)
  next.onclick = () => show(index + 1)
  viewer.querySelector('[data-close]').onclick = () => viewer.close()
  viewer.onclick = event => { if (event.target === viewer) viewer.close() }
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') show(index - 1)
    if (event.key === 'ArrowRight') show(index + 1)
  }
}
