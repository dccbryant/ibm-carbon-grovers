'use client'

import styles from './page.module.scss';
import TopPanel from './components/TopPanel';
import QuantumSystemPanel from './components/QuantumSystemPanel';
import ClassicalPanel from './components/ClassicalPanel';
import AttemptsPanel from './components/AttemptsPanel';
import StartPanel from './components/StartPanel';
import Stage from './components/Stage';
import { useEffect, useRef, useState } from 'react';
import { MAX_DEAL_TIME_MS } from './components/Card';
import { GameContext } from './state/GameContext';
import { Phase } from './state/constants';
import * as THREE from 'three'
import type { SweepData } from './types/game'
import { getClassicalAttempt, getIndexWithHighestProbability, getQuantumAttempt } from './types/game';
import IntroPanel from './components/IntroPanel';
import { incrementClassicalWins, incrementQuantumWins } from './state/localStats';


//TODO drop this into utils when i make one
export const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms))

function generateShuffledDeck(): number[] {
  return Array.from({ length: 52 }, (_, i) => ({ index: i, val: Math.random() }))
    .sort((a, b) => a.val - b.val)
    .map(obj => obj.index)
}

//helper function, classical goes first
function getTurnOwner(turn: number): 'classical' | 'quantum' {
  return turn % 2 === 1 ? 'classical' : 'quantum'
}



export default function Page() {
  const [phase, setPhase] = useState<Phase>(Phase.Initialized)
  const [busy, setBusy] = useState(false)
  const [turn, setTurn] = useState(0)
  const [sweepData, setSweepData] = useState<any[] | null>(null)
  // const [targetIndex, setTargetIndex] = useState<number | null>(null)
  const [deal, setDeal] = useState(0)
  const [classicalGuessSequence, setClassicalGuessSequence] = useState<number[]>([])
  const [deck, setDeck] = useState(() => generateShuffledDeck())
  const nextEnabled = !busy && phase != Phase.SelectingQueen
  const [queenIndex, setQueenIndex] = useState<number | null>(null)
  // const [targetIndex, setTargetIndex] = useState<number>(11)
  const [flippedQueen, setFlippedQueen] = useState<number | null>(null)
  const [clickPoint, setClickPoint] = useState<THREE.Vector3 | null>(null)
  const [waveTrigger, setWaveTrigger] = useState(0)
  const [winner, setWinner] = useState<"quantum" | "classical" | null>(null)
  const [quantumComplete, setQuantumComplete] = useState(false)
  const [classicalComplete, setClassicalComplete] = useState(false)
  const hasCountedRef = useRef(false)
  const [classicalAttempts, setClassicalAttempts] = useState(0)
  const [quantumAttempts, setQuantumAttempts] = useState(0)
  

  useEffect(() => {
    if (phase !== Phase.Done || hasCountedRef.current) return


    if (classicalAttempts < 6) {
      incrementClassicalWins()
    } else if (classicalAttempts > 6) {
      incrementQuantumWins()
    }
    

    hasCountedRef.current = true
  }, [phase, turn])


  //classical
  const [classicalGuess, setClassicalGuess] = useState<number | null>(null)
  useEffect(() => {
    console.log('PHASE CHANGED TO', phase)
  }, [phase])


  //all purpose function for next step
  const next = () => {
    console.log('page::next::1::PHASE:', phase);
    if (busy) return
    console.log('page::next::2::PHASE:', phase);
    switch (phase) {
      case Phase.Initialized:
        startGame()
        break
      case Phase.Ready:
        startFirstTurn()
        break
      case Phase.Playing:
        advanceTurn();

        break
      case Phase.Dealing:
      case Phase.Done:
        location.reload(); //this never gets called, i think because it might be disabled
        break
    }
  }

  const startGame = async () => {
    if (busy) {
      console.log("busy during phase::", phase, ", returning")
      return
    }

    setBusy(true)

    // Step 1: Prep state before deal starts
    setDeck(generateShuffledDeck())
    setDeal(x => x + 1)

    const startIndex = Math.floor(Math.random() * 52)
    const sequence = Array.from({ length: 52 }, (_, i) => (startIndex + i) % 52)
    setClassicalGuessSequence(sequence)

    // Step 2: Now enter dealing phase
    setPhase(Phase.Dealing)
    console.log('setPhase Dealing triggered')
    // await new Promise(requestAnimationFrame)
    await new Promise(resolve => setTimeout(resolve, MAX_DEAL_TIME_MS))


    setPhase(Phase.SelectingQueen)
  }

  //when the queen index is selected
  useEffect(() => {
    if (phase === Phase.SelectingQueen && queenIndex != null) {
      // 1. Find the index of the Queen of Hearts (index 11 now)
      const queenCardIndex = 11

      // 2. Swap the Queen into the selected spot
      const queenDeckIndex = deck.findIndex(v => v === queenCardIndex)
      const newDeck = [...deck]
        ;[newDeck[queenIndex], newDeck[queenDeckIndex]] = [newDeck[queenDeckIndex], newDeck[queenIndex]]
      setDeck(newDeck)

      // 3. Flip the selected card to show the Queen
      setFlippedQueen(queenIndex)

      //TODO comment this
      //test classical winning by hardcoding its position
      // const startIndex = (queenIndex + 52) % 52
      // const sequence = Array.from({ length: 52 }, (_, i) => (startIndex + i) % 52)
      // setClassicalGuessSequence(sequence)

      // 4. After a short delay, flip it back and advance
      setTimeout(() => {
        setFlippedQueen(null)
        setPhase(Phase.Ready)
      }, 1500)
    }
  }, [queenIndex])

  useEffect(() => {
    if (queenIndex === null) return

    const runSweep = async () => {
      setBusy(true)
      try {
        const [data] = await Promise.all([
          fetchSweep(queenIndex),
          sleep(MAX_DEAL_TIME_MS),    // keep same delay logic
        ])
        setSweepData(data.sweep)
        // setTargetIndex(data.target_index)
        setPhase(Phase.Ready)
      } catch (e) {
        console.error(e)
        setPhase(Phase.Initialized)
      } finally {
        setBusy(false)
      }
    }

    runSweep()
  }, [queenIndex])


  const fetchSweep = async (target_index: number) => {
    const response = await fetch('http://127.0.0.1:8000/grover_sweep', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_index,
        max_cycles: 6,
        shots: 1000,
      }),
    })
    if (!response.ok) throw new Error('Grover sweep failed')
    return await response.json()
  }



  const handleWaveTrigger = (point: THREE.Vector3) => {
    setClickPoint(point)
    setWaveTrigger(t => t + 1)
  }

  const startFirstTurn = () => {
    setTurn(1)
    const firstGuess = classicalGuessSequence[0]
    setClassicalGuess(firstGuess)
    setClassicalAttempts(1);
    setPhase(Phase.Playing)

    if (firstGuess === queenIndex) {
      setWinner('classical')
      setClassicalComplete(true)
      setPhase(Phase.WinnerDeclared)
    }
  }

  const advanceTurn = () => {
    // const nextTurn = turn + 1
    // const owner = getTurnOwner(nextTurn)
    setTurn(prev => {
      let next = prev + 1
      let owner = getTurnOwner(next)

      // Skip the winner’s turn during finishing phase
      if (phase === Phase.FinishingOther && winner) {
        const loser = winner === 'quantum' ? 'classical' : 'quantum'

        // If the next turn would belong to the winner, skip it
        if (owner === winner) {
          next += 1
          owner = getTurnOwner(next)
        }
      }

      const curClassicalAttempt = getClassicalAttempt(next)

      if (owner === 'classical') {
        const curClassicalGuess = classicalGuessSequence[curClassicalAttempt - 1]
        setClassicalGuess(curClassicalGuess)

        if (curClassicalGuess === queenIndex) {
          setWinner('classical')
          setClassicalComplete(true)

          if (phase == Phase.FinishingOther) {
            setPhase(Phase.Done)
          }
          else {
            setPhase(Phase.WinnerDeclared)
          }
          setClassicalComplete(true); //classical is done
        }
        setClassicalAttempts(curClassicalAttempt)
      }

      if (owner === 'quantum') {
        //const quantumTurn = Math.floor((next - 1) / 2)
        const curQuantumAttempt = getQuantumAttempt(next);

        // Skip wave animation during fast-forward
        // if (phase !== Phase.FinishingOther) {
        setClickPoint(new THREE.Vector3(-1000, 250, 0))
        setWaveTrigger(t => t + 1)
        // }

        if (curQuantumAttempt === 6) {
          setBusy(true)

          setTimeout(() => {
            // if (!sweepData ) return;
            const finalDist = sweepData[5].distribution
            const guess = getIndexWithHighestProbability(finalDist)

            if (guess === queenIndex) {
              setWinner('quantum')
              setQuantumComplete(true)
              setQuantumAttempts(curQuantumAttempt)
              if (phase == Phase.FinishingOther) {
                setPhase(Phase.Done)
              }
              else {
                setPhase(Phase.WinnerDeclared)
              }
            }
            setQuantumComplete(true)
            setQuantumAttempts(curQuantumAttempt)

            setBusy(false)
          }, 1000)
        }
      }

      return next
    })

  }

  function handleFinishOther() {
    // Flip Queen back before auto-play resumes
    setFlippedQueen(null)
    
    setTurn(prev => {
      const next = prev + 1
      const winnerIsQuantum = winner === "quantum"
      const nextOwner = getTurnOwner(next)

      // If the next turn would be the winner again, skip it
      if ((winnerIsQuantum && nextOwner === "quantum") ||
        (!winnerIsQuantum && nextOwner === "classical")) {
        return prev + 1
      }

      return prev
    })

    setPhase(Phase.FinishingOther)
  }

  useEffect(() => {
    if (phase !== Phase.FinishingOther || !winner) return

    const otherSystem = winner === "quantum" ? "classical" : "quantum"
    let interval = 700
    let timerId: NodeJS.Timeout | null = null

    const loop = () => {
      const nextTurn = turn + 1
      const owner = getTurnOwner(nextTurn)

      const isQuantumDone = quantumComplete || (nextTurn >= 12) // max 6 quantum iterations (12 turns)
      const isClassicalDone = classicalComplete

      const isOtherDone =
        (otherSystem === "quantum" && isQuantumDone) ||
        (otherSystem === "classical" && isClassicalDone)

      if (isOtherDone) {
        setPhase(Phase.Done)
        return
      }

      if (owner === otherSystem) {
        advanceTurn()
      }

      interval = Math.max(100, interval * 0.9)
      timerId = setTimeout(loop, interval)
    }

    // wait before flipping the first fast-forward card
    timerId = setTimeout(loop, interval)

    return () => {
      if (timerId) clearTimeout(timerId)
    }
  }, [phase, winner])




  console.log("Page deal:", deal)
  return (
    <GameContext.Provider value={{
      sweepData,
      setSweepData,
      deck,
      deal,
      turn,
      phase,
      classicalGuess,
      queenIndex,
      setQueenIndex,
      flippedQueen,
      setFlippedQueen,
      busy,
      setBusy,
      classicalAttempts,
      quantumAttempts
    }}>
      <div className={styles.root}>
        <div className={styles.menu}>
          {phase === Phase.Initialized && <IntroPanel />}
          {phase !== Phase.Initialized && <TopPanel />}
          {phase !== Phase.Initialized && <QuantumSystemPanel />}
          {phase !== Phase.Initialized && <ClassicalPanel />}
          <AttemptsPanel />
          <StartPanel onStart={next} disabled={!nextEnabled} />
        </div>

        <div className={styles.stage}>
          <Stage
            clickPoint={clickPoint}
            waveTrigger={waveTrigger}
            onWaveTrigger={handleWaveTrigger}
          />

          {((phase === Phase.WinnerDeclared) || (phase === Phase.Done)) && winner && (
            <div className={styles.overlay}>
              <div className={styles.overlayContent}>
                <div className={styles.overlayText}>
                  {winner === 'quantum'
                    ? 'The quantum system has found the queen of hearts'
                    : 'The classical system has found the queen of hearts'}
                </div>
                {/* Show button only if the other system still needs to finish */}

                <button
                  className={styles.overlayButton}
                  onClick={
                    phase === Phase.WinnerDeclared
                      ? handleFinishOther
                      : () => window.location.reload()
                  }
                  style={{
                    visibility:
                      phase === Phase.WinnerDeclared || phase === Phase.Done
                        ? 'visible'
                        : 'hidden',
                  }}
                >
                  {phase === Phase.WinnerDeclared ? (
                    winner === 'quantum'
                      ? 'See how long it takes classical'
                      : 'See how long it takes quantum'
                  ) : (
                    'Restart'
                  )}
                  <span className={styles.arrowIcon} />
                </button>

              </div>
            </div>
          )}
        </div>

      </div>
    </GameContext.Provider>
  );
}



