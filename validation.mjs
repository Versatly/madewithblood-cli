export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

// Store canonical drawing commands, never markup or executable source.
export function iconCode(source = '') {
  if (typeof source !== 'string' || source.length > 1024 || /[^\t\n\r -~]/.test(source))
    fail(400, 'Invalid icon. Use at most 1024 ASCII bytes.')
  const commands = []
  for (const [index, row] of source.split(/\r\n?|\n/).entries()) {
    if (!row.trim()) continue
    if (commands.length >= 32) fail(400, 'Invalid icon. Use at most 32 shapes.')
    const parts = row.trim().split(/[ \t]+/)
    const shape = parts[0]
    const color = parts.at(-1)
    const coords = parts.slice(1, -1)
    const round = shape === 'circle' || shape === 'dot'
    const invalid = () => fail(400, 'Invalid icon on line ' + (index + 1))
    if (
      (!round && shape !== 'line' && shape !== 'rect') ||
      (color !== 'red' && color !== 'white') ||
      coords.length !== (round ? 3 : 4) ||
      coords.some((n) => !/^[0-9]{1,2}$/.test(n))
    )
      invalid()
    const numbers = coords.map(Number)
    const [x, y, a, b] = numbers
    if (x > 96 || y > 80) invalid()
    if (round) {
      if (!a || x < a || y < a || x + a > 96 || y + a > 80) invalid()
    } else if (shape === 'rect') {
      if (!a || !b || x + a > 96 || y + b > 80) invalid()
    } else if (a > 96 || b > 80 || (x === a && y === b)) invalid()
    commands.push([shape, ...numbers, color].join(' '))
  }
  return commands.join('\n')
}

export function listing(data) {
  const invalid = (k) => fail(400, 'Invalid ' + k)
  function field(k, max) {
    const s = data?.[k]
    if (typeof s !== 'string' || !s.trim() || s.length > max || /[\x00-\x1f]/.test(s)) invalid(k)
    return s.trim()
  }
  function link(k) {
    const s = field(k, 500)
    let url
    try {
      url = new URL(s)
    } catch {
      invalid(k)
    }
    if (url.protocol !== 'https:' || url.username || url.password) invalid(k)
    return url.href
  }
  const slug = field('slug', 64)
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
  if (!valid.test(slug)) invalid('slug')
  const { tags = [], readme = '' } = data
  if (
    !Array.isArray(tags) ||
    tags.length > 8 ||
    tags.some((t) => typeof t !== 'string' || t.length > 24 || !valid.test(t))
  )
    invalid('tags')
  if (typeof readme !== 'string' || readme.length > 64000) invalid('README')
  return {
    name: field('name', 80),
    slug,
    description: field('description', 300),
    repo: link('repo'),
    demo: data.demo ? link('demo') : '',
    tags: [...new Set(tags)],
    readme,
    icon: iconCode(data.icon),
  }
}
