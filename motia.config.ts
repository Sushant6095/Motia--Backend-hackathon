import { config } from 'motia'
import endpointPlugin from '@motiadev/plugin-endpoint/plugin'
import logsPlugin from '@motiadev/plugin-logs/plugin'
import observabilityPlugin from '@motiadev/plugin-observability/plugin'

// LOCAL DEV CONFIG - NO REDIS (Windows fix)
export default config({
  plugins: [
    observabilityPlugin,
    endpointPlugin,
    logsPlugin,
  ],
  // Completely disable Redis - use in-memory storage
  redis: undefined as any,
})
