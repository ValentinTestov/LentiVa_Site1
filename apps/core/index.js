import { db, t, available, social } from '../../js/localization.js'
import { e, icon, tr, tabs, external } from '../../js/ui.js'
import { symbol } from '../../js/app-registry.js'

export function link(entry) {
  return external(
    entry?.url,
    icon(entry?.icon, 22) + e(entry?.title) + '<i class="spacer"></i>' + icon('exit', 14),
    'social',
  )
}
export function mount(root, { path }) {
  const { system, profile } = db
  const contact = social(profile.contactId)
  const nav = tabs({ core: 'about', 'core/socials': 'socials', 'core/history': 'history' }, path)
  const header = `<div class="system-info">${symbol('core', 110)}<div><h2>${e(system.name)}</h2><p>${e(system.edition)} · ${t('version')} ${e(system.version)}</p><span class="status"><i class="led"></i>${tr(profile.status)}</span></div></div>`
  let body
  if (path === 'core/socials')
    body = `<div class="socials">${available('socials').map(link).join('')}</div>`
  else if (path === 'core/history')
    body =
      header +
      db.changelog
        .map(
          (entry) =>
            `<div class="block"><h3>v${e(entry.version)}</h3><p>${tr(entry.text)}</p></div>`,
        )
        .join('')
  else
    body =
      header +
      `<div class="block profile">
 <h3>${e(profile.name)} <span> / ${e(profile.alias)}</span></h3>
 <p>${tr(profile.bio)}</p>
 ${external(contact?.url, icon('telegram', 17) + t('contact'), 'btn primary')}
 </div>
 <div class="block"><h4>${t('modules')}</h4><div class="chips">${profile.modules.map((m) => '<span>' + e(m) + '</span>').join('')}</div></div>`
  root.innerHTML = nav + body
}
