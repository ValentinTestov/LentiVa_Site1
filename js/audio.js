import { settings } from './settings.js'
let context
export function tone(kind = 'open') {
  if (!settings.sound || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    const notes = { open: [554, 831], close: [659, 440], tick: [990], done: [440, 659, 880] }
    notes[kind].forEach((freq, i) => {
      const oscillator = context.createOscillator(),
        gain = context.createGain(),
        at = context.currentTime + i * 0.065
      oscillator.frequency.value = freq
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(0.04, at + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(at)
      oscillator.stop(at + 0.19)
    })
  } catch {
    /* Audio may be restricted in embedded browsers. */
  }
}
