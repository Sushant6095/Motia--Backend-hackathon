# 🚀 Quick Start: Real Data (Without Docker)

## The Problem

Docker build is failing because `redis-memory-server` tries to compile Redis from source, which requires build tools not available in Alpine Linux.

## ✅ SIMPLER SOLUTION: Run Locally

Instead of fighting with Docker, let's run the backend **locally** with the Motia in-memory features. This will give you real data flowing to the dashboard immediately.

---

## 📋 Steps to Get Real Data Working NOW

### Step 1: Stop Docker (if running)

```powershell
# Press Ctrl+C in the docker-compose terminal
# Or run:
docker-compose down
```

### Step 2: Start Backend Locally

Open a **NEW PowerShell terminal** (keep dashboard running):

```powershell
cd C:\Users\KIIT\Downloads\hackathon-backend-motia

# Start Motia backend
npm run dev
```

**Expected output:**
```
🚀 Motia dev server starting...
Redis Memory Server started
✅ Server running on http://localhost:8080
📡 Streams available
⏰ Cron jobs scheduled
```

**If you see "Redis Memory Server started" - PERFECT!** That means Motia's built-in Redis is working.

---

### Step 3: Verify Backend is Running

Open browser: **http://localhost:8080/health**

You should see:
```json
{
  "status": "healthy"
}
```

---

### Step 4: Check Stream Endpoint

Open browser: **http://localhost:8080/streams/dashboard**

You should see Server-Sent Events streaming:
```
data: {"id":"...","channel":"terminal","message":"..."}

data: {"id":"...","channel":"ai_status","message":"..."}
```

Leave this tab open to watch events in real-time!

---

### Step 5: Refresh Dashboard

Your dashboard is already running on **http://localhost:3000**

1. **Refresh the page** (F5 or Ctrl+R)
2. **Open Developer Console** (F12 → Console tab)
3. **Look for these messages:**
   ```
   🚀 App component rendering...
   ✅ Connected to Motia stream: dashboard
   📨 [terminal]: > System initialized...
   📨 [ai_status]: IDLE - Monitoring systems...
   ```

---

## 🎯 What You Should See

### Dashboard (http://localhost:3000)

**Top-Right Corner:**
- 🟢 **Connected** (green indicator)
- Settings icon (click to verify "Use Mock Data" is UNCHECKED)

**Metrics Panel:**
- Active Incidents: 0 (will increase when incidents detected)
- MTTR: 0s (Mean Time To Recovery)
- Success Rate: 100%

**AI Status Panel:**
- State: IDLE
- Message: "IDLE - Monitoring systems..."

**Terminal Panel:**
- Live logs scrolling
- Health check messages every 10 seconds

---

## 🔍 Testing the Workflow

### Every 10 Seconds:

The **Monitor Health** cron job runs and checks service latency.

**You'll see in the terminal:**
```
📊 Health check completed { serviceId: 'payment-gateway', latency: '234ms', status: '✅ HEALTHY' }
```

### When Latency > 400ms (Random):

An **incident is detected** and the 5-step workflow triggers:

**Step 1: Detect Incident**
```
🚨 INCIDENT DETECTED { incidentId: 'INC-1234567890', severity: 'warning', latency: '456ms' }
```

**Dashboard shows:**
- Active Incidents: 1
- Alert badge: "🚨 WARNING: payment-gateway latency at 456ms"

**Step 2: AI Reasoning** (2 seconds)
```
🧠 AI is analyzing logs for service payment-gateway...
```

**Dashboard AI Status:**
- State: ANALYZING
- Message: "🧠 AI is analyzing logs..."

**Step 3: AI Plan Generated**
```
💡 Plan generated: SCALE UP (87% confidence)
```

**Dashboard AI Status:**
- State: PLAN_READY
- Message: "💡 Plan generated: SCALE UP (87% confidence)"

**Step 4: Remediate Workflow** (10 seconds)
```
💪 Remediation workflow started { action: 'SCALE_UP' }
> Executing: kubectl scale deployment/payment-gateway --replicas=5
```

**Dashboard Terminal:**
```
> Executing: kubectl scale deployment/payment-gateway --replicas=5
> Waiting for pods to be ready...
```

**Step 5: Verify Recovery** (1 second)
```
✅ Health check PASSED { status: 'RESOLVED' }
```

**Dashboard:**
- Active Incidents: 0
- Terminal: "> ✅ Health Check Passed. Incident Resolved."
- Alert disappears after 5 seconds

---

## 🐛 Troubleshooting

### Backend won't start - "Redis Memory Server failed"

**This is the issue we're trying to avoid!**

**Solution 1: Use Node 20+**
```powershell
# Check your Node version
node --version

# If < 20, upgrade Node.js from https://nodejs.org
```

**Solution 2: Disable Redis Memory Server**

The `motia.config.ts` already has `redis: undefined` which should disable it.

If it still tries to start, create a `.env` file:
```bash
REDIS_DISABLED=true
```

---

### Dashboard shows "Disconnected"

**Check 1:** Is backend running on port 8080?
```powershell
curl http://localhost:8080/health
```

**Check 2:** Browser console errors?
Press F12 → Console tab. Look for:
- `ERR_CONNECTION_REFUSED` → Backend not running
- `Failed to connect to stream` → Wrong URL in settings

**Check 3:** Dashboard settings
Click Settings icon (top-right):
- ✅ "Use Mock Data" should be **UNCHECKED**
- ✅ "Motia Backend URL" should be `http://localhost:8080`

---

### No incidents appearing

**This is NORMAL!** Incidents only trigger when latency > 400ms.

The latency is randomly generated between 50-800ms, so:
- ~50% chance of latency > 400ms
- Health check runs every 10 seconds
- **Wait 30-60 seconds** and you'll see incidents

**To see more incidents:**
Edit `steps/1-monitor-health.step.ts` and change line 30:
```typescript
// OLD: Random latency 50-800ms
const latency = Math.floor(Math.random() * 750) + 50;

// NEW: Always trigger incidents (latency 500-800ms)
const latency = Math.floor(Math.random() * 300) + 500;
```

Then restart the backend (`Ctrl+C` and `npm run dev` again).

---

## ✅ Success Checklist

- [ ] Backend running on http://localhost:8080
- [ ] Dashboard running on http://localhost:3000
- [ ] Dashboard shows 🟢 Connected
- [ ] Browser console: "✅ Connected to Motia stream: dashboard"
- [ ] Terminal logs update every 10 seconds
- [ ] Incidents appear when latency > 400ms
- [ ] AI status changes: IDLE → ANALYZING → PLAN READY
- [ ] Remediation executes and resolves incidents

---

## 🎉 You're Done!

Once you see real data flowing:

1. **Demo the 5-step workflow** to judges
2. **Test durability**: Kill backend (Ctrl+C) during Step 4, restart, watch it resume
3. **Show the dashboard**: Real-time streaming, AI reasoning, auto-remediation

---

## 🚀 Next: Add Enterprise Features (Optional)

If you want Kafka, Redis, and ClickHouse:

1. **Fix Docker build** (upgrade to Node 20 in Dockerfile)
2. **Or run infrastructure separately:**
   ```powershell
   # Start only infrastructure (not OpsGuardian)
   docker-compose up kafka redis clickhouse -d
   
   # Then run OpsGuardian locally
   npm run dev
   ```

This gives you:
- ✅ Real Kafka log ingestion
- ✅ Real Redis caching
- ✅ Real ClickHouse analytics
- ✅ OpsGuardian backend running locally (easier to debug)

---

**TL;DR:** Run `npm run dev` in the project root, refresh dashboard, watch real data flow! 🎯

