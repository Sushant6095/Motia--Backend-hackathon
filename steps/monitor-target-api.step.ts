import { CronConfig, Handlers } from 'motia';
import { z } from 'zod';

/**
 * Monitor Target API (Cron Step)
 * 
 * This cron step runs every 10 seconds to check the custom API URL set by the user.
 * It measures latency, status code, and streams results to the dashboard.
 */

export const config: CronConfig = {
    name: 'MonitorTargetAPI',
    type: 'cron',
    description: 'Monitors custom API URL set by user every 10 seconds',
    cron: '*/10 * * * * *', // Every 10 seconds
    emits: ['monitoring.check'],
    flows: ['ops-guardian'],
};

export const handler: Handlers['MonitorTargetAPI'] = async ({ emit, logger, state, streams }) => {
    // Get the target URL from state
    const target = await state.get<{ url: string; setAt: string }>('monitoring', 'target');

    if (!target || !target.url) {
        // No target set, skip monitoring
        return;
    }

    const { url } = target;
    const startTime = Date.now();

    try {
        logger.info('Checking custom API', { url });

        // Fetch the URL with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

        const response = await fetch(url, {
            method: 'GET',
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const latency = Date.now() - startTime;
        const status = response.status;
        const statusText = response.statusText;

        logger.info('API check completed', { url, status, latency: `${latency}ms` });

        // Stream to dashboard terminal
        await streams.dashboard.set('terminal', `monitor-${Date.now()}`, {
            id: `monitor-${Date.now()}`,
            channel: 'terminal',
            message: `✅ Checked ${url} → ${status} ${statusText} (${latency}ms)`,
            timestamp: new Date().toISOString(),
            metadata: {
                url,
                status,
                latency,
            },
        });

        // Emit monitoring event
        await emit({
            topic: 'monitoring.check',
            data: {
                url,
                status,
                latency,
                success: status >= 200 && status < 300,
                timestamp: new Date().toISOString(),
            },
        });

    } catch (error: any) {
        const latency = Date.now() - startTime;
        logger.error('API check failed', { url, error: error.message, latency: `${latency}ms` });

        // Stream error to dashboard terminal
        await streams.dashboard.set('terminal', `monitor-error-${Date.now()}`, {
            id: `monitor-error-${Date.now()}`,
            channel: 'terminal',
            message: `❌ Failed to check ${url} → ${error.message} (${latency}ms)`,
            timestamp: new Date().toISOString(),
            metadata: {
                url,
                error: error.message,
                latency,
            },
        });

        // Emit monitoring event with failure
        await emit({
            topic: 'monitoring.check',
            data: {
                url,
                status: 0,
                latency,
                success: false,
                error: error.message,
                timestamp: new Date().toISOString(),
            },
        });
    }
};
