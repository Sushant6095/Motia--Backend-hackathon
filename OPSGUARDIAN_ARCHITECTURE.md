# OpsGuardian: Closed-Loop Self-Healing Architecture

## 🏛️ Architecture Overview

OpsGuardian implements a **5-step Closed-Loop Self-Healing** system using the Motia unified runtime. This autonomous SRE platform detects, analyzes, remediates, and verifies incidents without human intervention.

## 📂 File Structure

```
steps/
├── types.ts                      # Shared TypeScript interfaces
├── dashboard.stream.ts           # Real-time dashboard stream configuration
├── 1-monitor-health.step.ts      # Step 1: The Heartbeat (Cron)
├── 2-detect-incident.step.ts     # Step 2: The Guard (Event)
├── 3-ai-reasoning.step.ts        # Step 3: The Brain (Event)
├── 4-remediate-workflow.step.ts  # Step 4: The Muscle (Event - Durable)
└── 5-verify-recovery.step.ts     # Step 5: The Feedback (Event)
```

## 🔄 The 5-Step Flow

### Step 1: Monitor Health (The Heartbeat) 🫀
- **Type**: Cron Step
- **Schedule**: Every 10 seconds (`*/10 * * * * *`)
- **Purpose**: Polls critical services for health metrics
- **Emits**: `telemetry.collected`

**What it does:**
- Simulates polling the `payment-gateway` service
- Generates mock latency between 50ms and 800ms
- Emits telemetry data for incident detection

### Step 2: Detect Incident (The Guard) 🛡️
- **Type**: Event Step
- **Subscribes**: `telemetry.collected`
- **Emits**: `incident.created`

**What it does:**
- Receives telemetry data
- Applies threshold logic (latency > 400ms = incident)
- Creates unique incident ID (`INC-{timestamp}`)
- **STATE**: Stores incident in Motia State with status `OPEN`
- **STREAM**: Updates dashboard with active alert
- Emits incident for AI analysis

### Step 3: AI Reasoning (The Brain) 🧠
- **Type**: Event Step
- **Subscribes**: `incident.created`
- **Emits**: `remediation.plan`

**What it does:**
- **STREAM**: Updates dashboard: "🧠 AI is analyzing logs..."
- Simulates async AI operation (2-second delay)
- Generates remediation plan based on severity:
  - **Critical** → `RESTART_POD` (99% confidence)
  - **Warning** → `SCALE_UP` (87% confidence)
- **STREAM**: Updates dashboard with AI decision
- Emits remediation plan

### Step 4: Remediate Workflow (The Muscle) 💪
- **Type**: Event Step (DURABLE & IDEMPOTENT)
- **Subscribes**: `remediation.plan`
- **Emits**: `verify.fix`

**What it does:**
- **IDEMPOTENCY CHECK**: Checks incident state before execution
  - If status is `EXECUTING`: Skips duplicate execution (resumed after crash)
  - If status is `OPEN`: Proceeds with remediation
- Updates state to `EXECUTING`
- **STREAM**: Updates terminal with command: `kubectl rollout restart deployment/{service}`
- **DURABILITY WAIT**: 10-second simulation (KILL SERVER HERE!)
- Emits verification event

**🎯 HACKATHON DEMO TIP:**
Kill the server (Ctrl+C) during the 10-second wait to prove durability!
When you restart, this step will resume automatically.

### Step 5: Verify Recovery (The Feedback) ✅
- **Type**: Event Step
- **Subscribes**: `verify.fix`
- **Emits**: None (end of flow)

**What it does:**
- Simulates health check (1-second delay)
- **STATE**: Updates incident status to `RESOLVED`
- **STREAM**: Updates terminal: "✅ Health Check Passed. Incident Resolved."
- **STREAM**: Clears AI status from dashboard
- **STREAM**: Clears alert after 5 seconds
- Completes the closed-loop cycle

## 📊 Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLOSED-LOOP SELF-HEALING                     │
└─────────────────────────────────────────────────────────────────┘

  ⏰ CRON (10s)
       │
       ▼
  [1] Monitor Health
       │ emits: telemetry.collected
       ▼
  [2] Detect Incident
       │ STATE: incident → OPEN
       │ STREAM: dashboard/alerts
       │ emits: incident.created
       ▼
  [3] AI Reasoning
       │ STREAM: dashboard/ai_status (analyzing)
       │ STREAM: dashboard/ai_status (plan ready)
       │ emits: remediation.plan
       ▼
  [4] Remediate Workflow (DURABLE)
       │ STATE: incident → EXECUTING
       │ STREAM: dashboard/terminal
       │ ⏳ 10-second wait (KILL SERVER HERE!)
       │ emits: verify.fix
       ▼
  [5] Verify Recovery
       │ STATE: incident → RESOLVED
       │ STREAM: dashboard/terminal (success)
       │ STREAM: clear ai_status
       └─► ✅ COMPLETE
```

## 🗄️ State Management

**Group ID**: `incidents`
**Key**: `{incidentId}` (e.g., `INC-1234567890`)

**State Transitions**:
```
OPEN → EXECUTING → RESOLVED
```

**State Schema**:
```typescript
{
  incidentId: string;
  serviceId: string;
  status: 'OPEN' | 'EXECUTING' | 'RESOLVED';
  detectedAt: string;
  resolvedAt?: string;
  action?: string;
}
```

## 📡 Real-time Streaming

**Stream Name**: `dashboard`

**Channels**:
- `alerts`: Active incident alerts
- `ai_status`: AI analysis status messages
- `terminal`: Command execution logs

**Stream Schema**:
```typescript
{
  id: string;
  channel: 'alerts' | 'ai_status' | 'terminal';
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
}
```

## 🚀 Running the Demo

### Start the Server
```bash
npm run dev
```

### Watch the Logs
The system will automatically:
1. Poll health every 10 seconds
2. Detect incidents when latency > 400ms
3. Trigger AI analysis
4. Execute remediation
5. Verify recovery

### Test Durability
1. Wait for an incident to be detected
2. Watch for the log: "🎯 HACKATHON DEMO TIP: Kill the server NOW"
3. Press `Ctrl+C` to kill the server
4. Restart with `npm run dev`
5. Observe the workflow resume from where it left off!

## 🎯 Key Features Demonstrated

✅ **Event-Driven Architecture**: 5 steps connected via events
✅ **Durability**: Survives server crashes mid-execution
✅ **Idempotency**: Safe to retry without duplicate actions
✅ **State Management**: Persistent incident tracking
✅ **Real-time Streaming**: Live dashboard updates
✅ **Closed-Loop**: Fully autonomous from detection to resolution

## 📝 Next Steps

Potential enhancements:
- Integrate real LLM (OpenAI, Anthropic)
- Connect to actual Kubernetes API
- Build React dashboard consuming streams
- Add approval workflow before remediation
- Implement rollback logic
- Create incident history dashboard

