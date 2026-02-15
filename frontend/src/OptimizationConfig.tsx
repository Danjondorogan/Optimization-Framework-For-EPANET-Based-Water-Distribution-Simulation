import React, { useState } from 'react';
import { Play, Settings, Zap, Target } from 'lucide-react';
import { API_BASE_URL } from '../config';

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
    // Common parameters
    min_pressure: 30.0,
    energy_cost: 0.3,
    
    // Brute Force parameters
    step_size: 0.01,
    
    // Genetic Algorithm parameters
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

      const data = await response.json();
      onOptimizationStart(data);
    } catch (error) {
      console.error('Error starting optimization:', error);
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
          {/* Genetic Algorithm Option */}
          <div
            onClick={() => setAlgorithm('genetic_algorithm')}
            className={`
              p-4 rounded-lg border-2 cursor-pointer transition-all
              ${algorithm === 'genetic_algorithm'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-blue-300'
              }
            `}
          >
            <div className="flex items-start space-x-3">
              <input
                type="radio"
                checked={algorithm === 'genetic_algorithm'}
                onChange={() => setAlgorithm('genetic_algorithm')}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <Zap className="w-5 h-5 text-blue-600" />
                  <h4 className="font-semibold text-gray-800">Genetic Algorithm</h4>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Fast, intelligent optimization using evolutionary strategies. 
                  Ideal for complex networks and quick results.
                </p>
                <div className="mt-2 flex items-center space-x-2 text-xs text-gray-500">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">Fast</span>
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded">Recommended</span>
                </div>
              </div>
            </div>
          </div>

          {/* Brute Force Option */}
          <div
            onClick={() => setAlgorithm('brute_force')}
            className={`
              p-4 rounded-lg border-2 cursor-pointer transition-all
              ${algorithm === 'brute_force'
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-300 hover:border-blue-300'
              }
            `}
          >
            <div className="flex items-start space-x-3">
              <input
                type="radio"
                checked={algorithm === 'brute_force'}
                onChange={() => setAlgorithm('brute_force')}
                className="mt-1"
              />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <Target className="w-5 h-5 text-purple-600" />
                  <h4 className="font-semibold text-gray-800">Brute Force</h4>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Exhaustive search guaranteeing the global optimum.
                  Best for small networks requiring precision.
                </p>
                <div className="mt-2 flex items-center space-x-2 text-xs text-gray-500">
                  <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded">Precise</span>
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Slower</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Common Parameters */}
      <div className="p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Common Parameters</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Pressure (m)
            </label>
            <input
              type="number"
              step="0.1"
              value={parameters.min_pressure}
              onChange={(e) =>
                setParameters({ ...parameters, min_pressure: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Minimum required pressure at all junctions
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Energy Cost (€/kWh)
            </label>
            <input
              type="number"
              step="0.01"
              value={parameters.energy_cost}
              onChange={(e) =>
                setParameters({ ...parameters, energy_cost: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Cost of electricity per kilowatt-hour
            </p>
          </div>
        </div>
      </div>

      {/* Algorithm-Specific Parameters */}
      {algorithm === 'brute_force' && (
        <div className="p-6 bg-purple-50 rounded-lg border border-purple-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Brute Force Parameters
          </h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Step Size
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max="0.1"
              value={parameters.step_size}
              onChange={(e) =>
                setParameters({ ...parameters, step_size: parseFloat(e.target.value) })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Increment for testing pump speeds (smaller = more precise but slower)
            </p>
          </div>
        </div>
      )}

      {algorithm === 'genetic_algorithm' && (
        <div className="p-6 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Genetic Algorithm Parameters
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Population Size
              </label>
              <input
                type="number"
                value={parameters.population_size}
                onChange={(e) =>
                  setParameters({ ...parameters, population_size: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Generations
              </label>
              <input
                type="number"
                value={parameters.num_generations}
                onChange={(e) =>
                  setParameters({ ...parameters, num_generations: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mutation Rate
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={parameters.mutation_rate}
                onChange={(e) =>
                  setParameters({ ...parameters, mutation_rate: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Crossover Rate
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={parameters.crossover_rate}
                onChange={(e) =>
                  setParameters({ ...parameters, crossover_rate: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-md"
        >
          <Play className="w-5 h-5" />
          <span>Start Optimization</span>
        </button>
      </div>
    </form>
  );
}
