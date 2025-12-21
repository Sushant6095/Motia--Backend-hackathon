import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Zap,
  Activity,
  BarChart3,
  RefreshCw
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
  const [isControlPanelExpanded, setIsControlPanelExpanded] = useState(!useMockData);
  const [backendHealth, setBackendHealth] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [customApiUrl, setCustomApiUrl] = useState('');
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

  // API Functions for testing backend
  const triggerIncident = async () => {
    if (useMockData) return;
    setIsLoadingAction(true);
    try {
      const response = await fetch(`${motiaBaseUrl}/simulate/incident`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: 'payment-gateway',
          severity: 'critical'
        })
      });
      const data = await response.json();
      console.log('✅ Incident triggered:', data);

      // Show notification
      setTerminalLogs(prev => [...prev.slice(-4), {
        id: Date.now().toString(),
        message: `🚨 Manually triggered incident: ${data.incidentId}`,
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      console.error('❌ Failed to trigger incident:', error);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const fetchSystemHealth = async () => {
    if (useMockData) return;
    setIsLoadingAction(true);
    try {
      const response = await fetch(`${motiaBaseUrl}/system/health`);
      const data = await response.json();
      setBackendHealth(data);
      console.log('✅ System health:', data);
    } catch (error) {
      console.error('❌ Failed to fetch system health:', error);
      setBackendHealth({ error: 'Failed to connect to backend' });
    } finally {
      setIsLoadingAction(false);
    }
  };

  const fetchAnalytics = async () => {
    if (useMockData) return;
    setIsLoadingAction(true);
    try {
      const response = await fetch(`${motiaBaseUrl}/analytics/summary`);
      const data = await response.json();
      setAnalytics(data);
      console.log('✅ Analytics:', data);

      // Update dashboard metrics
      if (data.mttr) setMttr(`${Math.round(data.mttr)}s`);
      if (data.autoResolutionRate) setSuccessRate(Math.round(data.autoResolutionRate));
      if (data.resolvedIncidents) setTotalResolved(data.resolvedIncidents);
    } catch (error) {
      console.error('❌ Failed to fetch analytics:', error);
      setAnalytics({ error: 'Failed to fetch analytics' });
    } finally {
      setIsLoadingAction(false);
    }
  };

  const fetchIncidents = async () => {
    if (useMockData) return;
    setIsLoadingAction(true);
    try {
      const response = await fetch(`${motiaBaseUrl}/incidents`);
      const data = await response.json();
      console.log('✅ Incidents:', data);

      // Update incidents list
      if (data.incidents && Array.isArray(data.incidents)) {
        const mappedIncidents: Incident[] = data.incidents.slice(0, 3).map((inc: any) => ({
          id: inc.incidentId,
          serviceId: inc.serviceId,
          action: inc.action || 'Unknown',
          status: inc.status,
          detectedAt: inc.detectedAt,
          resolvedAt: inc.resolvedAt,
          metric: inc.metric,
          value: inc.value,
          rootCause: inc.rootCause
        }));
        setIncidents(mappedIncidents);
      }
    } catch (error) {
      console.error('❌ Failed to fetch incidents:', error);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const setMonitoringTarget = async () => {
    if (useMockData || !customApiUrl) return;
    setIsLoadingAction(true);
    try {
      const response = await fetch(`${motiaBaseUrl}/monitoring/target`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: customApiUrl })
      });
      const data = await response.json();
      console.log('✅ Monitoring target set:', data);

      // Show notification
      setTerminalLogs(prev => [...prev.slice(-4), {
        id: Date.now().toString(),
        message: `🎯 Now monitoring: ${customApiUrl}`,
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      console.error('❌ Failed to set monitoring target:', error);
      setTerminalLogs(prev => [...prev.slice(-4), {
        id: Date.now().toString(),
        message: `❌ Error: Could not set monitoring target`,
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsLoadingAction(false);
    }
  };

  // Auto-fetch data on mount (if not using mock data)
  useEffect(() => {
    if (!useMockData) {
      fetchSystemHealth();
      fetchAnalytics();
      fetchIncidents();

      // Refresh every 10 seconds
      const interval = setInterval(() => {
        fetchAnalytics();
        fetchIncidents();
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [useMockData, motiaBaseUrl]);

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
      <div className={`w-full px-6 py-4 border-b transition-colors ${systemHealth === 'healthy'
        ? 'bg-emerald-950/30 border-emerald-900/50'
        : systemHealth === 'degraded'
          ? 'bg-amber-950/30 border-amber-900/50'
          : 'bg-red-950/30 border-red-900/50'
        }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${systemHealth === 'healthy'
              ? 'bg-emerald-500'
              : systemHealth === 'degraded'
                ? 'bg-amber-500'
                : 'bg-red-500'
              }`}></div>
            <span className={`text-sm font-medium ${systemHealth === 'healthy'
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

        {/* Backend API Control Panel (only in live mode) */}
        {!useMockData && (
          <div className="bg-[#11151f] border border-emerald-500/20 rounded-lg overflow-hidden mb-8">
            <button
              onClick={() => setIsControlPanelExpanded(!isControlPanelExpanded)}
              className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-medium text-emerald-400">Backend API Control Panel</span>
                <span className="text-xs text-gray-500">(Test Real APIs)</span>
              </div>
              {isControlPanelExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              )}
            </button>
            {isControlPanelExpanded && (
              <div className="border-t border-white/5 p-6 bg-black/30">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {/* Trigger Incident Button */}
                  <button
                    onClick={triggerIncident}
                    disabled={isLoadingAction}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg hover:bg-red-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-red-400 font-medium">
                      {isLoadingAction ? 'Triggering...' : 'Trigger Incident'}
                    </span>
                  </button>

                  {/* Fetch System Health Button */}
                  <button
                    onClick={fetchSystemHealth}
                    disabled={isLoadingAction}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-500/10 border border-blue-500/30 rounded-lg hover:bg-blue-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Activity className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-blue-400 font-medium">
                      {isLoadingAction ? 'Checking...' : 'Check Health'}
                    </span>
                  </button>

                  {/* Fetch Analytics Button */}
                  <button
                    onClick={fetchAnalytics}
                    disabled={isLoadingAction}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-500/10 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <BarChart3 className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-purple-400 font-medium">
                      {isLoadingAction ? 'Loading...' : 'Fetch Analytics'}
                    </span>
                  </button>

                  {/* Refresh Incidents Button */}
                  <button
                    onClick={fetchIncidents}
                    disabled={isLoadingAction}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RefreshCw className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm text-emerald-400 font-medium">
                      {isLoadingAction ? 'Refreshing...' : 'Refresh Incidents'}
                    </span>
                  </button>
                </div>

                {/* Backend Health Status */}
                {backendHealth && (
                  <div className="bg-black/50 border border-white/5 rounded-lg p-4 mb-4">
                    <div className="text-xs text-gray-500 mb-2">Backend Health Status</div>
                    <div className="font-mono text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${backendHealth.redis?.status === 'connected' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                        <span className="text-gray-400">Redis: {backendHealth.redis?.status || 'unknown'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${backendHealth.kafka?.status === 'connected' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                        <span className="text-gray-400">Kafka: {backendHealth.kafka?.status || 'unknown'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${backendHealth.clickhouse?.status === 'connected' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                        <span className="text-gray-400">ClickHouse: {backendHealth.clickhouse?.status || 'unknown'}</span>
                      </div>
                      <div className="text-gray-600 mt-2">Uptime: {backendHealth.uptime || 'N/A'}</div>
                    </div>
                  </div>
                )}

                {/* Analytics Data */}
                {analytics && (
                  <div className="bg-black/50 border border-white/5 rounded-lg p-4">
                    <div className="text-xs text-gray-500 mb-2">Analytics Summary (Last 24h)</div>
                    <div className="font-mono text-xs space-y-1">
                      <div className="text-gray-400">Total Incidents: {analytics.totalIncidents || 0}</div>
                      <div className="text-gray-400">Resolved: {analytics.resolvedIncidents || 0}</div>
                      <div className="text-gray-400">MTTR: {analytics.mttr ? `${Math.round(analytics.mttr)}s` : 'N/A'}</div>
                      <div className="text-gray-400">Success Rate: {analytics.autoResolutionRate ? `${Math.round(analytics.autoResolutionRate)}%` : 'N/A'}</div>
                    </div>
                  </div>
                )}

                {/* Custom API Monitoring Section */}
                <div className="border-t border-white/5 pt-6 mt-6">
                  <div className="text-xs text-gray-400 mb-3 font-medium">🎯 Monitor Custom API</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customApiUrl}
                      onChange={(e) => setCustomApiUrl(e.target.value)}
                      placeholder="https://api.example.com/health"
                      className="flex-1 px-3 py-2 bg-black/30 border border-white/10 rounded text-gray-300 text-sm focus:outline-none focus:border-emerald-500/50 font-mono"
                    />
                    <button
                      onClick={setMonitoringTarget}
                      disabled={isLoadingAction || !customApiUrl}
                      className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-emerald-400 text-sm font-medium whitespace-nowrap"
                    >
                      {isLoadingAction ? 'Setting...' : 'Set Target'}
                    </button>
                  </div>
                  <p className="text-gray-600 text-xs mt-2">
                    Enter any API URL to monitor. Backend will check it every 10 seconds.
                  </p>
                </div>

                {/* Custom API Monitoring Section */}
                <div className="border-t border-white/5 pt-6 mt-6">
                  <div className="text-xs text-gray-400 mb-3 font-medium">🎯 Monitor Custom API</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customApiUrl}
                      onChange={(e) => setCustomApiUrl(e.target.value)}
                      placeholder="https://api.example.com/health"
                      className="flex-1 px-3 py-2 bg-black/30 border border-white/10 rounded text-gray-300 text-sm focus:outline-none focus:border-emerald-500/50 font-mono"
                    />
                    <button
                      onClick={setMonitoringTarget}
                      disabled={isLoadingAction || !customApiUrl}
                      className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-emerald-400 text-sm font-medium whitespace-nowrap"
                    >
                      {isLoadingAction ? 'Setting...' : 'Set Target'}
                    </button>
                  </div>
                  <p className="text-gray-600 text-xs mt-2">
                    Enter any API URL to monitor. Backend will check it every 10 seconds.
                  </p>
                </div>

                <div className="mt-4 text-xs text-gray-600">
                  💡 Tip: Click "Trigger Incident" to simulate a critical incident and watch OpsGuardian auto-heal it in real-time!
                </div>
              </div>
            )}
          </div>
        )}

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


