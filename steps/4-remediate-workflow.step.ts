import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import type { RemediationPlan, IncidentState } from './types';

/**
 * Step 4: Remediate Workflow (The Muscle - Durable)
 * 
 * This is the MOST CRITICAL step for the hackathon demo.
 * It demonstrates:
 * - Durability: Survives server crashes during execution
 * - Idempotency: Can be safely retried without duplicate actions
 * - State Management: Tracks execution progress
 * - Real-time Streaming: Updates dashboard with command execution
 * 
 * HACKATHON DEMO TIP:
 * Kill the server (Ctrl+C) during the 10-second wait to prove durability!
 * When the server restarts, this step will resume from where it left off.
 */

const inputSchema = z.object({
  incidentId: z.string(),
  serviceId: z.string(),
  rootCause: z.string(),
  action: z.enum(['RESTART_POD', 'CLEAR_CACHE', 'SCALE_UP']),
  confidence: z.number(),
});

export const config: EventConfig = {
  name: 'RemediateWorkflow',
  type: 'event',
  description: 'Durable workflow for executing remediation actions with idempotency',
  subscribes: ['remediation.plan'],
  emits: ['verify.fix'],
  input: inputSchema,
  flows: ['ops-guardian'],
};

export const handler: Handlers['RemediateWorkflow'] = async (input, { emit, logger, state, streams }) => {
  const { incidentId, serviceId, rootCause, action, confidence } = input;
  
  logger.info('💪 Remediation workflow started', {
    incidentId,
    serviceId,
    action,
    confidence: `${(confidence * 100).toFixed(0)}%`,
  });
  
  // ═══════════════════════════════════════════════════════════════
  // IDEMPOTENCY CHECK (STATE)
  // ═══════════════════════════════════════════════════════════════
  // Before doing anything, check if this incident is already being processed
  const currentState = await state.get<IncidentState>('incidents', incidentId);
  
  if (currentState?.status === 'EXECUTING') {
    logger.warn('⚠️ Workflow resumed after crash. Skipping duplicate execution.', {
      incidentId,
      serviceId,
      previousStatus: currentState.status,
    });
    
    // Skip directly to the wait phase - the action was already initiated
    logger.info('⏭️ Jumping to verification phase...', { incidentId });
  } else {
    // ═══════════════════════════════════════════════════════════════
    // FIRST TIME EXECUTION
    // ═══════════════════════════════════════════════════════════════
    logger.info('🆕 Initiating new remediation', { incidentId, serviceId, action });
    
    // Update state to EXECUTING to track progress
    await state.set<IncidentState>('incidents', incidentId, {
      incidentId,
      serviceId,
      status: 'EXECUTING',
      detectedAt: currentState?.detectedAt || new Date().toISOString(),
      action,
    });
    
    logger.info('💾 State updated to EXECUTING', { incidentId });
    
    // ═══════════════════════════════════════════════════════════════
    // STREAM (TERMINAL): Show command being executed
    // ═══════════════════════════════════════════════════════════════
    const command = `kubectl rollout restart deployment/${serviceId}`;
    
    await streams.dashboard.set('terminal', incidentId, {
      id: incidentId,
      channel: 'terminal',
      message: `> Executing: ${command}`,
      timestamp: new Date().toISOString(),
      metadata: {
        incidentId,
        serviceId,
        action,
        command,
      },
    });
    
    logger.info('📡 Dashboard terminal updated', { incidentId, command });
    logger.info(`🔧 Executing: ${command}`, { incidentId });
  }
  
  // ═══════════════════════════════════════════════════════════════
  // DURABILITY WAIT (10 seconds)
  // ═══════════════════════════════════════════════════════════════
  // HACKATHON DEMO TIP: Kill the server terminal (Ctrl+C) right here 
  // during the 10s wait to prove durability on restart!
  // ═══════════════════════════════════════════════════════════════
  
  logger.warn('⏳ Simulating server restart (10 seconds)...', { incidentId });
  logger.warn('🎯 HACKATHON DEMO TIP: Kill the server NOW (Ctrl+C) to test durability!', { incidentId });
  logger.warn('🔄 When you restart, this workflow will resume automatically!', { incidentId });
  
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  // ═══════════════════════════════════════════════════════════════
  // POST-EXECUTION: Emit verification event
  // ═══════════════════════════════════════════════════════════════
  
  logger.info('✅ Remediation action completed', { incidentId, serviceId, action });
  
  // Emit verify.fix event to trigger health check
  await emit({
    topic: 'verify.fix',
    data: {
      incidentId,
      serviceId,
      action,
    },
  });
  
  logger.info('📤 Verification event emitted', { incidentId });
};

