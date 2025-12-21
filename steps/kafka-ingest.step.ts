/**
 * Kafka Ingestion Step
 *
 * Consumes system logs from Kafka topic 'system-logs' and emits incidents.
 * Falls back to simulation mode if Kafka is unavailable (for local dev).
 */

import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import type { IncidentData } from './types';

const inputSchema = z.object({
  logData: z.any().optional(),
});

export const config: EventConfig = {
  name: 'KafkaIngest',
  type: 'event',
  description: 'Ingests system logs from Kafka with graceful fallback to simulation',
  subscribes: ['kafka.message.received'],
  emits: ['incident.detected'],
  input: inputSchema,
};

// Kafka configuration from environment
const KAFKA_BROKERS = process.env.KAFKA_BROKERS?.split(',') || ['localhost:9092'];
const KAFKA_TOPIC = process.env.KAFKA_TOPIC || 'system-logs';
const KAFKA_GROUP_ID = process.env.KAFKA_GROUP_ID || 'opsguardian-consumer';
const SIMULATION_MODE = process.env.KAFKA_SIMULATION_MODE === 'true';

// Aiven SSL/SASL configuration
const KAFKA_SSL = process.env.KAFKA_SSL === 'true';
const KAFKA_SASL_MECHANISM = process.env.KAFKA_SASL_MECHANISM || 'PLAIN';
const KAFKA_SASL_USERNAME = process.env.KAFKA_SASL_USERNAME;
const KAFKA_SASL_PASSWORD = process.env.KAFKA_SASL_PASSWORD;

let kafkaConsumer: Consumer | null = null;
let isKafkaAvailable = false;
let simulationInterval: NodeJS.Timeout | null = null;

/**
 * Initialize Kafka consumer with connection retry
 */
async function initializeKafka(emit: any): Promise<boolean> {
  try {
    console.log('🎡 Attempting to connect to Kafka:', KAFKA_BROKERS);

    const kafkaConfig: any = {
      clientId: 'opsguardian',
      brokers: KAFKA_BROKERS,
      connectionTimeout: 10000,
      requestTimeout: 30000,
      retry: {
        initialRetryTime: 300,
        retries: 5,
      },
    };

    // Add SSL configuration for Aiven
    if (KAFKA_SSL) {
      console.log('🔒 Enabling SSL/TLS for Kafka connection');
      kafkaConfig.ssl = {
        rejectUnauthorized: false, // Accept self-signed certificates from Aiven
      };
    }

    // Add SASL authentication for Aiven
    if (KAFKA_SASL_USERNAME && KAFKA_SASL_PASSWORD) {
      console.log('🔐 Enabling SASL authentication for Kafka');
      kafkaConfig.sasl = {
        mechanism: KAFKA_SASL_MECHANISM as any,
        username: KAFKA_SASL_USERNAME,
        password: KAFKA_SASL_PASSWORD,
      };
    }

    const kafka = new Kafka(kafkaConfig);

    kafkaConsumer = kafka.consumer({ 
      groupId: KAFKA_GROUP_ID,
      sessionTimeout: 30000,
    });

    // Connect with timeout
    await Promise.race([
      kafkaConsumer.connect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      ),
    ]);

    await kafkaConsumer.subscribe({ 
      topic: KAFKA_TOPIC, 
      fromBeginning: false 
    });

    // Start consuming messages
    await kafkaConsumer.run({
      eachMessage: async ({ topic, partition, message }: EachMessagePayload) => {
        try {
          const logData = JSON.parse(message.value?.toString() || '{}');
          console.log(`📨 Kafka message received from ${topic}:`, logData);

          // Check if log contains error indicators
          if (isErrorLog(logData)) {
            const incident: IncidentData = {
              id: `kafka-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              serviceId: logData.service || 'unknown-service',
              type: classifyError(logData),
              severity: logData.severity || 'high',
              detectedAt: new Date().toISOString(),
              metadata: {
                source: 'kafka',
                topic,
                partition,
                rawLog: logData,
              },
            };

            console.log('🚨 Incident detected from Kafka log:', incident.id);
            emit('incident.detected', incident);
          }
        } catch (error) {
          console.error('❌ Error processing Kafka message:', error);
        }
      },
    });

    console.log('✅ Kafka consumer connected successfully');
    isKafkaAvailable = true;
    return true;

  } catch (error: any) {
    console.warn('⚠️  Kafka not detected:', error.message);
    console.log('🔄 Switching to Simulation Mode for local development');
    isKafkaAvailable = false;
    return false;
  }
}

/**
 * Start simulation mode - generates mock logs every 10-30 seconds
 */
function startSimulationMode(emit: any) {
  console.log('🎭 Starting Kafka Simulation Mode');
  
  const mockServices = ['api-gateway', 'auth-service', 'payment-service', 'user-service'];
  const mockErrors = ['OutOfMemoryError', 'ConnectionTimeout', 'DatabaseError', 'RateLimitExceeded'];
  
  simulationInterval = setInterval(() => {
    // 30% chance of generating an error log
    if (Math.random() < 0.3) {
      const mockLog = {
        timestamp: new Date().toISOString(),
        service: mockServices[Math.floor(Math.random() * mockServices.length)],
        level: 'ERROR',
        message: mockErrors[Math.floor(Math.random() * mockErrors.length)],
        severity: Math.random() > 0.5 ? 'high' : 'critical',
        metadata: {
          cpu: Math.random() * 100,
          memory: Math.random() * 100,
        },
      };

      console.log('🎭 Simulated Kafka log:', mockLog);

      const incident: IncidentData = {
        id: `sim-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        serviceId: mockLog.service,
        type: 'simulated_error',
        severity: mockLog.severity as 'high' | 'critical',
        detectedAt: mockLog.timestamp,
        metadata: {
          source: 'simulation',
          rawLog: mockLog,
        },
      };

      emit('incident.detected', incident);
    }
  }, Math.random() * 20000 + 10000); // Random interval 10-30 seconds
}

/**
 * Check if log indicates an error
 */
function isErrorLog(log: any): boolean {
  return (
    log.level === 'ERROR' ||
    log.level === 'CRITICAL' ||
    log.severity === 'high' ||
    log.severity === 'critical' ||
    log.message?.toLowerCase().includes('error') ||
    log.message?.toLowerCase().includes('exception') ||
    log.message?.toLowerCase().includes('failed')
  );
}

/**
 * Classify error type from log data
 */
function classifyError(log: any): string {
  const message = log.message?.toLowerCase() || '';
  
  if (message.includes('memory') || message.includes('oom')) return 'high_memory';
  if (message.includes('cpu') || message.includes('timeout')) return 'high_cpu';
  if (message.includes('slow') || message.includes('latency')) return 'slow_response';
  if (message.includes('database') || message.includes('connection')) return 'database_error';
  
  return 'unknown_error';
}

export const handler: Handlers['KafkaIngest'] = async (_input, { emit, logger }) => {
  // Force simulation mode if explicitly set
  if (SIMULATION_MODE) {
    logger.info('🎭 KAFKA_SIMULATION_MODE=true, using simulation');
    startSimulationMode(emit);
    return;
  }

  // Try to connect to Kafka
  const connected = await initializeKafka(emit);

  if (!connected) {
    // Fallback to simulation mode
    logger.warn('Kafka unavailable, using simulation mode');
    startSimulationMode(emit);
    return;
  }

  logger.info(`Connected to Kafka: ${KAFKA_BROKERS.join(', ')}`);
};

// Cleanup on shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down Kafka consumer...');
  if (simulationInterval) clearInterval(simulationInterval);
  if (kafkaConsumer) await kafkaConsumer.disconnect();
});

