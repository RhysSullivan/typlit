// Custom JSX runtime - zero dependencies

// Valid JSX child types (after filtering)
export type JSXChild = JSXElement | string | number;

// Raw children before filtering (includes falsy values from conditionals)
export type JSXChildRaw = JSXChild | boolean | null | undefined;

export type JSXElement = {
  type: string | Function;
  props: Record<string, any>;
  children: JSXElement[];  // After filtering, only valid elements remain
};

export function jsx(
  type: string | Function,
  props: Record<string, any> | null,
  key?: string
): JSXElement {
  const { children, ...rest } = props ?? {};
  
  // Normalize children to array, filtering out falsy values (null, undefined, false, etc.)
  // This handles JSX conditional rendering like {condition && <Widget />}
  let childArray: JSXElement[];
  if (children == null) {
    childArray = [];
  } else if (Array.isArray(children)) {
    childArray = children.flat().filter((c): c is JSXElement => 
      c != null && c !== false && c !== true && c !== ''
    );
  } else if (children === false || children === true || children === '') {
    childArray = [];
  } else {
    childArray = [children];
  }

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
