import { t } from '../../js/localization.js'
import { settings } from '../../js/settings.js'
import { $, icon } from '../../js/ui.js'
const ideas = {
  ru: [
    [
      'Лесной дух',
      'Стеклянный робот',
      'Космический курьер',
      'Уличный музыкант',
      'Пилот-механик',
      'Кот-изобретатель',
    ],
    [
      'в заброшенной оранжерее',
      'на ночном рынке',
      'на крыше маяка',
      'в мастерской под водой',
      'на последней станции метро',
      'на орбитальной ферме',
    ],
    [
      'Свет перед грозой',
      'Тихое утро',
      'Яркий полдень',
      'Всё в тумане',
      'Золотой час',
      'Северное сияние',
    ],
  ],
  en: [
    [
      'A forest spirit',
      'A glass robot',
      'A space courier',
      'A street musician',
      'A mechanic pilot',
      'An inventor cat',
    ],
    [
      'in a forgotten greenhouse',
      'at a night market',
      'on top of a lighthouse',
      'in an underwater workshop',
      'at the last metro station',
      'on an orbital farm',
    ],
    [
      'Light before a storm',
      'A quiet morning',
      'Bright noon',
      'Covered in fog',
      'Golden hour',
      'Aurora borealis',
    ],
  ],
}
export function mount(root, { state }) {
  root.innerHTML =
    '<div class="practice">' +
    icon('ideas', 52) +
    '<h2></h2><button class="btn primary">' +
    t('random') +
    '</button></div>'
  function draw() {
    state.choice ??= Array.from({ length: 3 }, () => Math.floor(Math.random() * 6))
    const [who, where, light] = ideas[settings.lang].map((list, i) => list[state.choice[i]])
    $('h2', root).textContent = who + ' ' + where + '. ' + light + '.'
  }
  $('button', root).onclick = () => {
    state.choice = null
    draw()
  }
  draw()
}
