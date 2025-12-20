# OpsGuardian Quick Start Guide

## 🚀 Get Started in 3 Steps

### 1. Install Dependencies (if not already done)
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```

You should see:
```
➜ [REGISTERED] Flow ops-guardian registered
➜ [REGISTERED] Step (Cron) steps\1-monitor-health.step.ts registered
➜ [REGISTERED] Step (Event) steps\2-detect-incident.step.ts registered
➜ [REGISTERED] Step (Event) steps\3-ai-reasoning.step.ts registered
➜ [REGISTERED] Step (Event) steps\4-remediate-workflow.step.ts registered
➜ [REGISTERED] Step (Event) steps\5-verify-recovery.step.ts registered
➜ [REGISTERED] Stream steps\dashboard.stream.ts registered
```

### 3. Watch the Magic Happen! ✨

The system will automatically start monitoring every 10 seconds. Watch the logs for:

#### Normal Health Check (Latency < 400ms)
```
📊 Health check completed
  serviceId: 'payment-gateway'
  metric: 'latency'
  value: '287ms'
  status: '✅ HEALTHY'
```

#### Incident Detection (Latency > 400ms)
```
🚨 INCIDENT DETECTED
  incidentId: 'INC-1234567890'
  serviceId: 'payment-gateway'
  severity: 'critical'
  value: '654ms'
  threshold: '400ms'

🧠 AI analysis started
  incidentId: 'INC-1234567890'

💡 Plan generated: RESTART_POD (99% confidence)

💪 Remediation workflow started
  action: 'RESTART_POD'

⏳ Simulating server restart (10 seconds)...
🎯 HACKATHON DEMO TIP: Kill the server NOW (Ctrl+C) to test durability!

✅ Remediation action completed

🔍 Starting recovery verification

✅ Health check PASSED

🎉 CLOSED-LOOP SELF-HEALING COMPLETE
```

## 🎯 Test Durability (The Wow Factor!)

1. **Wait for an incident** to be detected (latency > 400ms)
2. **Watch for this log**:
   ```
   🎯 HACKATHON DEMO TIP: Kill the server NOW (Ctrl+C) to test durability!
   ```
3. **Press `Ctrl+C`** to kill the server
4. **Restart immediately**:
   ```bash
   npm run dev
   ```
5. **Observe the magic**: The workflow resumes from where it left off!
   ```
   ⚠️ Workflow resumed after crash. Skipping duplicate execution.
   ⏭️ Jumping to verification phase...
   ```

## 📊 View in Workbench

1. Open the Workbench UI (URL shown in terminal after `npm run dev`)
2. Navigate to the `ops-guardian` flow
3. See all 5 steps connected by events
4. Watch real-time execution as incidents flow through the system

## 🗄️ Inspect State

You can inspect the incident state in the Workbench State Inspector:

- **Group ID**: `incidents`
- **Keys**: `INC-{timestamp}`
- **Values**: 
  ```json
  {
    "incidentId": "INC-1234567890",
    "serviceId": "payment-gateway",
    "status": "RESOLVED",
    "detectedAt": "2024-01-15T10:30:00.000Z",
    "resolvedAt": "2024-01-15T10:30:15.000Z",
    "action": "RESTART_POD"
  }
  ```

## 📡 Monitor Streams

The `dashboard` stream provides real-time updates:

### Channels:
- **alerts**: Active incident alerts
- **ai_status**: AI analysis progress
- **terminal**: Command execution logs

You can subscribe to these streams from a frontend application or view them in the Workbench.

## 🔧 Adjust Incident Frequency

Want more or fewer incidents?

Edit `steps/1-monitor-health.step.ts`:

```typescript
// More incidents (higher latency range)
const latency = Math.floor(Math.random() * 1000) + 200; // 200-1200ms

// Fewer incidents (lower latency range)
const latency = Math.floor(Math.random() * 300) + 50; // 50-350ms
```

## 📚 Learn More

- **Architecture Details**: See `OPSGUARDIAN_ARCHITECTURE.md`
- **Motia Documentation**: https://motia.dev/docs
- **Event Steps Guide**: `.cursor/rules/motia/event-steps.mdc`
- **Cron Steps Guide**: `.cursor/rules/motia/cron-steps.mdc`
- **State Management**: `.cursor/rules/motia/state-management.mdc`
- **Streaming**: `.cursor/rules/motia/realtime-streaming.mdc`

## 🎉 What You've Built

✅ **Autonomous SRE Platform**: Detects and fixes issues without human intervention
✅ **Event-Driven Architecture**: 5 loosely-coupled steps
✅ **Durable Workflows**: Survives crashes mid-execution
✅ **Idempotent Operations**: Safe to retry
✅ **Real-time Monitoring**: Live dashboard updates
✅ **State Management**: Persistent incident tracking
✅ **Closed-Loop System**: Complete feedback cycle

## 🚀 Next Steps

1. **Integrate Real AI**: Replace mock AI with OpenAI/Anthropic
2. **Connect to Kubernetes**: Use real `kubectl` commands
3. **Build Dashboard**: Create React UI consuming streams
4. **Add Approval Flow**: Require human approval for critical actions
5. **Implement Rollback**: Auto-rollback if verification fails
6. **Create Analytics**: Track MTTR, incident frequency, etc.

---

**Happy Hacking! 🎯**

