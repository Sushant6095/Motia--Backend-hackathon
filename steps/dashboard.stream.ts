import { StreamConfig } from 'motia';
import { z } from 'zod';

/**
 * Dashboard Stream for OpsGuardian
 * 
 * This stream provides real-time updates to the dashboard UI with three channels:
 * - alerts: Active incident alerts
 * - ai_status: AI reasoning status messages
 * - terminal: Command execution logs
 */

export const dashboardDataSchema = z.object({
  id: z.string(),
  channel: z.enum(['alerts', 'ai_status', 'terminal']),
  message: z.string(),
  timestamp: z.string(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export type DashboardData = z.infer<typeof dashboardDataSchema>;

export const config: StreamConfig = {
  name: 'dashboard',
  schema: dashboardDataSchema,
  baseConfig: { storageType: 'default' },
};

