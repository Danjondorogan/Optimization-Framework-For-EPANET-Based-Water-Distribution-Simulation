import React from 'react';
import { Network, GitBranch, Activity, Droplet } from 'lucide-react';

interface NetworkInfoProps {
  network: {
    filename: string;
    info: {
      num_junctions: number;
      num_pipes: number;
      num_pumps: number;
      num_reservoirs: number;
      pumps: string[];
      reservoirs: string[];
    };
  };
}

export default function NetworkInfo({ network }: NetworkInfoProps) {
  const stats = [
    {
      icon: <Network className="w-6 h-6" />,
      label: 'Junctions',
      value: network.info.num_junctions,
      color: 'blue',
    },
    {
      icon: <GitBranch className="w-6 h-6" />,
      label: 'Pipes',
      value: network.info.num_pipes,
      color: 'green',
    },
    {
      icon: <Activity className="w-6 h-6" />,
      label: 'Pumps',
      value: network.info.num_pumps,
      color: 'purple',
    },
    {
      icon: <Droplet className="w-6 h-6" />,
      label: 'Reservoirs',
      value: network.info.num_reservoirs,
      color: 'cyan',
    },
  ];

  return (
    <div className="mt-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Network Information</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`
              p-4 rounded-lg border-2
              bg-${stat.color}-50 border-${stat.color}-200
            `}
          >
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-lg bg-${stat.color}-100`}>
                <div className={`text-${stat.color}-600`}>{stat.icon}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-gray-800">{stat.value}</div>
                <div className="text-sm text-gray-600">{stat.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {network.info.pumps.length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <h4 className="font-semibold text-gray-800 mb-2">Available Pumps</h4>
          <div className="flex flex-wrap gap-2">
            {network.info.pumps.map((pump, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium"
              >
                {pump}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
