# 🏢 OpsGuardian Enterprise Setup Guide

This guide covers the enterprise-grade infrastructure components added to OpsGuardian:
- 🐋 Docker containerization
- 🎡 Kafka ingestion with graceful fallback
- 📊 ClickHouse analytics
- ⚡ Redis API caching

## 📋 Table of Contents

1. [Quick Start (Local Development)](#quick-start-local-development)
2. [Infrastructure Components](#infrastructure-components)
3. [Docker Deployment](#docker-deployment)
4. [Kubernetes Deployment](#kubernetes-deployment)
5. [Environment Variables](#environment-variables)
6. [Monitoring & Observability](#monitoring--observability)

---

## 🚀 Quick Start (Local Development)

### Prerequisites

- Node.js 18+
- Docker & Docker Compose (optional)
- npm or yarn

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `kafkajs` - Kafka client
- `@clickhouse/client` - ClickHouse database client
- `ioredis` - Redis client

### 2. Run in Local Mode (No Infrastructure Required)

The application **works perfectly without Kafka, Redis, or ClickHouse** thanks to graceful fallbacks:

```bash
npm run dev
```

**What happens:**
- ✅ Kafka Ingestion → Falls back to **simulation mode** (generates mock logs)
- ✅ Redis Caching → Falls back to **direct state reads** (no caching)
- ✅ ClickHouse Analytics → Skips analytics (logs warning, doesn't crash)

You'll see console messages like:
```
⚠️  Kafka not detected, switching to Simulation Mode
⚠️  Redis not available: Connection timeout
⚠️  Analytics skipped (No DB connection)
```

### 3. Run with Full Infrastructure (Docker Compose)

For a complete enterprise setup with all services:

```bash
docker-compose up -d
npm run dev
```

This starts:
- Kafka (port 9092)
- Redis (port 6379)
- ClickHouse (port 8123)
- OpsGuardian backend

---

## 🏗️ Infrastructure Components

### 1. 🎡 Kafka Ingestion (`steps/kafka-ingest.step.ts`)

**Purpose:** Consume system logs from Kafka topic `system-logs` and detect incidents.

**Configuration:**
```bash
# Environment variables
KAFKA_BROKERS=localhost:9092
KAFKA_TOPIC=system-logs
KAFKA_GROUP_ID=opsguardian-consumer
KAFKA_SIMULATION_MODE=false  # Set to 'true' to force simulation
```

**Graceful Fallback:**
- If Kafka is unreachable, automatically switches to **simulation mode**
- Generates mock error logs every 10-30 seconds
- Perfect for local development and demos

**Testing:**
```bash
# Send a test message to Kafka
docker exec -it kafka kafka-console-producer --broker-list localhost:9092 --topic system-logs

# Paste this JSON:
{"service":"api-gateway","level":"ERROR","message":"OutOfMemoryError","severity":"critical"}
```

### 2. 📊 ClickHouse Analytics (`steps/analytics-sink.step.ts`)

**Purpose:** Store incident resolution data for analytics and reporting.

**Configuration:**
```bash
CLICKHOUSE_HOST=http://localhost:8123
CLICKHOUSE_DATABASE=opsguardian
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=
ANALYTICS_ENABLED=true  # Set to 'false' to disable
```

**Database Schema:**
```sql
CREATE TABLE opsguardian.incident_reports (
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
TTL detected_at + INTERVAL 90 DAY;
```

**Graceful Fallback:**
- If ClickHouse is unavailable, logs a warning and continues
- No data loss - incidents are still processed normally

**Query Analytics:**
```sql
-- Average resolution time by day
SELECT 
  toDate(detected_at) as date,
  avg(resolution_time_ms) as avg_resolution_ms,
  count() as total_incidents
FROM opsguardian.incident_reports
WHERE detected_at >= now() - INTERVAL 7 DAY
GROUP BY date
ORDER BY date DESC;
```

### 3. ⚡ Redis API Caching (`steps/api-get-incidents.step.ts`)

**Purpose:** Cache API responses to reduce database load and improve performance.

**Configuration:**
```bash
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
CACHE_TTL_SECONDS=10  # Cache lifetime
CACHE_ENABLED=true    # Set to 'false' to disable
```

**How it works:**
1. **Cache HIT:** Returns cached data immediately (header: `X-Cache: HIT`)
2. **Cache MISS:** Fetches from state, caches for 10s, returns data (header: `X-Cache: MISS`)

**Testing:**
```bash
# First request (MISS)
curl -i http://localhost:8080/incidents
# Response header: X-Cache: MISS

# Second request within 10s (HIT)
curl -i http://localhost:8080/incidents
# Response header: X-Cache: HIT
```

**Graceful Fallback:**
- If Redis is unavailable, API still works (direct state reads)
- No caching, but no errors

---

## 🐋 Docker Deployment

### Build Docker Image

```bash
docker build -t opsguardian:latest .
```

### Run Container

```bash
docker run -d \
  --name opsguardian \
  -p 8080:8080 \
  -e KAFKA_BROKERS=kafka:9092 \
  -e REDIS_HOST=redis \
  -e CLICKHOUSE_HOST=http://clickhouse:8123 \
  opsguardian:latest
```

### Docker Compose (Full Stack)

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  opsguardian:
    build: .
    ports:
      - "8080:8080"
    environment:
      - KAFKA_BROKERS=kafka:9092
      - REDIS_HOST=redis
      - CLICKHOUSE_HOST=http://clickhouse:8123
    depends_on:
      - kafka
      - redis
      - clickhouse

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    ports:
      - "9092:9092"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
    depends_on:
      - zookeeper

  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  clickhouse:
    image: clickhouse/clickhouse-server:23.8
    ports:
      - "8123:8123"
      - "9000:9000"
```

Run:
```bash
docker-compose up -d
```

---

## ☸️ Kubernetes Deployment

### Using Helm

```bash
# Install OpsGuardian
helm install opsguardian ./helm \
  --namespace opsguardian \
  --create-namespace \
  --set image.tag=latest \
  --set kafka.brokers=kafka:9092 \
  --set redis.host=redis-master \
  --set clickhouse.host=clickhouse
```

### Custom Values

Create `values-production.yaml`:

```yaml
replicaCount: 3

image:
  repository: ghcr.io/yourusername/opsguardian
  tag: "v1.0.0"

resources:
  limits:
    cpu: 2000m
    memory: 2Gi
  requests:
    cpu: 1000m
    memory: 1Gi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 20

kafka:
  enabled: true
  brokers: "kafka-0.kafka-headless:9092,kafka-1.kafka-headless:9092"

redis:
  enabled: true
  host: "redis-master"

clickhouse:
  enabled: true
  host: "clickhouse"
```

Deploy:
```bash
helm upgrade --install opsguardian ./helm -f values-production.yaml
```

---

## 🔧 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Environment mode |
| `MOTIA_PORT` | `8080` | Server port |
| **Kafka** | | |
| `KAFKA_BROKERS` | `localhost:9092` | Comma-separated broker list |
| `KAFKA_TOPIC` | `system-logs` | Topic to consume |
| `KAFKA_GROUP_ID` | `opsguardian-consumer` | Consumer group ID |
| `KAFKA_SIMULATION_MODE` | `false` | Force simulation mode |
| **Redis** | | |
| `REDIS_HOST` | `localhost` | Redis hostname |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | `` | Redis password |
| `CACHE_TTL_SECONDS` | `10` | Cache lifetime |
| `CACHE_ENABLED` | `true` | Enable/disable caching |
| **ClickHouse** | | |
| `CLICKHOUSE_HOST` | `http://localhost:8123` | ClickHouse URL |
| `CLICKHOUSE_DATABASE` | `opsguardian` | Database name |
| `CLICKHOUSE_USER` | `default` | Username |
| `CLICKHOUSE_PASSWORD` | `` | Password |
| `ANALYTICS_ENABLED` | `true` | Enable/disable analytics |

---

## 📊 Monitoring & Observability

### Health Check

```bash
curl http://localhost:8080/health
```

### Metrics (Prometheus)

The application exposes Prometheus metrics at `/metrics`:

```bash
curl http://localhost:8080/metrics
```

### Logs

All components log to stdout with structured JSON:

```json
{
  "level": "info",
  "message": "Kafka consumer connected successfully",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Key Metrics to Monitor

- `opsguardian_incidents_total` - Total incidents detected
- `opsguardian_resolution_time_ms` - Incident resolution time
- `opsguardian_cache_hit_rate` - Redis cache hit rate
- `opsguardian_kafka_messages_consumed` - Kafka messages processed

---

## 🎯 Next Steps

1. **Configure CI/CD:** Push to GitHub to trigger automated builds
2. **Set up monitoring:** Deploy Prometheus + Grafana
3. **Configure alerts:** Set up PagerDuty/Slack notifications
4. **Scale horizontally:** Increase replicas in Kubernetes
5. **Optimize caching:** Tune TTL based on traffic patterns

---

## 🆘 Troubleshooting

### Kafka Connection Issues

```bash
# Check Kafka is running
docker ps | grep kafka

# Test connection
telnet localhost 9092
```

### Redis Connection Issues

```bash
# Check Redis is running
docker ps | grep redis

# Test connection
redis-cli ping
```

### ClickHouse Connection Issues

```bash
# Check ClickHouse is running
curl http://localhost:8123/ping

# Query database
curl 'http://localhost:8123/?query=SELECT%201'
```

---

## 📚 Additional Resources

- [Motia Documentation](https://motia.dev/docs)
- [Kafka Documentation](https://kafka.apache.org/documentation/)
- [Redis Documentation](https://redis.io/documentation)
- [ClickHouse Documentation](https://clickhouse.com/docs)

---

**Built with ❤️ using Motia Framework**

