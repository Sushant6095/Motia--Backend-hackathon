# OpsGuardian Dashboard - Visual Design Guide

## 🎨 Color Palette

### Primary Colors
```
Black Background:     #000000
Neon Green:          #22C55E (text-green-400)
Neon Cyan:           #06B6D4 (text-cyan-400)
Neon Blue:           #3B82F6 (text-blue-400)
Neon Purple:         #A855F7 (text-purple-400)
Neon Yellow:         #FACC15 (text-yellow-400)
```

### Background Shades
```
Dark Gray:           #111827 (bg-gray-900)
Medium Gray:         #1F2937 (bg-gray-800)
Light Gray:          #374151 (bg-gray-700)
```

### Border Colors
```
Green Border:        #10B981 (border-green-500)
Cyan Border:         #0891B2 (border-cyan-500)
Blue Border:         #2563EB (border-blue-500)
Purple Border:       #9333EA (border-purple-500)
```

## 📐 Layout Specifications

### Header
- **Height**: Auto (padding: 1.5rem)
- **Border**: 2px solid green (#10B981)
- **Title Font**: 1.875rem (text-3xl), bold, monospace
- **Status Badge**: Green pulse animation, rounded corners

### Stats Cards
- **Grid**: 3 columns, equal width
- **Gap**: 1.5rem (gap-6)
- **Card Height**: Auto (padding: 1.5rem)
- **Border**: 2px solid (color varies)
- **Shadow**: Colored glow effect matching border
- **Icon Size**: 2rem (w-8 h-8)
- **Number Font**: 2.25rem (text-4xl), bold

### Main Grid
- **Grid**: 2 columns, equal width
- **Gap**: 1.5rem (gap-6)
- **Min Height**: 400px for terminal

### AI Status Card
- **Border**: 2px solid blue (#2563EB)
- **Brain Icon**: 2.5rem (w-10 h-10)
- **Status Text**: 1.125rem (text-lg)
- **Message Box**: Black background, blue border, padding: 1rem
- **Decision Box**: Gradient background, green border
- **Confidence Number**: 3.75rem (text-6xl), bold

### Terminal Window
- **Border**: 2px solid green (#10B981)
- **Header**: Green background (opacity 30%), 2rem padding
- **Terminal Body**: Pure black background
- **Height**: 400px, scrollable
- **Font**: Courier New, 0.875rem (text-sm)
- **Text Color**: Green (#22C55E)
- **Timestamp Color**: Gray (#4B5563)
- **Cursor**: Blinking green block (▊)

### Incident Table
- **Border**: 2px solid cyan (#0891B2)
- **Header Background**: Cyan (opacity 30%)
- **Row Hover**: Cyan (opacity 10%)
- **Status Badges**:
  - RESOLVED: Green background, green border
  - EXECUTING: Yellow background, yellow border
  - OPEN: Red background, red border

## 🎭 Component States

### AI Status States

#### IDLE
```
Icon: Brain (static, blue)
Activity Icon: Gray, no pulse
Text Color: Gray (#9CA3AF)
Message: "IDLE - Monitoring systems..."
Decision Box: Hidden
```

#### ANALYZING
```
Icon: Brain (animated pulse, yellow)
Activity Icon: Yellow, pulsing
Text Color: Yellow (#FDE047), pulsing
Message: "🧠 AI is analyzing logs for service..."
Decision Box: Hidden
```

#### PLANNED
```
Icon: Brain (static, blue)
Activity Icon: Green, no pulse
Text Color: Green (#86EFAC)
Message: "💡 Plan generated: Restart Pod"
Decision Box: Visible with:
  - Confidence: 99% (large green number)
  - Action: RESTART_POD (cyan text)
```

### Connection Status Badge

#### Mock Data Mode
```
Icon: Activity (yellow)
Background: Yellow (opacity 30%)
Border: Yellow (#EAB308)
Text: "MOCK DATA"
```

#### Live - Connected
```
Icon: Wifi (green)
Background: Green (opacity 30%)
Border: Green (#10B981)
Text: "LIVE STREAM"
```

#### Live - Disconnected
```
Icon: WifiOff (red)
Background: Red (opacity 30%)
Border: Red (#DC2626)
Text: "DISCONNECTED"
```

## 🎬 Animations

### Pulse Animation
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
Duration: 2s
Timing: cubic-bezier(0.4, 0, 0.6, 1)
Iteration: infinite
```

**Used on:**
- System status indicator (green dot)
- AI brain icon (when analyzing)
- AI status text (when analyzing)

### Glow Effects
```css
box-shadow: 0 0 10px rgba(color, 0.5);
```

**Applied to:**
- All card borders
- Status badges
- Terminal window

### Hover Effects
```css
transition: all 0.2s ease-in-out;
```

**Applied to:**
- Table rows (background color change)
- Settings button (background color change)

## 📱 Responsive Breakpoints

### Desktop (Default)
- Stats Cards: 3 columns
- Main Grid: 2 columns
- Terminal Height: 400px

### Tablet (< 1024px)
```css
@media (max-width: 1024px) {
  /* Stats Cards: 2 columns */
  /* Main Grid: 1 column */
}
```

### Mobile (< 768px)
```css
@media (max-width: 768px) {
  /* Stats Cards: 1 column */
  /* Main Grid: 1 column */
  /* Reduce padding and font sizes */
}
```

## 🖼️ Visual Hierarchy

### Z-Index Layers
```
Settings Button:  z-50
Settings Panel:   z-50
Main Content:     z-0
```

### Font Sizes (Largest to Smallest)
```
Confidence Score:     3.75rem (60px)
Stats Numbers:        2.25rem (36px)
Header Title:         1.875rem (30px)
Decision Action:      1.5rem (24px)
Card Titles:          1.25rem (20px)
AI Status:            1.125rem (18px)
Body Text:            1rem (16px)
Terminal Text:        0.875rem (14px)
Table Headers:        0.75rem (12px)
Footer:               0.75rem (12px)
```

## 🎯 Interactive Elements

### Settings Button
- **Position**: Fixed top-right
- **Size**: 3rem × 3rem
- **Icon**: Settings gear (cyan)
- **Hover**: Darker background
- **Click**: Toggle settings panel

### Settings Panel
- **Position**: Fixed, below settings button
- **Width**: 24rem (384px)
- **Background**: Dark gray with cyan border
- **Contains**:
  - Checkbox for mock data toggle
  - Text input for backend URL
  - Info text

### Terminal Scrollbar
- **Width**: 8px
- **Track**: Dark gray (#111827)
- **Thumb**: Green (#047857)
- **Thumb Hover**: Lighter green (#059669)

## 📊 Data Visualization

### Stats Cards Format
```
┌─────────────────┐
│ [Icon]      [#] │  ← Icon left, number right
│ Description     │  ← Gray text, uppercase
└─────────────────┘
```

### Terminal Log Format
```
[HH:MM:SS] Message text
```

### Table Row Format
```
INC-123 | payment-gateway | RESTART_POD | [RESOLVED] | Dec 20, 2:30 PM
```

## 🎨 Typography

### Font Families
```
Primary:   'Courier New', monospace
Fallback:  monospace
```

### Font Weights
```
Normal:    400
Semibold:  600
Bold:      700
```

### Letter Spacing
```
Headers:   0.05em (tracking-wide)
Title:     0.1em (tracking-wider)
```

### Text Transform
```
Headers:   uppercase
Labels:    uppercase
Body:      none
```

## 🌈 Accessibility

### Contrast Ratios
- Green on Black: 7.5:1 (AAA)
- Cyan on Black: 8.2:1 (AAA)
- Blue on Black: 6.8:1 (AA)

### Focus States
All interactive elements have visible focus indicators.

### Screen Reader Support
- Semantic HTML elements
- ARIA labels where needed
- Alt text for icons

## 🎭 Theme Variations

### Current: Cyberpunk Green
Primary: Green, Secondary: Cyan/Blue

### Alternative: Matrix
Primary: Bright Green (#00FF00), Background: Dark Green tint

### Alternative: Tron
Primary: Cyan, Secondary: Orange, Background: Deep Blue

### Alternative: Hacker Red
Primary: Red (#FF0000), Secondary: Orange, Background: Black

---

**Design Philosophy**: "Functional minimalism meets cyberpunk aesthetics"

