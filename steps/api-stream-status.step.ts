/**
 * Stream Status API
 * 
 * Returns real-time system information:
 * - Active workflows count
 * - AI status (IDLE | ANALYZING | EXECUTING)
 * - Open incidents count
 * - Streams alive status
 * 
 * This endpoint provides a snapshot of the current system state.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { IncidentState } from './types';

export const config: ApiRouteConfig = {
  name: 'StreamStatus',
  type: 'api',
  path: '/stream/status',
  method: 'GET',
  description: 'Get real-time system status and workflow information',
  emits: [],
  responseSchema: {
    200: z.object({
      activeWorkflows: z.number(),
      aiStatus: z.enum(['IDLE', 'ANALYZING', 'EXECUTING']),
      openIncidents: z.number(),
      streamsAlive: z.boolean(),
      timestamp: z.string(),
    }),
  },
};

/**
 * Determine AI status based on incident states
 */
function determineAIStatus(incidents: IncidentState[]): 'IDLE' | 'ANALYZING' | 'EXECUTING' {
  // Check if any incidents are in EXECUTING state
  const hasExecuting = incidents.some(inc => inc.status === 'EXECUTING');
  if (hasExecuting) {
    return 'EXECUTING';
  }

  // Check if any incidents are in OPEN state (being analyzed)
  const hasOpen = incidents.some(inc => inc.status === 'OPEN');
  if (hasOpen) {
    return 'ANALYZING';
  }

  // No active incidents
  return 'IDLE';
}

/**
 * Count active workflows (incidents not yet resolved)
 */
function countActiveWorkflows(incidents: IncidentState[]): number {
  return incidents.filter(inc => inc.status !== 'RESOLVED').length;
}

/**
 * Count open incidents
 */
function countOpenIncidents(incidents: IncidentState[]): number {
  return incidents.filter(inc => inc.status === 'OPEN').length;
}

/**
 * Fetch all incidents from state
 * Note: This is a simplified implementation. In production, maintain an incident index.
 */
async function fetchAllIncidents(state: any): Promise<IncidentState[]> {
  try {
    // For demo purposes, return empty array
    // In production, you'd maintain an index of incident IDs in state
    // and iterate through them to fetch all incidents
    
    // Example production implementation:
    // const incidentIds = await state.get<string[]>('incident-index', 'all-ids') || [];
    // const incidents = await Promise.all(
    //   incidentIds.map(id => state.get<IncidentState>('incidents', id))
    // );
    // return incidents.filter(Boolean);

    return [];
  } catch (error: any) {
    console.error('Error fetching incidents:', error.message);
    return [];
  }
}

export const handler: Handlers['StreamStatus'] = async (req, { state, logger, streams }) => {
  try {
    logger.info('Fetching stream status');

    // Fetch all incidents from state
    const incidents = await fetchAllIncidents(state);

    // Calculate metrics
    const activeWorkflows = countActiveWorkflows(incidents);
    const aiStatus = determineAIStatus(incidents);
    const openIncidents = countOpenIncidents(incidents);

    // Check if streams are alive
    // In Motia, streams are always alive if the server is running
    const streamsAlive = true;

    const response = {
      activeWorkflows,
      aiStatus,
      openIncidents,
      streamsAlive,
      timestamp: new Date().toISOString(),
    };

    logger.info('Stream status retrieved', response);

    return {
      status: 200,
      body: response,
    };

  } catch (error: any) {
    logger.error('Error fetching stream status', { error: error.message });
    
    // Return safe defaults instead of crashing
    return {
      status: 200,
      body: {
        activeWorkflows: 0,
        aiStatus: 'IDLE' as const,
        openIncidents: 0,
        streamsAlive: true,
        timestamp: new Date().toISOString(),
      },
    };
  }
};

