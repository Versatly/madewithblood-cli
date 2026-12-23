// Match ui/icons.blood. The caller supplies the output of iconCode().
export function iconSvg(normalized) {
  if (!normalized) return ''
  let svg = "<svg aria-hidden='true' class='print custom' viewBox='0 0 96 80' fill='none' stroke-linecap='round' stroke-linejoin='round'>"
  for (const row of normalized.split('\n')) {
    const [shape, ...args] = row.split(' ')
    const color = args.pop() === 'red' ? '#ff3045' : '#fff4ee'
    const [x, y, a, b] = args.map(Number)
    if (shape === 'circle' || shape === 'dot') {
      const paint = shape === 'circle' ? 'stroke' : 'fill'
      svg += `<circle cx='${x}' cy='${y}' r='${a}' ${paint}='${color}'/>`
    } else if (shape === 'line') {
      svg += `<line x1='${x}' y1='${y}' x2='${a}' y2='${b}' stroke='${color}'/>`
    } else if (shape === 'rect') {
      svg += `<rect x='${x}' y='${y}' width='${a}' height='${b}' stroke='${color}'/>`
    }
  }
  return svg + '</svg>'
}
