import React, { useState } from 'react';
import OpsGuardianLive from './OpsGuardianLive';
import { Server } from 'lucide-react';

function App() {
  const [motiaBaseUrl, setMotiaBaseUrl] = useState('http://localhost:8080');

  console.log('🚀 App component rendering...');

  return (
    <div className="relative min-h-screen bg-[#0b0e14]">
      {/* Backend URL Configuration - Always Visible */}
      <div className="fixed top-4 right-4 z-50 bg-[#11151f] border border-emerald-500/30 rounded-lg p-4 w-96 font-sans shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <Server className="w-4 h-4 text-emerald-500" />
          <h3 className="text-emerald-400 font-medium text-sm">Backend API URL</h3>
        </div>

        <div>
          <input
            type="text"
            value={motiaBaseUrl}
            onChange={(e) => setMotiaBaseUrl(e.target.value)}
            className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded text-gray-300 text-sm focus:outline-none focus:border-emerald-500/50 font-mono"
            placeholder="http://localhost:8080"
          />
          <p className="text-gray-500 text-xs mt-2">
            💡 Update this URL to connect to your backend
          </p>
        </div>
      </div>

      {/* Main Dashboard */}
      <OpsGuardianLive
        useMockData={false}
        motiaBaseUrl={motiaBaseUrl}
      />
    </div>
  );
}

export default App;

