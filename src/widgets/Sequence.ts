import type { Widget, Bounds } from '../core/types';
import type { PixelBuffer } from '../core/PixelBuffer';
import { registerWidget, buildWidget, type WidgetNode } from '../core/render';

/**
 * Page configuration for Sequence widget
 */
export interface PageConfig {
  /** Number of frames to show this page (default: uses Sequence's holdFrames) */
  frames?: number;
  /** Number of frames to fade in (default: 0 = instant) */
  fadeIn?: number;
  /** Skip this page if condition is true */
  skip?: boolean;
}

export interface SequenceProps {
  /** Default number of frames to hold each page (default: 40 = ~2s at 50ms/frame) */
  holdFrames?: number;
  /** Default fade-in frames for each page (default: 0) */
  fadeInFrames?: number;
  /** Children are Page elements or plain widgets */
  children?: any;
}

export interface PageProps extends PageConfig {
  /** The content to render */
  children?: any;
}

/**
 * Internal: Parsed page info
 */
interface ParsedPage {
  widget: Widget;
  frames: number;
  fadeIn: number;
  skip: boolean;
}

/**
 * Sequence widget for multi-page animations with automatic frame management.
 * 
 * Simplifies creating slide-show style animations by handling:
 * - Frame counting and page transitions
 * - Optional fade-in effects per page
 * - Conditional page skipping
 * 
 * Usage:
 * ```tsx
 * <Sequence holdFrames={40} fadeInFrames={3}>
 *   <Page frames={27}><IntroPage /></Page>
 *   <Page skip={!hasData}><DataPage /></Page>
 *   <Page><OutroPage /></Page>
 * </Sequence>
 * ```
 * 
 * Or with plain children (no Page wrappers):
 * ```tsx
 * <Sequence holdFrames={40}>
 *   <IntroPage />
 *   <DataPage />
 *   <OutroPage />
 * </Sequence>
 * ```
 */
class SequenceWidget implements Widget {
  private pages: ParsedPage[];
  private totalFrames: number;
  private pageOffsets: number[];
  
  constructor(node: WidgetNode) {
    const defaultHold = node.props.holdFrames ?? 40;
    const defaultFadeIn = node.props.fadeInFrames ?? 0;
    
    // Parse children into pages
    this.pages = [];
    this.pageOffsets = [];
    
    for (const child of node.children) {
      // Check if it's a Page wrapper
      if (child.type === 'Page') {
        const skip = child.props.skip === true;
        if (!skip && child.children.length > 0) {
          const widget = buildWidget(child.children[0]);
          // Use explicit frames, or fall back to child's natural frame count, or default hold
          const frames = child.props.frames ?? widget.frameCount?.() ?? defaultHold;
          this.pages.push({
            widget,
            frames,
            fadeIn: child.props.fadeIn ?? defaultFadeIn,
            skip: false,
          });
        }
      } else {
        // Plain widget, wrap with defaults
        this.pages.push({
          widget: buildWidget(child),
          frames: defaultHold,
          fadeIn: defaultFadeIn,
          skip: false,
        });
      }
    }
    
    // Calculate frame offsets
    let offset = 0;
    for (const page of this.pages) {
      this.pageOffsets.push(offset);
      offset += page.frames;
    }
    this.totalFrames = offset;
  }
  
  /**
   * Get the current page and local frame index for a global frame index
   */
  private getPageForFrame(frameIdx: number): { page: ParsedPage; localFrame: number; pageIdx: number } | null {
    if (this.pages.length === 0) return null;
    
    // Clamp to total frames
    const clampedFrame = Math.min(frameIdx, this.totalFrames - 1);
    
    // Find which page we're on
    for (let i = 0; i < this.pages.length; i++) {
      const startFrame = this.pageOffsets[i];
      const endFrame = startFrame + this.pages[i].frames;
      
      if (clampedFrame >= startFrame && clampedFrame < endFrame) {
        return {
          page: this.pages[i],
          localFrame: clampedFrame - startFrame,
          pageIdx: i,
        };
      }
    }
    
    // Past the end, show last page
    const lastIdx = this.pages.length - 1;
    return {
      page: this.pages[lastIdx],
      localFrame: this.pages[lastIdx].frames - 1,
      pageIdx: lastIdx,
    };
  }
  
  paintBounds(bounds: Bounds, frameIdx: number): Bounds {
    const info = this.getPageForFrame(frameIdx);
    if (!info) return { x: 0, y: 0, width: 0, height: 0 };
    return info.page.widget.paintBounds(bounds, info.localFrame);
  }
  
  paint(buf: PixelBuffer, bounds: Bounds, frameIdx: number): void {
    const info = this.getPageForFrame(frameIdx);
    if (!info) return;
    
    // Paint the page with its local frame
    info.page.widget.paint(buf, bounds, info.localFrame);
  }
  
  frameCount(): number {
    return Math.max(1, this.totalFrames);
  }
}

registerWidget('Sequence', (node) => new SequenceWidget(node));

// Page is a pass-through marker - not a real widget
registerWidget('Page', () => {
  // This shouldn't be built directly, Sequence handles it
  throw new Error('Page must be a child of Sequence');
});

export function Sequence(props: SequenceProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Sequence', props: rest, children: childArray };
}

export function Page(props: PageProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Page', props: rest, children: childArray };
}
