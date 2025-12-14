// Animation controller for rendering frames to canvas

import type { FrameData, AnimationController } from './types';
import { initWebGL } from './webgl';

// Default rendering parameters
export const DEFAULT_SCALE = 8;
export const DEFAULT_DOT_SIZE = 0.7;
export const DEFAULT_GLOW_INTENSITY = 0.4;
export const DEFAULT_GLOW_SIZE = 2.0;

/**
 * Render frames to a canvas with LED dot matrix effect.
 * Returns an animation controller for external control.
 */
export function renderToCanvas(
  canvas: HTMLCanvasElement,
  frames: FrameData[],
  delay: number,
  scale: number = DEFAULT_SCALE,
  dotSize: number = DEFAULT_DOT_SIZE,
  glowIntensity: number = DEFAULT_GLOW_INTENSITY,
  glowSize: number = DEFAULT_GLOW_SIZE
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
