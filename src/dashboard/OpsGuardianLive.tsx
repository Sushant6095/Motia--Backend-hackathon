import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp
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
  metric?: string;
  value?: number;
  rootCause?: string;
}

interface AIStatus {
  state: 'idle' | 'analyzing' | 'executing' | 'verified';
  incidentId?: string;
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

type SystemHealth = 'healthy' | 'degraded' | 'incident';

export default function OpsGuardianLive({
  useMockData = false,
  motiaBaseUrl = 'http://localhost:8080'
}: OpsGuardianLiveProps) {
  const [systemHealth, setSystemHealth] = useState<SystemHealth>('healthy');
  const [lastRecoveryTime, setLastRecoveryTime] = useState<string>('—');
  const [activeIncidents, setActiveIncidents] = useState(0);
  const [mttr, setMttr] = useState('—');
  const [successRate, setSuccessRate] = useState(100);
  const [totalResolved, setTotalResolved] = useState(0);
  const [aiStatus, setAiStatus] = useState<AIStatus>({
    state: 'idle',
  });
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isAuditExpanded, setIsAuditExpanded] = useState(false);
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
        setTerminalLogs(prev => [...prev.slice(-4), {
          id: latestMessage.id,
          message: latestMessage.message,
          timestamp: latestMessage.timestamp
        }]);

        if (latestMessage.message.includes('Executing:')) {
          setSystemHealth('degraded');
          setAiStatus({ state: 'executing', incidentId: latestMessage.metadata?.incidentId });
        } else if (latestMessage.message.includes('Health Check Passed')) {
          setSystemHealth('healthy');
          setAiStatus({ state: 'verified' });
          setLastRecoveryTime('just now');
          setTotalResolved(prev => prev + 1);

          setTimeout(() => {
            setAiStatus({ state: 'idle' });
          }, 3000);
        }
        break;

      case 'ai_status':
        if (latestMessage.message.includes('analyzing')) {
          setAiStatus({
            state: 'analyzing',
            incidentId: latestMessage.metadata?.incidentId,
          });
        } else if (latestMessage.message.includes('Plan generated')) {
          setAiStatus({
            state: 'analyzing',
            incidentId: latestMessage.metadata?.incidentId,
            confidence: Math.round((latestMessage.metadata?.confidence || 0.99) * 100),
            action: latestMessage.metadata?.action || 'RESTART_POD'
          });
        }
        break;

      case 'alerts':
        if (latestMessage.message.includes('🚨')) {
          setActiveIncidents(prev => prev + 1);
          setSystemHealth('incident');

          if (latestMessage.metadata?.incidentId) {
            const newIncident: Incident = {
              id: latestMessage.metadata.incidentId,
              serviceId: latestMessage.metadata.serviceId || 'unknown',
              action: 'Analyzing',
              status: 'OPEN',
              detectedAt: latestMessage.timestamp,
              metric: latestMessage.metadata.metric,
              value: latestMessage.metadata.value,
            };
            setIncidents(prev => [newIncident, ...prev].slice(0, 3));
          }
        } else if (latestMessage.message === '') {
          setTimeout(() => {
            setActiveIncidents(prev => Math.max(0, prev - 1));
            if (activeIncidents <= 1) setSystemHealth('healthy');
          }, 5000);
        }
        break;
    }
  }, [messages, useMockData, activeIncidents]);

  // Mock data simulation (only if useMockData is true)
  useEffect(() => {
    if (!useMockData) return;

    const simulateIncomingStream = () => {
      const scenarios = [
        // Scenario 1: Incident detected
        () => {
          const incidentId = `INC-${Date.now()}`;
          const latency = Math.floor(Math.random() * 400) + 400;

          setActiveIncidents(prev => prev + 1);
          setSystemHealth('incident');

          const newIncident: Incident = {
            id: incidentId,
            serviceId: 'payment-gateway',
            action: 'Analyzing',
            status: 'OPEN',
            detectedAt: new Date().toISOString(),
            value: latency,
            metric: 'latency'
          };
          setIncidents(prev => [newIncident, ...prev].slice(0, 3));

          setTimeout(() => {
            setAiStatus({
              state: 'analyzing',
              incidentId,
            });
          }, 500);

          setTimeout(() => {
            setAiStatus({
              state: 'analyzing',
              incidentId,
              confidence: 99,
              action: 'RESTART_POD'
            });
          }, 2500);

          setTimeout(() => {
            setSystemHealth('degraded');
            setAiStatus({ state: 'executing', incidentId });
            setTerminalLogs(prev => [...prev.slice(-4), {
              id: Date.now().toString(),
              message: 'kubectl rollout restart deployment/payment-gateway',
              timestamp: new Date().toISOString()
            }]);

            setIncidents(prev => prev.map(inc =>
              inc.id === incidentId
                ? { ...inc, action: 'RESTART_POD', status: 'EXECUTING' }
                : inc
            ));
          }, 3000);

          setTimeout(() => {
            setTerminalLogs(prev => [...prev.slice(-4), {
              id: Date.now().toString(),
              message: 'Health check passed',
              timestamp: new Date().toISOString()
            }]);
            setActiveIncidents(prev => Math.max(0, prev - 1));
            setSystemHealth('healthy');
            setAiStatus({ state: 'verified' });
            setLastRecoveryTime('just now');
            setTotalResolved(prev => prev + 1);
            setMttr('12s');

            setIncidents(prev => prev.map(inc =>
              inc.id === incidentId
                ? { ...inc, status: 'RESOLVED', resolvedAt: new Date().toISOString(), rootCause: 'Memory pressure' }
                : inc
            ));

            setTimeout(() => {
              setAiStatus({ state: 'idle' });
            }, 3000);
          }, 13000);
        },

        // Scenario 2: Health check (silent)
        () => {
          // Do nothing - system is healthy
        }
      ];

      // 30% chance of incident, 70% chance of normal health check
      const scenario = Math.random() < 0.3 ? scenarios[0] : scenarios[1];
      scenario();
    };

    const interval = setInterval(simulateIncomingStream, 8000);
    return () => clearInterval(interval);
  }, [useMockData]);

  // Helper functions
  const getSystemHealthMessage = () => {
    if (systemHealth === 'healthy') {
      return totalResolved > 0
        ? `SYSTEM HEALTHY — ${totalResolved} service${totalResolved > 1 ? 's' : ''} auto-healed in last 5 min`
        : 'SYSTEM HEALTHY — All services operating normally';
    }
    if (systemHealth === 'degraded') {
      return `DEGRADED — Autonomous recovery in progress (${incidents[0]?.serviceId || 'service'})`;
    }
    return `INCIDENT ACTIVE — ${activeIncidents} incident${activeIncidents > 1 ? 's' : ''} detected`;
  };

  const getAIStateMessage = () => {
    switch (aiStatus.state) {
      case 'idle':
        return 'Monitoring systems';
      case 'analyzing':
        return `Incident ${aiStatus.incidentId || ''}`;
      case 'executing':
        return 'Restarting service';
      case 'verified':
        return 'System recovered';
      default:
        return 'Monitoring systems';
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] text-gray-300 font-sans">
      {/* Global System Health Bar */}
      <div className={`w-full px-6 py-4 border-b transition-colors ${
        systemHealth === 'healthy'
          ? 'bg-emerald-950/30 border-emerald-900/50'
          : systemHealth === 'degraded'
          ? 'bg-amber-950/30 border-amber-900/50'
          : 'bg-red-950/30 border-red-900/50'
      }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${
              systemHealth === 'healthy'
                ? 'bg-emerald-500'
                : systemHealth === 'degraded'
                ? 'bg-amber-500'
                : 'bg-red-500'
            }`}></div>
            <span className={`text-sm font-medium ${
              systemHealth === 'healthy'
                ? 'text-emerald-400'
                : systemHealth === 'degraded'
                ? 'text-amber-400'
                : 'text-red-400'
            }`}>
              {getSystemHealthMessage()}
            </span>
          </div>
          <span className="text-xs text-gray-500">OpsGuardian v1.0</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-[#11151f] border border-white/5 rounded-lg p-5">
            <div className="text-xs text-gray-500 mb-2">Active Incidents</div>
            <div className={`text-3xl font-semibold ${activeIncidents > 0 ? 'text-red-400' : 'text-gray-600'}`}>
              {activeIncidents}
            </div>
          </div>

          <div className="bg-[#11151f] border border-white/5 rounded-lg p-5">
            <div className="text-xs text-gray-500 mb-2">Mean Time To Recovery</div>
            <div className="text-3xl font-semibold text-gray-300">{mttr}</div>
          </div>

          <div className="bg-[#11151f] border border-white/5 rounded-lg p-5">
            <div className="text-xs text-gray-500 mb-2">Automation Success Rate</div>
            <div className="text-3xl font-semibold text-gray-300">{successRate}%</div>
          </div>

          <div className="bg-[#11151f] border border-white/5 rounded-lg p-5">
            <div className="text-xs text-gray-500 mb-2">Last Recovery Time</div>
            <div className="text-3xl font-semibold text-gray-300">{lastRecoveryTime}</div>
          </div>
        </div>

        {/* AI Agent Panel */}
        <div className="bg-[#11151f] border border-white/5 rounded-lg p-6 mb-8">
          <div className="text-xs text-gray-500 mb-4">AI Agent</div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-medium text-gray-200 mb-1">
                {aiStatus.state === 'idle' && 'IDLE'}
                {aiStatus.state === 'analyzing' && 'ANALYZING'}
                {aiStatus.state === 'executing' && 'EXECUTING'}
                {aiStatus.state === 'verified' && 'VERIFIED'}
              </div>
              <div className="text-sm text-gray-500">
                {getAIStateMessage()}
              </div>
            </div>
            {aiStatus.confidence && (
              <div className="text-right">
                <div className="text-xs text-gray-500">Confidence</div>
                <div className="text-lg font-medium text-gray-300">{aiStatus.confidence}%</div>
              </div>
            )}
            {aiStatus.action && (
              <div className="text-right">
                <div className="text-xs text-gray-500">Strategy</div>
                <div className="text-lg font-medium text-gray-300">{aiStatus.action}</div>
              </div>
            )}
          </div>
        </div>

        {/* Incident Timeline */}
        <div className="mb-8">
          <div className="text-xs text-gray-500 mb-4">Incident Timeline</div>
          {incidents.length === 0 ? (
            <div className="bg-[#11151f] border border-white/5 rounded-lg p-8 text-center">
              <div className="text-sm text-gray-500">No incidents detected</div>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.slice(0, 3).map((incident) => (
                <div key={incident.id} className="bg-[#11151f] border border-white/5 rounded-lg p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="text-xs text-gray-500 mb-1">
                        [{new Date(incident.detectedAt).toLocaleTimeString()}]
                      </div>
                      <div className="text-sm text-gray-300 mb-2">
                        {incident.serviceId} {incident.metric} spike ({incident.value}ms)
                      </div>
                      {incident.rootCause && (
                        <div className="text-xs text-gray-500 mb-1">
                          → AI diagnosis: {incident.rootCause}
                        </div>
                      )}
                      {incident.action !== 'Analyzing' && (
                        <div className="text-xs text-gray-500 mb-1">
                          → Action: {incident.action}
                        </div>
                      )}
                      {incident.status === 'RESOLVED' && incident.resolvedAt && (
                        <div className="text-xs text-gray-500">
                          → Verified healthy in {Math.round((new Date(incident.resolvedAt).getTime() - new Date(incident.detectedAt).getTime()) / 1000)}s
                        </div>
                      )}
                    </div>
                    <div>
                      {incident.status === 'RESOLVED' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                      {incident.status === 'EXECUTING' && (
                        <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                      )}
                      {incident.status === 'OPEN' && (
                        <div className="w-4 h-4 border-2 border-red-500 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Execution Audit (Collapsed by default) */}
        <div className="bg-[#11151f] border border-white/5 rounded-lg overflow-hidden">
          <button
            onClick={() => setIsAuditExpanded(!isAuditExpanded)}
            className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
          >
            <span className="text-xs text-gray-500">Execution Audit</span>
            {isAuditExpanded ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>
          {isAuditExpanded && (
            <div className="border-t border-white/5 p-4 bg-black/30">
              <div className="font-mono text-xs space-y-1">
                {terminalLogs.slice(-5).map((log) => (
                  <div key={log.id} className="text-gray-500">
                    <span className="text-gray-700">[{new Date(log.timestamp).toLocaleTimeString()}]</span> {log.message}
                  </div>
                ))}
                {terminalLogs.length === 0 && (
                  <div className="text-gray-600">No execution logs</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


