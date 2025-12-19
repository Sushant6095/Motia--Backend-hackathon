import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';

const inputSchema = z.object({
  incidentId: z.string(),
  action: z.string(),
  target: z.string(),
  diagnosis: z.string(),
  timestamp: z.string(),
});

export const config: EventConfig = {
  name: 'RemediateIncident',
  type: 'event',
  description: 'Durable workflow for executing remediation actions with idempotency',
  subscribes: ['fix.approved'],
  emits: [],
  input: inputSchema,
};

export const handler: Handlers['RemediateIncident'] = async (input, { logger, state, streams }) => {
  const { incidentId, action, target, diagnosis } = input;
  
  logger.info('Remediation workflow started', { incidentId, action, target });
  
  // **DURABILITY & IDEMPOTENCY CHECK**
  // Check if this remediation is already in progress
  const stateKey = `fix-${target}`;
  const currentStatus = await state.get<string>('remediation-status', stateKey);
  
  if (currentStatus === 'rebooting') {
    logger.info('Resuming remediation after server restart...', { 
      incidentId, 
      target,
      previousStatus: currentStatus 
    });
    // Skip to the wait phase - the action was already initiated
  } else {
    // First time executing this remediation
    logger.info('Initiating new remediation', { incidentId, target, action });
    
    // Set state to 'rebooting' to track progress
    await state.set('remediation-status', stateKey, 'rebooting');
    
    // Stream status update
    logger.info('Status update: executing', { incidentId, action, target });
    
    // Simulate cloud command execution
    logger.info(`Executing kubectl restart pod ${target}...`, { incidentId, target });
    logger.info(`Command: kubectl rollout restart deployment/${target}`, { incidentId });
  }
  
  // **THE DURABILITY TEST**
  // This timeout simulates a long-running operation
  // KILL THE SERVER HERE TO TEST RECOVERY
  // When the server restarts, this step will resume from the state check above
  logger.info('Waiting for remediation to complete (10 seconds)...', { incidentId, target });
  logger.warn('⚠️  DURABILITY TEST: Kill the server now to test recovery! ⚠️', { incidentId });
  
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  // After successful completion, update state to 'healthy'
  await state.set('remediation-status', stateKey, 'healthy');
  
  logger.info('Remediation completed successfully', { 
    incidentId, 
    target,
    action,
    finalStatus: 'healthy'
  });
  
  // Stream final status update
  logger.info('Status update: resolved', { incidentId, target });
  
  // Clean up old state after a delay (optional - for demo purposes)
  // In production, you might want to keep this for audit trails
  setTimeout(async () => {
    await state.delete('remediation-status', stateKey);
    logger.info('Cleaned up remediation state', { incidentId, target });
  }, 5000);
};

