import { collections, db, t, canManage } from '../../js/localization.js'
import { $, e, handle, icon, tr, notify, options } from '../../js/ui.js'
import { read, store } from '../../js/settings.js'
import { gallery } from '../../js/gallery.js'
import { link } from '../core/index.js'
import { toolCard, workInfo } from '../lab/index.js'
import { productInfo } from '../supply/index.js'
import { fields, valid, blank, collectionsWithMedia } from './schema.js'
import { fees } from '../supply/price.js'

const labels = { id: 'ID', url: 'URL', tools: 'software' }
const label = (name) => t(labels[name] || name)
function control(name, type, value) {
  const field = e(name),
    v = e(value)
  if (Array.isArray(type)) {
    const translate = ['mode', 'status'].includes(name) ? t : (k) => k
    return `<label>${label(name)}<select name="${field}">${options(type, value, translate)}</select></label>`
  }
  if (type === 'bool')
    return `<label class="tick"><input name="${field}" type="checkbox" ${value ? 'checked' : ''}>${label(name)}</label>`
  if (type === 'rates')
    return `<fieldset class="wide"><legend>${t(name)}</legend>${fees.map((k) => control(k, 'money', value?.[k])).join('')}</fieldset>`
  if (type === 'bi' || type === 'long') {
    return ['ru', 'en']
      .map((lang) => {
        const text = e(typeof value === 'string' ? value : value?.[lang])
        const attr = 'name="' + field + '.' + lang + '"'
        return `<label>${label(name)} · ${lang.toUpperCase()}${type === 'long' ? '<textarea rows="4" ' + attr + '>' + text + '</textarea>' : '<input ' + attr + ' value="' + text + '">'}</label>`
      })
      .join('')
  }
  if (type === 'array')
    return `<label>${label(name)}<textarea rows="3" name="${field}" placeholder="${t('each')}">${e(value?.join('\n'))}</textarea></label>`
  const attrs = {
    id: 'required pattern="[a-zA-Z0-9_\\-]+"',
    money: 'type="number" min="0" step="0.01"',
    date: 'required type="date"',
    url: 'type="url"',
  }
  return `<label class="${name === 'id' ? 'wide' : ''}">${label(name)}<input name="${field}" ${attrs[type] || ''} ${name === 'cover' || name === 'title' ? 'required' : ''} value="${v}"></label>`
}
function extract(form, key, prior) {
  const item = { ...prior },
    data = new FormData(form)
  const get = (n) => String(data.get(n) ?? '').trim()
  const price = (n) => (get(n) === '' ? null : Number(get(n)))
  for (const [k, type] of Object.entries(fields(key, db.system))) {
    switch (type) {
      case 'bool':
        item[k] = data.has(k)
        break
      case 'array':
        item[k] = get(k)
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean)
        break
      case 'money':
        item[k] = price(k)
        break
      case 'rates':
        item[k] = Object.fromEntries(fees.map((f) => [f, price(f)]))
        break
      case 'bi':
      case 'long':
        item[k] = { ru: get(k + '.ru'), en: get(k + '.en') }
        break
      default:
        item[k] = get(k)
    }
  }
  return item
}
function download(rows, key) {
  const href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2) + '\n'], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = href
  a.download = key + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
}
function preview(node, key, item) {
  node.innerHTML = '<h3>' + t('preview') + '</h3>'
  if (collectionsWithMedia.includes(key)) {
    node.insertAdjacentHTML(
      'beforeend',
      '<div class="detail"><div class="gallery"></div>' +
        (key === 'works' ? workInfo(item) : productInfo(item)) +
        '</div>',
    )
    gallery($('.gallery', node), item)
  } else
    node.insertAdjacentHTML(
      'beforeend',
      key === 'applications' ? toolCard(item, true) : link(item) || tr(item.title),
    )
  node.scrollIntoView({ block: 'start' })
}

export function mount(root, { state, guard }) {
  if (!canManage) return
  const s = state
  s.key ??= 'works'
  s.drafts ??= {}
  const draftKey = () => 'draft.' + s.key
  const rows = () => (s.drafts[s.key] ??= read(draftKey(), db[s.key]))
  const confirmLeave = () => !s.dirty || confirm(t('discard'))
  guard(confirmLeave)
  function reset() {
    s.dirty = false
    s.edit = null
    s.index = null
    draw()
  }
  function write(data) {
    s.drafts[s.key] = data
    notify(t(store(draftKey(), data) ? 'draft' : 'storage'))
  }
  function draw() {
    const rowsHTML = rows()
      .map(
        (item, i) =>
          `<button data-edit="${i}" class="${s.index === i ? 'selected' : ''}"><b>${tr(item.title)}</b><small>${e(item.id)} ${item.published ? '●' : '○'}</small></button>`,
      )
      .join('')
    root.innerHTML = `<h3>${t('local')}</h3><p class="local-help">${t('localHelp')}</p>
   <div class="toolbar manage-nav">
   <select name="collection" aria-label="JSON">${options(collections, s.key, (k) => t(k) + ' · ' + k + '.json')}</select>
   <button class="btn soft" data-import>${t('import')}</button>
   <input type="file" accept=".json,application/json" hidden>
   <button class="btn soft" data-reload>${t('resetData')}</button>
   <button class="btn primary" data-export>${t('export')} JSON</button></div>
   <div class="manager">
    <div class="entries"><button class="btn soft" data-add>${icon('plus', 16)}${t('add')}</button>${rowsHTML}</div>
    <div class="editor">${s.edit ? formHTML() : '<p>' + t('pick') + '</p>'}</div>
   </div><div class="preview"></div>`
    const select = $('[name=collection]', root)
    select.onchange = () => {
      if (!confirmLeave()) {
        select.value = s.key
        return
      }
      s.key = select.value
      reset()
    }
    const input = $('[type=file]', root)
    $('[data-import]', root).onclick = () => input.click()
    input.onchange = async () => {
      const key = s.key
      try {
        const data = JSON.parse(await input.files[0].text())
        if (!valid(key, data, db.system)) throw Error()
        if (input.isConnected && key === s.key && confirm(t('replace'))) {
          write(data)
          reset()
        }
      } catch {
        notify(t('invalid'))
      }
      input.value = ''
    }
    $('[data-reload]', root).onclick = () => {
      if (confirm(t('replace'))) {
        write(db[s.key])
        reset()
      }
    }
    $('[data-export]', root).onclick = () => {
      if (!s.dirty || save()) download(rows(), s.key)
    }
    const form = $('form', root)
    if (!form) return
    form.oninput = () => {
      s.dirty = true
      s.edit = extract(form, s.key, s.edit)
    }
    form.onsubmit = (ev) => {
      ev.preventDefault()
      save()
    }
    $('[data-preview]', form).onclick = () => {
      const data = checked()
      if (data) preview($('.preview', root), s.key, s.edit)
    }
  }
  function formHTML() {
    const controls = Object.entries(fields(s.key, db.system))
      .map(([k, type]) => control(k, type, s.edit[k]))
      .join('')
    return `<form class="record"><div class="toolbar wide"><h4>${t(s.index < 0 ? 'add' : 'edit')}</h4>
  <i class="spacer"></i><button class="btn soft" type="button" data-preview>${t('preview')}</button>
  <button class="btn primary" type="submit">${t('save')}</button></div>${controls}</form>`
  }
  function checked() {
    const form = $('form', root)
    if (!form.reportValidity()) return null
    s.edit = extract(form, s.key, s.edit)
    const result = rows().slice()
    result[s.index === -1 ? result.length : s.index] = s.edit
    if (!valid(s.key, result, db.system)) {
      notify(t('invalid'))
      return null
    }
    return result
  }
  function save() {
    const data = checked()
    if (!data) return false
    write(data)
    if (s.index === -1) s.index = data.length - 1
    s.dirty = false
    draw()
    return true
  }
  handle(root, '[data-edit],[data-add]', (el) => {
    if (!confirmLeave()) return
    s.index = Number(el.dataset.edit ?? -1)
    s.edit = rows()[s.index] || blank(s.key)
    s.dirty = false
    draw()
    $('[name=id]', root).focus()
  })
  const warn = (ev) => {
    if (s.dirty) {
      ev.preventDefault()
      ev.returnValue = ''
    }
  }
  window.addEventListener('beforeunload', warn)
  draw()
  return () => window.removeEventListener('beforeunload', warn)
}
