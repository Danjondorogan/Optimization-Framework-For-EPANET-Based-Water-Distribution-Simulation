import React, { useState } from 'react';
import { Play, Droplet, Activity } from 'lucide-react';
import { API_BASE_URL } from '../config';

interface SimulationViewProps {
  networkId: string;
}

export default function SimulationView({ networkId }: SimulationViewProps) {
  const [durationHours, setDurationHours] = useState(1);
  const [pumpSpeeds, setPumpSpeeds] = useState({ pump_1: 0.75, pump_2: 0.75 });
  const [simulating, setSimulating] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleSimulate = async () => {
    setSimulating(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          network_id: networkId,
          duration_hours: durationHours,
          pump_speeds: pumpSpeeds,
        }),
      });

      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Simulation failed:', error);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Simulation Configuration */}
      <div className="p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Simulation Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Duration (hours)
            </label>
            <input
              type="number"
              min="1"
              max="168"
              value={durationHours}
              onChange={(e) => setDurationHours(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Pump 1 Speed (0-1)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={pumpSpeeds.pump_1}
              onChange={(e) =>
                setPumpSpeeds({ ...pumpSpeeds, pump_1: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Pump 2 Speed (0-1)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={pumpSpeeds.pump_2}
              onChange={(e) =>
                setPumpSpeeds({ ...pumpSpeeds, pump_2: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <button
          onClick={handleSimulate}
          disabled={simulating}
          className={`
            flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition-colors
            ${simulating
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
            }
          `}
        >
          <Play className="w-5 h-5" />
          <span>{simulating ? 'Simulating...' : 'Run Simulation'}</span>
        </button>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <Activity className="w-6 h-6 text-blue-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">
                    {results.min_pressure.toFixed(2)}m
                  </div>
                  <div className="text-sm text-gray-600">Min Pressure</div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center justify-between">
                <Activity className="w-6 h-6 text-green-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">
                    {results.max_pressure.toFixed(2)}m
                  </div>
                  <div className="text-sm text-gray-600">Max Pressure</div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-center justify-between">
                <Droplet className="w-6 h-6 text-purple-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">
                    {results.total_flow.toFixed(4)}m³/s
                  </div>
                  <div className="text-sm text-gray-600">Total Flow</div>
                </div>
              </div>
            </div>
          </div>

          {/* Validity Check */}
          <div
            className={`
              p-4 rounded-lg border-2
              ${results.valid
                ? 'bg-green-50 border-green-300'
                : 'bg-red-50 border-red-300'
              }
            `}
          >
            <div className="flex items-center space-x-2">
              <Activity
                className={`w-5 h-5 ${results.valid ? 'text-green-600' : 'text-red-600'}`}
              />
              <span className={`font-semibold ${results.valid ? 'text-green-800' : 'text-red-800'}`}>
                {results.valid
                  ? 'All pressures meet requirements (≥30m)'
                  : 'Some pressures below minimum requirement'}
              </span>
            </div>
          </div>

          {/* Node Pressures */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-800">Node Pressures</h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Node ID
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Pressure (m)
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Elevation (m)
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Demand (m³/s)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.node_pressures.map((node: any, index: number) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-sm text-gray-900">{node.node_id}</td>
                      <td
                        className={`px-4 py-2 text-sm font-semibold ${
                          node.pressure >= 30 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {node.pressure.toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {node.elevation.toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {node.demand.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Link Flows */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-800">Link Flows</h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Link ID
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Flow (m³/s)
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Velocity (m/s)
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Headloss (m)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.link_flows.map((link: any, index: number) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-sm text-gray-900">{link.link_id}</td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {link.flow.toFixed(4)}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {link.velocity.toFixed(4)}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {link.headloss.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
