import { db, l, t } from '../../js/localization.js'
import { settings } from '../../js/settings.js'
import { $, icon, e, notify } from '../../js/ui.js'
import { saveFile } from './studio.js'
import { timeLabel } from './clock.js'
import { practiceKey, target } from './practice.js'
import { drawCertificate, displayDay, printArtwork, loadArtwork } from './certificate-art.js'
import { makePdf } from './certificate-pdf.js'

const stamp = (ms) => timeLabel(Math.floor(ms / 1000)).padStart(8, '00:')
const hours = (level) => level.hours + ' ' + t('poseHours')
const nextLevel = (progress) => db.system.poseLevels.find((level) => progress.ms < target(level))
const label = (level) => l(level.title) + ' · ' + hours(level)

export function practiceLink(journal, unlocked) {
  const progress = journal.get()
  const next = nextLevel(progress)
  const heading = unlocked ? t('poseUnlocked') + ' · ' + l(unlocked.title) : t('certificates')
  const hint = journal.unsaved
    ? t('poseVolatile')
    : next
      ? t('poseNext') + ' · ' + label(next)
      : t('poseAll')
  return `<button class="practice-link" data-go="app/timer/certificates">
    <span class="award-icon" style="--rank:${(unlocked || next || db.system.poseLevels.at(-1)).color}">${icon('medal', 22)}</span>
    <span><b>${e(heading)}</b><small>${e(hint)}</small></span>
    <strong>${stamp(progress.ms)}</strong>${icon('next', 16)}
    <i style="width:${next ? (progress.ms / target(next)) * 100 : 100}%"></i>
  </button>`
}

function card(level, index, award, selected) {
  const unlock = award ? t('poseAchieved') + ' ' + displayDay(award.day) : t('poseLocked')
  return `<button class="award-option" data-level="${e(level.id)}" aria-pressed="${selected}" style="--rank:${level.color}" title="${e(unlock)}">
    <span class="award-icon" aria-hidden="true">${'<i></i>'.repeat(index + 1)}</span>
    <b>${e(l(level.title))}</b><span>${hours(level)}</span>
    ${icon(award ? 'check' : 'lock', 16)}<span class="sr-only">${e(unlock)}</span>
  </button>`
}

export function certificatePanel(root, s, journal) {
  const levels = db.system.poseLevels
  const saved = journal.get()
  s.selectedLevel ??= levels.filter((x) => saved.earned[x.id]).at(-1)?.id || levels[0].id
  s.artistName ??= ''
  let art,
    layer,
    active,
    ready = false,
    progress
  function paint() {
    if (!art || !root.isConnected) return
    if (!layer || layer.color !== active.color) {
      layer = { color: active.color, canvas: printArtwork(art, active.color) }
    }
    drawCertificate(
      $('canvas', root),
      layer.canvas,
      active,
      progress.earned[active.id],
      s.artistName,
    )
    $('[data-pdf]', root).disabled = false
    ready = true
  }
  function render() {
    progress = journal.get()
    active = levels.find((x) => x.id === s.selectedLevel) || levels[0]
    const next = nextLevel(progress)
    const mark = progress.earned[active.id]
    const note = mark
      ? t('poseAchieved') + ' · ' + displayDay(mark.day)
      : t('poseLockedNote').replace('{hours}', active.hours)
    const goal = next ? Math.max(0, target(next) - progress.ms) : 0
    const hint = next
      ? l(next.title) +
        ' · ' +
        t('poseRemaining').toLowerCase() +
        ' ' +
        stamp(Math.ceil(goal / 1000) * 1000)
      : t('poseAll')
    root.innerHTML = `<div class="award-summary">
      <div class="award-heading"><h2>${t('posePractice')}</h2>
      <button class="btn soft" data-go="app/timer/quick">${icon('play', 15)}${t('poseJump')}</button></div>
      <div class="award-total">
        <strong>${stamp(progress.ms)}</strong>
        <div><span>${t('poseTime')}</span><b>${e(hint)}</b></div>
        <progress max="${next ? target(next) : 1}" value="${next ? progress.ms : 1}" aria-label="${e(hint)}"></progress>
      </div>
    </div>
    <div class="award-levels" role="group" aria-label="${t('certificates')}">${levels.map((x, i) => card(x, i, progress.earned[x.id], x.id === active.id)).join('')}</div>
    <section class="award-preview" aria-label="${t('posePreview')}">
      <canvas width="1684" height="1191" role="img" aria-label="${e([mark ? t('poseTitle') : t('poseSample'), label(active), note].join(' · '))}"></canvas>
      <div class="award-form">
        <label>${t('poseName')}<input data-artist autocomplete="off" maxlength="48" placeholder="${t('poseGuest')}" value="${e(s.artistName)}"></label>
        <button data-pdf="${mark ? 'earned' : 'sample'}" class="btn ${mark ? 'primary' : 'soft'}" disabled>${icon('export', 18)}${t(mark ? 'poseDownload' : 'poseSampleDownload')}</button>
      </div>
      <p class="award-status" role="status">${icon(mark ? 'check' : 'lock', 15)}${e(note)}</p>
    </section>
    <div class="award-help">
      <p>${t('poseRules')}</p>
      <p class="${journal.unsaved ? 'storage-warning' : ''}">${t(journal.unsaved ? 'poseVolatile' : 'poseStorage')}</p>
    </div>`
    ready = false
    for (const row of root.querySelectorAll('[data-level]')) {
      row.onclick = () => {
        s.selectedLevel = row.dataset.level
        render()
        $('.award-option[aria-pressed=true]', root).focus({ preventScroll: true })
      }
    }
    $('[data-artist]', root).oninput = (ev) => {
      s.artistName = ev.target.value
      paint()
    }
    $('[data-pdf]', root).onclick = download
    paint()
  }
  function download() {
    if (!ready) return
    const mark = progress.earned[active.id]
    const sheet = document.createElement('canvas')
    try {
      const title = [t(mark ? 'poseTitle' : 'poseSample'), label(active), db.system.name].join(
        ' · ',
      )
      const doc = drawCertificate(sheet, layer.canvas, active, mark, s.artistName, 2)
      const pdf = makePdf(doc, title, settings.lang)
      saveFile(pdf, 'LentiVa-OS-' + active.id + '-' + (mark ? mark.number : 'SAMPLE') + '.pdf')
    } catch {
      notify(t('exportError'))
    } finally {
      sheet.width = sheet.height = 1
    }
  }
  async function load() {
    try {
      art = await loadArtwork()
      paint()
    } catch {
      if (!root.isConnected) return
      const button = $('[data-pdf]', root)
      button.textContent = t('poseRefresh')
      button.disabled = false
      button.onclick = () => {
        render()
        load()
      }
      notify(t('exportError'))
    }
  }
  function onStorage(event) {
    if (event.key === 'lv.' + practiceKey || event.key === null) render()
  }
  render()
  load()
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
