# Integrating OpsGuardian Dashboard with Motia Backend

This guide shows how to connect the React dashboard to your Motia backend streams.

## 🔌 Backend Configuration

Your Motia backend already has the `dashboard` stream configured in `steps/dashboard.stream.ts`. The dashboard will automatically connect to this stream.

### Verify Stream Configuration

Check that `steps/dashboard.stream.ts` exists and exports:

```typescript
export const config: StreamConfig = {
  name: 'dashboard',
  type: 'stream',
  description: 'Real-time dashboard updates for OpsGuardian',
  flows: ['ops-guardian'],
};
```

## 📡 Stream Channels

The dashboard listens to three channels on the `dashboard` stream:

### 1. Terminal Channel
Used by steps to send command logs and execution updates.

**Example from Step 4 (Remediate Workflow):**
```typescript
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'terminal',
  message: `> Executing: kubectl rollout restart deployment/${serviceId}`,
  timestamp: new Date().toISOString(),
});
```

### 2. AI Status Channel
Used by Step 3 (AI Reasoning) to show analysis progress.

**Example from Step 3:**
```typescript
// Start analyzing
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'ai_status',
  message: `🧠 AI is analyzing logs for service ${serviceId}...`,
  timestamp: new Date().toISOString(),
});

// Show decision
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'ai_status',
  message: `💡 Plan generated: ${action}`,
  timestamp: new Date().toISOString(),
  metadata: {
    confidence: 99,
    action: 'RESTART_POD'
  }
});
```

### 3. Alerts Channel
Used by Step 2 (Detect Incident) to show new incidents.

**Example from Step 2:**
```typescript
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'alerts',
  message: `⚠️ ALERT: High latency detected on ${serviceId}`,
  timestamp: new Date().toISOString(),
  metadata: {
    incidentId,
    serviceId
  }
});
```

## 🚀 Running Both Together

### Terminal 1: Start Motia Backend
```bash
# In project root
npm run dev
```

This starts the Motia backend on `http://localhost:8080`

### Terminal 2: Start Dashboard
```bash
# In src/dashboard
npm run dev
```

This starts the React dashboard on `http://localhost:3000`

### Terminal 3: Watch Logs (Optional)
```bash
# In project root
npm run dev | grep "dashboard"
```

Filter logs to see only dashboard stream messages.

## 🔍 Testing the Integration

### 1. Enable Live Mode
1. Open dashboard at `http://localhost:3000`
2. Click the Settings icon (⚙️)
3. Uncheck "Use Mock Data"
4. Verify "LIVE STREAM" badge appears in header

### 2. Trigger an Incident
The backend automatically polls health every 10 seconds. When latency > 400ms, an incident is triggered.

**Watch for this sequence:**
1. **Terminal**: Health check log appears
2. **Alerts**: Red alert appears in stats card
3. **AI Status**: Changes to "ANALYZING" with yellow pulse
4. **Terminal**: AI decision log appears
5. **AI Status**: Shows confidence score and action
6. **Terminal**: Remediation command appears
7. **Terminal**: Success message after 10 seconds
8. **Incident Table**: New row added with "RESOLVED" status

### 3. Test Durability (Advanced)
1. Wait for an incident to start remediation
2. When you see "Executing: kubectl..." in terminal
3. Kill the Motia backend (Ctrl+C in Terminal 1)
4. Restart backend: `npm run dev`
5. Watch the workflow resume automatically
6. Dashboard should reconnect and show completion

## 🐛 Debugging

### Check Stream Connection

Open browser console (F12) and look for:
```
✅ Connected to Motia stream: dashboard
📨 [terminal]: > Executing: kubectl rollout restart...
📨 [ai_status]: 🧠 AI is analyzing logs...
```

### Common Issues

#### "DISCONNECTED" badge shows
- **Cause**: Backend not running or wrong URL
- **Fix**: Start backend with `npm run dev` in project root
- **Check**: Visit `http://localhost:8080/health` in browser

#### No messages appearing
- **Cause**: No incidents being triggered
- **Fix**: Wait up to 10 seconds for health check
- **Alternative**: Lower threshold in `steps/2-detect-incident.step.ts`:
  ```typescript
  if (latency > 200) { // Changed from 400
  ```

#### CORS errors in console
- **Cause**: Browser blocking cross-origin requests
- **Fix**: Motia should handle CORS automatically
- **Workaround**: Use browser extension to disable CORS for localhost

## 🎨 Customizing Stream Messages

### Add Custom Metadata
```typescript
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'terminal',
  message: '> Custom action completed',
  timestamp: new Date().toISOString(),
  metadata: {
    customField: 'value',
    duration: 1234,
    success: true
  }
});
```

### Create New Channels
1. Update `steps/dashboard.stream.ts` schema if needed
2. Send to new channel from any step:
   ```typescript
   await streams.dashboard.send({
     channel: 'metrics', // New channel
     // ... rest of message
   });
   ```
3. Update dashboard to listen:
   ```typescript
   const { messages } = useMotiaStream({
     streamName: 'dashboard',
     channels: ['terminal', 'ai_status', 'alerts', 'metrics'],
   });
   ```

## 📊 Monitoring Stream Health

### Backend Logs
Watch for stream send confirmations:
```bash
npm run dev | grep "stream"
```

### Dashboard Console
Enable verbose logging in `hooks/useMotiaStream.ts`:
```typescript
console.log(`📨 [${channel}]:`, data.message);
```

### Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "EventStream" or "dashboard"
4. See real-time stream messages

## 🚢 Production Deployment

### Backend
Deploy Motia backend to your cloud provider:
```bash
npm run build
npm run start
```

### Dashboard
Build and deploy static files:
```bash
cd src/dashboard
npm run build

# Deploy dist/ folder to:
# - Vercel
# - Netlify
# - AWS S3 + CloudFront
# - Your own web server
```

### Environment Variables
Set production backend URL:
```env
# .env.production
VITE_MOTIA_BASE_URL=https://api.opsguardian.com
```

Update `App.tsx`:
```typescript
const [motiaBaseUrl, setMotiaBaseUrl] = useState(
  import.meta.env.VITE_MOTIA_BASE_URL || 'http://localhost:8080'
);
```

## 🎯 Next Steps

- [ ] Add authentication to streams
- [ ] Implement stream reconnection logic
- [ ] Add historical data fetching
- [ ] Create incident detail modal
- [ ] Add metrics charts
- [ ] Implement alert sound effects
- [ ] Add mobile responsive design
- [ ] Create admin panel for configuration

## 📚 Resources

- **Motia Streams Documentation**: See `.cursor/rules/motia/realtime-streaming.mdc`
- **EventSource API**: [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)
- **Server-Sent Events**: [HTML5 Rocks Guide](https://www.html5rocks.com/en/tutorials/eventsource/basics/)

