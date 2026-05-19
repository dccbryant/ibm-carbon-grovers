import { createContext, useContext } from 'react'
import { Phase } from './constants'
import { SweepData } from '../types/game'

export type GameContextType = {
  busy: boolean
  setBusy: React.Dispatch<React.SetStateAction<boolean>>
  deck: number[]
  deal: number
  turn: number
  phase: Phase
  classicalGuess: number | null
  queenIndex: number | null
  setQueenIndex: (index: number) => void
  flippedQueen: number | null
  setFlippedQueen: (index: number | null) => void
  sweepData: SweepData | null
  setSweepData?: (data: SweepData) => void,
  classicalAttempts:number,
  quantumAttempts:number
}

export const GameContext = createContext<GameContextType | null>(null)

export const useGame = () => {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside GameProvider')
  return ctx
}
