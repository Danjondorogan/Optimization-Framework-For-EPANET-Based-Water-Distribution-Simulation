import React, { useState } from 'react';
import { Play, Settings, Zap, Target } from 'lucide-react';
import { API_BASE_URL } from './config';

interface OptimizationConfigProps {
  networkId: string;
  onOptimizationStart: (task: any) => void;
}

export default function OptimizationConfig({
  networkId,
  onOptimizationStart,
}: OptimizationConfigProps) {
  const [algorithm, setAlgorithm] = useState<'brute_force' | 'genetic_algorithm'>(
    'genetic_algorithm'
  );

  const [parameters, setParameters] = useState({
    min_pressure: 30.0,
    energy_cost: 0.3,
    step_size: 0.01,
    population_size: 50,
    num_generations: 100,
    mutation_rate: 0.1,
    crossover_rate: 0.8,
    tournament_size: 5,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const requestBody = {
      network_id: networkId,
      algorithm,
      parameters,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error('Failed to start optimization');
      }

      const data = await response.json();
      onOptimizationStart(data);
    } catch (error) {
      console.error('Error starting optimization:', error);
      alert('Failed to start optimization. Check backend connection.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Algorithm Selection */}
      <div className="p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          Select Optimization Algorithm
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Genetic Algorithm */}
          <div
            onClick={() => setAlgorithm('genetic_algorithm')}
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
              algorithm === 'genetic_algorithm'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-blue-300'
            }`}
          >
            <div className="flex items-start space-x-3">
              <input
                type="radio"
                checked={algorithm === 'genetic_algorithm'}
                onChange={() => setAlgorithm('genetic_algorithm')}
                className="mt-1"
              />
              <div>
                <div className="flex items-center space-x-2">
                  <Zap className="w-5 h-5 text-blue-600" />
                  <h4 className="font-semibold text-gray-800">Genetic Algorithm</h4>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Fast evolutionary optimization. Recommended for most cases.
                </p>
              </div>
            </div>
          </div>

          {/* Brute Force */}
          <div
            onClick={() => setAlgorithm('brute_force')}
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
              algorithm === 'brute_force'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-blue-300'
            }`}
          >
            <div className="flex items-start space-x-3">
              <input
                type="radio"
                checked={algorithm === 'brute_force'}
                onChange={() => setAlgorithm('brute_force')}
                className="mt-1"
              />
              <div>
                <div className="flex items-center space-x-2">
                  <Target className="w-5 h-5 text-purple-600" />
                  <h4 className="font-semibold text-gray-800">Brute Force</h4>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Exhaustive search. Accurate but slower.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Common Parameters */}
      <div className="p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Common Parameters
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <input
            type="number"
            step="0.1"
            value={parameters.min_pressure}
            onChange={(e) =>
              setParameters({ ...parameters, min_pressure: parseFloat(e.target.value) })
            }
            className="border p-2 rounded"
            placeholder="Minimum Pressure"
          />

          <input
            type="number"
            step="0.01"
            value={parameters.energy_cost}
            onChange={(e) =>
              setParameters({ ...parameters, energy_cost: parseFloat(e.target.value) })
            }
            className="border p-2 rounded"
            placeholder="Energy Cost"
          />
        </div>
      </div>

      {/* Submit */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
        >
          <Play className="w-5 h-5" />
          <span>Start Optimization</span>
        </button>
      </div>
    </form>
  );
}