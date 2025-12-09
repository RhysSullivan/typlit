// Custom JSX runtime - zero dependencies

export type JSXElement = {
  type: string | Function;
  props: Record<string, any>;
  children: JSXElement[];
};

export function jsx(
  type: string | Function,
  props: Record<string, any> | null,
  key?: string
): JSXElement {
  const { children, ...rest } = props ?? {};
  
  // Normalize children to array
  const childArray: JSXElement[] = children == null
    ? []
    : Array.isArray(children)
      ? children.flat()
      : [children];

  return {
    type,
    props: { ...rest, key },
    children: childArray,
  };
}

// jsxs is called when there are multiple children
export const jsxs = jsx;

// For fragments (not really needed but good to have)
export const Fragment = 'Fragment';

// JSX namespace for TypeScript
export namespace JSX {
  export type Element = JSXElement;
  
  export interface IntrinsicElements {
    // No intrinsic elements - all widgets are custom components
  }
  
  export interface ElementChildrenAttribute {
    children: {};
  }
}
