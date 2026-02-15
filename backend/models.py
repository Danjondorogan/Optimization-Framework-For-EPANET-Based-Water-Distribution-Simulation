"""
Pydantic models for API validation
"""

from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Literal
from datetime import datetime


class OptimizationRequest(BaseModel):
    """Request model for optimization"""
    network_id: str
    algorithm: Literal["brute_force", "genetic_algorithm"]
    parameters: Dict = Field(default_factory=dict)
    
    class Config:
        json_schema_extra = {
            "example": {
                "network_id": "123e4567-e89b-12d3-a456-426614174000",
                "algorithm": "genetic_algorithm",
                "parameters": {
                    "population_size": 50,
                    "num_generations": 100,
                    "mutation_rate": 0.1,
                    "min_pressure": 30.0,
                    "energy_cost": 0.3
                }
            }
        }


class SimulationRequest(BaseModel):
    """Request model for simulation"""
    network_id: str
    duration_hours: int = Field(default=1, ge=1, le=168)  # 1 hour to 1 week
    pump_speeds: Optional[Dict[str, float]] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "network_id": "123e4567-e89b-12d3-a456-426614174000",
                "duration_hours": 24,
                "pump_speeds": {
                    "pump_1": 0.75,
                    "pump_2": 0.85
                }
            }
        }


class NetworkInfo(BaseModel):
    """Network information model"""
    num_junctions: int
    num_tanks: int
    num_reservoirs: int
    num_pipes: int
    num_pumps: int
    num_valves: int
    pumps: List[str]
    reservoirs: List[str]


class NodePressure(BaseModel):
    """Node pressure data"""
    node_id: str
    pressure: float
    elevation: float
    demand: float


class LinkFlow(BaseModel):
    """Link flow data"""
    link_id: str
    flow: float
    velocity: float
    headloss: float


class SimulationResult(BaseModel):
    """Simulation result model"""
    network_id: str
    duration_hours: int
    timestamp: str
    node_pressures: List[NodePressure]
    link_flows: List[LinkFlow]
    valid: bool
    min_pressure: float
    max_pressure: float
    total_flow: float


class Solution(BaseModel):
    """Individual optimization solution"""
    pump_speeds: str
    cost: float
    daily_cost: Optional[float] = None
    pressures: Dict[str, float]
    valid: bool


class OptimizationResult(BaseModel):
    """Optimization result model"""
    algorithm: str
    total_evaluated: int
    valid_solutions_count: int
    best_solution: Optional[Solution]
    valid_solutions: List[Solution]
    computation_time_seconds: float
    parameters: Dict


class TaskStatus(BaseModel):
    """Task status model"""
    id: str
    status: Literal["pending", "running", "completed", "failed"]
    progress: float = Field(ge=0, le=100)
    message: Optional[str] = None
    result: Optional[OptimizationResult] = None
    error: Optional[str] = None
    created_at: str
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    failed_at: Optional[str] = None
    algorithm: str


class NetworkModification(BaseModel):
    """Network modification request"""
    pipes: Optional[Dict[str, Dict[str, float]]] = None
    pumps: Optional[Dict[str, Dict[str, float]]] = None
    nodes: Optional[Dict[str, Dict[str, float]]] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "pipes": {
                    "pipe_1": {"diameter": 0.3, "length": 1000}
                },
                "pumps": {
                    "pump_1": {"speed": 0.85}
                }
            }
        }
