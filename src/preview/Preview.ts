import type { JSXElement } from '../jsx-runtime';
import { renderWithTimeline, type RenderResult } from '../core/render';
import type { PixelBuffer } from '../core/PixelBuffer';
import type { TimelineSegment } from '../core/types';
import { DEFAULT_FPS, formatTime, framesToSeconds } from '../core/timing';

export interface PreviewOptions {
  width?: number;
  height?: number;
  scale?: number;
  /** Frames per second for playback (default: 20) */
  fps?: number;
  /** @deprecated Use fps instead. Delay in ms between frames. */
  delay?: number;
  /** 
   * Callback fired on each frame.
   * @param info - Frame information including time in seconds
   */
  onFrame?: (info: FrameInfo) => void;
  /** Enable LED dot matrix effect (default: true) */
  dotMatrix?: boolean;
  /** Size of LED dots relative to cell size, 0-1 (default: 0.7) */
  dotSize?: number;
  /** Glow intensity for LED effect, 0-1 (default: 0.4) */
  glowIntensity?: number;
  /** Glow spread/size multiplier (default: 2.0) */
  glowSize?: number;
}

/**
 * Information about the current frame, passed to onFrame callback.
 */
export interface FrameInfo {
  /** Current frame index (0-based) */
  frameIdx: number;
  /** Total number of frames */
  totalFrames: number;
  /** Current time in seconds */
  currentTime: number;
  /** Total duration in seconds */
  totalDuration: number;
  /** Formatted current time (e.g., "1.5s") */
  currentTimeFormatted: string;
  /** Formatted total duration (e.g., "6.0s") */
  totalDurationFormatted: string;
  /** Current timeline segment (if any) */
  currentSegment?: TimelineSegment;
  /** All timeline segments */
  timeline: TimelineSegment[];
  /** Frames per second */
  fps: number;
}

/**
 * Result returned from preview rendering functions.
 */
export interface PreviewResult {
  /** Stop the animation */
  stop: () => void;
  /** Seek to a specific frame */
  seekToFrame: (frameIdx: number) => void;
  /** Seek to a specific time in seconds */
  seekToTime: (seconds: number) => void;
  /** Get the full render result with timeline */
  getRenderResult: () => RenderResult;
}

// Vertex shader - simple passthrough
const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
  }
`;

// Fragment shader for LED dot matrix with glow
const FRAGMENT_SHADER = `
  precision mediump float;
  
  varying vec2 v_texCoord;
  
  uniform sampler2D u_image;
  uniform vec2 u_resolution;
  uniform vec2 u_pixelGrid;  // width, height of pixel grid (64, 32)
  uniform float u_dotSize;
  uniform float u_glowIntensity;
  uniform float u_glowSize;
  
  void main() {
    // Calculate which LED pixel we're in
    vec2 cellSize = u_resolution / u_pixelGrid;
    vec2 cell = floor(v_texCoord * u_pixelGrid);
    vec2 cellCenter = (cell + 0.5) / u_pixelGrid;
    
    // Get the color of this LED from the texture
    vec4 ledColor = texture2D(u_image, cellCenter);
    
    // Calculate distance from center of this LED cell (in cell-relative coords)
    vec2 cellPos = fract(v_texCoord * u_pixelGrid) - 0.5;
    float dist = length(cellPos);
    
    // LED dot radius
    float dotRadius = u_dotSize * 0.5;
    
    // Base LED color (solid circle)
    float dotMask = 1.0 - smoothstep(dotRadius - 0.02, dotRadius + 0.02, dist);
    
    // Glow effect - softer falloff beyond the dot
    float glowRadius = dotRadius * u_glowSize;
    float glow = 1.0 - smoothstep(0.0, glowRadius, dist);
    glow = pow(glow, 2.0) * u_glowIntensity;
    
    // Combine dot and glow
    vec3 finalColor = ledColor.rgb * (dotMask + glow * (1.0 - dotMask));
    
    // Add subtle "off" LED appearance for dark pixels
    float brightness = max(max(ledColor.r, ledColor.g), ledColor.b);
    float offLedIntensity = 0.03 * dotMask * (1.0 - brightness);
    finalColor += vec3(offLedIntensity);
    
    // Slight color bleeding from neighboring LEDs for extra realism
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
          
          // Distance from this neighbor's center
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

function initWebGL(canvas: HTMLCanvasElement, _pixelWidth: number, _pixelHeight: number): WebGLContext | null {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
  if (!gl) return null;
  
  try {
    const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = createProgram(gl, vertexShader, fragmentShader);
    
    // Set up geometry (full-screen quad)
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1,  1,  1, -1,   1, 1,
    ]), gl.STATIC_DRAW);
    
    const positionLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    
    // Texture coordinates
    const texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      0, 1,  1, 1,  0, 0,
      0, 0,  1, 1,  1, 0,
    ]), gl.STATIC_DRAW);
    
    const texCoordLoc = gl.getAttribLocation(program, 'a_texCoord');
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);
    
    // Create texture for pixel data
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

/**
 * Find which timeline segment a frame belongs to.
 */
function findSegmentForFrame(timeline: TimelineSegment[], frameIdx: number): TimelineSegment | undefined {
  return timeline.find(seg => frameIdx >= seg.startFrame && frameIdx <= seg.endFrame);
}

/**
 * Render frames to a canvas element with animation.
 * Returns controls for playback and seeking.
 */
export async function renderToCanvas(
  element: JSXElement,
  canvas: HTMLCanvasElement,
  options: PreviewOptions = {}
): Promise<PreviewResult> {
  const {
    width = 64,
    height = 32,
    scale = 8,
    fps: optionsFps,
    delay: legacyDelay,
    onFrame,
    dotMatrix = true,
    dotSize = 0.7,
    glowIntensity = 0.4,
    glowSize = 2.0,
  } = options;
  
  // Set canvas size
  canvas.width = width * scale;
  canvas.height = height * scale;
  
  // Render frames with timeline
  const renderResult = await renderWithTimeline(element, { width, height, fps: optionsFps ?? DEFAULT_FPS });
  const { frames, timeline, fps, totalDuration } = renderResult;
  
  // Calculate delay from fps (or use legacy delay if provided)
  const delay = legacyDelay ?? (1000 / fps);
  
  if (frames.length === 0) {
    return {
      stop: () => {},
      seekToFrame: () => {},
      seekToTime: () => {},
      getRenderResult: () => renderResult,
    };
  }
  
  let frameIdx = 0;
  let running = true;
  let lastFrameTime = 0;
  
  // Try WebGL first for shader-based rendering
  const webglCtx = dotMatrix ? initWebGL(canvas, width, height) : null;
  
  let drawFrame: (buf: PixelBuffer) => void;
  
  if (webglCtx) {
    // WebGL shader-based rendering with glow
    const { gl, uniforms, texture } = webglCtx;
    
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.pixelGrid, width, height);
    gl.uniform1f(uniforms.dotSize, dotSize);
    gl.uniform1f(uniforms.glowIntensity, glowIntensity);
    gl.uniform1f(uniforms.glowSize, glowSize);
    
    drawFrame = (buf: PixelBuffer) => {
      const data = buf.getImageData();
      
      // Upload pixel data to texture
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D, 0, gl.RGBA,
        width, height, 0,
        gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array(data)
      );
      
      // Draw
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
  } else {
    // Canvas 2D fallback
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    
    drawFrame = (buf: PixelBuffer) => {
      const data = buf.getImageData();
      
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      if (dotMatrix) {
        const radius = (scale * dotSize) / 2;
        
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            
            if (a === 0 && r === 0 && g === 0 && b === 0) {
              ctx.fillStyle = 'rgba(20, 20, 20, 1)';
            } else {
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
            }
            
            const cx = x * scale + scale / 2;
            const cy = y * scale + scale / 2;
            
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const imageData = new ImageData(
          new Uint8ClampedArray(data),
          width,
          height
        );
        
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d')!;
        tempCtx.putImageData(imageData, 0, 0);
        
        ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
      }
    };
  }
  
  function emitFrameInfo(idx: number) {
    if (!onFrame) return;
    
    const currentTime = framesToSeconds(idx, fps);
    const currentSegment = findSegmentForFrame(timeline, idx);
    
    onFrame({
      frameIdx: idx,
      totalFrames: frames.length,
      currentTime,
      totalDuration,
      currentTimeFormatted: formatTime(idx, fps),
      totalDurationFormatted: formatTime(frames.length, fps),
      currentSegment,
      timeline,
      fps,
    });
  }
  
  function animate(timestamp: number) {
    if (!running) return;
    
    if (timestamp - lastFrameTime >= delay) {
      drawFrame(frames[frameIdx]);
      emitFrameInfo(frameIdx);
      
      frameIdx = (frameIdx + 1) % frames.length;
      lastFrameTime = timestamp;
    }
    
    if (frames.length > 1) {
      requestAnimationFrame(animate);
    }
  }
  
  // Draw first frame immediately
  drawFrame(frames[0]);
  emitFrameInfo(0);
  
  if (frames.length > 1) {
    requestAnimationFrame(animate);
  }
  
  return {
    stop: () => {
      running = false;
    },
    seekToFrame: (idx: number) => {
      frameIdx = Math.max(0, Math.min(frames.length - 1, idx));
      drawFrame(frames[frameIdx]);
      emitFrameInfo(frameIdx);
    },
    seekToTime: (seconds: number) => {
      const targetFrame = Math.round(seconds * fps);
      frameIdx = Math.max(0, Math.min(frames.length - 1, targetFrame));
      drawFrame(frames[frameIdx]);
      emitFrameInfo(frameIdx);
    },
    getRenderResult: () => renderResult,
  };
}

/**
 * Create a preview canvas element
 */
export function createPreview(
  element: JSXElement,
  options: PreviewOptions = {}
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  renderToCanvas(element, canvas, options);
  return canvas;
}

// Re-export types for convenience
export type { TimelineSegment, RenderResult };
