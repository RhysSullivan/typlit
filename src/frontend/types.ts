// Types for the Typlit frontend

export interface FrameData {
  width: number;
  height: number;
  data: string; // base64 encoded RGBA
}

export interface RenderResponse {
  frames: FrameData[];
  delay: number;
  payloadSizeBytes?: number;
  maxPayloadSizeBytes?: number;
}

export interface SchemaField {
  id: string;
  type: 'text' | 'toggle' | 'dropdown' | 'color' | 'datetime' | 'location' | 'photo' | 'duration';
  name: string;
  desc?: string;
  icon?: string;
  default?: any;
  /** Whether this field is required (has no default value) */
  required: boolean;
  options?: { display: string; value: string }[];
  palette?: string[];
  /** For duration fields: minimum value */
  min?: string;
  /** For duration fields: maximum value */
  max?: string;
  /** For duration fields: step size */
  step?: string;
}

export interface ExampleInfo {
  id: string;
  displayName: string;
  delay: number;
  tidbytEnabled: boolean;
  schema: SchemaField[] | null;
}

export interface WebGLContext {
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

export interface AnimationController {
  cleanup: () => void;
  setPlaying: (playing: boolean) => void;
  isPlaying: () => boolean;
  setFrame: (frameIdx: number) => void;
  getFrame: () => number;
  getFrameCount: () => number;
  onFrameChange: (callback: (frameIdx: number) => void) => void;
}

export interface PlaybackState {
  frame: number;
  paused: boolean;
}
