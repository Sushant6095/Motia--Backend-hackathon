/**
 * Shared types for OpsGuardian Closed-Loop Self-Healing Architecture
 */

export interface TelemetryData {
  serviceId: string;
  metric: 'latency' | 'error_rate' | 'cpu';
  value: number;
  timestamp: number;
}

export interface IncidentData {
  incidentId: string;
  serviceId: string;
  severity: 'critical' | 'warning';
  detectedAt: string;
  metric: string;
  value: number;
}

export interface RemediationPlan {
  incidentId: string;
  serviceId: string;
  rootCause: string;
  action: 'RESTART_POD' | 'CLEAR_CACHE' | 'SCALE_UP';
  confidence: number;
}

export interface IncidentState {
  incidentId: string;
  serviceId: string;
  status: 'OPEN' | 'EXECUTING' | 'RESOLVED';
  detectedAt: string;
  resolvedAt?: string;
  action?: string;
}

