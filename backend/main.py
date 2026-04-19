from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pickle
import numpy as np
import ray
from ortools.linear_solver import pywraplp
import os

# Initializing Ray
ray_address = os.getenv("RAY_ADDRESS")

try:
    if ray_address:
        # Connect to existing Ray cluster
        ray.init(address=ray_address, ignore_reinit_error=True)
        print(f"✅ Connected to Ray cluster at {ray_address}")
    else:
        # Start a local Ray instance (Head node)
        ray.init(ignore_reinit_error=True, num_cpus=1, include_dashboard=False)
        print("✅ Started Ray Head node")
except Exception as e:
    print(f"❌ Ray initialization failed: {e}")
    # Fallback to local
    if not ray.is_initialized():
        ray.init(ignore_reinit_error=True, num_cpus=1)

@ray.remote
class OptimizationWorker:
    def __init__(self, worker_id):
        self.worker_id = worker_id

    def solve(self, a, b):
        try:
            solver = pywraplp.Solver.CreateSolver('GLOP')
            if not solver:
                return {"status": "Solver failed", "worker_id": self.worker_id, "x": 0, "y": 0, "z": 0}
            
            x = solver.NumVar(0, solver.infinity(), 'x')
            y = solver.NumVar(0, solver.infinity(), 'y')
            
            # Constraints
            solver.Add(2 * x + y <= 10)
            solver.Add(x + 3 * y <= 12)
            
            # Maximize Z = aX + bY
            objective = solver.Objective()
            objective.SetCoefficient(x, float(a))
            objective.SetCoefficient(y, float(b))
            objective.SetMaximization()
            
            status = solver.Solve()
            
            if status == pywraplp.Solver.OPTIMAL:
                return {
                    "x": float(x.solution_value()),
                    "y": float(y.solution_value()),
                    "z": float(solver.Objective().Value()),
                    "status": "Optimal",
                    "worker_id": self.worker_id
                }
            else:
                return {"status": "Not Optimal", "worker_id": self.worker_id, "x": 0, "y": 0, "z": 0}
        except Exception as e:
            return {"status": f"Error: {str(e)}", "worker_id": self.worker_id, "x": 0, "y": 0, "z": 0}

# Create multiple Ray workers
try:
    workers = [OptimizationWorker.remote(i) for i in range(3)]
except Exception as e:
    print(f"❌ Failed to create Ray workers: {e}")
    workers = []

# Initializing FastAPI 
app = FastAPI()

# Enabling CORS so React can connect 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Defining the exact JSON structures
class PredictionInput(BaseModel):
    hours: float

class OptimizationInput(BaseModel):
    a: float
    b: float

@app.on_event("startup")
async def load_model():
    try:
        model_path = os.path.join(os.path.dirname(__file__), "student_model.pkl")
        if os.path.exists(model_path):
            with open(model_path, "rb") as f:
                app.state.model = pickle.load(f)
            print("✅ GLOBAL MODEL LOADED SUCCESSFULLY")
        else:
            print("⚠️ Model file not found, /predict will fail but /optimize will work.")

    except Exception as e:
        print(f"❌ ERROR LOADING MODEL: {e}")

@app.post("/predict") # Expose REST endpoint 
async def predict(data: PredictionInput):
    try:
        # Check if model exists in app state
        if not hasattr(app.state, "model"):
             raise HTTPException(status_code=500, detail="Model not loaded on server start.")
             
        model = app.state.model
        
        # Format input for scikit-learn
        input_data = np.array([[data.hours]])
        prediction = model.predict(input_data)
        
        # Return JSON result
        return {"success": True, "prediction": float(prediction[0])}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/optimize")
async def optimize(data: OptimizationInput):
    try:
        if not workers:
            raise HTTPException(status_code=500, detail="Ray workers are not initialized.")
            
        # Load balancing across workers using simple logic from PDF
        worker_index = int(data.a + data.b) % len(workers)
        worker = workers[worker_index]
        
        # Remote execution
        result_id = worker.solve.remote(data.a, data.b)
        result = ray.get(result_id)
        
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
