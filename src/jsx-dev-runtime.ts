// Dev runtime - provides jsxDEV for development mode
import { jsx, Fragment } from './jsx-runtime';
import type { JSXElement } from './jsx-runtime';

// jsxDEV is called in development mode with extra debug info
export function jsxDEV(
  type: string | Function,
  props: Record<string, any> | null,
  key?: string,
  _isStaticChildren?: boolean,
  _source?: { fileName: string; lineNumber: number; columnNumber: number },
  _self?: any
): JSXElement {
  return jsx(type, props, key);
}

export { jsx, Fragment };
export type { JSXElement, JSX } from './jsx-runtime';
