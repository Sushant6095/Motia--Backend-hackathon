/**
 * Get Incidents API with Redis Caching
 * 
 * Returns list of incidents with intelligent caching:
 * - Cache HIT: Returns cached data immediately (10s TTL)
 * - Cache MISS: Fetches from Motia State, caches result, returns data
 * 
 * Gracefully handles Redis unavailability for local development.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';
import Redis from 'ioredis';
import type { IncidentState } from './types';

export const config: ApiRouteConfig = {
  name: 'GetIncidents',
  type: 'api',
  path: '/incidents',
  method: 'GET',
  description: 'Get all incidents with Redis caching (10s TTL)',
  emits: [],
  responseSchema: {
    200: z.object({
      incidents: z.array(z.any()),
      total: z.number(),
      cached: z.boolean(),
      timestamp: z.string(),
    }),
    500: z.object({ error: z.string() }),
  },
};

// Redis configuration from environment
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';
const REDIS_TLS = process.env.REDIS_TLS === 'true';
const CACHE_TTL_SECONDS = parseInt(process.env.CACHE_TTL_SECONDS || '10', 10);
const CACHE_ENABLED = process.env.CACHE_ENABLED !== 'false';

let redisClient: Redis | null = null;
let isRedisAvailable = false;

/**
 * Initialize Redis client with connection retry
 */
async function initializeRedis(): Promise<boolean> {
  if (!CACHE_ENABLED) {
    console.log('⚡ Caching disabled via CACHE_ENABLED=false');
    return false;
  }

  try {
    console.log(`⚡ Connecting to Redis: ${REDIS_HOST}:${REDIS_PORT} (TLS: ${REDIS_TLS})`);

    const redisConfig: any = {
      host: REDIS_HOST,
      port: REDIS_PORT,
      password: REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        if (times > 3) return null; // Stop retrying after 3 attempts
        return Math.min(times * 100, 1000);
      },
      connectTimeout: 5000,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    };

    // Add TLS configuration for Aiven Dragonfly/Redis
    if (REDIS_TLS) {
      console.log('🔒 Enabling TLS for Redis connection');
      redisConfig.tls = {
        rejectUnauthorized: false, // Aiven uses self-signed certs
      };
    }

    redisClient = new Redis(redisConfig);

    // Test connection with timeout
    await Promise.race([
      redisClient.connect(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 3000)
      ),
    ]);

    await redisClient.ping();

    console.log('✅ Redis connected successfully');
    isRedisAvailable = true;
    return true;

  } catch (error: any) {
    console.warn('⚠️  Redis not available:', error.message);
    console.log('💾 API will work without caching (direct state reads)');
    isRedisAvailable = false;
    if (redisClient) {
      redisClient.disconnect();
      redisClient = null;
    }
    return false;
  }
}

/**
 * Get incidents from cache
 */
async function getFromCache(key: string): Promise<any | null> {
  if (!redisClient || !isRedisAvailable) return null;

  try {
    const cached = await redisClient.get(key);
    if (cached) {
      console.log('⚡ Cache HIT:', key);
      return JSON.parse(cached);
    }
    console.log('⚡ Cache MISS:', key);
    return null;
  } catch (error: any) {
    console.error('❌ Redis GET error:', error.message);
    return null;
  }
}

/**
 * Set incidents in cache with TTL
 */
async function setInCache(key: string, data: any, ttlSeconds: number): Promise<void> {
  if (!redisClient || !isRedisAvailable) return;

  try {
    await redisClient.setex(key, ttlSeconds, JSON.stringify(data));
    console.log(`⚡ Cached data for ${ttlSeconds}s:`, key);
  } catch (error: any) {
    console.error('❌ Redis SET error:', error.message);
  }
}

/**
 * Fetch incidents from Motia State
 */
async function fetchIncidentsFromState(state: any): Promise<IncidentState[]> {
  try {
    // Get all incident keys from state
    const allIncidents: IncidentState[] = [];
    
    // Note: Motia State doesn't have a "list all keys" method by default
    // This is a simplified implementation - in production, you'd maintain an index
    // For now, we'll return a placeholder or use a known set of incident IDs
    
    // TODO: Implement proper incident indexing in your state management
    // For demo purposes, returning empty array
    console.log('💾 Fetching incidents from Motia State...');
    
    return allIncidents;
  } catch (error: any) {
    console.error('❌ Error fetching from state:', error.message);
    return [];
  }
}

export const handler: Handlers['GetIncidents'] = async (req, { state, logger }) => {
  try {
    // Initialize Redis on first request
    if (redisClient === null && CACHE_ENABLED) {
      await initializeRedis();
    }

    const cacheKey = 'api_cache:incidents';

    // Step 1: Check cache
    const cachedData = await getFromCache(cacheKey);
    
    if (cachedData) {
      // Cache HIT - return immediately
      return {
        status: 200,
        headers: {
          'X-Cache': 'HIT',
          'X-Cache-TTL': CACHE_TTL_SECONDS.toString(),
        },
        body: {
          ...cachedData,
          cached: true,
        },
      };
    }

    // Step 2: Cache MISS - fetch from state
    logger.info('Fetching incidents from state (cache miss)');
    const incidents = await fetchIncidentsFromState(state);

    const responseData = {
      incidents,
      total: incidents.length,
      cached: false,
      timestamp: new Date().toISOString(),
    };

    // Step 3: Store in cache for next request
    await setInCache(cacheKey, responseData, CACHE_TTL_SECONDS);

    return {
      status: 200,
      headers: {
        'X-Cache': 'MISS',
        'X-Cache-TTL': CACHE_TTL_SECONDS.toString(),
      },
      body: responseData,
    };

  } catch (error: any) {
    logger.error('Error in GetIncidents API', { error: error.message });
    return {
      status: 500,
      body: { error: 'Internal server error' },
    };
  }
};

// Cleanup on shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Closing Redis connection...');
  if (redisClient) {
    await redisClient.quit();
  }
});

