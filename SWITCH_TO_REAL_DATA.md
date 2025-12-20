# 🔄 Switch Dashboard to Real Data

## ✅ Changes Made

I've updated your dashboard to use **real data by default** instead of mock data.

### Files Modified:
1. **`src/dashboard/App.tsx`** - Changed `useMockData` from `true` to `false`
2. **`src/dashboard/hooks/useMotiaStream.ts`** - Fixed default baseUrl handling

---

## 🚀 How to Run with Real Data

### Step 1: Start the Motia Backend

Open a **NEW terminal** (keep the dashboard terminal running) and run:

```bash
# Navigate to project root
cd C:\Users\KIIT\Downloads\hackathon-backend-motia

# Start Motia backend
npm run dev
```

**Expected output:**
```
🚀 Motia server starting...
✅ Server running on http://localhost:8080
📡 Streams available at /streams/dashboard
```

---

### Step 2: Verify Backend is Running

Open your browser and check:

**Health Check:**
```
http://localhost:8080/health
```

**Stream Endpoint (should show SSE connection):**
```
http://localhost:8080/streams/dashboard
```

---

### Step 3: Refresh Dashboard

Your dashboard is already running on `http://localhost:3000`

1. **Refresh the browser** (F5 or Ctrl+R)
2. **Open Developer Console** (F12)
3. Look for these messages:
   ```
   ✅ Connected to Motia stream: dashboard
   📨 [terminal]: > System initialized...
   📨 [ai_status]: IDLE - Monitoring systems...
   ```

---

## 🔍 Troubleshooting

### Problem: Dashboard shows "Disconnected" or no data

**Check 1: Is the backend running?**
```bash
# In a new terminal
curl http://localhost:8080/health
```

If you get an error, the backend is not running. Start it with `npm run dev` in the project root.

---

**Check 2: Check browser console for errors**

Press **F12** → **Console tab**

Look for errors like:
- `❌ Stream error for dashboard`
- `Failed to connect to stream`
- `ERR_CONNECTION_REFUSED`

If you see connection errors, the backend is not running on port 8080.

---

**Check 3: Verify the stream URL**

In the dashboard, click the **Settings icon** (top-right) and verify:
- ✅ "Use Mock Data" is **UNCHECKED**
- ✅ "Motia Backend URL" is `http://localhost:8080`

---

### Problem: Backend won't start

**Error: Port 8080 already in use**
```bash
# Find what's using port 8080
netstat -ano | findstr :8080

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F
```

**Error: Module not found**
```bash
# Reinstall dependencies
npm install
```

---

## 🎯 What You Should See

### Backend Terminal:
```
📊 Health check completed { serviceId: 'payment-gateway', metric: 'latency', value: '234ms', status: '✅ HEALTHY' }
🚨 INCIDENT DETECTED { incidentId: 'INC-1234567890', severity: 'warning', value: '456ms' }
🧠 AI analysis started { incidentId: 'INC-1234567890' }
💪 Remediation workflow started { action: 'SCALE_UP' }
✅ Health check PASSED { status: 'RESOLVED' }
```

### Dashboard Browser:
- **Active Incidents**: Counter increases when incidents detected
- **AI Status Panel**: Shows "🧠 AI is analyzing logs..." → "💡 Plan generated: SCALE UP"
- **Terminal**: Live command logs scrolling
- **Connection Status**: Green "Connected" indicator

---

## 🎮 Testing the Real Flow

Once both are running:

1. **Wait 10 seconds** - The cron job runs every 10 seconds
2. **Watch for incidents** - When latency > 400ms, an incident triggers
3. **See the 5-step flow**:
   - ✅ Monitor Health (every 10s)
   - 🛡️ Detect Incident (when threshold exceeded)
   - 🧠 AI Reasoning (2-second analysis)
   - 💪 Remediate Workflow (10-second execution)
   - ✅ Verify Recovery (1-second health check)

---

## 🐛 Advanced Debugging

### Enable verbose logging in backend:

Edit `motia.config.ts` and add:
```typescript
export default defineConfig({
  plugins: [observabilityPlugin, statesPlugin, endpointPlugin, logsPlugin, bullmqPlugin],
  logLevel: 'debug', // Add this line
})
```

### Check stream data in browser:

Open `http://localhost:8080/streams/dashboard` directly in a new tab.

You should see:
```
data: {"id":"...","channel":"terminal","message":"...","timestamp":"..."}

data: {"id":"...","channel":"ai_status","message":"...","timestamp":"..."}
```

---

## 📊 Current Setup

```
┌─────────────────────────────────────────────────────────┐
│                    YOUR SETUP                           │
└─────────────────────────────────────────────────────────┘

Terminal 1 (Dashboard):
  Location: C:\Users\KIIT\Downloads\hackathon-backend-motia\src\dashboard
  Command:  npm run dev
  Port:     3000
  Status:   ✅ RUNNING

Terminal 2 (Backend):
  Location: C:\Users\KIIT\Downloads\hackathon-backend-motia
  Command:  npm run dev
  Port:     8080
  Status:   ❓ NEEDS TO BE STARTED

Browser:
  Dashboard: http://localhost:3000
  Backend:   http://localhost:8080
  Stream:    http://localhost:8080/streams/dashboard
```

---

## ✅ Quick Checklist

- [ ] Backend running on port 8080
- [ ] Dashboard running on port 3000
- [ ] Dashboard settings: "Use Mock Data" is UNCHECKED
- [ ] Browser console shows: "✅ Connected to Motia stream: dashboard"
- [ ] Dashboard shows "Connected" status (green indicator)
- [ ] Terminal logs are updating in real-time

---

## 🎉 Success Indicators

You'll know it's working when:

1. **Dashboard top-right shows**: 🟢 Connected (instead of 🔴 Disconnected)
2. **Terminal logs update** every 10 seconds with health checks
3. **Incidents appear** when latency exceeds 400ms
4. **AI status changes** from IDLE → ANALYZING → PLAN READY
5. **Metrics update** in real-time (Active Incidents, MTTR, etc.)

---

## 🚀 Next Steps

Once you confirm real data is working:

1. **Test durability**: Kill backend during Step 4 (10-second wait), restart, watch it resume
2. **Add Kafka**: Run `docker-compose up kafka redis clickhouse -d` for enterprise features
3. **Deploy**: Use the Dockerfile and Helm charts for production deployment

---

Need help? Check the browser console (F12) and backend terminal for error messages!

