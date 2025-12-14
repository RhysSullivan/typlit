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

// Render frames to a canvas with LED dot matrix effect
// Returns a cleanup function to stop the animation
function renderToCanvas(
  canvas: HTMLCanvasElement,
  frames: FrameData[],
  delay: number,
  scale: number = 8,
  dotSize: number = 0.7,
  glowIntensity: number = 0.4,
  glowSize: number = 2.0
): () => void {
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
  
  if (webglCtx) {
    const { gl, uniforms, texture } = webglCtx;
    
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.pixelGrid, width, height);
    gl.uniform1f(uniforms.dotSize, dotSize);
    gl.uniform1f(uniforms.glowIntensity, glowIntensity);
    gl.uniform1f(uniforms.glowSize, glowSize);
    
    function animateWebGL(time: number) {
      if (stopped) return;
      
      if (time - lastTime >= delay) {
        lastTime = time;
        
        const data = decodedFrames[frameIdx];
        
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
        
        frameIdx = (frameIdx + 1) % frames.length;
      }
      
      animationId = requestAnimationFrame(animateWebGL);
    }
    
    animationId = requestAnimationFrame(animateWebGL);
  } else {
    // Canvas 2D fallback
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    
    const imageDataFrames = decodedFrames.map((bytes) => {
      return new ImageData(new Uint8ClampedArray(bytes.buffer), width, height);
    });
    
    function animateCanvas(time: number) {
      if (stopped) return;
      
      if (time - lastTime >= delay) {
        lastTime = time;
        
        const imageData = imageDataFrames[frameIdx];
        
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d')!;
        tempCtx.putImageData(imageData, 0, 0);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
        
        frameIdx = (frameIdx + 1) % frames.length;
      }
      
      animationId = requestAnimationFrame(animateCanvas);
    }
    
    animationId = requestAnimationFrame(animateCanvas);
  }
  
  // Return cleanup function
  return () => {
    stopped = true;
    if (animationId) {
      cancelAnimationFrame(animationId);
    }
  };
}

// State
let examples: ExampleInfo[] = [];
let currentExample: ExampleInfo | null = null;
let currentConfig: Record<string, any> = {};
let cleanup: () => void = () => {};
let currentPayloadSize: { bytes: number; maxBytes: number } | null = null;

// URL state management
function getComponentFromURL(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('component');
}

function setComponentInURL(id: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set('component', id);
  window.history.pushState({}, '', url.toString());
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
  // Clean up previous animation
  cleanup();
  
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
  
  // Create canvas
  previewArea.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'preview-wrapper';
  
  const canvas = document.createElement('canvas');
  wrapper.appendChild(canvas);
  previewArea.appendChild(wrapper);
  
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
    cleanup = renderToCanvas(canvas, data.frames, data.delay, 8);
    
    // Store payload size for push button logic
    if (data.payloadSizeBytes !== undefined && data.maxPayloadSizeBytes !== undefined) {
      currentPayloadSize = { bytes: data.payloadSizeBytes, maxBytes: data.maxPayloadSizeBytes };
    } else {
      currentPayloadSize = null;
    }
    
    // Add frame info with payload size
    const frameInfo = document.createElement('div');
    frameInfo.className = 'frame-info';
    const sizeKB = data.payloadSizeBytes ? (data.payloadSizeBytes / 1024).toFixed(1) : '?';
    const maxKB = data.maxPayloadSizeBytes ? (data.maxPayloadSizeBytes / 1024).toFixed(0) : '128';
    const isOverLimit = data.payloadSizeBytes && data.maxPayloadSizeBytes && data.payloadSizeBytes > data.maxPayloadSizeBytes;
    frameInfo.innerHTML = `${data.frames.length} frame${data.frames.length !== 1 ? 's' : ''} @ ${data.delay}ms | <span style="color: ${isOverLimit ? '#ef4444' : '#6b7280'}">${sizeKB}KB${isOverLimit ? ` (max ${maxKB}KB)` : ''}</span>`;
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
      loadExample(currentExample);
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

main();
