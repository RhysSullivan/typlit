// WebGL shaders and initialization for LED dot matrix effect

import type { WebGLContext } from './types';

export const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_texCoord = a_texCoord;
  }
`;

export const FRAGMENT_SHADER = `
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

export function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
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

export function createProgram(gl: WebGLRenderingContext, vertexShader: WebGLShader, fragmentShader: WebGLShader): WebGLProgram {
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

export function initWebGL(canvas: HTMLCanvasElement): WebGLContext | null {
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
