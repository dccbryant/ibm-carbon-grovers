import styles from './StartPanel.module.scss';
export default function StartPanel({
  onStart,
  disabled = false,
}: {
  onStart: () => void
  disabled?: boolean
}) {
  return (
    <div
      className={`${styles.panel} ${disabled ? styles.disabled : ''}`}
      onClick={!disabled ? onStart : undefined}
    >
      <div className={styles.arrow}>→</div>
    </div>
  )
}