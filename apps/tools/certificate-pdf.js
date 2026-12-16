// A single landscape A4 sheet. The high-resolution artwork includes the
// browser's actual font fallback for names in any script. Marked text tracks
// the same lines for selection and extraction without remote fonts or services.
const encoder = new TextEncoder()
const bytes = (text) => encoder.encode(text)
function unicode(text) {
  let out = 'FEFF'
  for (let i = 0; i < text.length; i++) out += text.charCodeAt(i).toString(16).padStart(4, '0')
  return '<' + out + '>'
}
function lineText({ text, x, y, size, width }) {
  // Helvetica space is 278/1000 em. ActualText replaces the marked run.
  const n = Math.max(1, text.length)
  const horizontal = ((100 * width) / (n * size * 0.278)).toFixed(3)
  return (
    '/Span << /ActualText ' +
    unicode(text) +
    ' >> BDC\nBT /F ' +
    size +
    ' Tf 3 Tr ' +
    horizontal +
    ' Tz 1 0 0 1 ' +
    x +
    ' ' +
    (1191 - y) +
    ' Tm (' +
    ' '.repeat(n) +
    ') Tj ET\nEMC'
  )
}
export function makePdf({ canvas, lines }, title, language) {
  const src = canvas.toDataURL('image/jpeg', 0.96)
  if (!src.startsWith('data:image/jpeg;base64,')) throw new Error('JPEG')
  const binary = atob(src.split(',')[1])
  const jpg = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) jpg[i] = binary.charCodeAt(i)
  const page = bytes(
    'q 841.89 0 0 595.28 0 0 cm /Sheet Do Q\nq 0.499935 0 0 0.499815 0 0 cm\n' +
      lines.map(lineText).join('\n') +
      '\nQ\n',
  )
  const parts = []
  const offsets = [0]
  let length = 0
  function append(value) {
    const data = typeof value === 'string' ? bytes(value) : value
    parts.push(data)
    length += data.length
  }
  function object(dict, stream) {
    const id = offsets.length
    offsets.push(length)
    append(id + ' 0 obj\n<< ' + dict)
    if (stream) {
      append(' /Length ' + stream.length + ' >>\nstream\n')
      append(stream)
      append('\nendstream')
    } else append(' >>')
    append('\nendobj\n')
  }
  append('%PDF-1.7\n%âãÏÓ\n')
  object('/Type /Catalog /Pages 2 0 R /Lang ' + unicode(language))
  object('/Type /Pages /Kids [3 0 R] /Count 1')
  object(
    '/Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Sheet 4 0 R >> /Font << /F 6 0 R >> >> /Contents 5 0 R',
  )
  object(
    '/Type /XObject /Subtype /Image /Width ' +
      canvas.width +
      ' /Height ' +
      canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
    jpg,
  )
  object('', page)
  object('/Type /Font /Subtype /Type1 /BaseFont /Helvetica')
  object('/Title ' + unicode(title) + ' /Author (LentiVa OS) /Creator (LentiVa OS)')
  const start = length
  append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n')
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n')
  append(
    'trailer\n<< /Size ' +
      offsets.length +
      ' /Root 1 0 R /Info 7 0 R >>\nstartxref\n' +
      start +
      '\n%%EOF\n',
  )
  return new Blob(parts, { type: 'application/pdf' })
}
