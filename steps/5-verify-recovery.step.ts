import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { IncidentState } from './types';

/**
 * Step 5: Verify Recovery (The Feedback)
 * 
 * This event step performs the final health check after remediation.
 * It:
 * - Simulates a health check (1-second delay)
 * - Updates incident state to RESOLVED
 * - Updates dashboard terminal with success message
 * - Clears AI status from dashboard
 * - Completes the closed-loop self-healing cycle
 */

const inputSchema = z.object({
  incidentId: z.string(),
  serviceId: z.string(),
  action: z.enum(['RESTART_POD', 'CLEAR_CACHE', 'SCALE_UP']),
});

export const config: EventConfig = {
  name: 'VerifyRecovery',
  type: 'event',
  description: 'Verifies service recovery and closes the incident',
  subscribes: ['verify.fix'],
  emits: [],
  input: inputSchema,
  flows: ['ops-guardian'],
};

export const handler: Handlers['VerifyRecovery'] = async (input, { logger, state, streams }) => {
  const { incidentId, serviceId, action } = input;
  
  logger.info('🔍 Starting recovery verification', { incidentId, serviceId, action });
  
  // Simulate final health check (1 second)
  logger.info('⏳ Running health check...', { incidentId, serviceId });
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Assume success for demo purposes
  const healthCheckPassed = true;
  
  if (healthCheckPassed) {
    logger.info('✅ Health check PASSED', { incidentId, serviceId });
    
    // ═══════════════════════════════════════════════════════════════
    // STATE: Update incident status to RESOLVED
    // ═══════════════════════════════════════════════════════════════
    const currentState = await state.get<IncidentState>('incidents', incidentId);
    
    await state.set<IncidentState>('incidents', incidentId, {
      ...currentState!,
      status: 'RESOLVED',
      resolvedAt: new Date().toISOString(),
    });
    
    logger.info('💾 Incident state updated to RESOLVED', { incidentId });
    
    // ═══════════════════════════════════════════════════════════════
    // STREAM: Update terminal with success message
    // ═══════════════════════════════════════════════════════════════
    await streams.dashboard.set('terminal', `${incidentId}-resolved`, {
      id: `${incidentId}-resolved`,
      channel: 'terminal',
      message: `> ✅ Health Check Passed. Incident Resolved.`,
      timestamp: new Date().toISOString(),
      metadata: {
        incidentId,
        serviceId,
        action,
        status: 'resolved',
      },
    });
    
    logger.info('📡 Dashboard terminal updated: Incident resolved', { incidentId });
    
    // ═══════════════════════════════════════════════════════════════
    // STREAM: Clear AI status
    // ═══════════════════════════════════════════════════════════════
    await streams.dashboard.delete('ai_status', incidentId);
    logger.info('📡 AI status cleared from dashboard', { incidentId });
    
    // ═══════════════════════════════════════════════════════════════
    // STREAM: Clear alert after a delay (optional - for demo)
    // ═══════════════════════════════════════════════════════════════
    setTimeout(async () => {
      await streams.dashboard.delete('alerts', incidentId);
      logger.info('📡 Alert cleared from dashboard', { incidentId });
    }, 5000);
    
    logger.info('🎉 CLOSED-LOOP SELF-HEALING COMPLETE', {
      incidentId,
      serviceId,
      action,
      status: 'RESOLVED',
      message: 'Incident detected, analyzed, remediated, and verified successfully!',
    });
  } else {
    // In a real system, you might retry or escalate here
    logger.error('❌ Health check FAILED', { incidentId, serviceId });
    
    await streams.dashboard.set('terminal', `${incidentId}-failed`, {
      id: `${incidentId}-failed`,
      channel: 'terminal',
      message: `> ❌ Health Check Failed. Manual intervention required.`,
      timestamp: new Date().toISOString(),
      metadata: {
        incidentId,
        serviceId,
        action,
        status: 'failed',
      },
    });
  }
};

