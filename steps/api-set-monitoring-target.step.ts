/**
 * API: Set Monitoring Target
 * 
 * Allows the user to set a custom API URL to monitor.
 * The URL is stored in Motia state and will be checked by the monitor-target cron step.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';

export const config: ApiRouteConfig = {
    name: 'SetMonitoringTarget',
    type: 'api',
    path: '/monitoring/target',
    method: 'POST',
    description: 'Set a custom API URL to monitor',
    emits: [],
    bodySchema: z.object({
        url: z.string().url('Must be a valid URL'),
    }),
    responseSchema: {
        200: z.object({
            success: z.boolean(),
            message: z.string(),
            url: z.string(),
        }),
    },
};

export const handler: Handlers['SetMonitoringTarget'] = async (req, { logger, state }) => {
    const { url } = req.body;

    logger.info('Setting monitoring target', { url });

    // Store the URL in Motia state
    await state.set<{ url: string; setAt: string }>('monitoring', 'target', {
        url,
        setAt: new Date().toISOString(),
    });

    logger.info('Monitoring target set successfully', { url });

    return {
        status: 200,
        body: {
            success: true,
            message: 'Monitoring target set successfully',
            url,
        },
    };
};
