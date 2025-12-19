import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';

const inputSchema = z.object({
  incidentId: z.string(),
  serviceName: z.string(),
  severity: z.enum(['critical', 'warning', 'info']),
  message: z.string(),
  timestamp: z.string(),
});

export const config: EventConfig = {
  name: 'AnalyzeIncident',
  type: 'event',
  description: 'AI-powered incident analysis and decision making',
  subscribes: ['incident.detected'],
  emits: ['fix.approved'],
  input: inputSchema,
};

export const handler: Handlers['AnalyzeIncident'] = async (input, { emit, logger, streams }) => {
  const { incidentId, serviceName, severity, message } = input;
  
  logger.info('Starting AI analysis', { incidentId, serviceName, severity });
  
  // Stream status update to show real-time progress
  // Note: This requires a stream to be configured, but for demo purposes we'll log it
  logger.info('Status update: analyzing', { incidentId });
  
  // Simulate AI analysis delay (2 seconds)
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Mock AI decision: determine fix action based on severity
  let action: string;
  let diagnosis: string;
  
  if (severity === 'critical') {
    action = 'restart';
    diagnosis = `Critical issue detected in ${serviceName}. AI recommends immediate pod restart to restore service.`;
  } else if (severity === 'warning') {
    action = 'scale';
    diagnosis = `Warning level issue in ${serviceName}. AI recommends scaling up resources.`;
  } else {
    action = 'monitor';
    diagnosis = `Info level issue in ${serviceName}. AI recommends continued monitoring.`;
  }
  
  logger.info('AI diagnosis complete', { 
    incidentId, 
    action, 
    diagnosis,
  });
  
  // Only emit fix.approved for actionable items (not just monitoring)
  if (action !== 'monitor') {
    await emit({
      topic: 'fix.approved',
      data: {
        incidentId,
        action,
        target: serviceName,
        diagnosis,
        timestamp: new Date().toISOString(),
      },
    });
    
    logger.info('Fix approved and emitted', { incidentId, action, target: serviceName });
  } else {
    logger.info('No action required, monitoring only', { incidentId });
  }
};

