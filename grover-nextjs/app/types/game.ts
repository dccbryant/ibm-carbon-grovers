export type SweepEntry = {
  r: number
  distribution: Record<number | string, number>
}

export type SweepData = SweepEntry[]


export function getIndexWithHighestProbability(
  distribution: Record<number, number>
): number {
  let maxIndex = -1
  let maxProb = -Infinity
  for (const [indexStr, prob] of Object.entries(distribution)) {
    const index = Number(indexStr)
    if (prob > maxProb) {
      maxProb = prob
      maxIndex = index
    }
  }
  return maxIndex
}

//should be in utils, but too lazy to make new file
export function getClassicalAttempt(turn: number): number {
  // classical turns are 1,3,5,...
  return Math.ceil(turn / 2)
}

export function getQuantumAttempt(turn: number): number {
  // quantum turns are 2,4,6,...
  return Math.floor(turn / 2)
}