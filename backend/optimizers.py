"""
Optimization algorithms for water network pump speeds
Includes Brute Force and Genetic Algorithm implementations
"""

import numpy as np
import itertools
from typing import Dict, List, Callable, Optional, Tuple
from copy import deepcopy
import time
import math


class BaseOptimizer:
    """Base class for optimization algorithms"""
    
    def __init__(self, network_manager, min_pressure: float = 30.0, energy_cost: float = 0.3):
        self.network_manager = network_manager
        self.min_pressure = min_pressure
        self.energy_cost = energy_cost
        self.wn = network_manager.wn
        self.pumps = self.wn.pump_name_list[:2]  # First two pumps
        self.nodes = [n for n in self.wn.junction_name_list]
        
        # Pump efficiency curves (flow in m3/h, efficiency in %)
        self.eff_curve_map = {
            '26': [(0, 45), (30, 59), (60, 65), (90, 58), (120, 47)],
            '27': [(0, 55), (30, 63), (60, 70), (90, 67), (120, 55)]
        }
    
    def get_efficiency(self, pump_id: str, flow: float) -> float:
        """Get pump efficiency based on flow rate"""
        if pump_id in self.eff_curve_map:
            points = self.eff_curve_map[pump_id]
            x, y = zip(*points)
            return np.interp(flow * 3600, x, y) / 100.0
        return 0.75  # Default efficiency
    
    def evaluate_solution(self, speeds: Tuple[float, float], duration_hours: int = 1) -> Dict:
        """
        Evaluate a pump speed configuration
        Returns cost, pressures, and validity
        """
        s1, s2 = speeds
        
        # Create network copy
        wn = deepcopy(self.wn)
        for pid, s in zip(self.pumps, speeds):
            wn.get_link(pid).base_speed = s
        
        # Configure simulation
        wn.options.time.duration = duration_hours * 3600
        wn.options.time.hydraulic_timestep = 3600
        wn.options.time.report_timestep = 3600
        wn.options.hydraulic.accuracy = 0.001
        wn.options.hydraulic.trials = 100
        wn.options.hydraulic.unbalanced = 'CONTINUE'
        wn.options.hydraulic.unbalanced_value = 10
        
        cost = 0.0
        pressure_data = {n: 0.0 for n in self.nodes}
        valid = False
        
        try:
            import wntr
            sim = wntr.sim.EpanetSimulator(wn)
            results = sim.run_sim(convergence_error=False)
            
            if results.node['pressure'].empty:
                raise ValueError("Empty pressure results")
            
            # Calculate cost for each timestep
            for t in results.node['pressure'].index:
                pressures = results.node['pressure'].loc[t]
                
                for pid in self.pumps:
                    flow = results.link['flowrate'].loc[t, pid]
                    start_node = wn.get_link(pid).start_node_name
                    end_node = wn.get_link(pid).end_node_name
                    head_gain = results.node['head'].loc[t, end_node] - \
                               results.node['head'].loc[t, start_node]
                    
                    eff = self.get_efficiency(pid, flow)
                    
                    if flow > 0 and eff > 0 and not math.isnan(flow) and not math.isnan(head_gain):
                        power_kw = (1000 * 9.81 * flow * head_gain) / (eff * 1000)
                        cost += power_kw * self.energy_cost
            
            # Get final pressures
            t_final = results.node['pressure'].index[-1]
            pressures = results.node['pressure'].loc[t_final]
            valid = all(pressures.get(n, 0) > self.min_pressure for n in self.nodes)
            pressure_data = {n: round(pressures.get(n, 0), 2) for n in self.nodes}
            
        except Exception as e:
            print(f"Simulation failed for speeds {s1:.2f}, {s2:.2f}: {str(e)}")
            return None
        
        return {
            "speeds": speeds,
            "cost": cost,
            "pressures": pressure_data,
            "valid": valid
        }


class BruteForceOptimizer(BaseOptimizer):
    """Brute Force optimization algorithm"""
    
    def __init__(self, network_manager, step_size: float = 0.01, **kwargs):
        super().__init__(network_manager, **kwargs)
        self.step_size = step_size
    
    def optimize(self, progress_callback: Optional[Callable] = None) -> Dict:
        """
        Run brute force optimization
        Tests all combinations of pump speeds
        """
        start_time = time.time()
        
        # Generate speed range
        speed_range = np.round(np.arange(0.0, 1.01, self.step_size), 2)
        total_combinations = len(speed_range) ** 2
        
        results = []
        processed = 0
        
        for s1, s2 in itertools.product(speed_range, repeat=2):
            if s1 == 0 and s2 == 0:
                continue
            
            result = self.evaluate_solution((s1, s2))
            
            if result and result["valid"]:
                results.append({
                    "pump_speeds": f"{s1:.2f}, {s2:.2f}",
                    "cost": round(result["cost"], 2),
                    "pressures": result["pressures"],
                    "valid": True
                })
            
            processed += 1
            
            if progress_callback and processed % 100 == 0:
                progress = (processed / total_combinations) * 100
                progress_callback(progress, f"Processed {processed}/{total_combinations}")
        
        # Sort by cost
        results.sort(key=lambda x: x["cost"])
        
        computation_time = time.time() - start_time
        
        return {
            "algorithm": "brute_force",
            "total_evaluated": total_combinations,
            "valid_solutions_count": len(results),
            "best_solution": results[0] if results else None,
            "valid_solutions": results[:100],  # Return top 100
            "computation_time_seconds": round(computation_time, 2),
            "parameters": {
                "step_size": self.step_size,
                "min_pressure": self.min_pressure,
                "energy_cost": self.energy_cost
            }
        }


class GeneticAlgorithmOptimizer(BaseOptimizer):
    """Genetic Algorithm optimization"""
    
    def __init__(
        self,
        network_manager,
        population_size: int = 50,
        num_generations: int = 100,
        mutation_rate: float = 0.1,
        crossover_rate: float = 0.8,
        tournament_size: int = 5,
        **kwargs
    ):
        super().__init__(network_manager, **kwargs)
        self.population_size = population_size
        self.num_generations = num_generations
        self.mutation_rate = mutation_rate
        self.crossover_rate = crossover_rate
        self.tournament_size = tournament_size
    
    def initialize_population(self) -> List[Tuple[float, float]]:
        """Create random initial population"""
        return [
            (round(np.random.random(), 2), round(np.random.random(), 2))
            for _ in range(self.population_size)
        ]
    
    def tournament_selection(self, population: List, fitnesses: List[float]) -> Tuple:
        """Select parent using tournament selection"""
        tournament_indices = np.random.choice(
            len(population),
            size=self.tournament_size,
            replace=False
        )
        tournament_fitnesses = [fitnesses[i] for i in tournament_indices]
        winner_idx = tournament_indices[np.argmin(tournament_fitnesses)]
        return population[winner_idx]
    
    def crossover(self, parent1: Tuple, parent2: Tuple) -> Tuple[Tuple, Tuple]:
        """Arithmetic crossover"""
        if np.random.random() < self.crossover_rate:
            alpha = np.random.random()
            child1 = (
                round(alpha * parent1[0] + (1 - alpha) * parent2[0], 2),
                round(alpha * parent1[1] + (1 - alpha) * parent2[1], 2)
            )
            child2 = (
                round(alpha * parent2[0] + (1 - alpha) * parent1[0], 2),
                round(alpha * parent2[1] + (1 - alpha) * parent1[1], 2)
            )
            return child1, child2
        return parent1, parent2
    
    def mutate(self, individual: Tuple) -> Tuple:
        """Gaussian mutation"""
        if np.random.random() < self.mutation_rate:
            noise = np.random.normal(0, 0.1, 2)
            mutated = (
                np.clip(individual[0] + noise[0], 0, 1),
                np.clip(individual[1] + noise[1], 0, 1)
            )
            return (round(mutated[0], 2), round(mutated[1], 2))
        return individual
    
    def optimize(self, progress_callback: Optional[Callable] = None) -> Dict:
        """Run genetic algorithm optimization"""
        start_time = time.time()
        
        # Initialize population
        population = self.initialize_population()
        
        all_valid_results = []
        best_fitness = float('inf')
        best_solution = None
        
        for generation in range(self.num_generations):
            # Evaluate fitness
            fitnesses = []
            evaluated_results = []
            
            for individual in population:
                result = self.evaluate_solution(individual, duration_hours=24)
                
                if result:
                    if result["valid"]:
                        fitness = result["cost"]
                        evaluated_results.append({
                            "pump_speeds": f"{individual[0]:.2f}, {individual[1]:.2f}",
                            "cost": round(result["cost"], 2),
                            "daily_cost": round(result["cost"], 2),
                            "pressures": result["pressures"],
                            "valid": True
                        })
                    else:
                        fitness = result["cost"] + 1000  # Penalty
                else:
                    fitness = float('inf')
                
                fitnesses.append(fitness)
            
            # Track best solution
            min_fitness_idx = np.argmin(fitnesses)
            if fitnesses[min_fitness_idx] < best_fitness:
                best_fitness = fitnesses[min_fitness_idx]
                best_solution = evaluated_results[min_fitness_idx] if evaluated_results else None
            
            # Add valid results
            all_valid_results.extend(evaluated_results)
            
            # Selection and reproduction
            new_population = []
            
            # Elitism - keep best 2
            sorted_indices = np.argsort(fitnesses)
            new_population.extend([population[i] for i in sorted_indices[:2]])
            
            # Generate offspring
            while len(new_population) < self.population_size:
                parent1 = self.tournament_selection(population, fitnesses)
                parent2 = self.tournament_selection(population, fitnesses)
                
                child1, child2 = self.crossover(parent1, parent2)
                child1 = self.mutate(child1)
                child2 = self.mutate(child2)
                
                new_population.extend([child1, child2])
            
            population = new_population[:self.population_size]
            
            # Progress callback
            if progress_callback:
                progress = ((generation + 1) / self.num_generations) * 100
                progress_callback(
                    progress,
                    f"Generation {generation + 1}/{self.num_generations}"
                )
        
        # Remove duplicates and sort
        unique_results = {r["pump_speeds"]: r for r in all_valid_results}
        sorted_results = sorted(unique_results.values(), key=lambda x: x["cost"])
        
        computation_time = time.time() - start_time
        
        return {
            "algorithm": "genetic_algorithm",
            "total_evaluated": self.population_size * self.num_generations,
            "valid_solutions_count": len(sorted_results),
            "best_solution": best_solution,
            "valid_solutions": sorted_results[:100],  # Top 100
            "computation_time_seconds": round(computation_time, 2),
            "parameters": {
                "population_size": self.population_size,
                "num_generations": self.num_generations,
                "mutation_rate": self.mutation_rate,
                "crossover_rate": self.crossover_rate,
                "min_pressure": self.min_pressure,
                "energy_cost": self.energy_cost
            }
        }
