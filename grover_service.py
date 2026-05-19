from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict
from qiskit import QuantumCircuit
from qiskit_aer.primitives import Sampler
import numpy as np

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# ✅ allow frontend on port 3000 to call backend on port 8000
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # or ["*"] while developing
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sampler = Sampler()


NUM_QUBITS = 6
VALID_CARD_INDICES = set(range(52))

def custom_oracle(n: int, target_bin: str) -> QuantumCircuit:
    qc = QuantumCircuit(n)
    for i, bit in enumerate(reversed(target_bin)):
        if bit == '0':
            qc.x(i)
    qc.h(n - 1)
    qc.mcx(list(range(n - 1)), n - 1)
    qc.h(n - 1)
    for i, bit in enumerate(reversed(target_bin)):
        if bit == '0':
            qc.x(i)
    return qc

def diffuser(n: int) -> QuantumCircuit:
    qc = QuantumCircuit(n)
    qc.h(range(n))
    qc.x(range(n))
    qc.h(n - 1)
    qc.mcx(list(range(n - 1)), n - 1)
    qc.h(n - 1)
    qc.x(range(n))
    qc.h(range(n))
    return qc

class SweepRequest(BaseModel):
    target_index: int  # 0-51
    max_cycles: int    # e.g. 6
    shots: int         # e.g. 1000

class SweepResult(BaseModel):
    r: int
    distribution: Dict[str, float]  # key = index as str, value = probability

class SweepResponse(BaseModel):
    target_index: int
    sweep: List[SweepResult]

@app.post("/grover_sweep", response_model=SweepResponse)
def grover_sweep(req: SweepRequest):
    if req.target_index < 0 or req.target_index >= 52:
        raise HTTPException(status_code=400, detail="target_index must be in range 0-51")
    if req.max_cycles < 0 or req.max_cycles > 20:
        raise HTTPException(status_code=400, detail="max_cycles is too large")
    if req.shots < 1 or req.shots > 10000:
        raise HTTPException(status_code=400, detail="shots must be between 1 and 10000")

    target_bin = format(req.target_index, f"0{NUM_QUBITS}b")
    oracle = custom_oracle(NUM_QUBITS, target_bin)
    diff = diffuser(NUM_QUBITS)

    sweep_results = []

    for r in range(req.max_cycles + 1):
        qc = QuantumCircuit(NUM_QUBITS)
        qc.h(range(NUM_QUBITS))
        for _ in range(r):
            qc.compose(oracle, inplace=True)
            qc.compose(diff, inplace=True)
        qc.measure_all()

        result = sampler.run([qc], shots=req.shots).result()
        counts = result.quasi_dists[0]

        # Normalize
        total = sum(counts.values())
        distribution = {str(k): v / total for k, v in counts.items() if v > 0.0}

        sweep_results.append(SweepResult(r=r, distribution=distribution))

    return SweepResponse(target_index=req.target_index, sweep=sweep_results)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("grover_service:app", host="127.0.0.1", port=8000, reload=True)
