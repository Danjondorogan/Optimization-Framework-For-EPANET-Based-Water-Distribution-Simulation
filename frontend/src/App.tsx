import React, { useState, useEffect } from 'react';
import { Upload, Play, Settings, Download, Activity, Zap, AlertCircle } from 'lucide-react';
import NetworkUpload from './components/NetworkUpload';
import NetworkInfo from './components/NetworkInfo';
import OptimizationConfig from './components/OptimizationConfig';
import OptimizationResults from './components/OptimizationResults';
import SimulationView from './components/SimulationView';
import { API_BASE_URL } from './config';

interface Network {
  network_id: string;
  filename: string;
  info: {
    num_junctions: number;
    num_pipes: number;
    num_pumps: number;
    num_reservoirs: number;
    pumps: string[];
    reservoirs: string[];
  };
}

interface Task {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  message?: string;
  algorithm: string;
}

function App() {
  const [network, setNetwork] = useState<Network | null>(null);
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'optimize' | 'simulate' | 'results'>('upload');
  const [results, setResults] = useState<any>(null);

  // Poll task status when optimization is running
  useEffect(() => {
    if (!currentTask || currentTask.status === 'completed' || currentTask.status === 'failed') {
      return;
    }

    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/optimize/${currentTask.id}/status`);
        const taskData = await response.json();
        
        setCurrentTask(taskData);

        if (taskData.status === 'completed') {
          // Fetch results
          const resultsResponse = await fetch(`${API_BASE_URL}/optimize/${taskData.id}/results`);
          const resultsData = await resultsResponse.json();
          setResults(resultsData);
          setActiveTab('results');
          clearInterval(pollInterval);
        } else if (taskData.status === 'failed') {
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Error polling task status:', error);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [currentTask]);

  const handleNetworkUpload = (uploadedNetwork: Network) => {
    setNetwork(uploadedNetwork);
    setActiveTab('optimize');
  };

  const handleOptimizationStart = (task: Task) => {
    setCurrentTask(task);
  };

  const handleExportResults = async (format: 'csv' | 'json') => {
    if (!currentTask) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/optimize/${currentTask.id}/export?format=${format}`
      );
      
      if (format === 'csv') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `optimization_results_${currentTask.id}.csv`;
        a.click();
      } else {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `optimization_results_${currentTask.id}.json`;
        a.click();
      }
    } catch (error) {
      console.error('Error exporting results:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Activity className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  Water Network Optimizer
                </h1>
                <p className="text-sm text-gray-600">
                  Energy-efficient pump optimization for water distribution systems
                </p>
              </div>
            </div>
            
            {network && (
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <div className="text-sm text-gray-600">Network Loaded</div>
                  <div className="font-semibold text-gray-800">{network.filename}</div>
                </div>
                <div className="flex items-center space-x-2 bg-blue-100 px-4 py-2 rounded-lg">
                  <Zap className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">
                    {network.info.num_pumps} Pumps
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="container mx-auto px-6 py-4">
        <div className="bg-white rounded-lg shadow-md p-2">
          <div className="flex space-x-2">
            <TabButton
              active={activeTab === 'upload'}
              onClick={() => setActiveTab('upload')}
              icon={<Upload className="w-4 h-4" />}
              label="Upload Network"
            />
            <TabButton
              active={activeTab === 'optimize'}
              onClick={() => setActiveTab('optimize')}
              icon={<Settings className="w-4 h-4" />}
              label="Optimize"
              disabled={!network}
            />
            <TabButton
              active={activeTab === 'simulate'}
              onClick={() => setActiveTab('simulate')}
              icon={<Play className="w-4 h-4" />}
              label="Simulate"
              disabled={!network}
            />
            <TabButton
              active={activeTab === 'results'}
              onClick={() => setActiveTab('results')}
              icon={<Download className="w-4 h-4" />}
              label="Results"
              disabled={!results}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 pb-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          {/* Progress Bar */}
          {currentTask && currentTask.status === 'running' && (
            <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-800">
                  Optimization in Progress ({currentTask.algorithm})
                </span>
                <span className="text-sm font-bold text-blue-900">
                  {currentTask.progress.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${currentTask.progress}%` }}
                />
              </div>
              {currentTask.message && (
                <p className="mt-2 text-xs text-blue-700">{currentTask.message}</p>
              )}
            </div>
          )}

          {/* Tab Content */}
          {activeTab === 'upload' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Upload Water Network
              </h2>
              <NetworkUpload onUpload={handleNetworkUpload} />
              {network && <NetworkInfo network={network} />}
            </div>
          )}

          {activeTab === 'optimize' && network && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Configure Optimization
              </h2>
              <OptimizationConfig
                networkId={network.network_id}
                onOptimizationStart={handleOptimizationStart}
              />
            </div>
          )}

          {activeTab === 'simulate' && network && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Network Simulation
              </h2>
              <SimulationView networkId={network.network_id} />
            </div>
          )}

          {activeTab === 'results' && results && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Optimization Results
              </h2>
              <OptimizationResults
                results={results}
                onExport={handleExportResults}
              />
            </div>
          )}

          {/* Error/Warning Messages */}
          {currentTask && currentTask.status === 'failed' && (
            <div className="mt-4 p-4 bg-red-50 rounded-lg border border-red-200 flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-800">Optimization Failed</h3>
                <p className="text-sm text-red-700 mt-1">
                  {currentTask.message || 'An error occurred during optimization'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-8">
        <div className="container mx-auto px-6 py-4">
          <p className="text-center text-sm text-gray-600">
            Water Network Optimizer - Energy-efficient water distribution management
          </p>
        </div>
      </footer>
    </div>
  );
}

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
}

function TabButton({ active, onClick, icon, label, disabled }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all
        ${active
          ? 'bg-blue-600 text-white shadow-md'
          : disabled
          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }
      `}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default App;
