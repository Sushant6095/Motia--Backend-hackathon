/**
 * Simulate Incident API (Demo Only)
 * 
 * Demo-only endpoint for testing the self-healing workflow.
 * Emits the same event as POST /incidents to trigger the full workflow.
 * 
 * SECURITY: Only enabled when NODE_ENV !== "production"
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';

const bodySchema = z.object({
  service: z.string().optional().default('demo-service'),
  severity: z.enum(['warning', 'critical']).optional().default('warning'),
});

export const config: ApiRouteConfig = {
  name: 'SimulateIncident',
  type: 'api',
  path: '/simulate/incident',
  method: 'POST',
  description: 'Demo-only endpoint to simulate incidents (disabled in production)',
  emits: ['incident.detected'],
  bodySchema,
  responseSchema: {
    202: z.object({
      status: z.string(),
      incidentId: z.string(),
      message: z.string(),
    }),
    403: z.object({ error: z.string() }),
    400: z.object({ error: z.string() }),
  },
};

export const handler: Handlers['SimulateIncident'] = async (req, { emit, logger }) => {
  try {
    // Security guard: Only allow in non-production environments
    const isProduction = process.env.NODE_ENV === 'production';
    
    if (isProduction) {
      logger.warn('Simulate incident endpoint called in production - BLOCKED');
      return {
        status: 403,
        body: { 
          error: 'Simulate endpoint is disabled in production environment',
        },
      };
    }

    const { service, severity } = bodySchema.parse(req.body);
    
    // Generate a unique incident ID
    const incidentId = `incident-sim-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    logger.info('Simulating incident', { incidentId, service, severity });
    
    // Emit the same event as the real incident ingestion endpoint
    await emit({
      topic: 'incident.detected',
      data: {
        incidentId,
        serviceName: service,
        severity,
        message: `Simulated ${severity} incident for demo purposes`,
        timestamp: new Date().toISOString(),
      },
    });
    
    logger.info('Simulated incident emitted', { incidentId });
    
    return {
      status: 202,
      body: {
        status: 'simulated',
        incidentId,
        message: `Simulated ${severity} incident for ${service}. Watch the dashboard for autonomous resolution.`,
      },
    };

  } catch (error: any) {
    logger.error('Failed to simulate incident', { error: error.message });
    return {
      status: 400,
      body: { error: 'Invalid simulation request' },
    };
  }
};

