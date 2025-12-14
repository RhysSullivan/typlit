import type { MainAlign, CrossAlign } from '../core/types';
import { registerWidget, type WidgetNode } from '../core/render';
import { VectorWidget } from './Vector';

export interface RowProps {
  /** Alignment along main axis (horizontal for Row) */
  mainAlign?: MainAlign;
  /** @deprecated Use mainAlign instead */
  main_align?: MainAlign;
  /** Alignment along cross axis (vertical for Row) */
  crossAlign?: CrossAlign;
  /** @deprecated Use crossAlign instead */
  cross_align?: CrossAlign;
  /** Whether to expand to fill available space on main axis */
  expanded?: boolean;
  children?: any;
}

registerWidget('Row', (node: WidgetNode) => new VectorWidget(node, false));

export function Row(props: RowProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Row', props: rest, children: childArray };
}
