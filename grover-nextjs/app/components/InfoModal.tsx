import { createPortal } from 'react-dom'
import styles from './InfoModal.module.scss'

type InfoModalProps = {
  open: boolean
  onClose: () => void
}

export default function InfoModal({ open, onClose }: InfoModalProps) {
  if (!open) return null

  return createPortal(
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.title}>Experiment Overview</div>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        {/* Two-column content */}
        <div className={styles.content}>
          <div className={styles.left}>
            <div className={styles.section}>
              <h3>The problem:</h3>
              <p>
                You have a deck of 52 cards, and you want to find the Queen of Hearts.
              </p>
            </div>

            <div className={styles.section}>
              <h3>Classical Linear Search:</h3>
              <p>
                Method: Turn cards over one at a time until you find the Queen.
                Cost: On average, you must check about half the deck. That’s around 26 guesses.
                Complexity: O(N) — effort grows directly with the size of the deck.
              </p>
            </div>

            <div className={styles.section}>
              <h3>Grover’s Quantum Search:</h3>
              <p>
                Instead of checking one card at a time, you create a quantum superposition of all 52 cards at once.
                <br />
                <strong>Oracle:</strong> A quantum operation flips the “phase” of the Queen’s state (like tagging it).
                <br />
                <strong>Diffuser:</strong> Another operation spreads out the probability so the Queen’s chance of being picked rises each time.
                <br />
                <strong>Iterations:</strong> After about 6 rounds (because π/4×√52 ≈ 6), the Queen has the highest probability of appearing when measured.
                <br />
                <strong>Complexity:</strong> O(√N) — far fewer steps than classical.
              </p>
            </div>
          </div>

          <div className={styles.right}>
            <div className={styles.section}>
              <h3>Comparison:</h3>
              <p>
                Classical: ~26 tries.
                <br />
                Grover: ~6 iterations.
                <br />
                Result: Quantum is faster, though not instant — it reduces the number of steps dramatically.
              </p>
            </div>

            <div className={styles.section}>
              <h3>Why it matters:</h3>
              <p>
                Grover’s search shows how quantum algorithms don’t always do “everything at once,”
                but they amplify the right answer so it becomes much easier to spot.
                Against a classical algorithm, the difference is striking even in this simple card game.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
