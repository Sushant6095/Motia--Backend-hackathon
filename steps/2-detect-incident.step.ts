import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { TelemetryData, IncidentData, IncidentState } from './types';

/**
 * Step 2: Detect Incident (The Guard)
 * 
 * This event step receives telemetry data and applies threshold logic
 * to detect incidents. When an incident is detected, it:
 * - Creates a unique incident ID
 * - Stores incident state in Motia State
 * - Updates the dashboard stream with an active alert
 * - Emits an incident.created event for AI analysis
 */

const inputSchema = z.object({
  serviceId: z.string(),
  metric: z.enum(['latency', 'error_rate', 'cpu']),
  value: z.number(),
  timestamp: z.number(),
});

export const config: EventConfig = {
  name: 'DetectIncident',
  type: 'event',
  description: 'Detects incidents based on telemetry thresholds',
  subscribes: ['telemetry.collected'],
  emits: ['incident.created'],
  input: inputSchema,
  flows: ['ops-guardian'],
};

export const handler: Handlers['DetectIncident'] = async (input, { emit, logger, state, streams }) => {
  const { serviceId, metric, value, timestamp } = input;
  
  // Threshold logic: latency > 400ms triggers an incident
  const threshold = 400;
  const isIncident = metric === 'latency' && value > threshold;
  
  if (!isIncident) {
    logger.info('✅ Telemetry within normal range', { serviceId, metric, value });
    return;
  }
  
  // Generate unique incident ID
  const incidentId = `INC-${Date.now()}`;
  const detectedAt = new Date().toISOString();
  
  // Determine severity based on how far over threshold
  const severity: 'critical' | 'warning' = value > 600 ? 'critical' : 'warning';
  
  logger.warn('🚨 INCIDENT DETECTED', {
    incidentId,
    serviceId,
    severity,
    metric,
    value: `${value}ms`,
    threshold: `${threshold}ms`,
  });
  
  // Create incident state in Motia State
  const incidentState: IncidentState = {
    incidentId,
    serviceId,
    status: 'OPEN',
    detectedAt,
  };
  
  await state.set('incidents', incidentId, incidentState);
  logger.info('💾 Incident state saved', { incidentId, status: 'OPEN' });
  
  // Update dashboard stream with active alert
  await streams.dashboard.set('alerts', incidentId, {
    id: incidentId,
    channel: 'alerts',
    message: `🚨 ${severity.toUpperCase()}: ${serviceId} latency at ${value}ms (threshold: ${threshold}ms)`,
    timestamp: detectedAt,
    metadata: {
      incidentId,
      serviceId,
      severity,
      metric,
      value,
    },
  });
  
  logger.info('📡 Dashboard stream updated with alert', { incidentId });
  
  // Emit incident.created event for AI analysis
  const incidentData: IncidentData = {
    incidentId,
    serviceId,
    severity,
    detectedAt,
    metric,
    value,
  };
  
  await emit({
    topic: 'incident.created',
    data: incidentData,
  });
  
  logger.info('📤 Incident emitted for AI analysis', { incidentId });
};

