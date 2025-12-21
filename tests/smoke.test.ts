/**
 * Smoke Tests - Quick verification that the server is running
 * 
 * Run these first to verify basic connectivity.
 * These tests should complete in < 5 seconds.
 */

import { describe, it, expect } from 'vitest';

const BASE_URL = process.env.MOTIA_URL || 'http://localhost:8080';

describe('Smoke Tests', () => {
  
  it('should connect to the server', async () => {
    try {
      const response = await fetch(`${BASE_URL}/health`);
      expect(response.ok).toBe(true);
      console.log('✅ Server is running');
    } catch (error) {
      console.error('❌ Server is not running. Start it with: npm run dev');
      throw error;
    }
  });
  
  it('should accept POST /incidents', async () => {
    const response = await fetch(`${BASE_URL}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceName: 'smoke-test',
        severity: 'info',
        message: 'Smoke test',
      }),
    });
    
    expect(response.status).toBe(202);
    console.log('✅ POST /incidents works');
  });
  
  it('should accept GET /incidents', async () => {
    const response = await fetch(`${BASE_URL}/incidents`);
    expect(response.status).toBe(200);
    console.log('✅ GET /incidents works');
  });
});

