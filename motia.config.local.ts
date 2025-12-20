import { defineConfig } from '@motiadev/core'
import endpointPlugin from '@motiadev/plugin-endpoint/plugin'
import logsPlugin from '@motiadev/plugin-logs/plugin'
import observabilityPlugin from '@motiadev/plugin-observability/plugin'
import statesPlugin from '@motiadev/plugin-states/plugin'

/**
 * Local Development Configuration (No Redis/BullMQ)
 * 
 * This config removes BullMQ plugin to avoid Redis dependency for local dev.
 * Events will use in-memory processing instead of Redis queues.
 * 
 * To use this config:
 * 1. Rename this file to motia.config.ts
 * 2. Or set environment variable: MOTIA_CONFIG=motia.config.local.ts
 */
export default defineConfig({
  plugins: [
    observabilityPlugin,
    statesPlugin,      // In-memory state for local dev
    endpointPlugin,    // API endpoints
    logsPlugin,        // Logging
    // bullmqPlugin removed - no Redis needed
  ],
})

