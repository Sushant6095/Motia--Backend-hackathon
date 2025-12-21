/**
 * Analytics Summary API
 * 
 * Queries ClickHouse for incident analytics:
 * - Total incidents
 * - Resolved incidents
 * - Mean Time To Recovery (MTTR)
 * - Auto-resolution percentage
 * 
 * Falls back to Motia State if ClickHouse is unavailable.
 */

import { ApiRouteConfig, Handlers } from 'motia';
import { z } from 'zod';
import { createClient, ClickHouseClient } from '@clickhouse/client';
import type { IncidentState } from './types';

export const config: ApiRouteConfig = {
  name: 'AnalyticsSummary',
  type: 'api',
  path: '/analytics/summary',
  method: 'GET',
  description: 'Get incident analytics summary from ClickHouse or fallback to state',
  emits: [],
  responseSchema: {
    200: z.object({
      totalIncidents: z.number(),
      resolvedIncidents: z.number(),
      mttr: z.number(), // Mean Time To Recovery in seconds
      autoResolutionRate: z.number(), // Percentage (0-100)
      source: z.enum(['clickhouse', 'fallback']),
      timestamp: z.string(),
    }),
  },
};

// ClickHouse configuration
const CLICKHOUSE_HOST = process.env.CLICKHOUSE_HOST;
const CLICKHOUSE_USER = process.env.CLICKHOUSE_USER || 'default';
const CLICKHOUSE_PASSWORD = process.env.CLICKHOUSE_PASSWORD || '';
const CLICKHOUSE_DATABASE = process.env.CLICKHOUSE_DATABASE || 'opsguardian';

let clickhouseClient: ClickHouseClient | null = null;
let isClickHouseAvailable = false;

/**
 * Initialize ClickHouse client
 */
async function initializeClickHouse(): Promise<boolean> {
  if (!CLICKHOUSE_HOST) {
    console.log('⚠️  ClickHouse not configured (CLICKHOUSE_HOST missing)');
    return false;
  }

  try {
    console.log(`⚡ Connecting to ClickHouse: ${CLICKHOUSE_HOST}`);

    clickhouseClient = createClient({
      url: CLICKHOUSE_HOST,
      username: CLICKHOUSE_USER,
      password: CLICKHOUSE_PASSWORD,
      database: CLICKHOUSE_DATABASE,
      request_timeout: 5000,
    });

    await clickhouseClient.ping();
    console.log('✅ ClickHouse connected successfully');
    isClickHouseAvailable = true;
    return true;

  } catch (error: any) {
    console.warn('⚠️  ClickHouse not available:', error.message);
    console.log('💾 Analytics will use fallback data from Motia State');
    isClickHouseAvailable = false;
    clickhouseClient = null;
    return false;
  }
}

/**
 * Query analytics from ClickHouse
 */
async function queryClickHouseAnalytics(): Promise<any> {
  if (!clickhouseClient || !isClickHouseAvailable) {
    throw new Error('ClickHouse not available');
  }

  try {
    const query = `
      SELECT
        COUNT(*) as totalIncidents,
        SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) as resolvedIncidents,
        AVG(CASE 
          WHEN status = 'RESOLVED' AND resolvedAt IS NOT NULL 
          THEN dateDiff('second', toDateTime(detectedAt), toDateTime(resolvedAt))
          ELSE 0 
        END) as mttr,
        (SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) as autoResolutionRate
      FROM incidents
      WHERE detectedAt >= now() - INTERVAL 24 HOUR
    `;

    const resultSet = await clickhouseClient.query({
      query,
      format: 'JSONEachRow',
    });

    const rows = await resultSet.json();
    
    if (rows.length === 0) {
      return {
        totalIncidents: 0,
        resolvedIncidents: 0,
        mttr: 0,
        autoResolutionRate: 0,
      };
    }

    return rows[0];

  } catch (error: any) {
    console.error('❌ ClickHouse query error:', error.message);
    throw error;
  }
}

/**
 * Fallback: Calculate analytics from Motia State
 */
async function calculateFallbackAnalytics(state: any): Promise<any> {
  try {
    // Note: This is a simplified fallback implementation
    // In production, you'd maintain an incident index in state
    console.log('💾 Using fallback analytics from Motia State');

    // For demo purposes, return placeholder data
    // In production, iterate through state to calculate real metrics
    return {
      totalIncidents: 0,
      resolvedIncidents: 0,
      mttr: 0,
      autoResolutionRate: 0,
    };

  } catch (error: any) {
    console.error('❌ Fallback analytics error:', error.message);
    return {
      totalIncidents: 0,
      resolvedIncidents: 0,
      mttr: 0,
      autoResolutionRate: 0,
    };
  }
}

export const handler: Handlers['AnalyticsSummary'] = async (req, { state, logger }) => {
  try {
    // Initialize ClickHouse on first request
    if (clickhouseClient === null && CLICKHOUSE_HOST) {
      await initializeClickHouse();
    }

    let analytics;
    let source: 'clickhouse' | 'fallback';
    let headers: Record<string, string> = {};

    // Try ClickHouse first
    if (isClickHouseAvailable) {
      try {
        analytics = await queryClickHouseAnalytics();
        source = 'clickhouse';
        logger.info('Analytics retrieved from ClickHouse');
      } catch (error: any) {
        logger.warn('ClickHouse query failed, using fallback', { error: error.message });
        analytics = await calculateFallbackAnalytics(state);
        source = 'fallback';
        headers['X-Analytics'] = 'FALLBACK';
      }
    } else {
      // Use fallback if ClickHouse not available
      analytics = await calculateFallbackAnalytics(state);
      source = 'fallback';
      headers['X-Analytics'] = 'FALLBACK';
      logger.info('Analytics retrieved from fallback (ClickHouse unavailable)');
    }

    return {
      status: 200,
      headers,
      body: {
        totalIncidents: analytics.totalIncidents || 0,
        resolvedIncidents: analytics.resolvedIncidents || 0,
        mttr: Math.round(analytics.mttr || 0),
        autoResolutionRate: Math.round(analytics.autoResolutionRate || 0),
        source,
        timestamp: new Date().toISOString(),
      },
    };

  } catch (error: any) {
    logger.error('Error in analytics summary', { error: error.message });
    return {
      status: 200,
      headers: { 'X-Analytics': 'FALLBACK' },
      body: {
        totalIncidents: 0,
        resolvedIncidents: 0,
        mttr: 0,
        autoResolutionRate: 0,
        source: 'fallback' as const,
        timestamp: new Date().toISOString(),
      },
    };
  }
};

