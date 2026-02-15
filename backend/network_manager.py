"""
Network Manager for EPANET water distribution networks
Handles network loading, editing, and simulation
"""

import wntr
from typing import Dict, List, Optional
from copy import deepcopy


class NetworkManager:
    """Manages EPANET water network operations"""
    
    def __init__(self, wn: wntr.network.WaterNetworkModel, file_path: str):
        self.wn = wn
        self.file_path = file_path
        self.original_wn = deepcopy(wn)
    
    def get_network_info(self) -> Dict:
        """Get basic network information"""
        pumps = self.wn.pump_name_list
        reservoirs = [n for n in self.wn.node_name_list 
                     if isinstance(self.wn.get_node(n), wntr.network.model.Reservoir)]
        
        return {
            "num_junctions": len(self.wn.junction_name_list),
            "num_tanks": len(self.wn.tank_name_list),
            "num_reservoirs": len(reservoirs),
            "num_pipes": len(self.wn.pipe_name_list),
            "num_pumps": len(pumps),
            "num_valves": len(self.wn.valve_name_list),
            "pumps": pumps[:2] if len(pumps) >= 2 else pumps,
            "reservoirs": reservoirs
        }
    
    def get_detailed_info(self) -> Dict:
        """Get detailed network information including all components"""
        # Nodes
        nodes = []
        for node_name in self.wn.junction_name_list:
            node = self.wn.get_node(node_name)
            nodes.append({
                "id": node_name,
                "type": "Junction",
                "elevation": getattr(node, 'elevation', 0),
                "base_demand": getattr(node, 'base_demand', 0),
                "coordinates": getattr(node, 'coordinates', None)
            })
        
        # Pipes
        pipes = []
        for pipe_name in self.wn.pipe_name_list:
            pipe = self.wn.get_link(pipe_name)
            pipes.append({
                "id": pipe_name,
                "start_node": pipe.start_node_name,
                "end_node": pipe.end_node_name,
                "length": pipe.length,
                "diameter": pipe.diameter,
                "roughness": pipe.roughness
            })
        
        # Pumps
        pumps = []
        for pump_name in self.wn.pump_name_list:
            pump = self.wn.get_link(pump_name)
            pumps.append({
                "id": pump_name,
                "start_node": pump.start_node_name,
                "end_node": pump.end_node_name,
                "speed": getattr(pump, 'base_speed', 1.0),
                "power": getattr(pump, 'power', None)
            })
        
        # Reservoirs
        reservoirs = []
        for node_name in self.wn.node_name_list:
            node = self.wn.get_node(node_name)
            if isinstance(node, wntr.network.model.Reservoir):
                reservoirs.append({
                    "id": node_name,
                    "head": getattr(node, 'base_head', 0),
                    "coordinates": getattr(node, 'coordinates', None)
                })
        
        return {
            "info": self.get_network_info(),
            "nodes": nodes,
            "pipes": pipes,
            "pumps": pumps,
            "reservoirs": reservoirs
        }
    
    def apply_modifications(self, modifications: Dict) -> Dict:
        """
        Apply modifications to the network
        modifications = {
            "pipes": {"pipe_id": {"diameter": 0.3, "length": 1000}},
            "pumps": {"pump_id": {"speed": 0.85}},
            "nodes": {"node_id": {"elevation": 50}}
        }
        """
        applied = {"pipes": [], "pumps": [], "nodes": []}
        errors = []
        
        # Modify pipes
        if "pipes" in modifications:
            for pipe_id, params in modifications["pipes"].items():
                try:
                    pipe = self.wn.get_link(pipe_id)
                    for param, value in params.items():
                        if param == "diameter":
                            pipe.diameter = value
                        elif param == "length":
                            pipe.length = value
                        elif param == "roughness":
                            pipe.roughness = value
                    applied["pipes"].append(pipe_id)
                except Exception as e:
                    errors.append(f"Pipe {pipe_id}: {str(e)}")
        
        # Modify pumps
        if "pumps" in modifications:
            for pump_id, params in modifications["pumps"].items():
                try:
                    pump = self.wn.get_link(pump_id)
                    for param, value in params.items():
                        if param == "speed":
                            pump.base_speed = value
                        elif param == "power":
                            pump.power = value
                    applied["pumps"].append(pump_id)
                except Exception as e:
                    errors.append(f"Pump {pump_id}: {str(e)}")
        
        # Modify nodes
        if "nodes" in modifications:
            for node_id, params in modifications["nodes"].items():
                try:
                    node = self.wn.get_node(node_id)
                    for param, value in params.items():
                        if param == "elevation":
                            node.elevation = value
                        elif param == "base_demand":
                            node.base_demand = value
                    applied["nodes"].append(node_id)
                except Exception as e:
                    errors.append(f"Node {node_id}: {str(e)}")
        
        return {
            "applied": applied,
            "errors": errors if errors else None
        }
    
    def simulate(
        self,
        duration_hours: int = 1,
        pump_speeds: Optional[Dict[str, float]] = None
    ) -> Dict:
        """
        Run hydraulic simulation
        Returns pressures and flows
        """
        # Create a copy for simulation
        wn = deepcopy(self.wn)
        
        # Apply pump speeds if provided
        if pump_speeds:
            for pump_id, speed in pump_speeds.items():
                try:
                    pump = wn.get_link(pump_id)
                    pump.base_speed = speed
                except:
                    pass
        
        # Configure simulation
        wn.options.time.duration = duration_hours * 3600
        wn.options.time.hydraulic_timestep = 3600
        wn.options.time.report_timestep = 3600
        
        # Run simulation
        sim = wntr.sim.EpanetSimulator(wn)
        results = sim.run_sim(convergence_error=False)
        
        # Extract results for final timestep
        t = results.node['pressure'].index[-1]
        
        # Node pressures
        node_pressures = []
        for node_name in wn.junction_name_list:
            node = wn.get_node(node_name)
            pressure = results.node['pressure'].loc[t, node_name]
            node_pressures.append({
                "node_id": node_name,
                "pressure": round(pressure, 2),
                "elevation": getattr(node, 'elevation', 0),
                "demand": results.node['demand'].loc[t, node_name]
            })
        
        # Link flows
        link_flows = []
        for link_name in wn.link_name_list:
            flow = results.link['flowrate'].loc[t, link_name]
            velocity = results.link['velocity'].loc[t, link_name]
            link_flows.append({
                "link_id": link_name,
                "flow": round(flow, 4),
                "velocity": round(velocity, 4),
                "headloss": round(results.link['headloss'].loc[t, link_name], 4)
            })
        
        # Check validity (min pressure requirement)
        pressures = results.node['pressure'].loc[t]
        min_pressure = 30.0
        valid = all(pressures.get(n, 0) > min_pressure for n in wn.junction_name_list)
        
        return {
            "duration_hours": duration_hours,
            "timestamp": str(t),
            "node_pressures": node_pressures,
            "link_flows": link_flows,
            "valid": valid,
            "min_pressure": round(pressures.min(), 2),
            "max_pressure": round(pressures.max(), 2),
            "total_flow": round(results.link['flowrate'].loc[t].sum(), 4)
        }
    
    def reset_network(self):
        """Reset network to original state"""
        self.wn = deepcopy(self.original_wn)
    
    def save_network(self, output_path: str):
        """Save network to .inp file"""
        wntr.network.write_inpfile(self.wn, output_path)
