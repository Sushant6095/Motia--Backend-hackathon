import { CronConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { TelemetryData } from './types';

/**
 * Step 1: Monitor Health (The Heartbeat)
 * 
 * This cron step runs every 10 seconds to simulate polling a critical service.
 * It generates mock telemetry data and emits it for incident detection.
 */

const telemetrySchema = z.object({
  serviceId: z.string(),
  metric: z.enum(['latency', 'error_rate', 'cpu']),
  value: z.number(),
  timestamp: z.number(),
});

export const config: CronConfig = {
  name: 'MonitorHealth',
  type: 'cron',
  description: 'Monitors service health by polling metrics every 10 seconds',
  // DISABLED: Using real Kafka logs instead of mock data
  cron: '0 0 1 1 *', // Disabled (runs only on Jan 1st at midnight)
  emits: ['telemetry.collected'],
  flows: ['ops-guardian'],
};

export const handler: Handlers['MonitorHealth'] = async ({ emit, logger }) => {
  // Simulate polling the payment-gateway service
  const serviceId = 'payment-gateway';
  
  // Generate mock latency between 50ms and 800ms
  // Higher values (>400ms) will trigger incidents
  const latency = Math.floor(Math.random() * 750) + 50;
  
  const telemetryData: TelemetryData = {
    serviceId,
    metric: 'latency',
    value: latency,
    timestamp: Date.now(),
  };
  
  logger.info('📊 Health check completed', {
    serviceId,
    metric: 'latency',
    value: `${latency}ms`,
    status: latency > 400 ? '⚠️ DEGRADED' : '✅ HEALTHY',
  });
  
  // Emit telemetry data for incident detection
  await emit({
    topic: 'telemetry.collected',
    data: telemetryData,
  });
};

