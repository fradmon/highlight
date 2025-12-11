const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Highlights
  updateHighlights: (highlights) => ipcRenderer.send('update-highlights', highlights),
  clearHighlights: () => ipcRenderer.send('clear-highlights'),
  setThinkingMode: (enabled) => ipcRenderer.send('set-thinking-mode', enabled),
  setDemoMode: (enabled) => ipcRenderer.send('set-demo-mode', enabled),
  setHighlightBounds: (bounds) => ipcRenderer.send('set-highlight-bounds', bounds),
  highlightClicked: () => ipcRenderer.send('highlight-clicked'),
  onRenderHighlights: (callback) => ipcRenderer.on('render-highlights', (event, highlights) => callback(highlights)),
  onThinkingMode: (callback) => ipcRenderer.on('thinking-mode', (event, enabled) => callback(enabled)),
  onDemoMode: (callback) => ipcRenderer.on('demo-mode', (event, enabled) => callback(enabled)),
  onHighlightClicked: (callback) => ipcRenderer.on('highlight-clicked', () => callback()),
  
  // Window controls
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeApp: () => ipcRenderer.send('minimize-app'),
  closeMini: () => ipcRenderer.send('close-mini'),
  openFullApp: () => ipcRenderer.send('open-full-app'),
  switchToMini: () => ipcRenderer.send('switch-to-mini'),
  toggleAlwaysOnTop: (value) => ipcRenderer.send('toggle-always-on-top', value),
  
  // Recording mode
  startRecording: () => ipcRenderer.send('start-recording'),
  stopRecording: () => ipcRenderer.send('stop-recording'),
  boxCreated: (box) => ipcRenderer.send('box-created', box),
  recordingDone: () => ipcRenderer.send('recording-done'),
  setRecordingPaused: (paused) => ipcRenderer.send('set-recording-paused', paused),
  onBoxCreated: (callback) => ipcRenderer.on('box-created', (event, box) => callback(box)),
  onRecordingStopped: (callback) => ipcRenderer.on('recording-stopped', () => callback()),
  onTogglePause: (callback) => ipcRenderer.on('toggle-pause', () => callback()),
  
  // Script management
  saveScript: (script) => ipcRenderer.invoke('save-script', script),
  loadScripts: () => ipcRenderer.invoke('load-scripts'),
  deleteScript: (name) => ipcRenderer.invoke('delete-script', name),
  
  // System info
  getFocusedApp: () => ipcRenderer.invoke('get-focused-app')
});
