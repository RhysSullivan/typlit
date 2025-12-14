// Frontend that fetches server-rendered frames

interface FrameData {
  width: number;
  height: number;
  data: string; // base64 encoded RGBA
}

interface RenderResponse {
  frames: FrameData[];
  delay: number;
  payloadSizeBytes?: number;
  maxPayloadSizeBytes?: number;
}

interface SchemaField {
  id: string;
  type: 'text' | 'toggle' | 'dropdown' | 'color' | 'datetime' | 'location' | 'photo';
  name: string;
  desc?: string;
  icon?: string;
  default?: any;
  options?: { display: string; value: string }[];
  palette?: string[];
}

interface ExampleInfo {
  id: string;
  displayName: string;
  delay: number;
  tidbytEnabled: boolean;
  schema: SchemaField[] | null;
}

// WebGL shaders for LED dot matrix effect with glow
const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  
  varying vec2 v_texCoord;
  
  uniform sampler2D u_image;
  uniform vec2 u_resolution;
  uniform vec2 u_pixelGrid;
  uniform float u_dotSize;
  uniform float u_glowIntensity;
  uniform float u_glowSize;
  
  void main() {
    vec2 cellSize = u_resolution / u_pixelGrid;
    vec2 cell = floor(v_texCoord * u_pixelGrid);
    vec2 cellCenter = (cell + 0.5) / u_pixelGrid;
    
    vec4 ledColor = texture2D(u_image, cellCenter);
    
    vec2 cellPos = fract(v_texCoord * u_pixelGrid) - 0.5;
    float dist = length(cellPos);
    
    float dotRadius = u_dotSize * 0.5;
    float dotMask = 1.0 - smoothstep(dotRadius - 0.02, dotRadius + 0.02, dist);
    
    float glowRadius = dotRadius * u_glowSize;
    float glow = 1.0 - smoothstep(0.0, glowRadius, dist);
    glow = pow(glow, 2.0) * u_glowIntensity;
    
    vec3 finalColor = ledColor.rgb * (dotMask + glow * (1.0 - dotMask));
    
    float brightness = max(max(ledColor.r, ledColor.g), ledColor.b);
    float offLedIntensity = 0.03 * dotMask * (1.0 - brightness);
    finalColor += vec3(offLedIntensity);
    
    vec3 bleed = vec3(0.0);
    float bleedAmount = u_glowIntensity * 0.3;
    for (float dy = -1.0; dy <= 1.0; dy += 1.0) {
      for (float dx = -1.0; dx <= 1.0; dx += 1.0) {
        if (dx == 0.0 && dy == 0.0) continue;
        vec2 neighborCell = cell + vec2(dx, dy);
        if (neighborCell.x >= 0.0 && neighborCell.x < u_pixelGrid.x &&
            neighborCell.y >= 0.0 && neighborCell.y < u_pixelGrid.y) {
          vec2 neighborCenter = (neighborCell + 0.5) / u_pixelGrid;
          vec4 neighborColor = texture2D(u_image, neighborCenter);
          
          vec2 neighborCellCenter = (neighborCell + 0.5) * cellSize;
          vec2 fragPos = v_texCoord * u_resolution;
          float neighborDist = length(fragPos - neighborCellCenter) / length(cellSize);
          
          float neighborGlow = exp(-neighborDist * 1.5) * bleedAmount;
          bleed += neighborColor.rgb * neighborGlow;
        }
      }
    }
    finalColor += bleed;
    
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

interface WebGLContext {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  texture: WebGLTexture;
  uniforms: {
    resolution: WebGLUniformLocation;
    pixelGrid: WebGLUniformLocation;
    dotSize: WebGLUniformLocation;
    glowIntensity: WebGLUniformLocation;
    glowSize: WebGLUniformLocation;
  };
}

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('Shader compile error: ' + info);
  }
  
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertexShader: WebGLShader, fragmentShader: WebGLShader): WebGLProgram {
  const program = gl.createProgram()!;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error('Program link error: ' + info);
  }
  
  return program;
}

function initWebGL(canvas: HTMLCanvasElement): WebGLContext | null {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
  if (!gl) return null;
  
  try {
    const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = createProgram(gl, vertexShader, fragmentShader);
    
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1,  1,  1, -1,   1, 1,
    ]), gl.STATIC_DRAW);
    
    const positionLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    
    const texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      0, 1,  1, 1,  0, 0,
      0, 0,  1, 1,  1, 0,
    ]), gl.STATIC_DRAW);
    
    const texCoordLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);
    
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    
    gl.useProgram(program);
    
    return {
      gl,
      program,
      texture,
      uniforms: {
        resolution: gl.getUniformLocation(program, 'u_resolution')!,
        pixelGrid: gl.getUniformLocation(program, 'u_pixelGrid')!,
        dotSize: gl.getUniformLocation(program, 'u_dotSize')!,
        glowIntensity: gl.getUniformLocation(program, 'u_glowIntensity')!,
        glowSize: gl.getUniformLocation(program, 'u_glowSize')!,
      },
    };
  } catch (e) {
    console.warn('WebGL initialization failed:', e);
    return null;
  }
}

// Animation controller interface for external control
interface AnimationController {
  cleanup: () => void;
  setPlaying: (playing: boolean) => void;
  isPlaying: () => boolean;
  setFrame: (frameIdx: number) => void;
  getFrame: () => number;
  getFrameCount: () => number;
  onFrameChange: (callback: (frameIdx: number) => void) => void;
}

// Render frames to a canvas with LED dot matrix effect
// Returns an animation controller for external control
function renderToCanvas(
  canvas: HTMLCanvasElement,
  frames: FrameData[],
  delay: number,
  scale: number = 8,
  dotSize: number = 0.7,
  glowIntensity: number = 0.4,
  glowSize: number = 2.0
): AnimationController {
  const width = frames[0]?.width || 64;
  const height = frames[0]?.height || 32;
  
  canvas.width = width * scale;
  canvas.height = height * scale;
  
  // Decode all frames to Uint8Array
  const decodedFrames = frames.map((frame) => {
    const binary = atob(frame.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  });
  
  // Try WebGL first
  const webglCtx = initWebGL(canvas);
  
  let frameIdx = 0;
  let lastTime = 0;
  let animationId: number;
  let stopped = false;
  let playing = true;
  let frameChangeCallback: ((frameIdx: number) => void) | null = null;
  
  // Function to render a specific frame
  function renderFrame(idx: number) {
    if (webglCtx) {
      const { gl, texture } = webglCtx;
      const data = decodedFrames[idx];
      
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D, 0, gl.RGBA,
        width, height, 0,
        gl.RGBA, gl.UNSIGNED_BYTE,
        data
      );
      
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    } else {
      const ctx = canvas.getContext('2d')!;
      const bytes = decodedFrames[idx];
      const imageData = new ImageData(new Uint8ClampedArray(bytes.buffer), width, height);
      
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = width;
      tempCanvas.height = height;
      const tempCtx = tempCanvas.getContext('2d')!;
      tempCtx.putImageData(imageData, 0, 0);
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
    }
  }
  
  if (webglCtx) {
    const { gl, uniforms } = webglCtx;
    
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.pixelGrid, width, height);
    gl.uniform1f(uniforms.dotSize, dotSize);
    gl.uniform1f(uniforms.glowIntensity, glowIntensity);
    gl.uniform1f(uniforms.glowSize, glowSize);
  } else {
    // Canvas 2D fallback setup
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
  }
  
  function animate(time: number) {
    if (stopped) return;
    
    if (playing && time - lastTime >= delay) {
      lastTime = time;
      
      renderFrame(frameIdx);
      
      frameIdx = (frameIdx + 1) % frames.length;
      if (frameChangeCallback) {
        frameChangeCallback(frameIdx);
      }
    }
    
    animationId = requestAnimationFrame(animate);
  }
  
  // Render first frame immediately
  renderFrame(frameIdx);
  animationId = requestAnimationFrame(animate);
  
  // Return animation controller
  return {
    cleanup: () => {
      stopped = true;
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    },
    setPlaying: (newPlaying: boolean) => {
      playing = newPlaying;
      if (playing) {
        lastTime = 0; // Reset to avoid immediate jump
      }
    },
    isPlaying: () => playing,
    setFrame: (newFrameIdx: number) => {
      frameIdx = Math.max(0, Math.min(frames.length - 1, newFrameIdx));
      renderFrame(frameIdx);
      if (frameChangeCallback) {
        frameChangeCallback(frameIdx);
      }
    },
    getFrame: () => frameIdx,
    getFrameCount: () => frames.length,
    onFrameChange: (callback: (frameIdx: number) => void) => {
      frameChangeCallback = callback;
    },
  };
}

// State
let examples: ExampleInfo[] = [];
let currentExample: ExampleInfo | null = null;
let currentConfig: Record<string, any> = {};
let animationController: AnimationController | null = null;
let currentPayloadSize: { bytes: number; maxBytes: number } | null = null;

// URL state management
function getComponentFromURL(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('component');
}

function setComponentInURL(id: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set('component', id);
  window.history.replaceState({}, '', url.toString());
}

interface PlaybackState {
  frame: number;
  paused: boolean;
}

function getPlaybackStateFromURL(): PlaybackState {
  const params = new URLSearchParams(window.location.search);
  const frame = parseInt(params.get('frame') || '0', 10);
  const paused = params.get('paused') === '1';
  return { frame: isNaN(frame) ? 0 : frame, paused };
}

function setPlaybackStateInURL(state: PlaybackState): void {
  const url = new URL(window.location.href);
  if (state.frame > 0) {
    url.searchParams.set('frame', String(state.frame));
  } else {
    url.searchParams.delete('frame');
  }
  if (state.paused) {
    url.searchParams.set('paused', '1');
  } else {
    url.searchParams.delete('paused');
  }
  window.history.replaceState({}, '', url.toString());
}

// DOM elements
const componentList = document.getElementById('component-list')!;
const toolbarEl = document.getElementById('toolbar') as HTMLDivElement;
const componentName = document.getElementById('component-name')!;
const reloadBtn = document.getElementById('reload-btn') as HTMLButtonElement;
const pushBtn = document.getElementById('push-btn') as HTMLButtonElement;
const previewArea = document.getElementById('preview-area')!;
const configPanel = document.getElementById('config-panel') as HTMLDivElement;

// Debounce helper
function debounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  let timeoutId: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  }) as T;
}

function renderConfigUI(schema: SchemaField[], config: Record<string, any>, onChange: (newConfig: Record<string, any>) => void) {
  configPanel.innerHTML = '';
  configPanel.style.display = 'block';
  
  const title = document.createElement('h3');
  title.textContent = 'Configuration';
  configPanel.appendChild(title);
  
  // Create grid container
  const grid = document.createElement('div');
  grid.className = 'config-grid';
  configPanel.appendChild(grid);
  
  // Debounced onChange for text inputs
  const debouncedOnChange = debounce(onChange, 300);
  
  for (const field of schema) {
    const fieldWrapper = document.createElement('div');
    fieldWrapper.className = 'config-field';
    
    // Make text fields that look like numbers narrower
    const isNumeric = field.default && /^\d+$/.test(String(field.default));
    if (field.type === 'toggle' || field.type === 'color') {
      // These take less space
    } else if (field.type === 'text' && field.name.length > 12) {
      fieldWrapper.classList.add('full-width');
    }
    
    const label = document.createElement('label');
    label.textContent = field.name;
    if (field.desc) {
      label.title = field.desc;
    }
    fieldWrapper.appendChild(label);
    
    switch (field.type) {
      case 'toggle': {
        const toggleWrapper = document.createElement('div');
        toggleWrapper.className = 'toggle-wrapper';
        
        const toggle = document.createElement('div');
        toggle.className = 'toggle' + ((config[field.id] ?? field.default) ? ' active' : '');
        toggle.onclick = () => {
          const newValue = !toggle.classList.contains('active');
          toggle.classList.toggle('active', newValue);
          config[field.id] = newValue;
          onChange(config);
        };
        
        toggleWrapper.appendChild(toggle);
        fieldWrapper.appendChild(toggleWrapper);
        break;
      }
        
      case 'dropdown': {
        const select = document.createElement('select');
        for (const opt of field.options || []) {
          const option = document.createElement('option');
          option.value = opt.value;
          option.textContent = opt.display;
          if ((config[field.id] ?? field.default) === opt.value) {
            option.selected = true;
          }
          select.appendChild(option);
        }
        select.onchange = () => {
          config[field.id] = select.value;
          onChange(config);
        };
        fieldWrapper.appendChild(select);
        break;
      }
        
      case 'color': {
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = config[field.id] ?? field.default ?? '#FFFFFF';
        colorInput.oninput = () => {
          config[field.id] = colorInput.value.toUpperCase();
          debouncedOnChange(config);
        };
        fieldWrapper.appendChild(colorInput);
        break;
      }
        
      default: {
        // text, datetime, etc
        const textInput = document.createElement('input');
        textInput.type = isNumeric ? 'number' : 'text';
        textInput.value = config[field.id] ?? field.default ?? '';
        textInput.placeholder = field.name;
        
        // Update on every keystroke with debounce
        textInput.oninput = () => {
          config[field.id] = textInput.value;
          debouncedOnChange(config);
        };
        
        fieldWrapper.appendChild(textInput);
        break;
      }
    }
    
    grid.appendChild(fieldWrapper);
  }
}

async function pushToTidbyt(id: string, button: HTMLButtonElement) {
  const originalText = button.textContent;
  button.textContent = 'Sending...';
  button.disabled = true;
  
  try {
    const res = await fetch(`/api/push/${id}`, { method: 'POST' });
    const data = await res.json();
    
    if (res.ok) {
      button.textContent = 'Sent!';
      button.style.background = '#16a34a';
      setTimeout(() => {
        button.textContent = originalText;
        button.style.background = '';
        button.disabled = false;
      }, 2000);
    } else {
      button.textContent = 'Error';
      button.style.background = '#dc2626';
      console.error('Push failed:', data.error);
      setTimeout(() => {
        button.textContent = originalText;
        button.style.background = '';
        button.disabled = false;
      }, 2000);
    }
  } catch (e) {
    button.textContent = 'Error';
    button.style.background = '#dc2626';
    console.error('Push error:', e);
    setTimeout(() => {
      button.textContent = originalText;
      button.style.background = '';
      button.disabled = false;
    }, 2000);
  }
}

async function loadExample(example: ExampleInfo, updateURL: boolean = true, config?: Record<string, any>): Promise<void> {
  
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
  document.querySelectorAll('.component-item').forEach(el => {
    el.classList.toggle('active', el.getAttribute('data-id') === example.id);
  });
  
  // Show toolbar
  toolbarEl.style.display = 'flex';
  componentName.textContent = example.displayName;
  pushBtn.style.display = example.tidbytEnabled ? 'block' : 'none';
  
  // Show or hide config panel
  if (example.schema && example.schema.length > 0) {
    renderConfigUI(example.schema, currentConfig, (newConfig) => {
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
    // Build URL with config params if schema exists
    let url = `/api/render/${example.id}`;
    if (example.schema && Object.keys(currentConfig).length > 0) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(currentConfig)) {
        if (value !== undefined && value !== null && value !== '') {
          params.set(key, String(value));
        }
      }
      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }
    
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`Failed to render ${example.id}:`, await res.text());
      previewArea.innerHTML = `
        <div class="empty-state">
          <h3>Failed to load</h3>
          <p>Could not render ${example.displayName}</p>
        </div>
      `;
      reloadBtn.textContent = 'Reload';
      reloadBtn.disabled = false;
      return;
    }
    
    const data: RenderResponse = await res.json();
    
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
      currentPayloadSize = { bytes: data.payloadSizeBytes, maxBytes: data.maxPayloadSizeBytes };
    } else {
      currentPayloadSize = null;
    }
    
    // Add playback controls (only if more than 1 frame)
    const frameCount = animationController.getFrameCount();
    
    // Restore playback state from URL
    const playbackState = getPlaybackStateFromURL();
    const initialFrame = Math.min(playbackState.frame, frameCount - 1);
    const initialPaused = playbackState.paused;
    
    // Set initial state
    if (initialFrame > 0) {
      animationController.setFrame(initialFrame);
    }
    if (initialPaused && frameCount > 1) {
      animationController.setPlaying(false);
    }
    
    // Add frame info with payload size
    const frameInfo = document.createElement('div');
    frameInfo.className = 'frame-info';
    const sizeKB = data.payloadSizeBytes ? (data.payloadSizeBytes / 1024).toFixed(1) : '?';
    const maxKB = data.maxPayloadSizeBytes ? (data.maxPayloadSizeBytes / 1024).toFixed(0) : '128';
    const isOverLimit = data.payloadSizeBytes && data.maxPayloadSizeBytes && data.payloadSizeBytes > data.maxPayloadSizeBytes;
    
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
        const isPlaying = animationController!.isPlaying();
        animationController!.setPlaying(!isPlaying);
        playPauseBtn.innerHTML = isPlaying ? playIcon : pauseIcon;
        playPauseBtn.title = isPlaying ? 'Play' : 'Pause';
        // Update URL state
        setPlaybackStateInURL({
          frame: animationController!.getFrame(),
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
        animationController!.setFrame(frame);
        frameCounter.textContent = `${frame + 1} / ${frameCount}`;
        updateFrameInfo(frame);
        // Update URL with current frame
        setPlaybackStateInURL({
          frame,
          paused: !animationController!.isPlaying(),
        });
      };
      
      scrubber.onmousedown = () => {
        if (animationController!.isPlaying()) {
          wasPausedByScrub = true;
          animationController!.setPlaying(false);
          playPauseBtn.innerHTML = playIcon;
          playPauseBtn.title = 'Play';
        }
      };
      
      scrubber.onmouseup = () => {
        if (wasPausedByScrub) {
          wasPausedByScrub = false;
          animationController!.setPlaying(true);
          playPauseBtn.innerHTML = pauseIcon;
          playPauseBtn.title = 'Pause';
          // Update URL - now playing again
          setPlaybackStateInURL({
            frame: animationController!.getFrame(),
            paused: false,
          });
        }
      };
      
      // Update scrubber when animation plays
      animationController.onFrameChange((idx) => {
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

function renderSidebar() {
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

async function main() {
  // Fetch available examples
  const examplesRes = await fetch('/api/examples');
  examples = await examplesRes.json();
  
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
      pushToTidbyt(currentExample.id, pushBtn);
    }
  };
  
  // Handle browser back/forward navigation
  window.addEventListener('popstate', () => {
    const componentId = getComponentFromURL();
    if (componentId) {
      const example = examples.find(e => e.id === componentId);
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
    const example = examples.find(e => e.id === componentId);
    if (example) {
      loadExample(example, false);
    } else if (examples.length > 0) {
      loadExample(examples[0]);
    }
  } else if (examples.length > 0) {
    loadExample(examples[0]);
  }
}

function setupHotReload() {
  const eventSource = new EventSource('/api/watch');
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'change' && currentExample) {
        console.log(`[HMR] File changed: ${data.file}, reloading...`);
        // Reload current example, preserving config and playback state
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

main();
