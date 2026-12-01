// VAPT-10: explicit production designation; missing/mistyped builds remain visibly non-production.
export function environmentLabel(value, development = false) {
  const name = String(value ?? '').trim().toLowerCase()
  if (name === 'production') return null
  if (!name) return development ? 'Local development' : 'Environment not configured'
  if (['local', 'dev', 'development'].includes(name)) return 'Local development'
  if (name === 'staging') return 'Staging'
  if (['test', 'testing', 'qa', 'sandbox'].includes(name)) return 'Test'
  return 'Non-production'
}
