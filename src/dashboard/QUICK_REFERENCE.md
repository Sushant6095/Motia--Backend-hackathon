# OpsGuardian Dashboard - Quick Reference Card

## 🚀 Essential Commands

```bash
# Install
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📡 Stream Integration

### Connect to Motia Stream
```typescript
import { useOpsGuardianStream } from './hooks/useMotiaStream';

const { messages, isConnected } = useOpsGuardianStream('http://localhost:8080');
```

### Send to Stream (Backend)
```typescript
// Terminal logs
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'terminal',
  message: '> Command executed',
  timestamp: new Date().toISOString(),
});

// AI status
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'ai_status',
  message: '🧠 Analyzing...',
  timestamp: new Date().toISOString(),
  metadata: { confidence: 99, action: 'RESTART_POD' }
});

// Alerts
await streams.dashboard.send({
  id: crypto.randomUUID(),
  channel: 'alerts',
  message: '⚠️ ALERT: High latency',
  timestamp: new Date().toISOString(),
  metadata: { incidentId: 'INC-123', serviceId: 'payment-gateway' }
});
```

## 🎨 Color Classes

```tsx
// Borders
border-green-500   // #10B981
border-cyan-500    // #0891B2
border-blue-500    // #2563EB
border-purple-500  // #9333EA

// Text
text-green-400     // #22C55E
text-cyan-400      // #06B6D4
text-blue-400      // #3B82F6
text-purple-400    // #A855F7

// Backgrounds
bg-gray-900        // #111827
bg-black           // #000000
```

## 🧩 Component Structure

```tsx
<div className="bg-gray-900 border-2 border-cyan-500 rounded-lg p-6 shadow-lg shadow-cyan-500/20">
  {/* Card content */}
</div>
```

## 📊 State Management

```typescript
// AI Status
interface AIStatus {
  state: 'idle' | 'analyzing' | 'planned';
  message: string;
  confidence?: number;
  action?: string;
}

// Incident
interface Incident {
  id: string;
  serviceId: string;
  action: string;
  status: 'OPEN' | 'EXECUTING' | 'RESOLVED';
  detectedAt: string;
  resolvedAt?: string;
}

// Terminal Log
interface TerminalLog {
  id: string;
  message: string;
  timestamp: string;
}
```

## 🎭 Icons (Lucide React)

```tsx
import { 
  Brain,        // AI agent
  Activity,     // Status indicator
  Clock,        // MTTR
  Zap,          // Workflows
  Terminal,     // Terminal window
  AlertTriangle,// Incidents
  CheckCircle2, // Success
  Cpu,          // System
  Wifi,         // Connected
  WifiOff,      // Disconnected
  Settings      // Settings
} from 'lucide-react';
```

## 🔧 Environment Variables

```env
VITE_MOTIA_BASE_URL=http://localhost:8080
VITE_USE_MOCK_DATA=true
VITE_STREAM_NAME=dashboard
VITE_STREAM_CHANNELS=terminal,ai_status,alerts
```

## 📂 File Locations

```
Components:     src/dashboard/OpsGuardianLive.tsx
Hooks:          src/dashboard/hooks/useMotiaStream.ts
Styles:         src/dashboard/index.css
Config:         src/dashboard/vite.config.ts
Types:          TypeScript interfaces in components
```

## 🎯 Key Features

- **Mock Mode**: `useMockData={true}` - No backend needed
- **Live Mode**: `useMockData={false}` - Connects to Motia
- **Settings**: Click ⚙️ icon to toggle modes
- **Auto-scroll**: Terminal scrolls automatically
- **Animations**: Pulse on analyzing, glow on borders

## 🐛 Debug Checklist

- [ ] Backend running on port 8080?
- [ ] Settings panel shows "LIVE STREAM"?
- [ ] Browser console shows connection logs?
- [ ] Network tab shows EventSource?
- [ ] CORS enabled on backend?

## 📚 Documentation Files

- `README.md` - Overview
- `SETUP.md` - Installation
- `INTEGRATION.md` - Backend connection
- `VISUAL_GUIDE.md` - Design specs
- `DASHBOARD_SUMMARY.md` - Complete summary
- `QUICK_REFERENCE.md` - This file

## 🎨 Tailwind Utilities

```css
/* Glow effect */
shadow-lg shadow-cyan-500/20

/* Pulse animation */
animate-pulse

/* Grid layouts */
grid grid-cols-3 gap-6
grid grid-cols-2 gap-6

/* Scrollbar */
scrollbar-thin scrollbar-thumb-green-700 scrollbar-track-gray-900
```

## 🚀 Production Build

```bash
# Build
npm run build

# Output
dist/
├── index.html
├── assets/
│   ├── index-[hash].js
│   └── index-[hash].css
└── ...

# Deploy to
- Vercel: vercel deploy
- Netlify: netlify deploy --prod
- AWS S3: aws s3 sync dist/ s3://bucket-name
```

## 🔗 Useful Links

- Motia Docs: https://motia.dev/docs
- Tailwind: https://tailwindcss.com/docs
- Lucide: https://lucide.dev
- React: https://react.dev
- Vite: https://vitejs.dev

---

**Quick Tip**: Keep this file open while developing!

