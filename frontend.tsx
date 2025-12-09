// Frontend that fetches server-rendered frames

interface FrameData {
  width: number;
  height: number;
  data: string; // base64 encoded RGBA
}

interface RenderResponse {
  frames: FrameData[];
  delay: number;
}

interface ExampleInfo {
  id: string;
  delay: number;
}

// Render frames to a canvas with animation
function renderToCanvas(
  canvas: HTMLCanvasElement,
  frames: FrameData[],
  delay: number,
  scale: number = 8
) {
  const width = frames[0]?.width || 64;
  const height = frames[0]?.height || 32;
  
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.imageRendering = 'pixelated';
  
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  
  // Decode all frames
  const imageDataFrames = frames.map((frame) => {
    const binary = atob(frame.data);
    const bytes = new Uint8ClampedArray(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new ImageData(bytes, frame.width, frame.height);
  });
  
  let frameIdx = 0;
  let lastTime = 0;
  
  function animate(time: number) {
    if (time - lastTime >= delay) {
      lastTime = time;
      
      const imageData = imageDataFrames[frameIdx];
      
      // Create temp canvas at native size
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = width;
      tempCanvas.height = height;
      const tempCtx = tempCanvas.getContext('2d')!;
      tempCtx.putImageData(imageData, 0, 0);
      
      // Scale up to display canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
      
      frameIdx = (frameIdx + 1) % frames.length;
    }
    
    requestAnimationFrame(animate);
  }
  
  requestAnimationFrame(animate);
}

async function main() {
  const container = document.getElementById('examples')!;
  
  // Fetch available examples
  const examplesRes = await fetch('/api/examples');
  const examples: ExampleInfo[] = await examplesRes.json();
  
  // Render each example
  for (const { id, delay } of examples) {
    const div = document.createElement('div');
    div.className = 'preview-container';
    
    const canvas = document.createElement('canvas');
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = id.replace(/-/g, ' ');
    
    div.appendChild(canvas);
    div.appendChild(label);
    container.appendChild(div);
    
    // Fetch rendered frames from server
    try {
      const res = await fetch(`/api/render/${id}`);
      if (!res.ok) {
        console.error(`Failed to render ${id}:`, await res.text());
        continue;
      }
      
      const data: RenderResponse = await res.json();
      renderToCanvas(canvas, data.frames, data.delay, 8);
    } catch (e) {
      console.error(`Error rendering ${id}:`, e);
    }
  }
}

main();
