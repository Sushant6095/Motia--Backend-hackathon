/**
 * Get Incident By ID API
 * 
 * Fetches a single incident from Motia State by incidentId.
 * Returns full incident details including AI decision, remediation action, and verification result.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { IncidentState } from './types';

export const config: ApiRouteConfig = {
  name: 'GetIncidentById',
  type: 'api',
  path: '/incidents/:id',
  method: 'GET',
  description: 'Get a single incident by ID with full details',
  emits: [],
  responseSchema: {
    200: z.object({
      id: z.string(),
      service: z.string(),
      severity: z.string().optional(),
      status: z.enum(['OPEN', 'EXECUTING', 'RESOLVED']),
      detectedAt: z.string(),
      resolvedAt: z.string().optional(),
      action: z.string().optional(),
      aiDecision: z.object({
        rootCause: z.string().optional(),
        confidence: z.number().optional(),
      }).optional(),
      remediation: z.object({
        action: z.string().optional(),
        executedAt: z.string().optional(),
      }).optional(),
      verification: z.object({
        status: z.string().optional(),
        verifiedAt: z.string().optional(),
      }).optional(),
    }),
    404: z.object({ error: z.string() }),
    500: z.object({ error: z.string() }),
  },
};

export const handler: Handlers['GetIncidentById'] = async (req, { state, logger }) => {
  try {
    const incidentId = req.params.id;

    if (!incidentId) {
      return {
        status: 404,
        body: { error: 'Incident ID is required' },
      };
    }

    logger.info('Fetching incident by ID', { incidentId });

    // Fetch incident from Motia State
    const incident = await state.get<IncidentState>('incidents', incidentId);

    if (!incident) {
      logger.warn('Incident not found', { incidentId });
      return {
        status: 404,
        body: { error: `Incident not found: ${incidentId}` },
      };
    }

    // Fetch additional data from state if available
    const aiDecision = await state.get<any>('ai-decisions', incidentId).catch(() => null);
    const remediation = await state.get<any>('remediations', incidentId).catch(() => null);
    const verification = await state.get<any>('verifications', incidentId).catch(() => null);

    // Build comprehensive response
    const response = {
      id: incident.incidentId,
      service: incident.serviceId,
      status: incident.status,
      detectedAt: incident.detectedAt,
      resolvedAt: incident.resolvedAt,
      action: incident.action,
      aiDecision: aiDecision ? {
        rootCause: aiDecision.rootCause,
        confidence: aiDecision.confidence,
      } : undefined,
      remediation: remediation ? {
        action: remediation.action,
        executedAt: remediation.executedAt,
      } : undefined,
      verification: verification ? {
        status: verification.status,
        verifiedAt: verification.verifiedAt,
      } : undefined,
    };

    logger.info('Incident retrieved successfully', { incidentId });

    return {
      status: 200,
      body: response,
    };

  } catch (error: any) {
    logger.error('Error fetching incident by ID', { error: error.message });
    return {
      status: 500,
      body: { error: 'Internal server error' },
    };
  }
};

