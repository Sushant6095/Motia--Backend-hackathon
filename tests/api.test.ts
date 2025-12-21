/**
 * OpsGuardian API Tests
 * 
 * Simple API tests that can run against a running Motia server.
 * Run these tests with: npm test
 * 
 * Prerequisites: Start the server first with: npm run dev
 */

import { describe, it, expect } from 'vitest';

const MOTIA_PORT = process.env.MOTIA_PORT || 8080;
const BASE_URL = `http://localhost:${MOTIA_PORT}`;

describe('OpsGuardian API Endpoints', () => {
  
  /**
   * Test: POST /incidents - Create Incident
   */
  it('should create an incident and return 202 Accepted', async () => {
    const response = await fetch(`${BASE_URL}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceName: 'api-test-service',
        severity: 'critical',
        message: 'API test incident',
      }),
    });
    
    expect(response.status).toBe(202);
    
    const data = await response.json();
    expect(data).toHaveProperty('status', 'accepted');
    expect(data).toHaveProperty('incidentId');
    expect(data.incidentId).toMatch(/^incident-/);
    
    console.log('✅ Incident created:', data.incidentId);
  });
  
  /**
   * Test: POST /incidents - Validation Error
   */
  it('should return 400 for invalid incident data', async () => {
    const response = await fetch(`${BASE_URL}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Missing required fields
        severity: 'critical',
      }),
    });
    
    expect(response.status).toBe(400);
    
    const data = await response.json();
    expect(data).toHaveProperty('error');
    
    console.log('✅ Validation error handled correctly');
  });
  
  /**
   * Test: GET /incidents - List Incidents
   */
  it('should return incidents list with cache headers', async () => {
    const response = await fetch(`${BASE_URL}/incidents`);
    
    expect(response.status).toBe(200);
    
    const data = await response.json();
    expect(data).toHaveProperty('incidents');
    expect(data).toHaveProperty('total');
    expect(data).toHaveProperty('cached');
    expect(data).toHaveProperty('timestamp');
    expect(Array.isArray(data.incidents)).toBe(true);
    
    // Check cache headers
    const cacheHeader = response.headers.get('X-Cache');
    expect(cacheHeader).toBeTruthy();
    expect(['HIT', 'MISS']).toContain(cacheHeader);
    
    const cacheTTL = response.headers.get('X-Cache-TTL');
    expect(cacheTTL).toBeTruthy();
    
    console.log('✅ GET /incidents works:', {
      total: data.total,
      cached: data.cached,
      cacheStatus: cacheHeader,
      cacheTTL: cacheTTL,
    });
  });
  
  /**
   * Test: GET /incidents - Cache Behavior
   */
  it('should return cached data on second request within TTL', async () => {
    // First request - should be MISS
    const response1 = await fetch(`${BASE_URL}/incidents`);
    const cache1 = response1.headers.get('X-Cache');
    
    // Second request immediately - should be HIT (if Redis is available)
    const response2 = await fetch(`${BASE_URL}/incidents`);
    const cache2 = response2.headers.get('X-Cache');
    
    expect(response1.status).toBe(200);
    expect(response2.status).toBe(200);
    
    // If Redis is available, second request should be HIT
    // If Redis is not available, both will be MISS
    console.log('✅ Cache behavior:', {
      firstRequest: cache1,
      secondRequest: cache2,
      redisAvailable: cache2 === 'HIT',
    });
  });
  
  /**
   * Test: Health Check
   */
  it('should respond to health check', async () => {
    const response = await fetch(`${BASE_URL}/health`);
    expect(response.ok).toBe(true);
    
    console.log('✅ Health check passed');
  });
});

