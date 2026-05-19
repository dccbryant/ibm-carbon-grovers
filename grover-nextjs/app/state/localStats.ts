const QUANTUM_KEY = 'quantumWins'
const CLASSICAL_KEY = 'classicalWins'

export function getQuantumWins(): number {
  return Number(localStorage.getItem(QUANTUM_KEY) || '0')
}

export function getClassicalWins(): number {
  return Number(localStorage.getItem(CLASSICAL_KEY) || '0')
}

export function incrementQuantumWins() {
  const val = getQuantumWins() + 1
  localStorage.setItem(QUANTUM_KEY, String(val))
  console.log("Incrementing quantum win")
}

export function incrementClassicalWins() {
  const val = getClassicalWins() + 1
  localStorage.setItem(CLASSICAL_KEY, String(val))
  console.log("Incrementing classical win")
}
