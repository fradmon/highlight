const overlayContainer = document.getElementById('overlay-container');

let isDemoMode = false;

// Create thinking border element
const thinkingBorder = document.createElement('div');
thinkingBorder.className = 'thinking-border';
thinkingBorder.innerHTML = `
  <div class="thinking-glow"></div>
  <div class="thinking-glow"></div>
  <div class="thinking-glow"></div>
  <div class="thinking-glow"></div>
  <div class="thinking-vignette"></div>
`;
document.body.appendChild(thinkingBorder);

// Listen for highlight updates from main process
window.electronAPI.onRenderHighlights((highlights) => {
  renderHighlights(highlights);
});

// Listen for thinking mode
window.electronAPI.onThinkingMode((enabled) => {
  if (enabled) {
    thinkingBorder.classList.add('active');
  } else {
    thinkingBorder.classList.remove('active');
  }
});

// Listen for demo mode
window.electronAPI.onDemoMode((enabled) => {
  isDemoMode = enabled;
  document.body.classList.toggle('demo-mode', enabled);
});

function renderHighlights(highlights) {
  // Clear existing highlights
  overlayContainer.innerHTML = '';
  
  if (!highlights || highlights.length === 0) {
    return;
  }
  
  // Render each highlight with staggered animation
  highlights.forEach((highlight, index) => {
    const box = createHighlightBox(highlight, index);
    overlayContainer.appendChild(box);
  });
  
  // Draw connector lines between sequential highlights
  if (highlights.length > 1) {
    drawConnectors(highlights);
  }
}

function createHighlightBox(highlight, index) {
  const box = document.createElement('div');
  box.className = 'highlight-box';
  box.style.left = `${highlight.x}px`;
  box.style.top = `${highlight.y}px`;
  box.style.width = `${highlight.width}px`;
  box.style.height = `${highlight.height}px`;
  box.style.borderColor = highlight.color || '#6366f1';
  box.style.animationDelay = `${index * 0.1}s`;
  
  // Add label
  const label = document.createElement('div');
  label.className = 'highlight-label';
  label.textContent = highlight.label || `Step ${index + 1}`;
  label.style.background = `linear-gradient(135deg, ${highlight.color || '#6366f1'} 0%, ${adjustColor(highlight.color || '#6366f1', 20)} 100%)`;
  label.style.animationDelay = `${index * 0.1 + 0.2}s`;
  box.appendChild(label);
  
  // Add description if provided
  if (highlight.description) {
    const desc = document.createElement('div');
    desc.className = 'highlight-description';
    desc.textContent = highlight.description;
    desc.style.animationDelay = `${index * 0.1 + 0.3}s`;
    box.appendChild(desc);
  }
  
  // Add corner dots
  ['top-left', 'top-right', 'bottom-left', 'bottom-right'].forEach((position, i) => {
    const corner = document.createElement('div');
    corner.className = `highlight-corner ${position}`;
    corner.style.background = highlight.color || '#6366f1';
    corner.style.animationDelay = `${index * 0.1 + i * 0.1}s`;
    box.appendChild(corner);
  });
  
  // Add scan line effect
  const scanLine = document.createElement('div');
  scanLine.className = 'highlight-scan';
  scanLine.style.animationDelay = `${index * 0.2}s`;
  box.appendChild(scanLine);
  
  return box;
}

function drawConnectors(highlights) {
  for (let i = 0; i < highlights.length - 1; i++) {
    const current = highlights[i];
    const next = highlights[i + 1];
    
    const startX = current.x + current.width / 2;
    const startY = current.y + current.height;
    const endX = next.x + next.width / 2;
    const endY = next.y;
    
    // Only draw if next highlight is below current
    if (endY > startY + 20) {
      const connector = document.createElement('div');
      connector.className = 'connector-line';
      connector.style.left = `${startX}px`;
      connector.style.top = `${startY + 10}px`;
      connector.style.height = `${endY - startY - 20}px`;
      connector.style.animationDelay = `${i * 0.1 + 0.4}s`;
      overlayContainer.appendChild(connector);
    }
  }
}

function adjustColor(color, amount) {
  // Lighten or darken a hex color
  const hex = color.replace('#', '');
  const num = parseInt(hex, 16);
  
  let r = (num >> 16) + amount;
  let g = ((num >> 8) & 0x00FF) + amount;
  let b = (num & 0x0000FF) + amount;
  
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  
  return '#' + (r << 16 | g << 8 | b).toString(16).padStart(6, '0');
}

