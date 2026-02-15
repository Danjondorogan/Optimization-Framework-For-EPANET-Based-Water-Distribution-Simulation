import React, { useState } from 'react';
import { Download, TrendingDown, CheckCircle, Award } from 'lucide-react';

interface OptimizationResultsProps {
  results: {
    algorithm: string;
    total_evaluated: number;
    valid_solutions_count: number;
    best_solution: {
      pump_speeds: string;
      cost: number;
      daily_cost?: number;
      pressures: Record<string, number>;
      valid: boolean;
    };
    valid_solutions: Array<{
      pump_speeds: string;
      cost: number;
      daily_cost?: number;
      pressures: Record<string, number>;
      valid: boolean;
    }>;
    computation_time_seconds: number;
    parameters: Record<string, any>;
  };
  onExport: (format: 'csv' | 'json') => void;
}

export default function OptimizationResults({ results, onExport }: OptimizationResultsProps) {
  const [selectedSolution, setSelectedSolution] = useState(results.best_solution);
  const [showAllSolutions, setShowAllSolutions] = useState(false);

  const displayedSolutions = showAllSolutions
    ? results.valid_solutions
    : results.valid_solutions.slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center justify-between">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-800">
                {results.valid_solutions_count}
              </div>
              <div className="text-sm text-gray-600">Valid Solutions</div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <TrendingDown className="w-8 h-8 text-blue-600" />
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-800">
                €{results.best_solution?.cost.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">Best Hourly Cost</div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
          <div className="flex items-center justify-between">
            <Award className="w-8 h-8 text-purple-600" />
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-800">
                {results.algorithm === 'genetic_algorithm' ? 'GA' : 'BF'}
              </div>
              <div className="text-sm text-gray-600">Algorithm</div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
          <div className="flex items-center justify-between">
            <div className="text-right w-full">
              <div className="text-2xl font-bold text-gray-800">
                {results.computation_time_seconds}s
              </div>
              <div className="text-sm text-gray-600">Computation Time</div>
            </div>
          </div>
        </div>
      </div>

      {/* Best Solution Details */}
      <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-300">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center">
            <Award className="w-6 h-6 mr-2 text-blue-600" />
            Best Solution
          </h3>
          <div className="flex space-x-2">
            <button
              onClick={() => onExport('csv')}
              className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => onExport('json')}
              className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-lg">
            <div className="text-sm text-gray-600">Pump Speeds</div>
            <div className="text-lg font-bold text-gray-800 mt-1">
              {results.best_solution?.pump_speeds}
            </div>
          </div>
          <div className="p-4 bg-white rounded-lg">
            <div className="text-sm text-gray-600">Hourly Cost</div>
            <div className="text-lg font-bold text-green-600 mt-1">
              €{results.best_solution?.cost.toFixed(2)}
            </div>
          </div>
          {results.best_solution?.daily_cost && (
            <div className="p-4 bg-white rounded-lg">
              <div className="text-sm text-gray-600">Daily Cost (24h)</div>
              <div className="text-lg font-bold text-green-600 mt-1">
                €{results.best_solution.daily_cost.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {/* Pressures */}
        <div className="mt-4 p-4 bg-white rounded-lg">
          <h4 className="font-semibold text-gray-800 mb-3">Node Pressures (m)</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
            {Object.entries(results.best_solution?.pressures || {}).map(([node, pressure]) => (
              <div key={node} className="px-2 py-1 bg-gray-50 rounded text-sm">
                <span className="text-gray-600">{node}:</span>
                <span className={`ml-1 font-semibold ${
                  pressure >= 30 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {pressure.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* All Solutions Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">All Valid Solutions</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pump Speeds
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Hourly Cost
                </th>
                {results.algorithm === 'genetic_algorithm' && (
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Daily Cost
                  </th>
                )}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {displayedSolutions.map((solution, index) => (
                <tr
                  key={index}
                  className={`
                    hover:bg-gray-50 cursor-pointer
                    ${selectedSolution?.pump_speeds === solution.pump_speeds ? 'bg-blue-50' : ''}
                  `}
                  onClick={() => setSelectedSolution(solution)}
                >
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {index === 0 && <Award className="w-4 h-4 text-yellow-500 inline mr-1" />}
                    #{index + 1}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-900">
                    {solution.pump_speeds}
                  </td>
                  <td className="px-4 py-3 text-sm text-green-600 font-semibold">
                    €{solution.cost.toFixed(2)}
                  </td>
                  {results.algorithm === 'genetic_algorithm' && (
                    <td className="px-4 py-3 text-sm text-green-600 font-semibold">
                      €{solution.daily_cost?.toFixed(2) || 'N/A'}
                    </td>
                  )}
                  <td className="px-4 py-3 text-sm">
                    <button
                      className="text-blue-600 hover:text-blue-800"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSolution(solution);
                      }}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {results.valid_solutions.length > 10 && !showAllSolutions && (
          <div className="p-4 border-t border-gray-200 text-center">
            <button
              onClick={() => setShowAllSolutions(true)}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Show All {results.valid_solutions.length} Solutions
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
