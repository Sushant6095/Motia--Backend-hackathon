import { config } from 'motia'
import endpointPlugin from '@motiadev/plugin-endpoint/plugin'
import logsPlugin from '@motiadev/plugin-logs/plugin'
import observabilityPlugin from '@motiadev/plugin-observability/plugin'
import statesPlugin from '@motiadev/plugin-states/plugin'

export default config({
  // Port is set via MOTIA_PORT env var (8080)
  // Dashboard runs on port 3000
  plugins: [
    observabilityPlugin,
    statesPlugin,
    endpointPlugin,
    logsPlugin,
    // BullMQ disabled - Aiven Dragonfly TLS connection not supported by Motia's Redis config
    // Using in-memory event adapter instead
  ],
  // Use in-memory Redis for Motia framework (BullMQ events will use memory)
  // External Aiven services (Kafka, ClickHouse) will still be used by steps
  redis: {
    useMemoryServer: true, // Use in-memory Redis for Motia framework
  },
})
