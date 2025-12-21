import React, { useState } from 'react';
import OpsGuardianLive from './OpsGuardianLive';
import { Settings } from 'lucide-react';

function App() {
  const [useMockData, setUseMockData] = useState(false); // Changed to false for real data
  const [motiaBaseUrl, setMotiaBaseUrl] = useState('http://localhost:8080');
  const [showSettings, setShowSettings] = useState(false);

  console.log('🚀 App component rendering...');

  return (
    <div className="relative min-h-screen bg-[#0b0e14]">
      {/* Settings Button - Hidden by default for production demo */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        className="fixed top-4 right-4 z-50 p-2 bg-[#11151f] border border-white/5 rounded-lg hover:bg-white/5 transition-colors opacity-30 hover:opacity-100"
        title="Settings"
      >
        <Settings className="w-4 h-4 text-gray-500" />
      </button>

      {/* Settings Panel */}
      {showSettings && (
        <div className="fixed top-16 right-4 z-50 bg-[#11151f] border border-white/10 rounded-lg p-6 w-80 font-sans">
          <h3 className="text-gray-300 font-medium text-sm mb-4">Dashboard Settings</h3>

          <div className="space-y-4">
            {/* Data Source Toggle */}
            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMockData}
                  onChange={(e) => setUseMockData(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500"
                />
                <span className="text-gray-400 text-xs">Use Mock Data (for demo)</span>
              </label>
              <p className="text-gray-600 text-xs mt-1 ml-7">
                {useMockData
                  ? 'Simulating incidents every 8 seconds'
                  : 'Connecting to live Motia backend'}
              </p>
            </div>

            {/* Motia URL Input */}
            {!useMockData && (
              <div>
                <label className="block text-gray-400 text-xs mb-2">
                  Motia Backend URL
                </label>
                <input
                  type="text"
                  value={motiaBaseUrl}
                  onChange={(e) => setMotiaBaseUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded text-gray-300 text-xs focus:outline-none focus:border-emerald-500/50"
                  placeholder="http://localhost:8080"
                />
                <p className="text-gray-600 text-xs mt-1">
                  Make sure your Motia backend is running
                </p>
              </div>
            )}

            {/* Info */}
            <div className="border-t border-white/5 pt-4 mt-4">
              <p className="text-gray-500 text-xs leading-relaxed">
                <strong className="text-gray-400">Mock Mode:</strong> Perfect for demos and testing UI without backend.
                <br /><br />
                <strong className="text-gray-400">Live Mode:</strong> Connects to Motia streams for real-time data.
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

