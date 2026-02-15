"""
Water Network Optimizer - Main FastAPI Backend
Integrates Brute Force, Genetic Algorithm, and Network Editing
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Literal
import wntr
import numpy as np
import uuid
import os
import asyncio
from datetime import datetime
import json

from optimizers import BruteForceOptimizer, GeneticAlgorithmOptimizer
from network_manager import NetworkManager
from models import (
    OptimizationRequest,
    OptimizationResult,
    NetworkInfo,
    SimulationRequest,
    SimulationResult,
    TaskStatus
)

app = FastAPI(
    title="Water Network Optimizer API",
    description="Optimize water distribution networks using multiple algorithms",
    version="1.0.0"
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React/Vite dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for tasks and networks (use Redis/DB in production)
tasks = {}
networks = {}
UPLOAD_DIR = "/tmp/water_networks"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.get("/")
async def root():
    """API health check"""
    return {
        "status": "online",
        "message": "Water Network Optimizer API",
        "version": "1.0.0",
        "endpoints": {
            "networks": "/networks",
            "optimize": "/optimize",
            "simulate": "/simulate",
            "docs": "/docs"
        }
    }


@app.post("/networks/upload")
async def upload_network(file: UploadFile = File(...)):
    """
    Upload an EPANET .inp file
    Returns network ID and basic information
    """
    if not file.filename.endswith('.inp'):
        raise HTTPException(status_code=400, detail="Only .inp files are supported")
    
    # Generate unique network ID
    network_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{network_id}.inp")
    
    # Save uploaded file
    try:
        contents = await file.read()
        with open(file_path, 'wb') as f:
            f.write(contents)
        
        # Load network and extract information
        wn = wntr.network.WaterNetworkModel(file_path)
        network_manager = NetworkManager(wn, file_path)
        
        # Store network
        networks[network_id] = network_manager
        
        # Get network info
        info = network_manager.get_network_info()
        
        return {
            "network_id": network_id,
            "filename": file.filename,
            "uploaded_at": datetime.now().isoformat(),
            "info": info
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process network: {str(e)}")


@app.get("/networks/{network_id}")
async def get_network_info(network_id: str):
    """Get detailed information about a network"""
    if network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    network_manager = networks[network_id]
    return network_manager.get_detailed_info()


@app.get("/networks/{network_id}/download")
async def download_network(network_id: str):
    """Download the network .inp file"""
    if network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    network_manager = networks[network_id]
    file_path = network_manager.file_path
    
    return FileResponse(
        file_path,
        media_type="application/octet-stream",
        filename=f"network_{network_id}.inp"
    )


@app.post("/networks/{network_id}/edit")
async def edit_network(network_id: str, modifications: Dict):
    """
    Edit network parameters (pipes, pumps, nodes)
    Returns updated network information
    """
    if network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    network_manager = networks[network_id]
    
    try:
        result = network_manager.apply_modifications(modifications)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to apply modifications: {str(e)}")


@app.post("/simulate")
async def simulate_network(request: SimulationRequest):
    """
    Run a hydraulic simulation on the network
    Supports instant (1-hour) or 24-hour simulation
    """
    if request.network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    network_manager = networks[request.network_id]
    
    try:
        result = network_manager.simulate(
            duration_hours=request.duration_hours,
            pump_speeds=request.pump_speeds
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@app.post("/optimize")
async def optimize_network(
    request: OptimizationRequest,
    background_tasks: BackgroundTasks
):
    """
    Start optimization task (Brute Force or Genetic Algorithm)
    Returns task ID for status tracking
    """
    if request.network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    # Create task
    task_id = str(uuid.uuid4())
    tasks[task_id] = {
        "id": task_id,
        "status": "pending",
        "progress": 0,
        "result": None,
        "error": None,
        "created_at": datetime.now().isoformat(),
        "algorithm": request.algorithm
    }
    
    # Run optimization in background
    background_tasks.add_task(
        run_optimization,
        task_id,
        request
    )
    
    return {
        "task_id": task_id,
        "status": "started",
        "message": f"Optimization using {request.algorithm} started"
    }


@app.get("/optimize/{task_id}/status")
async def get_optimization_status(task_id: str):
    """Get the status of an optimization task"""
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return tasks[task_id]


@app.get("/optimize/{task_id}/results")
async def get_optimization_results(task_id: str):
    """Get the results of a completed optimization task"""
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task = tasks[task_id]
    
    if task["status"] != "completed":
        raise HTTPException(
            status_code=400,
            detail=f"Task is not completed. Current status: {task['status']}"
        )
    
    return task["result"]


@app.post("/optimize/{task_id}/export")
async def export_optimization_results(task_id: str, format: str = "csv"):
    """Export optimization results to CSV or JSON"""
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task = tasks[task_id]
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Task not completed")
    
    result = task["result"]
    
    if format == "csv":
        # Generate CSV file
        csv_path = f"/tmp/results_{task_id}.csv"
        export_to_csv(result, csv_path)
        return FileResponse(
            csv_path,
            media_type="text/csv",
            filename=f"optimization_results_{task_id}.csv"
        )
    else:
        # Return JSON
        return result


async def run_optimization(task_id: str, request: OptimizationRequest):
    """Background task to run optimization"""
    try:
        network_manager = networks[request.network_id]
        
        # Update task status
        tasks[task_id]["status"] = "running"
        tasks[task_id]["started_at"] = datetime.now().isoformat()
        
        # Select optimizer
        if request.algorithm == "brute_force":
            optimizer = BruteForceOptimizer(
                network_manager,
                step_size=request.parameters.get("step_size", 0.01),
                min_pressure=request.parameters.get("min_pressure", 30.0),
                energy_cost=request.parameters.get("energy_cost", 0.3)
            )
        else:  # genetic_algorithm
            optimizer = GeneticAlgorithmOptimizer(
                network_manager,
                population_size=request.parameters.get("population_size", 50),
                num_generations=request.parameters.get("num_generations", 100),
                mutation_rate=request.parameters.get("mutation_rate", 0.1),
                min_pressure=request.parameters.get("min_pressure", 30.0),
                energy_cost=request.parameters.get("energy_cost", 0.3)
            )
        
        # Run optimization with progress callback
        def progress_callback(progress: float, message: str = ""):
            tasks[task_id]["progress"] = progress
            tasks[task_id]["message"] = message
        
        result = optimizer.optimize(progress_callback=progress_callback)
        
        # Update task with results
        tasks[task_id]["status"] = "completed"
        tasks[task_id]["progress"] = 100
        tasks[task_id]["result"] = result
        tasks[task_id]["completed_at"] = datetime.now().isoformat()
        
    except Exception as e:
        tasks[task_id]["status"] = "failed"
        tasks[task_id]["error"] = str(e)
        tasks[task_id]["failed_at"] = datetime.now().isoformat()


def export_to_csv(result: Dict, filepath: str):
    """Export optimization results to CSV format"""
    import csv
    
    valid_solutions = result.get("valid_solutions", [])
    
    if not valid_solutions:
        raise ValueError("No valid solutions to export")
    
    # Get all node names
    nodes = list(valid_solutions[0]["pressures"].keys())
    
    with open(filepath, 'w', newline='') as csvfile:
        fieldnames = ["pump_speeds", "hourly_cost", "daily_cost"] + nodes
        writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
        
        writer.writeheader()
        for solution in valid_solutions:
            row = {
                "pump_speeds": solution["pump_speeds"],
                "hourly_cost": solution["cost"],
                "daily_cost": solution.get("daily_cost", "N/A")
            }
            row.update(solution["pressures"])
            writer.writerow(row)


@app.delete("/networks/{network_id}")
async def delete_network(network_id: str):
    """Delete a network and its associated files"""
    if network_id not in networks:
        raise HTTPException(status_code=404, detail="Network not found")
    
    # Remove network file
    file_path = networks[network_id].file_path
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Remove from memory
    del networks[network_id]
    
    return {"message": "Network deleted successfully"}


@app.get("/tasks")
async def list_tasks():
    """List all optimization tasks"""
    return {
        "tasks": list(tasks.values()),
        "total": len(tasks)
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
