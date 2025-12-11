# Highlight AI Copilot

A modern, sleek Electron app that serves as an AI copilot to help you navigate your computer. Ask questions and get step-by-step instructions with visual screen highlights.

![Highlight AI](https://via.placeholder.com/800x500/0c0c0e/6366f1?text=Highlight+AI+Copilot)

## Features

- 🎨 **Modern Dark Mode Design** - Sleek, semi-transparent UI with glass morphism effects
- 💬 **AI Chat Interface** - Ask questions naturally and get step-by-step guidance
- 🔍 **Screen Highlighting** - Visual overlays that highlight relevant areas on your screen
- ⌨️ **Global Shortcut** - Toggle visibility with `⌘+Shift+H`
- 🎯 **Interactive Steps** - Click on any step to focus that specific highlight
- ✨ **Smooth Animations** - Polished micro-interactions throughout

## Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the app:
   ```bash
   npm start
   ```

## Usage

1. **Ask a Question** - Type your question in the input field and press Enter
2. **View Steps** - The AI will respond with numbered steps
3. **See Highlights** - Visual highlights appear on your screen showing relevant areas
4. **Click Steps** - Click any step to focus on that specific highlight
5. **Clear Highlights** - Use the "Clear" button to remove all screen highlights

## Quick Actions

The app includes quick action buttons for common tasks:
- 📸 **Screenshots** - Learn keyboard shortcuts for capturing your screen
- ⚙️ **Settings** - Navigate to System Settings
- 🚫 **Force Quit** - Close unresponsive applications

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘+Shift+H` | Toggle app visibility |
| `Enter` | Send message |
| `Shift+Enter` | New line in message |

## Tech Stack

- **Electron** - Cross-platform desktop framework
- **HTML/CSS** - Modern UI with CSS variables and animations
- **JavaScript** - Vanilla JS for lightweight performance

## Design Philosophy

Highlight AI features a modern startup aesthetic with:
- Semi-transparent glass morphism effects
- Gradient accents (indigo to pink)
- Outfit font family for a clean, modern look
- JetBrains Mono for code/shortcuts
- Smooth cubic-bezier animations
- Always-on-top floating window

## Development

```bash
# Run with dev logging
npm run dev

# Package for distribution (requires electron-builder)
npm run build
```

## License

MIT

