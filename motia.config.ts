import { config } from 'motia'
import endpointPlugin from '@motiadev/plugin-endpoint/plugin'
import logsPlugin from '@motiadev/plugin-logs/plugin'
import observabilityPlugin from '@motiadev/plugin-observability/plugin'
import statesPlugin from '@motiadev/plugin-states/plugin'
// import bullmqPlugin from '@motiadev/plugin-bullmq/plugin' // Disabled for local dev (requires Redis)

export default config({
  plugins: [
    observabilityPlugin,
    statesPlugin,      // In-memory state for local dev
    endpointPlugin,    // API endpoints
    logsPlugin,        // Logging
    // bullmqPlugin,   // Commented out - uncomment when Redis is available
  ],
  redis: undefined, // Completely disable Redis
})
