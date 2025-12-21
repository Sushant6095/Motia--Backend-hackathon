#!/usr/bin/env node

// Workaround script to start Motia without Redis Memory Server
// This patches the redis-memory-server module to prevent it from starting

const Module = require('module');
const originalRequire = Module.prototype.require;

// Intercept redis-memory-server require calls
Module.prototype.require = function (id) {
    if (id && (id === 'redis-memory-server' || id.includes('redis-memory-server'))) {
        console.log('🔧 Intercepting redis-memory-server - returning mock');
        // Return a mock that does nothing
        return {
            RedisMemoryServer: class {
                async start() {
                    console.log('✅ Redis Memory Server disabled (Windows workaround)');
                    return Promise.resolve();
                }
                async stop() { return Promise.resolve(); }
                getHost() { return 'localhost'; }
                getPort() { return 6379; }
                async getUri() { return 'redis://localhost:6379'; }
            }
        };
    }
    return originalRequire.apply(this, arguments);
};

// Now start Motia CLI
console.log('🚀 Starting Motia with Redis Memory Server disabled...');
process.argv = ['node', 'motia', ...process.argv.slice(2)];
require('./node_modules/motia/dist/cli/index.js');
