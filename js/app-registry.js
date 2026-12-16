import { available, appTitle, t, l, byId, canManage } from './localization.js'
import { icon } from './ui.js'

const loaders = {
  core: () => import('../apps/core/index.js'),
  lab: () => import('../apps/lab/index.js'),
  supply: () => import('../apps/supply/index.js'),
  settings: () => import('../apps/settings/index.js'),
  manager: () => import('../apps/manager/index.js'),
}
export const primary = ['core', 'lab', 'supply']
export const library = {
  works: 'work',
  products: 'product',
  services: 'service',
  applications: 'app',
}
export function symbol(id, size = 24) {
  if (primary.includes(id))
    return `<img src="./assets/icons/${id}.webp" width="${size}" height="${size}" alt="">`
  return icon(id === 'manager' ? 'sliders' : id, size)
}
export function routes() {
  const entries = [...primary, 'settings', ...(canManage ? ['manager'] : [])].map((id) => ({
    path: id,
    title: appTitle(id),
    desc: t(id),
    icon: id,
  }))
  for (const [key, type] of Object.entries(library)) {
    for (const x of available(key)) {
      entries.push({
        kind: key,
        path: type + '/' + x.id,
        title: l(x.title),
        desc: t(key),
        icon: x.icon,
        cover: x.cover,
        keywords: [x.category, ...(x.tags || []), ...(x.tools || []), l(x.description)].join(' '),
        status: x.status,
      })
    }
  }
  if (byId('applications', 'timer')?.module === 'timer.js') {
    entries.push({
      path: 'app/timer/certificates',
      title: t('certificates'),
      desc: t('posePractice'),
      kind: 'certificate',
      icon: 'medal',
      keywords: 'PDF',
    })
  }
  return entries
}
export function resolve(path) {
  const [section, id] = path.split('/')
  const owner = { work: 'lab', service: 'supply', product: 'supply' }[section] || section
  if (section === 'app') {
    const tool = byId('applications', id)
    if (!tool) return null
    if (tool.status === 'Coming Soon') return resolve('lab/tools')
    if (['external', 'page'].includes(tool.mode)) return { url: tool.url }
    if (!/^[\w-]+\.js$/.test(tool.module)) return null
    return {
      // All timer views share one window, reference set and practice clock.
      key: tool.module === 'timer.js' ? 'app/' + id : path,
      path,
      icon: tool.icon,
      title: l(tool.title),
      subtitle: tool.version ? 'v' + tool.version : '',
      max: tool.mode === 'fullscreen',
      load: () => import('../apps/tools/' + tool.module),
    }
  }
  if (!Object.hasOwn(loaders, owner) || (owner === 'manager' && !canManage)) return null
  return {
    key: owner,
    path,
    icon: owner,
    title: appTitle(owner),
    subtitle: primary.includes(owner) ? t(owner) : '',
    load: loaders[owner],
  }
}
