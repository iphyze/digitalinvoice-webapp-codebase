import { AlertTriangle } from 'lucide-react'
import { environmentLabel } from '../../config/appEnvironment'
import styles from './EnvironmentBanner.module.css'

// VAPT-10: visual warning only. Access control is enforced by the hosting layer.
export default function EnvironmentBanner() {
  const label = environmentLabel(import.meta.env.VITE_APP_ENV, import.meta.env.DEV)
  if (label === null) return null
  return (
    <aside className={styles.banner} aria-label="Non-production environment">
      <AlertTriangle size={16} aria-hidden="true" className={styles.icon} />
      <span><strong>{label}</strong> · Non-production environment — do not enter live customer data.</span>
    </aside>
  )
}
