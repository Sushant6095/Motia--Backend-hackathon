/**
 * Test Script for New OpsGuardian API Endpoints
 * 
 * Tests all 5 new endpoints:
 * 1. GET /system/health
 * 2. GET /analytics/summary
 * 3. GET /stream/status
 * 4. POST /simulate/incident
 * 5. GET /incidents/:id
 */

const BASE_URL = 'http://localhost:8080';

// ANSI color codes for pretty output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log('cyan', `  ${title}`);
  console.log('='.repeat(60) + '\n');
}

async function testEndpoint(name, method, path, body = null) {
  try {
    log('blue', `Testing: ${method} ${path}`);
    
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${BASE_URL}${path}`, options);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ ${name} - Status: ${response.status}`);
      console.log(JSON.stringify(data, null, 2));
      return { success: true, data, status: response.status };
    } else {
      log('yellow', `⚠️  ${name} - Status: ${response.status}`);
      console.log(JSON.stringify(data, null, 2));
      return { success: false, data, status: response.status };
    }
  } catch (error) {
    log('red', `❌ ${name} - Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function runTests() {
  log('cyan', '\n🚀 OpsGuardian API Endpoint Tests\n');
  
  // Test 1: System Health
  logSection('Test 1: GET /system/health');
  await testEndpoint(
    'System Health Check',
    'GET',
    '/system/health'
  );
  
  // Test 2: Analytics Summary
  logSection('Test 2: GET /analytics/summary');
  await testEndpoint(
    'Analytics Summary',
    'GET',
    '/analytics/summary'
  );
  
  // Test 3: Stream Status
  logSection('Test 3: GET /stream/status');
  await testEndpoint(
    'Stream Status',
    'GET',
    '/stream/status'
  );
  
  // Test 4: Simulate Incident
  logSection('Test 4: POST /simulate/incident');
  const simulateResult = await testEndpoint(
    'Simulate Incident',
    'POST',
    '/simulate/incident',
    {
      service: 'test-service',
      severity: 'critical'
    }
  );
  
  // Extract incident ID for next test
  let incidentId = null;
  if (simulateResult.success && simulateResult.data.incidentId) {
    incidentId = simulateResult.data.incidentId;
    log('green', `\n📝 Created incident: ${incidentId}`);
  }
  
  // Wait a moment for the incident to be processed
  if (incidentId) {
    log('yellow', '\n⏳ Waiting 2 seconds for incident to be processed...');
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Test 5: Get Incident by ID
  logSection('Test 5: GET /incidents/:id');
  if (incidentId) {
    await testEndpoint(
      'Get Incident by ID',
      'GET',
      `/incidents/${incidentId}`
    );
  } else {
    log('yellow', '⚠️  Skipping - no incident ID available');
    log('yellow', 'Testing with a placeholder ID instead...');
    await testEndpoint(
      'Get Incident by ID (404 expected)',
      'GET',
      '/incidents/INC-1234567890'
    );
  }
  
  // Test 6: List All Incidents (existing endpoint)
  logSection('Bonus: GET /incidents (existing endpoint)');
  await testEndpoint(
    'List All Incidents',
    'GET',
    '/incidents'
  );
  
  // Summary
  logSection('✅ Test Suite Complete!');
  log('green', 'All 5 new endpoints have been tested.');
  log('cyan', '\nNew Endpoints:');
  console.log('  1. GET  /system/health');
  console.log('  2. GET  /analytics/summary');
  console.log('  3. GET  /stream/status');
  console.log('  4. POST /simulate/incident');
  console.log('  5. GET  /incidents/:id');
  log('cyan', '\nExisting Endpoints (unchanged):');
  console.log('  6. POST /incidents');
  console.log('  7. GET  /incidents');
  log('green', '\n🎉 Total API Surface: 7 endpoints\n');
}

// Run the tests
runTests().catch(error => {
  log('red', `\n❌ Test suite failed: ${error.message}\n`);
  process.exit(1);
});

