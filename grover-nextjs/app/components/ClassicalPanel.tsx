import { useEffect, useState } from 'react';
import { useGame } from '../state/GameContext';
import styles from './ClassicalPanel.module.scss';
import { getClassicalWins } from '../state/localStats';
import { Phase } from '../state/constants';

export default function ClassicalPanel() {

  const { phase, turn, quantumComplete, winner, classicalAttempts } = useGame()
  const [classicalWins, setClassicalWins] = useState(0)
  const [shouldUpdateWins, setShouldUpdateWins] = useState(false)
  
  //stupid hack to deal with this redraw spring thing
  useEffect(() => {
    if (phase === Phase.Done){
      setShouldUpdateWins(true);
    }
  }, [phase])

  useEffect(() => {
    setClassicalWins(getClassicalWins())
  }, [shouldUpdateWins])

  const showStatus =
    phase === Phase.Playing || phase === Phase.FinishingOther || phase === Phase.WinnerDeclared

  const isComplete = winner === 'classical'
  const statusText = isComplete ? 'complete' : 'searching'

  return (
    <div className={styles.panel}>
      {/* Header with name and tag */}
      <div className={styles.header}>
        <div className={styles.name}>Classical Computer</div>
        {showStatus && (
          <div className={styles.statusTag}>
            <div className={styles.label}>{statusText}</div>
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className={styles.statRow}>
        <div className={styles.statGroup}>
          <div className={styles.statLabel}>Total Wins | Historical</div>
          <div className={styles.statValue}>{classicalWins}</div>

        </div>

        <div className={styles.statGroup}>
          <div className={styles.statLabelRight}>Attempts</div>
          <div className={styles.statValueRight}>
            {classicalAttempts}
          </div>
        </div>
      </div>
    </div>
  )
}

