// DOM Elements
const closeBtn = document.getElementById('close-btn');
const minimizeBtn = document.getElementById('minimize-btn');

// Tab elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Record tab elements
const scriptNameInput = document.getElementById('script-name');
const triggerPhraseInput = document.getElementById('trigger-phrase');
const responseTextInput = document.getElementById('response-text');
const startRecordBtn = document.getElementById('start-record-btn');
const stepsList = document.getElementById('steps-list');
const clearStepsBtn = document.getElementById('clear-steps-btn');
const saveScriptBtn = document.getElementById('save-script-btn');

// Scripts tab elements
const scriptsList = document.getElementById('scripts-list');

// Demo tab elements
const demoChat = document.getElementById('demo-chat');
const demoWelcome = document.getElementById('demo-welcome');
const demoInput = document.getElementById('demo-input');
const demoSendBtn = document.getElementById('demo-send-btn');
const demoClearBtn = document.getElementById('demo-clear-btn');

// State
let recordedSteps = [];
let savedScripts = [];
let isRecording = false;
let currentDemoScript = null;
let currentStepIndex = 0;
let isPlayingDemo = false;

const colors = ['#6366f1', '#8b5cf6', '#a855f7', '#c026d3', '#ec4899', '#f43f5e'];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  loadScripts();
});

function setupEventListeners() {
  // Window controls
  closeBtn.addEventListener('click', () => window.electronAPI.closeApp());
  minimizeBtn.addEventListener('click', () => window.electronAPI.minimizeApp());
  
  // Mini mode button
  const miniModeBtn = document.getElementById('mini-mode-btn');
  if (miniModeBtn) {
    miniModeBtn.addEventListener('click', () => window.electronAPI.switchToMini());
  }

  // Tab navigation
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Record tab
  startRecordBtn.addEventListener('click', toggleRecording);
  clearStepsBtn.addEventListener('click', clearSteps);
  saveScriptBtn.addEventListener('click', saveScript);

  // Form validation
  [scriptNameInput, triggerPhraseInput].forEach(input => {
    input.addEventListener('input', validateForm);
  });

  // Listen for boxes from recording window
  window.electronAPI.onBoxCreated((box) => {
    addRecordedStep(box);
  });

  window.electronAPI.onRecordingStopped(() => {
    isRecording = false;
    startRecordBtn.classList.remove('recording');
    startRecordBtn.innerHTML = `
      <div class="record-btn-icon">
        <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/>
          <circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/>
        </svg>
      </div>
      <span>Draw Highlight Boxes</span>
    `;
  });

  // Listen for highlight box clicks from overlay
  window.electronAPI.onHighlightClicked(() => {
    if (isPlayingDemo) {
      advanceDemo();
    }
  });

  // Keyboard shortcut to advance demo (Space bar)
  document.addEventListener('keydown', (e) => {
    if (isPlayingDemo && e.code === 'Space' && !e.target.matches('input, textarea')) {
      e.preventDefault();
      advanceDemo();
    }
  });

  // Demo tab
  demoSendBtn.addEventListener('click', sendDemoMessage);
  demoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendDemoMessage();
    }
  });
  demoInput.addEventListener('input', autoResizeTextarea);
  demoClearBtn.addEventListener('click', () => {
    window.electronAPI.clearHighlights();
  });
}

function autoResizeTextarea() {
  demoInput.style.height = 'auto';
  demoInput.style.height = Math.min(demoInput.scrollHeight, 120) + 'px';
}

// Tab Navigation
function switchTab(tabName) {
  tabBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tabName));
  tabContents.forEach(content => content.classList.toggle('active', content.id === `tab-${tabName}`));
  
  if (tabName === 'scripts') {
    loadScripts();
  }
}

// Recording
function toggleRecording() {
  if (isRecording) {
    window.electronAPI.stopRecording();
  } else {
    isRecording = true;
    startRecordBtn.classList.add('recording');
    startRecordBtn.innerHTML = `
      <div class="record-btn-icon">
        <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
          <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor"/>
        </svg>
      </div>
      <span>Stop Recording</span>
    `;
    window.electronAPI.startRecording();
  }
}

function addRecordedStep(box) {
  const stepNumber = recordedSteps.length + 1;
  box.stepNumber = stepNumber;
  box.title = `Step ${stepNumber}`;
  box.description = '';
  recordedSteps.push(box);
  renderSteps();
  validateForm();
  
  // Show highlights
  window.electronAPI.updateHighlights(recordedSteps.map(step => ({
    x: step.x,
    y: step.y,
    width: step.width,
    height: step.height,
    label: step.title,
    description: step.description,
    color: step.color
  })));
}

function renderSteps() {
  if (recordedSteps.length === 0) {
    stepsList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" width="32" height="32">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="1.5"/>
          <path d="M12 8V16M8 12H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <p>No steps recorded yet</p>
        <span>Click "Draw Highlight Boxes" to start</span>
      </div>
    `;
    return;
  }

  stepsList.innerHTML = recordedSteps.map((step, index) => `
    <div class="step-item" data-index="${index}">
      <div class="step-number" style="background: ${step.color}">${index + 1}</div>
      <div class="step-content">
        <input 
          type="text" 
          class="step-input title" 
          value="${escapeHtml(step.title)}" 
          placeholder="Step title"
          data-field="title"
          data-index="${index}"
        >
        <input 
          type="text" 
          class="step-input description" 
          value="${escapeHtml(step.description || '')}" 
          placeholder="Description (optional)"
          data-field="description"
          data-index="${index}"
        >
        <div class="step-coords">
          ${Math.round(step.x)}, ${Math.round(step.y)} • ${Math.round(step.width)}×${Math.round(step.height)}
        </div>
      </div>
      <button class="step-delete" data-index="${index}" title="Delete step">
        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
          <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  `).join('');

  // Add event listeners
  stepsList.querySelectorAll('.step-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const index = parseInt(e.target.dataset.index);
      const field = e.target.dataset.field;
      recordedSteps[index][field] = e.target.value;
      updateHighlights();
    });
  });

  stepsList.querySelectorAll('.step-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.currentTarget.dataset.index);
      recordedSteps.splice(index, 1);
      // Re-number remaining steps
      recordedSteps.forEach((step, i) => {
        step.stepNumber = i + 1;
        step.color = colors[i % colors.length];
        if (step.title.startsWith('Step ')) {
          step.title = `Step ${i + 1}`;
        }
      });
      renderSteps();
      validateForm();
      updateHighlights();
    });
  });
}

function updateHighlights() {
  window.electronAPI.updateHighlights(recordedSteps.map(step => ({
    x: step.x,
    y: step.y,
    width: step.width,
    height: step.height,
    label: step.title,
    description: step.description,
    color: step.color
  })));
}

function clearSteps() {
  recordedSteps = [];
  renderSteps();
  validateForm();
  window.electronAPI.clearHighlights();
}

function validateForm() {
  const hasName = scriptNameInput.value.trim().length > 0;
  const hasTrigger = triggerPhraseInput.value.trim().length > 0;
  const hasSteps = recordedSteps.length > 0;
  
  saveScriptBtn.disabled = !(hasName && hasTrigger && hasSteps);
}

async function saveScript() {
  const script = {
    name: scriptNameInput.value.trim(),
    trigger: triggerPhraseInput.value.trim().toLowerCase(),
    response: responseTextInput.value.trim() || `Here's how to ${scriptNameInput.value.toLowerCase()}:`,
    steps: recordedSteps.map(step => ({
      title: step.title,
      description: step.description,
      x: step.x,
      y: step.y,
      width: step.width,
      height: step.height,
      color: step.color
    })),
    createdAt: new Date().toISOString()
  };

  try {
    await window.electronAPI.saveScript(script);
    showToast('Script saved successfully!', 'success');
    
    // Reset form
    scriptNameInput.value = '';
    triggerPhraseInput.value = '';
    responseTextInput.value = '';
    clearSteps();
    
    // Switch to scripts tab
    switchTab('scripts');
  } catch (error) {
    showToast('Failed to save script', 'error');
  }
}

// Scripts List
async function loadScripts() {
  try {
    savedScripts = await window.electronAPI.loadScripts();
    renderScriptsList();
  } catch (error) {
    console.error('Failed to load scripts:', error);
  }
}

function renderScriptsList() {
  if (savedScripts.length === 0) {
    scriptsList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" width="32" height="32">
          <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <p>No scripts saved yet</p>
        <span>Record your first script to get started</span>
      </div>
    `;
    return;
  }

  scriptsList.innerHTML = savedScripts.map(script => `
    <div class="script-card" data-name="${escapeHtml(script.name)}">
      <div class="script-header">
        <div class="script-name">${escapeHtml(script.name)}</div>
        <div class="script-actions">
          <button class="script-action-btn preview" title="Preview">
            <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
              <path d="M1 12S5 4 12 4s11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2"/>
              <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
            </svg>
          </button>
          <button class="script-action-btn delete" title="Delete">
            <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
              <path d="M3 6H5H21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="script-trigger">Trigger: <span>${escapeHtml(script.trigger)}</span></div>
      <div class="script-steps-count">${script.steps.length} step${script.steps.length !== 1 ? 's' : ''}</div>
    </div>
  `).join('');

  // Add event listeners
  scriptsList.querySelectorAll('.script-action-btn.preview').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const card = e.currentTarget.closest('.script-card');
      const scriptName = card.dataset.name;
      const script = savedScripts.find(s => s.name === scriptName);
      if (script) {
        previewScript(script);
      }
    });
  });

  scriptsList.querySelectorAll('.script-action-btn.delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const card = e.currentTarget.closest('.script-card');
      const scriptName = card.dataset.name;
      if (confirm(`Delete "${scriptName}"?`)) {
        await window.electronAPI.deleteScript(scriptName);
        loadScripts();
        showToast('Script deleted', 'success');
      }
    });
  });
}

function previewScript(script) {
  window.electronAPI.updateHighlights(script.steps.map(step => ({
    x: step.x,
    y: step.y,
    width: step.width,
    height: step.height,
    label: step.title,
    description: step.description,
    color: step.color
  })));
}

// Demo Mode
function sendDemoMessage() {
  const message = demoInput.value.trim();
  if (!message || isPlayingDemo) return;

  // Hide welcome
  if (demoWelcome) {
    demoWelcome.style.display = 'none';
  }

  // Add user message
  addDemoMessage(message, 'user');
  demoInput.value = '';
  autoResizeTextarea();

  // Show typing indicator
  const typingId = showTypingIndicator();

  // Find matching script
  setTimeout(() => {
    removeTypingIndicator(typingId);
    
    const lowerMessage = message.toLowerCase();
    const matchingScript = savedScripts.find(script => {
      const triggers = script.trigger.split(',').map(t => t.trim());
      return triggers.some(trigger => lowerMessage.includes(trigger));
    });

    if (matchingScript) {
      startInteractiveDemo(matchingScript);
    } else {
      addDemoMessage("I don't have a script for that yet. Try recording one in the Record tab!", 'assistant-simple');
    }
  }, 800 + Math.random() * 500);
}

function startInteractiveDemo(script) {
  currentDemoScript = script;
  currentStepIndex = 0;
  isPlayingDemo = true;
  isAdvancing = true;
  
  // Enable demo mode on overlay (makes highlights clickable)
  window.electronAPI.setDemoMode(true);
  
  // Add the response message with empty steps initially
  addInteractiveDemoMessage(script);
  
  // Show thinking effect for 3 seconds before first step
  window.electronAPI.setThinkingMode(true);
  
  setTimeout(() => {
    window.electronAPI.setThinkingMode(false);
    isAdvancing = false;
    showNextDemoStep();
  }, 3000);
}

function showNextDemoStep() {
  if (!currentDemoScript || currentStepIndex >= currentDemoScript.steps.length) {
    // Demo complete
    isPlayingDemo = false;
    currentDemoScript = null;
    window.electronAPI.setThinkingMode(false);
    window.electronAPI.clearHighlights();
    return;
  }
  
  const step = currentDemoScript.steps[currentStepIndex];
  
  // Show the step in the message
  const stepEl = document.querySelector(`.demo-step-item[data-step="${currentStepIndex}"]`);
  if (stepEl) {
    stepEl.classList.add('visible');
    stepEl.classList.add('active');
    
    // Remove active from previous steps
    document.querySelectorAll('.demo-step-item.active').forEach(el => {
      if (el !== stepEl) el.classList.remove('active');
    });
  }
  
  // Show the highlight on screen
  window.electronAPI.updateHighlights([{
    x: step.x,
    y: step.y,
    width: step.width,
    height: step.height,
    label: step.title,
    description: step.description,
    color: step.color
  }]);
  
  // Send bounds to main process for click detection
  const bounds = {
    x: step.x,
    y: step.y,
    width: step.width,
    height: step.height
  };
  console.log('Sending bounds for step', currentStepIndex, bounds);
  window.electronAPI.setHighlightBounds(bounds);
  
  currentStepIndex++;
  console.log('Step index now:', currentStepIndex);
  
  // Scroll to show the step
  demoChat.scrollTop = demoChat.scrollHeight;
}

function addInteractiveDemoMessage(script) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message message-assistant';
  messageDiv.id = 'interactive-demo-message';
  
  const stepsHtml = script.steps.map((step, index) => `
    <div class="demo-step-item" data-step="${index}">
      <div class="step-number" style="background: ${step.color}">${index + 1}</div>
      <div class="step-content">
        <div class="step-title">${escapeHtml(step.title)}</div>
        ${step.description ? `<div class="step-description">${escapeHtml(step.description)}</div>` : ''}
      </div>
    </div>
  `).join('');
  
  messageDiv.innerHTML = `
    <div class="assistant-header">
      <div class="assistant-avatar">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </div>
      <span class="assistant-name">Highlight AI</span>
    </div>
    <div class="message-content">
      <p>${escapeHtml(script.response)}</p>
      <div class="demo-steps-container">
        ${stepsHtml}
      </div>
      <button class="next-step-btn" id="next-step-btn">
        <span class="next-step-text">Click for next step</span>
        <span class="next-step-icon">→</span>
      </button>
    </div>
  `;
  
  demoChat.appendChild(messageDiv);
  demoChat.scrollTop = demoChat.scrollHeight;
  
  // Add click listener to the next step button
  const nextBtn = document.getElementById('next-step-btn');
  nextBtn.addEventListener('click', handleNextStepClick);
}

let isAdvancing = false;

function advanceDemo() {
  if (!isPlayingDemo || isAdvancing) return;
  isAdvancing = true;
  
  const nextBtn = document.getElementById('next-step-btn');
  if (nextBtn) {
    nextBtn.disabled = true;
    nextBtn.classList.add('thinking');
  }
  
  // Show thinking effect
  window.electronAPI.setThinkingMode(true);
  
  // Delay then show next step (3 seconds thinking)
  setTimeout(() => {
    window.electronAPI.setThinkingMode(false);
    showNextDemoStep();
    
    isAdvancing = false;
    
    if (nextBtn) {
      nextBtn.disabled = false;
      nextBtn.classList.remove('thinking');
    }
    
    // Check if demo is complete
    if (currentStepIndex >= currentDemoScript.steps.length) {
      if (nextBtn) {
        nextBtn.innerHTML = '<span class="next-step-text">Demo complete!</span><span class="next-step-icon">✓</span>';
        nextBtn.classList.add('complete');
        nextBtn.disabled = true;
      }
      isPlayingDemo = false;
      window.electronAPI.setDemoMode(false);
      window.electronAPI.clearHighlights();
    }
  }, 3000);
}

function handleNextStepClick() {
  advanceDemo();
}

function addDemoMessage(content, type) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message message-${type === 'user' ? 'user' : 'assistant'}`;
  
  if (type === 'user') {
    messageDiv.innerHTML = `<div class="message-content">${escapeHtml(content)}</div>`;
  } else {
    messageDiv.innerHTML = `
      <div class="assistant-header">
        <div class="assistant-avatar">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="1.5"/>
            <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="1.5"/>
            <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="1.5"/>
          </svg>
        </div>
        <span class="assistant-name">Highlight AI</span>
      </div>
      <div class="message-content"><p>${escapeHtml(content)}</p></div>
    `;
  }
  
  demoChat.appendChild(messageDiv);
  demoChat.scrollTop = demoChat.scrollHeight;
}

function addAssistantMessage(script) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message message-assistant';
  
  const stepsHtml = script.steps.map((step, index) => `
    <div class="step-item" data-step-index="${index}">
      <div class="step-number" style="background: ${step.color}">${index + 1}</div>
      <div class="step-content">
        <div class="step-title">${escapeHtml(step.title)}</div>
        ${step.description ? `<div class="step-description">${escapeHtml(step.description)}</div>` : ''}
      </div>
    </div>
  `).join('');
  
  messageDiv.innerHTML = `
    <div class="assistant-header">
      <div class="assistant-avatar">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </div>
      <span class="assistant-name">Highlight AI</span>
    </div>
    <div class="message-content">
      <p>${escapeHtml(script.response)}</p>
      ${stepsHtml}
    </div>
  `;
  
  demoChat.appendChild(messageDiv);
  demoChat.scrollTop = demoChat.scrollHeight;

  // Add click handlers for steps
  messageDiv.querySelectorAll('.step-item').forEach((stepEl, index) => {
    stepEl.addEventListener('click', () => {
      document.querySelectorAll('.step-item').forEach(el => el.classList.remove('active'));
      stepEl.classList.add('active');
      if (script.steps[index]) {
        const step = script.steps[index];
        window.electronAPI.updateHighlights([{
          x: step.x,
          y: step.y,
          width: step.width,
          height: step.height,
          label: step.title,
          description: step.description,
          color: step.color
        }]);
      }
    });
  });
}

function showTypingIndicator() {
  const id = 'typing-' + Date.now();
  const typingDiv = document.createElement('div');
  typingDiv.id = id;
  typingDiv.className = 'message message-assistant';
  typingDiv.innerHTML = `
    <div class="assistant-header">
      <div class="assistant-avatar">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </div>
      <span class="assistant-name">Highlight AI</span>
    </div>
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  demoChat.appendChild(typingDiv);
  demoChat.scrollTop = demoChat.scrollHeight;
  return id;
}

function removeTypingIndicator(id) {
  const typingDiv = document.getElementById(id);
  if (typingDiv) typingDiv.remove();
}

// Utilities
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}
