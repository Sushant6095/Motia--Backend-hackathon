import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { IncidentData, RemediationPlan } from './types';

/**
 * Step 3: AI Reasoning (The Brain)
 * 
 * This event step receives incident data and simulates AI-powered analysis.
 * It:
 * - Updates the dashboard stream to show AI is analyzing
 * - Simulates async AI processing (2-second delay)
 * - Generates a remediation plan based on severity
 * - Updates the dashboard with the AI decision
 * - Emits a remediation.plan event
 */

const inputSchema = z.object({
  incidentId: z.string(),
  serviceId: z.string(),
  severity: z.enum(['critical', 'warning']),
  detectedAt: z.string(),
  metric: z.string(),
  value: z.number(),
});

export const config: EventConfig = {
  name: 'AIReasoning',
  type: 'event',
  description: 'AI-powered incident analysis and remediation planning',
  subscribes: ['incident.created'],
  emits: ['remediation.plan'],
  input: inputSchema,
  flows: ['ops-guardian'],
};

export const handler: Handlers['AIReasoning'] = async (input, { emit, logger, streams }) => {
  const { incidentId, serviceId, severity, metric, value } = input;
  
  logger.info('🧠 AI analysis started', { incidentId, serviceId, severity });
  
  // STREAM: Update dashboard to show AI is analyzing
  await streams.dashboard.set('ai_status', incidentId, {
    id: incidentId,
    channel: 'ai_status',
    message: `🧠 AI is analyzing logs for service ${serviceId}...`,
    timestamp: new Date().toISOString(),
    metadata: { incidentId, serviceId, status: 'analyzing' },
  });
  
  logger.info('📡 Dashboard updated: AI analyzing', { incidentId });
  
  // Simulate async AI operation (2 seconds)
  logger.info('⏳ Running AI inference...', { incidentId });
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Mock AI decision based on severity
  let action: 'RESTART_POD' | 'CLEAR_CACHE' | 'SCALE_UP';
  let rootCause: string;
  let confidence: number;
  
  if (severity === 'critical') {
    action = 'RESTART_POD';
    rootCause = `Critical latency spike detected (${value}ms). Analysis indicates memory leak or deadlock in ${serviceId}.`;
    confidence = 0.99;
  } else {
    action = 'SCALE_UP';
    rootCause = `Elevated latency detected (${value}ms). Analysis suggests increased load on ${serviceId}.`;
    confidence = 0.87;
  }
  
  logger.info('✅ AI analysis complete', {
    incidentId,
    action,
    rootCause,
    confidence: `${(confidence * 100).toFixed(0)}%`,
  });
  
  // STREAM: Update dashboard with AI decision
  await streams.dashboard.set('ai_status', incidentId, {
    id: incidentId,
    channel: 'ai_status',
    message: `💡 Plan generated: ${action.replace('_', ' ')} (${(confidence * 100).toFixed(0)}% confidence)`,
    timestamp: new Date().toISOString(),
    metadata: {
      incidentId,
      serviceId,
      action,
      rootCause,
      confidence,
      status: 'plan_ready',
    },
  });
  
  logger.info('📡 Dashboard updated: AI plan ready', { incidentId, action });
  
  // Emit remediation plan
  const remediationPlan: RemediationPlan = {
    incidentId,
    serviceId,
    rootCause,
    action,
    confidence,
  };
  
  await emit({
    topic: 'remediation.plan',
    data: remediationPlan,
  });
  
  logger.info('📤 Remediation plan emitted', { incidentId, action });
};

