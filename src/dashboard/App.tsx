import React, { useState } from 'react';
import OpsGuardianLive from './OpsGuardianLive';
import { Settings } from 'lucide-react';

function App() {
  const [useMockData, setUseMockData] = useState(false); // Changed to false for real data
  const [motiaBaseUrl, setMotiaBaseUrl] = useState('http://localhost:8080');
  const [showSettings, setShowSettings] = useState(false);

  console.log('🚀 App component rendering...');

  return (
    <div className="relative min-h-screen bg-black">
      {/* Settings Button */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        className="fixed top-4 right-4 z-50 p-3 bg-gray-800 border-2 border-cyan-500 rounded-lg hover:bg-gray-700 transition-colors shadow-lg shadow-cyan-500/20"
        title="Settings"
      >
        <Settings className="w-6 h-6 text-cyan-400" />
      </button>

      {/* Settings Panel */}
      {showSettings && (
        <div className="fixed top-20 right-4 z-50 bg-gray-900 border-2 border-cyan-500 rounded-lg p-6 shadow-lg shadow-cyan-500/30 w-96 font-mono">
          <h3 className="text-cyan-300 font-bold text-lg mb-4 uppercase">Dashboard Settings</h3>

          <div className="space-y-4">
            {/* Data Source Toggle */}
            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMockData}
                  onChange={(e) => setUseMockData(e.target.checked)}
                  className="w-5 h-5 accent-cyan-500"
                />
                <span className="text-green-400 text-sm">Use Mock Data (for demo)</span>
              </label>
              <p className="text-gray-500 text-xs mt-1 ml-8">
                {useMockData
                  ? 'Simulating incidents every 8 seconds'
                  : 'Connecting to live Motia backend'}
              </p>
            </div>

            {/* Motia URL Input */}
            {!useMockData && (
              <div>
                <label className="block text-green-400 text-sm mb-2">
                  Motia Backend URL
                </label>
                <input
                  type="text"
                  value={motiaBaseUrl}
                  onChange={(e) => setMotiaBaseUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-black border border-cyan-500 rounded text-cyan-300 text-sm focus:outline-none focus:border-cyan-400"
                  placeholder="http://localhost:8080"
                />
                <p className="text-gray-500 text-xs mt-1">
                  Make sure your Motia backend is running
                </p>
              </div>
            )}

            {/* Info */}
            <div className="border-t border-gray-700 pt-4 mt-4">
              <p className="text-gray-400 text-xs leading-relaxed">
                <strong className="text-cyan-400">Mock Mode:</strong> Perfect for demos and testing UI without backend.
                <br /><br />
                <strong className="text-cyan-400">Live Mode:</strong> Connects to Motia streams for real-time data.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Dashboard */}
      <OpsGuardianLive
        useMockData={useMockData}
        motiaBaseUrl={motiaBaseUrl}
      />
    </div>
  );
}

export default App;

