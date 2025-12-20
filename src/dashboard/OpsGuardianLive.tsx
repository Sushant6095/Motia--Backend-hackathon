import React, { useState, useEffect, useRef } from 'react';
import { 
  Brain, 
  Activity, 
  Clock, 
  Zap, 
  Terminal as TerminalIcon,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useOpsGuardianStream } from './hooks/useMotiaStream';

// Types matching the backend
interface Incident {
  id: string;
  serviceId: string;
  action: string;
  status: 'OPEN' | 'EXECUTING' | 'RESOLVED';
  detectedAt: string;
  resolvedAt?: string;
}

interface AIStatus {
  state: 'idle' | 'analyzing' | 'planned';
  message: string;
  confidence?: number;
  action?: string;
}

interface TerminalLog {
  id: string;
  message: string;
  timestamp: string;
}

interface OpsGuardianLiveProps {
  useMockData?: boolean;
  motiaBaseUrl?: string;
}

export default function OpsGuardianLive({ 
  useMockData = false,
  motiaBaseUrl = 'http://localhost:8080'
}: OpsGuardianLiveProps) {
  const [activeIncidents, setActiveIncidents] = useState(0);
  const [mttr, setMttr] = useState('12s');
  const [durableWorkflows, setDurableWorkflows] = useState(0);
  const [aiStatus, setAiStatus] = useState<AIStatus>({
    state: 'idle',
    message: 'IDLE - Monitoring systems...',
  });
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([
    { id: '1', message: '> System initialized. Awaiting telemetry...', timestamp: new Date().toISOString() }
  ]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);

  // Connect to Motia streams (only if not using mock data)
  const { messages, isConnected } = useOpsGuardianStream(
    useMockData ? undefined : motiaBaseUrl
  );

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLogs]);

  // Process real Motia stream messages
  useEffect(() => {
    if (useMockData || messages.length === 0) return;

    const latestMessage = messages[messages.length - 1];

    switch (latestMessage.channel) {
      case 'terminal':
        setTerminalLogs(prev => [...prev, {
          id: latestMessage.id,
          message: latestMessage.message,
          timestamp: latestMessage.timestamp
        }]);
        
        // Update workflow count based on terminal messages
        if (latestMessage.message.includes('Executing:')) {
          setDurableWorkflows(prev => prev + 1);
        } else if (latestMessage.message.includes('✅ Health Check Passed')) {
          setDurableWorkflows(prev => Math.max(0, prev - 1));
        }
        break;

      case 'ai_status':
        if (latestMessage.message.includes('analyzing')) {
          setAiStatus({
            state: 'analyzing',
            message: latestMessage.message,
          });
        } else if (latestMessage.message.includes('Plan generated')) {
          setAiStatus({
            state: 'planned',
            message: latestMessage.message,
            confidence: latestMessage.metadata?.confidence || 99,
            action: latestMessage.metadata?.action || 'RESTART_POD'
          });
        } else if (latestMessage.message === '') {
          // Clear AI status
          setAiStatus({
            state: 'idle',
            message: 'IDLE - Monitoring systems...',
          });
        }
        break;

      case 'alerts':
        if (latestMessage.message.includes('ALERT')) {
          setActiveIncidents(prev => prev + 1);
          setTerminalLogs(prev => [...prev, {
            id: latestMessage.id,
            message: latestMessage.message,
            timestamp: latestMessage.timestamp
          }]);
          
          // Add to incidents table if metadata provided
          if (latestMessage.metadata?.incidentId) {
            const newIncident: Incident = {
              id: latestMessage.metadata.incidentId,
              serviceId: latestMessage.metadata.serviceId || 'unknown',
              action: 'PENDING',
              status: 'OPEN',
              detectedAt: latestMessage.timestamp,
            };
            setIncidents(prev => [newIncident, ...prev].slice(0, 5));
          }
        } else if (latestMessage.message === '') {
          // Clear alert after delay
          setTimeout(() => {
            setActiveIncidents(prev => Math.max(0, prev - 1));
          }, 5000);
        }
        break;
    }
  }, [messages, useMockData]);

  // Mock data simulation (only if useMockData is true)
  useEffect(() => {
    if (!useMockData) return;

    const simulateIncomingStream = () => {
      const scenarios = [
        // Scenario 1: Incident detected
        () => {
          const incidentId = `INC-${Date.now()}`;
          setActiveIncidents(prev => prev + 1);
          setTerminalLogs(prev => [...prev, {
            id: Date.now().toString(),
            message: `⚠️  ALERT: High latency detected on payment-gateway (${Math.floor(Math.random() * 400) + 400}ms)`,
            timestamp: new Date().toISOString()
          }]);
          
          setTimeout(() => {
            setAiStatus({
              state: 'analyzing',
              message: '🧠 AI is analyzing logs for service payment-gateway...',
            });
          }, 500);

          setTimeout(() => {
            setAiStatus({
              state: 'planned',
              message: '💡 Plan generated: Restart Pod',
              confidence: 99,
              action: 'RESTART_POD'
            });
            setTerminalLogs(prev => [...prev, {
              id: Date.now().toString(),
              message: '> AI Decision: RESTART_POD (99% confidence)',
              timestamp: new Date().toISOString()
            }]);
          }, 2500);

          setTimeout(() => {
            setDurableWorkflows(prev => prev + 1);
            setTerminalLogs(prev => [...prev, {
              id: Date.now().toString(),
              message: '> Executing: kubectl rollout restart deployment/payment-gateway',
              timestamp: new Date().toISOString()
            }]);
          }, 3000);

          setTimeout(() => {
            setTerminalLogs(prev => [...prev, {
              id: Date.now().toString(),
              message: '> ✅ Health Check Passed. Incident Resolved.',
              timestamp: new Date().toISOString()
            }]);
            setActiveIncidents(prev => Math.max(0, prev - 1));
            setDurableWorkflows(prev => Math.max(0, prev - 1));
            setAiStatus({
              state: 'idle',
              message: 'IDLE - Monitoring systems...',
            });

            const newIncident: Incident = {
              id: incidentId,
              serviceId: 'payment-gateway',
              action: 'RESTART_POD',
              status: 'RESOLVED',
              detectedAt: new Date().toISOString(),
              resolvedAt: new Date().toISOString()
            };
            setIncidents(prev => [newIncident, ...prev].slice(0, 5));
          }, 13000);
        },

        // Scenario 2: Health check log
        () => {
          setTerminalLogs(prev => [...prev, {
            id: Date.now().toString(),
            message: `📊 Health check: payment-gateway latency ${Math.floor(Math.random() * 350) + 50}ms ✅`,
            timestamp: new Date().toISOString()
          }]);
        }
      ];

      // 30% chance of incident, 70% chance of normal health check
      const scenario = Math.random() < 0.3 ? scenarios[0] : scenarios[1];
      scenario();
    };

    const interval = setInterval(simulateIncomingStream, 8000);
    return () => clearInterval(interval);
  }, [useMockData]);

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono p-6">
      {/* Header */}
      <header className="mb-8 border-b-2 border-green-500 pb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-wider">
            OPSGUARDIAN <span className="text-cyan-400">//</span> AUTONOMOUS CONTROL PLANE
          </h1>
          <div className="flex items-center gap-4">
            {/* Connection Status */}
            <div className={`flex items-center gap-2 px-3 py-1 border rounded ${
              useMockData
                ? 'bg-yellow-900/30 border-yellow-500'
                : isConnected
                  ? 'bg-green-900/30 border-green-500'
                  : 'bg-red-900/30 border-red-500'
            }`}>
              {useMockData ? (
                <>
                  <Activity className="w-4 h-4 text-yellow-400" />
                  <span className="text-yellow-300 text-sm font-semibold">MOCK DATA</span>
                </>
              ) : isConnected ? (
                <>
                  <Wifi className="w-4 h-4 text-green-400" />
                  <span className="text-green-300 text-sm font-semibold">LIVE STREAM</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-red-400" />
                  <span className="text-red-300 text-sm font-semibold">DISCONNECTED</span>
                </>
              )}
            </div>

            {/* System Status */}
            <div className="flex items-center gap-2 px-4 py-2 bg-green-900/30 border border-green-500 rounded">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-300 font-semibold">SYSTEM: ONLINE</span>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-900 border-2 border-cyan-500 p-6 rounded-lg shadow-lg shadow-cyan-500/20">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="w-8 h-8 text-cyan-400" />
            <span className="text-4xl font-bold text-cyan-300">{activeIncidents}</span>
          </div>
          <p className="text-gray-400 text-sm uppercase tracking-wide">Active Incidents</p>
        </div>

        <div className="bg-gray-900 border-2 border-green-500 p-6 rounded-lg shadow-lg shadow-green-500/20">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-8 h-8 text-green-400" />
            <span className="text-4xl font-bold text-green-300">{mttr}</span>
          </div>
          <p className="text-gray-400 text-sm uppercase tracking-wide">Mean Time to Recovery</p>
        </div>

        <div className="bg-gray-900 border-2 border-purple-500 p-6 rounded-lg shadow-lg shadow-purple-500/20">
          <div className="flex items-center justify-between mb-2">
            <Zap className="w-8 h-8 text-purple-400" />
            <span className="text-4xl font-bold text-purple-300">{durableWorkflows}</span>
          </div>
          <p className="text-gray-400 text-sm uppercase tracking-wide">Durable Workflows</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* AI Agent Status Card */}
        <div className="bg-gray-900 border-2 border-blue-500 rounded-lg p-6 shadow-lg shadow-blue-500/20">
          <div className="flex items-center gap-3 mb-6 border-b border-blue-500/30 pb-3">
            <Brain className={`w-10 h-10 ${aiStatus.state === 'analyzing' ? 'text-yellow-400 animate-pulse' : 'text-blue-400'}`} />
            <h2 className="text-xl font-bold text-blue-300 uppercase tracking-wide">AI Agent Status</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Activity className={`w-6 h-6 ${aiStatus.state === 'idle' ? 'text-gray-500' : 'text-yellow-400 animate-pulse'}`} />
              <span className={`text-lg font-semibold ${
                aiStatus.state === 'idle' ? 'text-gray-400' :
                aiStatus.state === 'analyzing' ? 'text-yellow-300 animate-pulse' :
                'text-green-300'
              }`}>
                {aiStatus.state.toUpperCase()}
              </span>
            </div>

            <div className="bg-black/50 border border-blue-500/30 rounded p-4 min-h-[100px]">
              <p className="text-blue-200 text-sm leading-relaxed">{aiStatus.message}</p>
            </div>

            {aiStatus.state === 'planned' && aiStatus.confidence && aiStatus.action && (
              <div className="bg-gradient-to-r from-green-900/40 to-blue-900/40 border-2 border-green-400 rounded-lg p-6 mt-4">
                <div className="text-center">
                  <p className="text-gray-400 text-xs uppercase mb-2">Confidence Score</p>
                  <p className="text-6xl font-bold text-green-300 mb-4">{aiStatus.confidence}%</p>
                  <div className="border-t border-green-500/30 pt-4">
                    <p className="text-gray-400 text-xs uppercase mb-2">Recommended Action</p>
                    <p className="text-2xl font-bold text-cyan-300 tracking-wider">{aiStatus.action}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Terminal Window */}
        <div className="bg-gray-900 border-2 border-green-500 rounded-lg overflow-hidden shadow-lg shadow-green-500/20">
          <div className="bg-green-900/30 border-b border-green-500 px-4 py-2 flex items-center gap-2">
            <TerminalIcon className="w-5 h-5 text-green-400" />
            <span className="text-green-300 font-semibold uppercase tracking-wide">System Terminal</span>
            <div className="ml-auto flex gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
            </div>
          </div>

          <div
            ref={terminalRef}
            className="bg-black p-4 h-[400px] overflow-y-auto font-mono text-sm scrollbar-thin scrollbar-thumb-green-700 scrollbar-track-gray-900"
          >
            {terminalLogs.map((log) => (
              <div key={log.id} className="mb-2 text-green-400 leading-relaxed">
                <span className="text-gray-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span> {log.message}
              </div>
            ))}
            <div className="text-green-400 animate-pulse">▊</div>
          </div>
        </div>
      </div>

      {/* Incident History Table */}
      <div className="bg-gray-900 border-2 border-cyan-500 rounded-lg overflow-hidden shadow-lg shadow-cyan-500/20">
        <div className="bg-cyan-900/30 border-b border-cyan-500 px-6 py-3">
          <h2 className="text-xl font-bold text-cyan-300 uppercase tracking-wide flex items-center gap-2">
            <Cpu className="w-6 h-6" />
            Incident History
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-black/50 border-b border-cyan-500/30">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-cyan-400 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-cyan-400 uppercase tracking-wider">Service</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-cyan-400 uppercase tracking-wider">Action Taken</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-cyan-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-cyan-400 uppercase tracking-wider">Detected At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {incidents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500 italic">
                    No incidents recorded yet. System monitoring active...
                  </td>
                </tr>
              ) : (
                incidents.map((incident) => (
                  <tr key={incident.id} className="hover:bg-cyan-900/10 transition-colors">
                    <td className="px-6 py-4 text-sm text-cyan-300 font-semibold">{incident.id}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{incident.serviceId}</td>
                    <td className="px-6 py-4 text-sm text-purple-300 font-mono">{incident.action}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                        incident.status === 'RESOLVED'
                          ? 'bg-green-900/50 text-green-300 border border-green-500'
                          : incident.status === 'EXECUTING'
                          ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-500'
                          : 'bg-red-900/50 text-red-300 border border-red-500'
                      }`}>
                        {incident.status === 'RESOLVED' && <CheckCircle2 className="w-3 h-3" />}
                        {incident.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(incident.detectedAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 text-center text-gray-600 text-xs">
        <p>OPSGUARDIAN v1.0.0 | Powered by Motia Runtime | Autonomous SRE Platform</p>
      </footer>
    </div>
  );
}


