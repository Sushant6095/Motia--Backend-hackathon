import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';

const bodySchema = z.object({
  serviceName: z.string().min(1, "Service name is required"),
  severity: z.enum(['critical', 'warning', 'info']),
  message: z.string().min(1, "Message is required"),
});

export const config: ApiRouteConfig = {
  name: 'IngestIncident',
  type: 'api',
  path: '/incidents',
  method: 'POST',
  description: 'Ingests incident alerts from monitoring systems',
  emits: ['incident.detected'],
  bodySchema,
  responseSchema: {
    202: z.object({
      status: z.string(),
      incidentId: z.string(),
    }),
    400: z.object({ error: z.string() }),
  },
};

export const handler: Handlers['IngestIncident'] = async (req, { emit, logger }) => {
  try {
    const { serviceName, severity, message } = bodySchema.parse(req.body);
    
    // Generate a unique incident ID
    const incidentId = `incident-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    logger.info('Incident received', { incidentId, serviceName, severity });
    
    // Emit event to trigger the AI analysis step
    await emit({
      topic: 'incident.detected',
      data: {
        incidentId,
        serviceName,
        severity,
        message,
        timestamp: new Date().toISOString(),
      },
    });
    
    logger.info('Incident emitted for analysis', { incidentId });
    
    return {
      status: 202,
      body: {
        status: 'accepted',
        incidentId,
      },
    };
  } catch (error) {
    logger.error('Failed to ingest incident', { error: error instanceof Error ? error.message : 'Unknown error' });
    return {
      status: 400,
      body: { error: 'Invalid incident data' },
    };
  }
};

