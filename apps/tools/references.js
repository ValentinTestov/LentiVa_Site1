import { localImage } from './studio.js'
import { t } from '../../js/localization.js'
import { $, icon, handle, notify, e, btn } from '../../js/ui.js'
export const limit = 25
async function thumbnail(file) {
  const image = await localImage(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 160 / Math.max(image.naturalWidth, image.naturalHeight))
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.removeAttribute('src')
  return canvas.toDataURL('image/jpeg', 0.8)
}
export function referencePanel(files, busy) {
  return `<div class="ref-panel">
  <div class="ref-header"><h3>${t('refs')}</h3><span>${files.length} / ${limit}</span>
  ${files.length ? `<button data-clear-refs ${busy ? 'disabled' : ''}>${t('clearRefs')}</button>` : ''}
  </div>
  <input id="ref-input" aria-label="${t('addRefs')}" type="file" accept="image/*" multiple hidden>
  <div class="ref-drop ${files.length ? 'filled' : ''}">
  ${
    files.length
      ? `<div class="ref-images">${files.map(({ thumb, file }, i) => `<div><img src="${thumb}" alt="${e(file.name)}">${btn('close', t('forget') + ' ' + (i + 1), 'data-remove-ref="' + i + '" ' + (busy ? 'disabled' : ''), 15)}</div>`).join('')}</div>`
      : `
    <div class="add-stack">${icon('image', 37)}</div>
    <strong>${t('emptyRefs')}</strong><p>${t('dropHere')}</p>`
  }
    <button class="btn soft" data-add-refs ${busy || files.length === limit ? 'disabled' : ''}>${icon('plus', 17)}${t(busy ? 'working' : files.length ? 'addMore' : 'addRefs')}</button>
  </div>
  <p class="studio-note">${t('localRefs')}</p>
 </div>`
}
export function bindReferences(root, s, draw) {
  async function add(selected) {
    if (s.loading || !selected.length) return
    const batch = Array.from(selected)
    s.loading = true
    draw()
    const epoch = (s.batch = (s.batch || 0) + 1)
    let invalid = 0,
      overflow = false
    // Decode sequentially. Keep only Files and small previews, never 25 full-size bitmaps.
    for (const file of batch) {
      if (s.files.length >= limit) {
        overflow = true
        break
      }
      try {
        const thumb = await thumbnail(file)
        if (s.batch !== epoch) return
        s.files.push({ file, thumb })
      } catch {
        invalid++
      }
      if (s.batch !== epoch) return
    }
    s.loading = false
    if (invalid || overflow)
      notify([overflow ? t('tooMany') : '', invalid ? t('badRefs') : ''].join(' ').trim())
    if (s.mode === 'quick') draw()
  }
  handle(root, '[data-add-refs]', () => $('#ref-input', root).click())
  handle(root, '#ref-input', (el) => add(el.files), 'change')
  handle(root, '[data-remove-ref]', (el) => {
    s.files.splice(+el.dataset.removeRef, 1)
    draw()
  })
  handle(root, '[data-clear-refs]', () => {
    s.files = []
    draw()
  })
  root.ondragover = (event) => {
    const area = event.target.closest('.ref-drop')
    if (area) {
      event.preventDefault()
      area.classList.add('over')
    }
  }
  root.ondragleave = (event) => event.target.closest('.ref-drop')?.classList.remove('over')
  root.ondrop = (event) => {
    event.preventDefault()
    const area = event.target.closest('.ref-drop')
    area?.classList.remove('over')
    if (area) add(event.dataTransfer.files)
  }
  return () => {
    s.batch = (s.batch || 0) + 1
    s.loading = false
  }
}
