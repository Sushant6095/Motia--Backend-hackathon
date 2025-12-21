/**
 * System Health API
 * 
 * Checks connectivity to all external dependencies:
 * - Redis (cache layer)
 * - Kafka (event streaming)
 * - ClickHouse (analytics database)
 * 
 * Returns status object with uptime. Does NOT crash if dependencies are down.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';
import Redis from 'ioredis';
import { Kafka } from 'kafkajs';
import { createClient } from '@clickhouse/client';

export const config: ApiRouteConfig = {
  name: 'SystemHealth',
  type: 'api',
  path: '/system/health',
  method: 'GET',
  description: 'Check system health and connectivity to all dependencies',
  emits: [],
  responseSchema: {
    200: z.object({
      redis: z.enum(['connected', 'disconnected']),
      kafka: z.enum(['connected', 'degraded', 'disconnected']),
      clickhouse: z.enum(['connected', 'skipped', 'disconnected']),
      uptime: z.number(),
      timestamp: z.string(),
    }),
  },
};

// Environment configuration
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';
const REDIS_TLS = process.env.REDIS_TLS === 'true';
const CACHE_ENABLED = process.env.CACHE_ENABLED !== 'false';

const KAFKA_BROKERS = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
const KAFKA_SSL = process.env.KAFKA_SSL === 'true';
const KAFKA_SASL_USERNAME = process.env.KAFKA_SASL_USERNAME;
const KAFKA_SASL_PASSWORD = process.env.KAFKA_SASL_PASSWORD;

const CLICKHOUSE_HOST = process.env.CLICKHOUSE_HOST;
const CLICKHOUSE_USER = process.env.CLICKHOUSE_USER || 'default';
const CLICKHOUSE_PASSWORD = process.env.CLICKHOUSE_PASSWORD || '';

/**
 * Check Redis connectivity
 */
async function checkRedis(): Promise<'connected' | 'disconnected'> {
  if (!CACHE_ENABLED) {
    return 'disconnected';
  }

  let client: Redis | null = null;
  try {
    const redisConfig: any = {
      host: REDIS_HOST,
      port: REDIS_PORT,
      password: REDIS_PASSWORD || undefined,
      connectTimeout: 3000,
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    };

    if (REDIS_TLS) {
      redisConfig.tls = { rejectUnauthorized: false };
    }

    client = new Redis(redisConfig);
    await Promise.race([
      client.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000)),
    ]);
    await client.ping();
    await client.quit();
    return 'connected';
  } catch (error: any) {
    if (client) {
      client.disconnect();
    }
    return 'disconnected';
  }
}

/**
 * Check Kafka connectivity
 */
async function checkKafka(): Promise<'connected' | 'degraded' | 'disconnected'> {
  try {
    const kafkaConfig: any = {
      clientId: 'opsguardian-health-check',
      brokers: KAFKA_BROKERS,
      connectionTimeout: 3000,
      requestTimeout: 3000,
    };

    if (KAFKA_SSL) {
      kafkaConfig.ssl = true;
    }

    if (KAFKA_SASL_USERNAME && KAFKA_SASL_PASSWORD) {
      kafkaConfig.sasl = {
        mechanism: 'plain' as const,
        username: KAFKA_SASL_USERNAME,
        password: KAFKA_SASL_PASSWORD,
      };
    }

    const kafka = new Kafka(kafkaConfig);
    const admin = kafka.admin();

    await Promise.race([
      admin.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000)),
    ]);

    await admin.listTopics();
    await admin.disconnect();
    return 'connected';
  } catch (error: any) {
    // Degraded means Kafka is configured but not reachable
    return KAFKA_SASL_USERNAME ? 'degraded' : 'disconnected';
  }
}

/**
 * Check ClickHouse connectivity
 */
async function checkClickHouse(): Promise<'connected' | 'skipped' | 'disconnected'> {
  if (!CLICKHOUSE_HOST) {
    return 'skipped';
  }

  try {
    const client = createClient({
      url: CLICKHOUSE_HOST,
      username: CLICKHOUSE_USER,
      password: CLICKHOUSE_PASSWORD,
      request_timeout: 3000,
    });

    await client.ping();
    await client.close();
    return 'connected';
  } catch (error: any) {
    return 'disconnected';
  }
}

export const handler: Handlers['SystemHealth'] = async (req, { logger }) => {
  try {
    logger.info('Running system health check');

    // Run all health checks in parallel
    const [redis, kafka, clickhouse] = await Promise.all([
      checkRedis(),
      checkKafka(),
      checkClickHouse(),
    ]);

    const response = {
      redis,
      kafka,
      clickhouse,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };

    logger.info('System health check complete', response);

    return {
      status: 200,
      body: response,
    };

  } catch (error: any) {
    logger.error('Error during health check', { error: error.message });
    // Still return 200 with disconnected status instead of crashing
    return {
      status: 200,
      body: {
        redis: 'disconnected' as const,
        kafka: 'disconnected' as const,
        clickhouse: 'disconnected' as const,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
    };
  }
};

