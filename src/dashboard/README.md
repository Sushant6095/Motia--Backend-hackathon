# 🚀 OpsGuardian Mission Control Dashboard

> A cyberpunk-themed, real-time monitoring dashboard for the OpsGuardian Autonomous SRE Platform

[![React](https://img.shields.io/badge/React-18.2.0-61dafb?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3-38bdf8?logo=tailwindcss)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-4.3-646cff?logo=vite)](https://vitejs.dev)

## ✨ Features at a Glance

🎮 **Dual Mode Operation** - Mock data for demos, live streams for production
🎨 **Cyberpunk Aesthetic** - Neon green/cyan/blue on pure black
📡 **Real-time Streaming** - Server-Sent Events from Motia backend
🤖 **AI Visualization** - Live AI reasoning with confidence scores
📊 **Incident Tracking** - Color-coded status table with history
⚡ **Auto-scrolling Terminal** - Classic hacker-style command logs
🔧 **Settings Panel** - Toggle modes and configure backend URL
📱 **Responsive Design** - Grid-based layout with Tailwind CSS

## 🎨 Visual Design

- **Theme**: Dark mode with hacker/cyberpunk aesthetic
- **Colors**: Black background (#000000) with neon green (#22C55E), cyan (#06B6D4), and blue (#3B82F6) accents
- **Typography**: Monospace fonts (Courier New) throughout
- **Layout**: Responsive grid-based dashboard with glowing borders
- **Animations**: Pulsing indicators, smooth transitions, auto-scroll

![Dashboard Preview](https://via.placeholder.com/1200x600/000000/22C55E?text=OpsGuardian+Mission+Control)

## 🚀 Quick Start (30 seconds)

### Step 1: Install Dependencies
```bash
cd src/dashboard
npm install
```

### Step 2: Start the Dashboard
```bash
npm run dev
```

### Step 3: Open Your Browser
The dashboard automatically opens at `http://localhost:3000`

**That's it!** The dashboard starts in **mock mode** by default, so you'll see simulated incidents immediately without needing the backend.

---

## 📖 Table of Contents

- [Features](#-features-at-a-glance)
- [Quick Start](#-quick-start-30-seconds)
- [Dashboard Components](#-dashboard-components)
- [Data Flow](#-data-flow)
- [Mock Data Simulation](#-mock-data-simulation)
- [Connecting to Motia Backend](#-connecting-to-motia-backend)
- [Customization](#-customization)
- [Development](#-development)
- [Production Deployment](#-production-deployment)
- [Documentation](#-documentation)

---

## 🎯 Two Ways to Run

### Option 1: Mock Mode (Default - No Backend Required)
Perfect for demos, testing, and UI development. Simulates realistic incidents automatically.

```bash
npm run dev
# Dashboard opens with mock data
# New incidents appear every 8 seconds
```

### Option 2: Live Mode (Connect to Motia Backend)
Real-time streaming from your Motia backend.

```bash
# Terminal 1: Start Motia backend
cd ../..  # Go to project root
npm run dev

# Terminal 2: Start dashboard
cd src/dashboard
npm run dev

# In the dashboard:
# 1. Click Settings (⚙️) icon
# 2. Uncheck "Use Mock Data"
# 3. Watch live data stream in!
```

## 📊 Dashboard Components

### 1. Header
- **Title**: "OPSGUARDIAN // AUTONOMOUS CONTROL PLANE"
- **Status Badge**: "SYSTEM: ONLINE" with animated green pulse

### 2. Stats Cards (Top Row)
- **Active Incidents**: Real-time count of ongoing incidents
- **Mean Time to Recovery (MTTR)**: Average resolution time
- **Durable Workflows**: Count of active resilient workflows

### 3. AI Agent Status Card (Left Column)
- **AI Brain Icon**: Animated when analyzing
- **Status Display**: IDLE / ANALYZING / PLANNED
- **Decision Box**: Shows confidence score (99%) and recommended action (RESTART_POD)
- **Visual Feedback**: Color-coded states with animations

### 4. Terminal Window (Right Column)
- **Classic Terminal**: Black background, green monospace text
- **Auto-scroll**: Automatically scrolls to latest logs
- **Real-time Logs**: Displays system events, AI decisions, and command executions
- **Timestamp**: Each log entry includes timestamp

### 5. Incident History Table (Bottom)
- **Columns**: ID, Service, Action Taken, Status, Detected At
- **Status Badges**: Color-coded (Green=Resolved, Yellow=Executing, Red=Open)
- **Hover Effects**: Interactive row highlighting

## 🔄 Data Flow

The dashboard is structured to consume three Motia stream channels:

### Stream: `dashboard`

#### Channel: `terminal`
Receives command execution logs:
```typescript
{
  id: string;
  channel: 'terminal';
  message: '> Executing: kubectl rollout restart deployment/payment-gateway';
  timestamp: string;
}
```

#### Channel: `ai_status`
Receives AI reasoning updates:
```typescript
{
  id: string;
  channel: 'ai_status';
  message: '🧠 AI is analyzing logs for service payment-gateway...';
  timestamp: string;
  metadata?: {
    confidence?: number;
    action?: string;
  }
}
```

#### Channel: `alerts`
Receives incident alerts:
```typescript
{
  id: string;
  channel: 'alerts';
  message: '⚠️ ALERT: High latency detected on payment-gateway';
  timestamp: string;
  metadata?: {
    incidentId: string;
    serviceId: string;
  }
}
```

## 🎭 Mock Data Simulation

The dashboard includes a `simulateIncomingStream()` function that generates realistic data every 8 seconds:

- **30% chance**: Full incident scenario (detection → AI analysis → remediation → resolution)
- **70% chance**: Normal health check log

This allows you to see the UI animations immediately without connecting the backend.

## 🔌 Connecting to Motia Backend

To connect to the real Motia streams, replace the mock simulation with:

```typescript
// Example using EventSource (SSE)
useEffect(() => {
  const eventSource = new EventSource('http://localhost:8080/streams/dashboard');
  
  eventSource.addEventListener('terminal', (event) => {
    const data = JSON.parse(event.data);
    setTerminalLogs(prev => [...prev, {
      id: data.id,
      message: data.message,
      timestamp: data.timestamp
    }]);
  });
  
  eventSource.addEventListener('ai_status', (event) => {
    const data = JSON.parse(event.data);
    // Update AI status based on message content
    if (data.message.includes('analyzing')) {
      setAiStatus({ state: 'analyzing', message: data.message });
    } else if (data.message.includes('Plan generated')) {
      setAiStatus({
        state: 'planned',
        message: data.message,
        confidence: data.metadata?.confidence,
        action: data.metadata?.action
      });
    }
  });
  
  return () => eventSource.close();
}, []);
```

## 🎨 Customization

### Colors
Edit the Tailwind classes in `OpsGuardian.tsx`:
- Green accents: `text-green-400`, `border-green-500`
- Cyan accents: `text-cyan-400`, `border-cyan-500`
- Blue accents: `text-blue-400`, `border-blue-500`

### Animations
Modify animation speeds in `tailwind.config.js` or add custom animations in `index.css`.

### Layout
The grid layout uses Tailwind's responsive grid system. Adjust `grid-cols-*` classes for different layouts.

## 📦 Dependencies

- **React 18.2.0**: UI framework
- **Lucide React**: Icon library
- **Tailwind CSS**: Utility-first CSS framework
- **Vite**: Build tool and dev server

## 🛠️ Development

### File Structure
```
src/dashboard/
├── OpsGuardian.tsx       # Main dashboard component
├── App.tsx               # App wrapper
├── index.tsx             # React entry point
├── index.css             # Global styles + Tailwind
├── index-standalone.html # Vite HTML template
├── vite.config.ts        # Vite configuration
├── tailwind.config.js    # Tailwind configuration
├── postcss.config.js     # PostCSS configuration
├── package.json          # Dependencies
└── README.md             # This file
```

### Build for Production
```bash
npm run build
```

Output will be in `dist/` directory.

### Preview Production Build
```bash
npm run preview
```

## 🎯 Features Demonstrated

✅ Real-time streaming data visualization  
✅ Cyberpunk/hacker aesthetic  
✅ Auto-scrolling terminal logs  
✅ Animated AI status indicators  
✅ Color-coded incident tracking  
✅ Responsive grid layout  
✅ Mock data simulation for testing  
✅ Ready for Motia stream integration  

## 📚 Complete Documentation

This dashboard includes comprehensive documentation:

- **`README.md`** (this file) - Overview and quick start
- **`SETUP.md`** - Detailed installation and configuration
- **`INTEGRATION.md`** - Backend integration guide with examples
- **`DASHBOARD_SUMMARY.md`** - Complete feature summary
- **`VISUAL_GUIDE.md`** - Design specifications and color palette

## 📝 Next Steps

- Connect to actual Motia backend streams (see `INTEGRATION.md`)
- Add WebSocket support for bidirectional communication
- Implement incident filtering and search
- Add historical charts and metrics
- Create incident detail modal
- Add sound effects for alerts
- Implement dark/light theme toggle

## 🤝 Support

For detailed help:
- **Installation issues**: See `SETUP.md`
- **Backend connection**: See `INTEGRATION.md`
- **Design questions**: See `VISUAL_GUIDE.md`
- **Feature overview**: See `DASHBOARD_SUMMARY.md`

---

**Built with ❤️ for the OpsGuardian Autonomous SRE Platform**

