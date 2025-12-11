const { app, BrowserWindow, ipcMain, screen, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { uIOhook } = require('uiohook-napi');

let mainWindow;
let overlayWindow;
let recordingWindow;
let miniWindow;
let tray = null;
let highlights = [];
let isRecording = false;
let currentHighlightBounds = null;
let isDemoMode = false;
let mouseTrackingInterval = null;
let isMiniMode = false;

const scriptsPath = path.join(__dirname, 'scripts');

// Ensure scripts directory exists
if (!fs.existsSync(scriptsPath)) {
  fs.mkdirSync(scriptsPath);
}

function createMainWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  mainWindow = new BrowserWindow({
    width: 440,
    height: 700,
    x: width - 460,
    y: height - 730,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    resizable: true,
    skipTaskbar: false,
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: -100, y: -100 }
  });

  mainWindow.loadFile('index.html');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  
  mainWindow.on('closed', () => {
    mainWindow = null;
    if (overlayWindow) overlayWindow.close();
    if (recordingWindow) recordingWindow.close();
  });
}

function createOverlayWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.size;
  
  overlayWindow = new BrowserWindow({
    width: width,
    height: height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    focusable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    enableLargerThanScreen: true
  });

  // Set to screen-saver level to appear above the menu bar
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.loadFile('overlay.html');
  
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

function createRecordingWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.size;
  
  recordingWindow = new BrowserWindow({
    width: width,
    height: height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    focusable: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    enableLargerThanScreen: true
  });

  // Set to screen-saver level to appear above the menu bar
  recordingWindow.setAlwaysOnTop(true, 'screen-saver');
  recordingWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  recordingWindow.loadFile('recording.html');
  
  recordingWindow.on('closed', () => {
    recordingWindow = null;
    isRecording = false;
  });
}

function createMiniWindow() {
  if (miniWindow) {
    miniWindow.show();
    miniWindow.focus();
    return;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width } = primaryDisplay.workAreaSize;
  
  miniWindow = new BrowserWindow({
    width: 520,
    height: 56,
    x: width - 540,
    y: 40,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  miniWindow.setAlwaysOnTop(true, 'floating');
  miniWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  miniWindow.loadFile('mini.html');
  
  miniWindow.on('closed', () => {
    miniWindow = null;
    isMiniMode = false;
  });

  miniWindow.on('blur', () => {
    // Don't hide if we're in an active demo
    if (!isDemoMode && miniWindow) {
      // Keep it visible but you could hide it here if preferred
    }
  });
}

function createTray() {
  // Create a simple 22x22 icon for macOS menu bar (standard size)
  const size = 22;
  const canvas = Buffer.alloc(size * size * 4); // RGBA
  
  // Draw a simple layers/highlight icon
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      
      // Draw three stacked rectangles (like layers)
      const inRect1 = x >= 4 && x <= 17 && y >= 4 && y <= 10;
      const inRect2 = x >= 6 && x <= 19 && y >= 8 && y <= 14;
      const inRect3 = x >= 2 && x <= 15 && y >= 12 && y <= 18;
      
      if (inRect1 || inRect2 || inRect3) {
        canvas[idx] = 0;     // R
        canvas[idx + 1] = 0; // G
        canvas[idx + 2] = 0; // B
        canvas[idx + 3] = 255; // A (fully opaque)
      } else {
        canvas[idx] = 0;
        canvas[idx + 1] = 0;
        canvas[idx + 2] = 0;
        canvas[idx + 3] = 0; // Transparent
      }
    }
  }
  
  let trayIcon = nativeImage.createFromBuffer(canvas, { width: size, height: size });
  
  // Make it a template image for macOS (adapts to dark/light mode)
  trayIcon.setTemplateImage(true);
  
  tray = new Tray(trayIcon);
  tray.setToolTip('Highlight AI');
  
  // Click to toggle mini window
  tray.on('click', () => {
    if (miniWindow && miniWindow.isVisible()) {
      miniWindow.hide();
      isMiniMode = false;
    } else {
      createMiniWindow();
      isMiniMode = true;
    }
  });

  // Right-click menu
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: 'Open Mini Chat', 
      click: () => {
        createMiniWindow();
        isMiniMode = true;
      }
    },
    { 
      label: 'Open Full App', 
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    { 
      label: 'Quit', 
      click: () => {
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
}

app.whenReady().then(() => {
  createMainWindow();
  createOverlayWindow();
  // createTray(); // Disabled for now

  // Global shortcut to toggle visibility
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
      }
    }
  });

  // Global shortcut to toggle mini window
  globalShortcut.register('CommandOrControl+Shift+M', () => {
    if (miniWindow && miniWindow.isVisible()) {
      miniWindow.hide();
      isMiniMode = false;
    } else {
      createMiniWindow();
      isMiniMode = true;
    }
  });

  // Escape to cancel recording
  globalShortcut.register('Escape', () => {
    if (recordingWindow) {
      recordingWindow.close();
      isRecording = false;
      if (mainWindow) {
        mainWindow.webContents.send('recording-stopped');
      }
    }
  });

  // Cmd/Ctrl+P to toggle pause during recording
  globalShortcut.register('CommandOrControl+P', () => {
    if (recordingWindow && isRecording) {
      recordingWindow.webContents.send('toggle-pause');
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
      createOverlayWindow();
    }
  });
});

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll();
  if (uiohookStarted) {
    uIOhook.stop();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (uiohookStarted) {
    uIOhook.stop();
  }
});

// IPC handlers
ipcMain.on('update-highlights', (event, newHighlights) => {
  highlights = newHighlights;
  if (overlayWindow) {
    overlayWindow.webContents.send('render-highlights', highlights);
  }
});

ipcMain.on('clear-highlights', () => {
  highlights = [];
  if (overlayWindow) {
    overlayWindow.webContents.send('render-highlights', []);
  }
});

ipcMain.on('set-thinking-mode', (event, enabled) => {
  if (overlayWindow) {
    overlayWindow.webContents.send('thinking-mode', enabled);
  }
});

ipcMain.on('set-demo-mode', (event, enabled) => {
  isDemoMode = enabled;
  if (overlayWindow) {
    // Always ignore mouse events - clicks pass through
    overlayWindow.setIgnoreMouseEvents(true, { forward: true });
    overlayWindow.webContents.send('demo-mode', enabled);
  }
  
  if (enabled) {
    // Start tracking mouse position
    startMouseTracking();
  } else {
    stopMouseTracking();
    currentHighlightBounds = null;
  }
});

ipcMain.on('set-highlight-bounds', (event, bounds) => {
  currentHighlightBounds = bounds;
  console.log('Highlight bounds updated:', bounds);
});

let clickCooldown = false;
let uiohookStarted = false;

// Global mouse click handler
function onGlobalMouseClick(e) {
  if (!isDemoMode || !currentHighlightBounds || clickCooldown) return;
  
  const bounds = currentHighlightBounds;
  const isInBounds = e.x >= bounds.x && 
      e.x <= bounds.x + bounds.width &&
      e.y >= bounds.y && 
      e.y <= bounds.y + bounds.height;
  
  console.log('Global click at:', e.x, e.y, 'In bounds:', isInBounds);
  
  if (isInBounds) {
    console.log('Click detected in highlight area!');
    
    // Set cooldown to prevent double-triggers
    clickCooldown = true;
    
    // Send to whichever window is active
    if (miniWindow) {
      miniWindow.webContents.send('highlight-clicked');
    }
    if (mainWindow) {
      mainWindow.webContents.send('highlight-clicked');
    }
    
    // Reset cooldown after step transition
    setTimeout(() => {
      clickCooldown = false;
      console.log('Ready for next click');
    }, 1200);
  }
}

function startMouseTracking() {
  console.log('Starting global mouse tracking with uiohook');
  
  if (!uiohookStarted) {
    uIOhook.on('click', onGlobalMouseClick);
    uIOhook.start();
    uiohookStarted = true;
  }
}

function stopMouseTracking() {
  console.log('Stopping mouse tracking');
  // Don't stop uiohook completely, just reset state
  clickCooldown = false;
}


ipcMain.on('close-app', () => {
  app.quit();
});

ipcMain.on('minimize-app', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.on('close-mini', () => {
  if (miniWindow) {
    miniWindow.hide();
    isMiniMode = false;
  }
});

ipcMain.on('open-full-app', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
  if (miniWindow) {
    miniWindow.hide();
    isMiniMode = false;
  }
});

ipcMain.on('switch-to-mini', () => {
  if (mainWindow) {
    mainWindow.hide();
  }
  createMiniWindow();
  isMiniMode = true;
});

// Get focused app info (macOS)
ipcMain.handle('get-focused-app', async () => {
  if (process.platform !== 'darwin') {
    return { name: 'App', icon: null };
  }
  
  try {
    const { exec } = require('child_process');
    const { promisify } = require('util');
    const execAsync = promisify(exec);
    
    // Get frontmost app name using AppleScript
    const { stdout } = await execAsync(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true'`);
    const appName = stdout.trim();
    
    // Check for custom icon in icons folder
    const iconsPath = path.join(__dirname, 'icons');
    const appNameLower = appName.toLowerCase().replace(/\s+/g, '');
    
    // Try different naming conventions
    const possibleNames = [
      appNameLower,
      appNameLower.replace('adobephotoshop', 'photoshop'),
      appNameLower.replace('adobe', ''),
      appName.toLowerCase().split(' ').pop(), // Last word (e.g., "Photoshop" from "Adobe Photoshop")
      'photoshop' // Always try photoshop if name contains it
    ];
    
    // Add photoshop specifically if name contains it
    if (appNameLower.includes('photoshop')) {
      possibleNames.unshift('photoshop');
    }
    
    console.log('App name:', appName, 'Trying icons:', possibleNames);
    
    let customIconPath = null;
    for (const name of possibleNames) {
      const svgPath = path.join(iconsPath, `${name}.svg`);
      const pngPath = path.join(iconsPath, `${name}.png`);
      console.log('Checking:', pngPath, fs.existsSync(pngPath));
      if (fs.existsSync(svgPath)) {
        customIconPath = svgPath;
        break;
      } else if (fs.existsSync(pngPath)) {
        customIconPath = pngPath;
        break;
      }
    }
    
    console.log('Found icon:', customIconPath);
    
    return { 
      name: appName, 
      customIcon: customIconPath 
    };
  } catch (error) {
    console.error('Error getting focused app:', error);
    return { name: 'App', customIcon: null };
  }
});

ipcMain.on('toggle-always-on-top', (event, value) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(value);
  }
});

// Recording mode handlers
ipcMain.on('start-recording', () => {
  isRecording = true;
  createRecordingWindow();
});

ipcMain.on('stop-recording', () => {
  if (recordingWindow) {
    recordingWindow.close();
  }
  isRecording = false;
});

ipcMain.on('box-created', (event, box) => {
  if (mainWindow) {
    mainWindow.webContents.send('box-created', box);
  }
});

ipcMain.on('recording-done', () => {
  if (recordingWindow) {
    recordingWindow.close();
  }
  isRecording = false;
  if (mainWindow) {
    mainWindow.webContents.send('recording-stopped');
  }
});

ipcMain.on('set-recording-paused', (event, paused) => {
  if (recordingWindow) {
    if (paused) {
      // Allow mouse events to pass through to the desktop
      recordingWindow.setIgnoreMouseEvents(true, { forward: true });
    } else {
      // Capture mouse events for drawing boxes
      recordingWindow.setIgnoreMouseEvents(false);
    }
  }
});

// Script management
ipcMain.handle('save-script', async (event, script) => {
  const fileName = `${script.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
  const filePath = path.join(scriptsPath, fileName);
  fs.writeFileSync(filePath, JSON.stringify(script, null, 2));
  return { success: true, path: filePath };
});

ipcMain.handle('load-scripts', async () => {
  const files = fs.readdirSync(scriptsPath).filter(f => f.endsWith('.json'));
  const scripts = files.map(f => {
    const content = fs.readFileSync(path.join(scriptsPath, f), 'utf-8');
    return JSON.parse(content);
  });
  return scripts;
});

ipcMain.handle('delete-script', async (event, scriptName) => {
  const fileName = `${scriptName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
  const filePath = path.join(scriptsPath, fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return { success: true };
  }
  return { success: false };
});
