// Main entry point for the Typlit frontend

import type { ExampleInfo, AnimationController, RenderResponse } from './types';
import { renderToCanvas } from './animation';
import { renderConfigUI } from './config-ui';
import { fetchExamples, fetchRender, pushToTidbyt } from './api';
import {
  getComponentFromURL,
  setComponentInURL,
  getPlaybackStateFromURL,
  setPlaybackStateInURL,
} from './url-state';

// Re-export types for external use
export * from './types';
export { renderToCanvas } from './animation';
export { renderConfigUI } from './config-ui';
export { fetchExamples, fetchRender, pushToTidbyt } from './api';
export {
  getComponentFromURL,
  setComponentInURL,
  getPlaybackStateFromURL,
  setPlaybackStateInURL,
} from './url-state';

// Application state
let examples: ExampleInfo[] = [];
let currentExample: ExampleInfo | null = null;
let currentConfig: Record<string, any> = {};
let animationController: AnimationController | null = null;
// Track payload size for potential future use (e.g., push button state)
let _currentPayloadSize: { bytes: number; maxBytes: number } | null = null;

// DOM elements (initialized in main)
let componentList: HTMLElement;
let toolbarEl: HTMLDivElement;
let componentName: HTMLElement;
let reloadBtn: HTMLButtonElement;
let pushBtn: HTMLButtonElement;
let previewArea: HTMLElement;
let configPanel: HTMLDivElement;

/**
 * Handle push button click with UI feedback.
 */
async function handlePushClick(id: string, button: HTMLButtonElement, config?: Record<string, any>): Promise<void> {
  const originalText = button.textContent;
  button.textContent = 'Sending...';
  button.disabled = true;
  
  try {
    const result = await pushToTidbyt(id, config);
    
    if (result.success) {
      button.textContent = 'Sent!';
      button.style.background = '#16a34a';
    } else {
      button.textContent = 'Error';
      button.style.background = '#dc2626';
      console.error('Push failed:', result.error);
    }
  } catch (e) {
    button.textContent = 'Error';
    button.style.background = '#dc2626';
    console.error('Push error:', e);
  }
  
  setTimeout(() => {
    button.textContent = originalText;
    button.style.background = '';
    button.disabled = false;
  }, 2000);
}

/**
 * Load and render an example component.
 */
export async function loadExample(
  example: ExampleInfo,
  updateURL: boolean = true,
  config?: Record<string, any>
): Promise<void> {
  // Update UI state
  currentExample = example;
  
  // Initialize config with defaults from schema if switching examples
  if (config === undefined) {
    currentConfig = {};
    if (example.schema) {
      for (const field of example.schema) {
        if (field.default !== undefined) {
          currentConfig[field.id] = field.default;
        }
      }
    }
  } else {
    currentConfig = config;
  }
  
  // Update URL
  if (updateURL) {
    setComponentInURL(example.id);
  }
  
  // Update sidebar selection
  document.querySelectorAll('.component-item').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-id') === example.id);
  });
  
  // Show toolbar
  toolbarEl.style.display = 'flex';
  componentName.textContent = example.displayName;
  pushBtn.style.display = example.tidbytEnabled ? 'block' : 'none';
  
  // Show or hide config panel
  if (example.schema && example.schema.length > 0) {
    renderConfigUI(configPanel, example.schema, currentConfig, (newConfig) => {
      // Re-render with new config (debounced)
      loadExample(example, false, newConfig);
    });
  } else {
    configPanel.style.display = 'none';
  }
  
  // Show loading state
  reloadBtn.disabled = true;
  reloadBtn.textContent = 'Loading...';
  
  try {
    const data = await fetchRender(example.id, example.schema ? currentConfig : undefined);
    
    // Clean up previous animation and clear preview only after successful fetch
    if (animationController) {
      animationController.cleanup();
      animationController = null;
    }
    
    // Create new canvas
    previewArea.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'preview-wrapper';
    
    const canvas = document.createElement('canvas');
    wrapper.appendChild(canvas);
    previewArea.appendChild(wrapper);
    
    animationController = renderToCanvas(canvas, data.frames, data.delay, 8);
    
    // Store payload size for push button logic
    if (data.payloadSizeBytes !== undefined && data.maxPayloadSizeBytes !== undefined) {
      _currentPayloadSize = { bytes: data.payloadSizeBytes, maxBytes: data.maxPayloadSizeBytes };
    } else {
      _currentPayloadSize = null;
    }
    
    // Setup playback controls
    setupPlaybackControls(wrapper, data, animationController);
    
    reloadBtn.textContent = 'Reload';
    reloadBtn.disabled = false;
  } catch (e) {
    console.error(`Error rendering ${example.id}:`, e);
    previewArea.innerHTML = `
      <div class="empty-state">
        <h3>Error</h3>
        <p>Failed to render component</p>
      </div>
    `;
    reloadBtn.textContent = 'Reload';
    reloadBtn.disabled = false;
  }
}

/**
 * Setup playback controls for the animation.
 */
function setupPlaybackControls(
  wrapper: HTMLElement,
  data: RenderResponse,
  controller: AnimationController
): void {
  const frameCount = controller.getFrameCount();
  
  // Restore playback state from URL
  const playbackState = getPlaybackStateFromURL();
  const initialFrame = Math.min(playbackState.frame, frameCount - 1);
  const initialPaused = playbackState.paused;
  
  // Set initial state
  if (initialFrame > 0) {
    controller.setFrame(initialFrame);
  }
  if (initialPaused && frameCount > 1) {
    controller.setPlaying(false);
  }
  
  // Add frame info with payload size
  const frameInfo = document.createElement('div');
  frameInfo.className = 'frame-info';
  const sizeKB = data.payloadSizeBytes ? (data.payloadSizeBytes / 1024).toFixed(1) : '?';
  const maxKB = data.maxPayloadSizeBytes ? (data.maxPayloadSizeBytes / 1024).toFixed(0) : '128';
  const isOverLimit =
    data.payloadSizeBytes && data.maxPayloadSizeBytes && data.payloadSizeBytes > data.maxPayloadSizeBytes;
  
  // Create frame indicator span (only for multi-frame animations)
  const frameIndicator = document.createElement('span');
  frameIndicator.className = 'frame-indicator';
  
  function updateFrameInfo(currentFrame: number) {
    if (frameCount > 1) {
      frameIndicator.textContent = `frame ${currentFrame + 1}`;
    }
  }
  
  // Build frame info content
  const sizeColor = isOverLimit ? '#ef4444' : '#6b7280';
  const sizeText = `<span style="color: ${sizeColor}">${sizeKB}KB${isOverLimit ? ` (max ${maxKB}KB)` : ''}</span>`;
  frameInfo.innerHTML = `${frameCount} frame${frameCount !== 1 ? 's' : ''} @ ${data.delay}ms | ${sizeText}`;
  if (frameCount > 1) {
    frameInfo.appendChild(document.createTextNode(' | '));
    frameInfo.appendChild(frameIndicator);
  }
  updateFrameInfo(initialFrame);
  
  if (frameCount > 1) {
    const playbackControls = document.createElement('div');
    playbackControls.className = 'playback-controls';
    
    const playIcon = `<svg viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21"/></svg>`;
    const pauseIcon = `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
    
    // Play/Pause button
    const playPauseBtn = document.createElement('button');
    playPauseBtn.className = 'play-pause-btn';
    playPauseBtn.innerHTML = initialPaused ? playIcon : pauseIcon;
    playPauseBtn.title = initialPaused ? 'Play' : 'Pause';
    
    playPauseBtn.onclick = () => {
      const isPlaying = controller.isPlaying();
      controller.setPlaying(!isPlaying);
      playPauseBtn.innerHTML = isPlaying ? playIcon : pauseIcon;
      playPauseBtn.title = isPlaying ? 'Play' : 'Pause';
      // Update URL state
      setPlaybackStateInURL({
        frame: controller.getFrame(),
        paused: isPlaying, // isPlaying was the state before toggle
      });
    };
    
    // Scrubber container
    const scrubberContainer = document.createElement('div');
    scrubberContainer.className = 'scrubber-container';
    
    // Scrubber input
    const scrubber = document.createElement('input');
    scrubber.type = 'range';
    scrubber.className = 'scrubber';
    scrubber.min = '0';
    scrubber.max = String(frameCount - 1);
    scrubber.value = String(initialFrame);
    
    // Frame counter
    const frameCounter = document.createElement('span');
    frameCounter.className = 'frame-counter';
    frameCounter.textContent = `${initialFrame + 1} / ${frameCount}`;
    
    // Scrubber interaction
    let wasPausedByScrub = false;
    
    scrubber.oninput = () => {
      const frame = parseInt(scrubber.value, 10);
      controller.setFrame(frame);
      frameCounter.textContent = `${frame + 1} / ${frameCount}`;
      updateFrameInfo(frame);
      // Update URL with current frame
      setPlaybackStateInURL({
        frame,
        paused: !controller.isPlaying(),
      });
    };
    
    scrubber.onmousedown = () => {
      if (controller.isPlaying()) {
        wasPausedByScrub = true;
        controller.setPlaying(false);
        playPauseBtn.innerHTML = playIcon;
        playPauseBtn.title = 'Play';
      }
    };
    
    scrubber.onmouseup = () => {
      if (wasPausedByScrub) {
        wasPausedByScrub = false;
        controller.setPlaying(true);
        playPauseBtn.innerHTML = pauseIcon;
        playPauseBtn.title = 'Pause';
        // Update URL - now playing again
        setPlaybackStateInURL({
          frame: controller.getFrame(),
          paused: false,
        });
      }
    };
    
    // Update scrubber when animation plays
    controller.onFrameChange((idx) => {
      scrubber.value = String(idx);
      frameCounter.textContent = `${idx + 1} / ${frameCount}`;
      updateFrameInfo(idx);
    });
    
    scrubberContainer.appendChild(scrubber);
    scrubberContainer.appendChild(frameCounter);
    
    playbackControls.appendChild(playPauseBtn);
    playbackControls.appendChild(scrubberContainer);
    
    wrapper.appendChild(playbackControls);
  }
  
  wrapper.appendChild(frameInfo);
  
  // Show warning if over limit
  if (isOverLimit) {
    const warning = document.createElement('div');
    warning.className = 'payload-warning';
    warning.innerHTML = `Payload too large for Tidbyt (${sizeKB}KB > ${maxKB}KB limit). Reduce frames or animation length.`;
    wrapper.appendChild(warning);
  }
}

/**
 * Render the sidebar with available examples.
 */
export function renderSidebar(): void {
  componentList.innerHTML = '';
  
  for (const example of examples) {
    const item = document.createElement('div');
    item.className = 'component-item';
    item.setAttribute('data-id', example.id);
    item.textContent = example.displayName;
    item.onclick = () => loadExample(example);
    componentList.appendChild(item);
  }
}

/**
 * Setup hot reload via Server-Sent Events.
 * When Bun's --hot reloads the server, the SSE reconnects and sends a new
 * "connected" message, which triggers a refetch of the current widget.
 */
export function setupHotReload(): void {
  const eventSource = new EventSource('/api/watch');
  let isFirstConnect = true;
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      
      if (data.type === 'connected') {
        if (isFirstConnect) {
          isFirstConnect = false;
          console.log('[HMR] Connected');
        } else {
          // Server restarted (Bun --hot), refetch current widget
          console.log('[HMR] Server reloaded, refetching...');
          if (currentExample) {
            loadExample(currentExample, false, currentConfig);
          }
        }
        return;
      }
      
      if (data.type === 'change' && currentExample) {
        console.log(`[HMR] File changed: ${data.file}, reloading...`);
        loadExample(currentExample, false, currentConfig);
      }
    } catch (e) {
      console.error('[HMR] Error parsing message:', e);
    }
  };
  
  eventSource.onerror = () => {
    console.log('[HMR] Connection lost, reconnecting...');
    // EventSource automatically reconnects
  };
}

/**
 * Main entry point.
 */
async function main(): Promise<void> {
  // Get DOM elements
  componentList = document.getElementById('component-list')!;
  toolbarEl = document.getElementById('toolbar') as HTMLDivElement;
  componentName = document.getElementById('component-name')!;
  reloadBtn = document.getElementById('reload-btn') as HTMLButtonElement;
  pushBtn = document.getElementById('push-btn') as HTMLButtonElement;
  previewArea = document.getElementById('preview-area')!;
  configPanel = document.getElementById('config-panel') as HTMLDivElement;
  
  // Fetch available examples
  examples = await fetchExamples();
  
  // Render sidebar
  renderSidebar();
  
  // Setup reload button
  reloadBtn.onclick = () => {
    if (currentExample) {
      loadExample(currentExample, false, currentConfig);
    }
  };
  
  // Setup push button
  pushBtn.onclick = () => {
    if (currentExample) {
      handlePushClick(currentExample.id, pushBtn, currentExample.schema ? currentConfig : undefined);
    }
  };
  
  // Handle browser back/forward navigation
  window.addEventListener('popstate', () => {
    const componentId = getComponentFromURL();
    if (componentId) {
      const example = examples.find((e) => e.id === componentId);
      if (example) {
        loadExample(example, false);
      }
    }
  });
  
  // Setup hot reload via SSE
  setupHotReload();
  
  // Load component from URL or first example by default
  const componentId = getComponentFromURL();
  if (componentId) {
    const example = examples.find((e) => e.id === componentId);
    if (example) {
      loadExample(example, false);
    } else if (examples.length > 0) {
      loadExample(examples[0]);
    }
  } else if (examples.length > 0) {
    loadExample(examples[0]);
  }
}

// Auto-start when this module is the entry point
main();
