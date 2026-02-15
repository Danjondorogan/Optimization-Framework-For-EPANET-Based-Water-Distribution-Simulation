import React, { useState, useEffect } from 'react';
import {
  Upload,
  Play,
  Settings,
  Download,
  Activity,
  Zap,
  AlertCircle,
} from 'lucide-react';

// ✅ FIXED IMPORT PATHS (NO components/)
import NetworkUpload from './NetworkUpload';
import NetworkInfo from './NetworkInfo';
import OptimizationConfig from './OptimizationConfig';
import OptimizationResults from './OptimizationResults';
import SimulationView from './SimulationView';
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
  const [activeTab, setActiveTab] = useState<
    'upload' | 'optimize' | 'simulate' | 'results'
  >('upload');
  const [results, setResults] = useState<any>(null);

  // 🔄 Poll optimization status
  useEffect(() => {
    if (!currentTask || currentTask.status !== 'running') return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/optimize/${currentTask.id}/status`
        );
        const task = await res.json();
        setCurrentTask(task);

        if (task.status === 'completed') {
          const r = await fetch(
            `${API_BASE_URL}/optimize/${task.id}/results`
          );
          const data = await r.json();
          setResults(data);
          setActiveTab('results');
          clearInterval(interval);
        }

        if (task.status === 'failed') {
          clearInterval(interval);
        }
      } catch (err) {
        console.error(err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [currentTask]);

  const handleNetworkUpload = (n: Network) => {
    setNetwork(n);
    setActiveTab('optimize');
  };

  const handleOptimizationStart = (task: Task) => {
    setCurrentTask(task);
  };

  const handleExportResults = async (format: 'csv' | 'json') => {
    if (!currentTask) return;

    const res = await fetch(
      `${API_BASE_URL}/optimize/${currentTask.id}/export?format=${format}`
    );

    if (format === 'csv') {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      download(url, `optimization_${currentTask.id}.csv`);
    } else {
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      download(url, `optimization_${currentTask.id}.json`);
    }
  };

  const download = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* HEADER */}
      <header className="bg-white shadow">
        <div className="container mx-auto px-6 py-4 flex justify-between">
          <div className="flex items-center space-x-3">
            <Activity className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold">Water Network Optimizer</h1>
              <p className="text-sm text-gray-600">
                EPANET-based pump optimization
              </p>
            </div>
          </div>

          {network && (
            <div className="flex items-center space-x-3">
              <Zap className="w-5 h-5 text-blue-600" />
              <span className="font-semibold">{network.filename}</span>
            </div>
          )}
        </div>
      </header>

      {/* TABS */}
      <div className="container mx-auto px-6 py-4">
        <div className="bg-white rounded-lg shadow p-2 flex space-x-2">
          <TabButton active={activeTab === 'upload'} onClick={() => setActiveTab('upload')} icon={<Upload size={16} />} label="Upload" />
          <TabButton active={activeTab === 'optimize'} onClick={() => setActiveTab('optimize')} icon={<Settings size={16} />} label="Optimize" disabled={!network} />
          <TabButton active={activeTab === 'simulate'} onClick={() => setActiveTab('simulate')} icon={<Play size={16} />} label="Simulate" disabled={!network} />
          <TabButton active={activeTab === 'results'} onClick={() => setActiveTab('results')} icon={<Download size={16} />} label="Results" disabled={!results} />
        </div>
      </div>

      {/* CONTENT */}
      <div className="container mx-auto px-6 pb-10">
        <div className="bg-white rounded-lg shadow p-6">
          {activeTab === 'upload' && (
            <>
              <NetworkUpload onUpload={handleNetworkUpload} />
              {network && <NetworkInfo network={network} />}
            </>
          )}

          {activeTab === 'optimize' && network && (
            <OptimizationConfig
              networkId={network.network_id}
              onOptimizationStart={handleOptimizationStart}
            />
          )}

          {activeTab === 'simulate' && network && (
            <SimulationView networkId={network.network_id} />
          )}

          {activeTab === 'results' && results && (
            <OptimizationResults
              results={results}
              onExport={handleExportResults}
            />
          )}

          {currentTask?.status === 'failed' && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded flex space-x-2">
              <AlertCircle className="text-red-600" />
              <span className="text-red-700">
                {currentTask.message || 'Optimization failed'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`px-4 py-2 rounded flex items-center space-x-2
        ${active ? 'bg-blue-600 text-white' : 'bg-gray-100'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default App;