/**
 * Real Kafka Log Producer for OpsGuardian
 * Sends realistic service logs to Kafka
 * 
 * Usage: Configure .env file with Kafka credentials, then run:
 * node kafka-log-producer.js
 */

import { Kafka } from 'kafkajs';
import dotenv from 'dotenv';

dotenv.config();

const kafka = new Kafka({
  clientId: 'opsguardian-producer',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
  ssl: process.env.KAFKA_SSL === 'true' ? {
    rejectUnauthorized: false,
  } : false,
  sasl: process.env.KAFKA_SASL_USERNAME ? {
    mechanism: 'plain',
    username: process.env.KAFKA_SASL_USERNAME,
    password: process.env.KAFKA_SASL_PASSWORD,
  } : undefined,
  connectionTimeout: 10000,
  requestTimeout: 30000,
});

const producer = kafka.producer();

// Realistic service names
const SERVICES = [
  'payment-gateway',
  'user-service',
  'order-service',
  'inventory-service',
  'notification-service',
  'api-gateway',
  'auth-service',
  'analytics-service',
];

// Log levels with weighted distribution
const LOG_LEVELS = [
  { level: 'INFO', weight: 70 },
  { level: 'WARNING', weight: 20 },
  { level: 'ERROR', weight: 10 },
];

// Sample log messages
const LOG_MESSAGES = {
  INFO: [
    'Request processed successfully',
    'Database connection established',
    'Cache hit for key',
    'User authenticated',
    'Transaction completed',
  ],
  WARNING: [
    'High latency detected',
    'Cache miss - fetching from database',
    'Retry attempt',
    'Connection pool near capacity',
    'Slow query detected',
  ],
  ERROR: [
    'Database connection failed',
    'Payment processing error',
    'Authentication failed',
    'Service timeout',
    'Memory limit exceeded',
  ],
};

function getWeightedRandom(items) {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    if (random < item.weight) {
      return item.level;
    }
    random -= item.weight;
  }
  return items[0].level;
}

function generateLog() {
  const service = SERVICES[Math.floor(Math.random() * SERVICES.length)];
  const level = getWeightedRandom(LOG_LEVELS);
  const messages = LOG_MESSAGES[level];
  const message = messages[Math.floor(Math.random() * messages.length)];
  
  return {
    timestamp: new Date().toISOString(),
    service,
    level,
    message,
    latency: Math.floor(Math.random() * 500) + 50,
    requestId: `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  };
}

async function produceLog() {
  const log = generateLog();
  
  await producer.send({
    topic: 'system-logs',
    messages: [
      {
        key: log.service,
        value: JSON.stringify(log),
      },
    ],
  });
  
  const emoji = log.level === 'ERROR' ? '🔴' : log.level === 'WARNING' ? '🟡' : '🟢';
  console.log(`${emoji} [${log.level}] ${log.service}: ${log.message} (${log.latency}ms)`);
}

async function startProducer() {
  try {
    console.log('🔌 Connecting to Kafka...');
    await producer.connect();
    console.log('✅ Connected to Kafka');
    console.log('📨 Starting log production (Ctrl+C to stop)...\n');
    
    // Produce logs every 2 seconds
    setInterval(async () => {
      try {
        await produceLog();
      } catch (error) {
        console.error('❌ Error producing log:', error.message);
      }
    }, 2000);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down producer...');
  await producer.disconnect();
  process.exit(0);
});

startProducer();

