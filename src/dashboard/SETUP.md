# OpsGuardian Dashboard - Setup Guide

## 🚀 Quick Start (3 Steps)

### 1. Install Dependencies
```bash
cd src/dashboard
npm install
```

### 2. Start the Dashboard
```bash
npm run dev
```

### 3. Open Your Browser
The dashboard will automatically open at `http://localhost:3000`

## 🎮 Using the Dashboard

### Mock Data Mode (Default)
- **Perfect for**: Demos, testing, UI development
- **No backend required**: Simulates incidents automatically
- **Frequency**: New events every 8 seconds
- **Scenarios**: 30% incidents, 70% normal health checks

### Live Stream Mode
1. Click the **Settings** icon (⚙️) in the top-right corner
2. Uncheck **"Use Mock Data"**
3. Ensure your Motia backend is running:
   ```bash
   # In the project root directory
   npm run dev
   ```
4. The dashboard will connect to `http://localhost:8080/streams/dashboard`

## 📡 Connecting to Motia Backend

The dashboard expects three stream channels from the `dashboard` stream:

### Channel: `terminal`
Command execution logs and system messages
```typescript
{
  id: string;
  channel: 'terminal';
  message: '> Executing: kubectl rollout restart deployment/payment-gateway';
  timestamp: string;
}
```

### Channel: `ai_status`
AI reasoning and decision updates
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

### Channel: `alerts`
Incident detection alerts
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

## 🛠️ Development

### File Structure
```
src/dashboard/
├── OpsGuardian.tsx           # Original mock-only component
├── OpsGuardianLive.tsx       # Enhanced component with live stream support
├── App.tsx                   # Main app with settings panel
├── hooks/
│   └── useMotiaStream.ts     # Custom hook for Motia streams
├── index.tsx                 # React entry point
├── index.css                 # Global styles + Tailwind
├── vite.config.ts            # Vite configuration
├── tailwind.config.js        # Tailwind configuration
├── package.json              # Dependencies
├── README.md                 # Feature documentation
└── SETUP.md                  # This file
```

### Available Scripts

```bash
# Start development server (with hot reload)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Customizing the UI

#### Colors
Edit Tailwind classes in the components:
- **Green**: `text-green-400`, `border-green-500`, `bg-green-900/30`
- **Cyan**: `text-cyan-400`, `border-cyan-500`, `bg-cyan-900/30`
- **Blue**: `text-blue-400`, `border-blue-500`, `bg-blue-900/30`

#### Animations
Modify `tailwind.config.js` or add custom CSS in `index.css`

#### Layout
Adjust grid columns in the component:
```tsx
<div className="grid grid-cols-3 gap-6">  {/* 3 columns */}
<div className="grid grid-cols-2 gap-6">  {/* 2 columns */}
```

## 🔧 Troubleshooting

### Dashboard won't connect to backend
1. Verify Motia backend is running: `npm run dev` (in project root)
2. Check the backend URL in settings (default: `http://localhost:8080`)
3. Open browser console (F12) to see connection errors
4. Ensure CORS is enabled on the Motia backend

### Mock data not appearing
- Mock data should start appearing within 8 seconds
- Check browser console for errors
- Try refreshing the page

### Terminal not auto-scrolling
- This is a known issue with some browsers
- Try scrolling manually to the bottom
- The terminal should auto-scroll on new messages

### Build errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Vite cache
rm -rf node_modules/.vite
npm run dev
```

## 🎯 Production Deployment

### Build the Dashboard
```bash
npm run build
```

Output will be in `dist/` directory.

### Serve Static Files
```bash
# Using a simple HTTP server
npx serve dist

# Or copy to your web server
cp -r dist/* /var/www/html/opsguardian/
```

### Environment Variables
Create a `.env` file for production:
```env
VITE_MOTIA_BASE_URL=https://your-motia-backend.com
```

Access in code:
```typescript
const baseUrl = import.meta.env.VITE_MOTIA_BASE_URL || 'http://localhost:8080';
```

## 📚 Additional Resources

- **Motia Documentation**: [motia.dev/docs](https://motia.dev/docs)
- **Tailwind CSS**: [tailwindcss.com/docs](https://tailwindcss.com/docs)
- **Lucide Icons**: [lucide.dev](https://lucide.dev)
- **React**: [react.dev](https://react.dev)

## 🤝 Contributing

To add new features:
1. Create a new component in the dashboard directory
2. Import and use in `App.tsx` or `OpsGuardianLive.tsx`
3. Follow the existing cyberpunk design patterns
4. Test in both mock and live modes

## 📝 License

Part of the OpsGuardian project. See main project LICENSE.

