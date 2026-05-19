import styles from './QuantumSystemPanel.module.scss'
import { useGame } from '../state/GameContext'
import { Phase } from '../state/constants'
import { useEffect, useState } from 'react'
import { getQuantumWins } from '../state/localStats'

export default function QuantumSystemPanel() {
  const { phase, turn, quantumComplete, winner} = useGame()


  const showStatus = phase === Phase.Playing || phase === Phase.FinishingOther || phase === Phase.WinnerDeclared
  const isComplete = quantumComplete || winner === 'quantum'

  const statusText = isComplete ? 'complete' : 'searching'
  const [quantumWins, setQuantumWins] = useState(0)
  const [shouldUpdateWins, setShouldUpdateWins] = useState(false)
  
  //stupid hack to deal with this redraw spring thing
  useEffect(() => {
    if (phase === Phase.Done){
      setShouldUpdateWins(true);
    }
  }, [phase])
  useEffect( ()=>{
    setQuantumWins(getQuantumWins())
    console.log("QuantumSystemPanel::wins updated")

  }, [shouldUpdateWins])


  return (
    <div className={styles.panel}>
      {/* Title and Tag */}
      <div className={styles.header}>
        <div className={styles.name}>Quantum Computer</div>
        {showStatus && (
          <div className={styles.statusTag}>
            <div className={styles.label}>{statusText}</div>
          </div>
        )}
      </div>

      {/* Subtext */}
      <div className={styles.subLabel}>6 QUBIT SIMULATOR</div>

      {/* Stats */}
      <div className={styles.statLabel}>Total Wins | Historical</div>
      <div className={styles.statValue}>{quantumWins}</div>
      <div className={styles.statLabelRight}>Attempts</div>
      <div className={styles.statValueRight}>{Math.min(6, Math.floor(turn / 2))}</div>

    </div>
  )
}
