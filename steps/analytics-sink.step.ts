/**
 * ClickHouse Analytics Sink
 *
 * Stores incident resolution data in ClickHouse for analytics and reporting.
 * Gracefully handles missing database connections for local development.
 */

import { EventConfig, Handlers } from 'motia';
import { z } from 'zod';
import { createClient, ClickHouseClient } from '@clickhouse/client';
import type { IncidentState } from './types';

const inputSchema = z.object({
  incidentId: z.string(),
  serviceId: z.string(),
  action: z.string().optional(),
});

export const config: EventConfig = {
  name: 'AnalyticsSink',
  type: 'event',
  description: 'Stores incident analytics in ClickHouse with graceful fallback',
  subscribes: ['incident.resolved'],
  emits: [],
  input: inputSchema,
};

// ClickHouse configuration from environment
const CLICKHOUSE_HOST = process.env.CLICKHOUSE_HOST || 'http://localhost:8123';
const CLICKHOUSE_DATABASE = process.env.CLICKHOUSE_DATABASE || 'opsguardian';
const CLICKHOUSE_USER = process.env.CLICKHOUSE_USER || 'default';
const CLICKHOUSE_PASSWORD = process.env.CLICKHOUSE_PASSWORD || '';
const ANALYTICS_ENABLED = process.env.ANALYTICS_ENABLED !== 'false';

let clickhouseClient: ClickHouseClient | null = null;
let isClickHouseAvailable = false;

/**
 * Initialize ClickHouse client and create table if needed
 */
async function initializeClickHouse(): Promise<boolean> {
  if (!ANALYTICS_ENABLED) {
    console.log('📊 Analytics disabled via ANALYTICS_ENABLED=false');
    return false;
  }

  try {
    console.log('📊 Connecting to ClickHouse:', CLICKHOUSE_HOST);

    clickhouseClient = createClient({
      host: CLICKHOUSE_HOST,
      database: CLICKHOUSE_DATABASE,
      username: CLICKHOUSE_USER,
      password: CLICKHOUSE_PASSWORD,
      request_timeout: 5000,
      connect_timeout: 3000,
    });

    // Test connection with timeout
    await Promise.race([
      clickhouseClient.ping(),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      ),
    ]);

    // Create database if not exists
    await clickhouseClient.exec({
      query: `CREATE DATABASE IF NOT EXISTS ${CLICKHOUSE_DATABASE}`,
    });

    // Create incident_reports table
    await clickhouseClient.exec({
      query: `
        CREATE TABLE IF NOT EXISTS ${CLICKHOUSE_DATABASE}.incident_reports (
          incident_id String,
          service_id String,
          incident_type String,
          severity String,
          detected_at DateTime64(3),
          resolved_at DateTime64(3),
          resolution_time_ms UInt32,
          remediation_action String,
          ai_confidence Float32,
          success Boolean,
          metadata String,
          created_at DateTime64(3) DEFAULT now64(3)
        ) ENGINE = MergeTree()
        ORDER BY (detected_at, incident_id)
        PARTITION BY toYYYYMM(detected_at)
        TTL detected_at + INTERVAL 90 DAY
      `,
    });

    console.log('✅ ClickHouse connected and table ready');
    isClickHouseAvailable = true;
    return true;

  } catch (error: any) {
    console.warn('⚠️  ClickHouse not available:', error.message);
    console.log('📊 Analytics will be skipped (No DB connection)');
    isClickHouseAvailable = false;
    return false;
  }
}

/**
 * Insert incident report into ClickHouse
 */
async function insertIncidentReport(incidentState: IncidentState): Promise<void> {
  if (!clickhouseClient || !isClickHouseAvailable) {
    console.log('⚠️  Analytics skipped (No DB connection)');
    return;
  }

  try {
    const { incident, plan } = incidentState;
    
    const detectedAt = new Date(incident.detectedAt);
    const resolvedAt = incident.resolvedAt ? new Date(incident.resolvedAt) : new Date();
    const resolutionTimeMs = resolvedAt.getTime() - detectedAt.getTime();

    const report = {
      incident_id: incident.id,
      service_id: incident.serviceId,
      incident_type: incident.type,
      severity: incident.severity,
      detected_at: detectedAt.toISOString(),
      resolved_at: resolvedAt.toISOString(),
      resolution_time_ms: resolutionTimeMs,
      remediation_action: plan?.action || 'unknown',
      ai_confidence: plan?.confidence || 0,
      success: incident.status === 'RESOLVED',
      metadata: JSON.stringify({
        incident_metadata: incident.metadata,
        plan_steps: plan?.steps,
      }),
    };

    await clickhouseClient.insert({
      table: `${CLICKHOUSE_DATABASE}.incident_reports`,
      values: [report],
      format: 'JSONEachRow',
    });

    console.log(`📊 Incident report stored in ClickHouse: ${incident.id}`);
    console.log(`   ⏱️  Resolution time: ${resolutionTimeMs}ms`);
    console.log(`   🎯 AI Confidence: ${plan?.confidence || 0}%`);

  } catch (error: any) {
    console.error('❌ Failed to insert into ClickHouse:', error.message);
    console.log('⚠️  Analytics skipped for this incident');
    // Don't throw - graceful degradation
  }
}

/**
 * Query analytics (example helper function)
 */
export async function getIncidentStats(days: number = 7): Promise<any> {
  if (!clickhouseClient || !isClickHouseAvailable) {
    return { error: 'ClickHouse not available' };
  }

  try {
    const result = await clickhouseClient.query({
      query: `
        SELECT 
          toDate(detected_at) as date,
          count() as total_incidents,
          avg(resolution_time_ms) as avg_resolution_ms,
          avg(ai_confidence) as avg_confidence,
          countIf(success = true) as successful_resolutions
        FROM ${CLICKHOUSE_DATABASE}.incident_reports
        WHERE detected_at >= now() - INTERVAL ${days} DAY
        GROUP BY date
        ORDER BY date DESC
      `,
      format: 'JSONEachRow',
    });

    return await result.json();
  } catch (error: any) {
    console.error('❌ Failed to query analytics:', error.message);
    return { error: error.message };
  }
}

export const handler: Handlers['AnalyticsSink'] = async (input, { state, logger }) => {
  // Initialize ClickHouse on first run
  if (clickhouseClient === null) {
    await initializeClickHouse();
  }

  // Get incident state from Motia State
  const incidentState: IncidentState | null = await state.get('incidents', input.incidentId);

  if (!incidentState) {
    logger.warn(`⚠️  Incident state not found for: ${input.incidentId}`);
    return;
  }

  // Insert into ClickHouse
  await insertIncidentReport(incidentState);

  logger.info(`Analytics ${isClickHouseAvailable ? 'stored' : 'skipped'} for incident: ${input.incidentId}`);
};

// Cleanup on shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Closing ClickHouse connection...');
  if (clickhouseClient) {
    await clickhouseClient.close();
  }
});

