import { useState } from 'react';
import { Phase } from '../state/constants';
import { useGame } from '../state/GameContext';
import styles from './TopPanel.module.scss';
import InfoModal from './InfoModal';



export default function TopPanel() {
  const { phase } = useGame();
  const [showInfo, setShowInfo] = useState(false)

  return (
    <div className={styles.panel}>
      <div className={styles.title}>
        {phase === Phase.SelectingQueen && (
          <>Please choose where you want to hide the <br /> <span className={styles.highlight}>Queen of Hearts</span>
          </>)}
        {phase !== Phase.SelectingQueen && (
          <>Race to find the <br /> <span className={styles.highlight}>Queen of Hearts</span>
          </>)}
      </div>

      <button
        className={`${styles.button} ${styles.info}`}
        onClick={() => setShowInfo(true)}
        >
          Info</button>
      <button className={`${styles.button} ${styles.exit}`} 
      onClick={ ()=>location.reload()}
      >Exit</button>
      <InfoModal open={showInfo} onClose={() => setShowInfo(false)} />
    </div>
  );
}
