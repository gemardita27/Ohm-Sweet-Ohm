const defaults = {url:import.meta.env.VITE_KONG_URL || '', sample:!import.meta.env.VITE_KONG_URL, fail:false}
export function readSettings() {
  try { return {...defaults,...JSON.parse(localStorage.getItem('kiosk-settings'))} }
  catch { return defaults }
}
export function persistSettings(settings) {
  try { localStorage.setItem('kiosk-settings', JSON.stringify(settings)) }
  catch { /* Settings still work for this session. */ }
}
