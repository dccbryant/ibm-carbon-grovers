import { useGame } from '../state/GameContext';
import styles from './AttemptsPanel.module.scss';


export default function AttemptsPanel() {
  const {turn,classicalAttempts,quantumAttempts} = useGame();
  return (
    <div className={styles.panel}>
      <div className={styles.label}>Attempts</div>
      <div className={styles.value}>{Math.max(classicalAttempts, quantumAttempts)}</div>
    </div>
  );
}
