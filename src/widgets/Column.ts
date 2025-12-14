import type { MainAlign, CrossAlign } from '../core/types';
import { registerWidget, type WidgetNode } from '../core/render';
import { VectorWidget } from './Vector';

export interface ColumnProps {
  /** Alignment along main axis (vertical for Column) */
  mainAlign?: MainAlign;
  /** @deprecated Use mainAlign instead */
  main_align?: MainAlign;
  /** Alignment along cross axis (horizontal for Column) */
  crossAlign?: CrossAlign;
  /** @deprecated Use crossAlign instead */
  cross_align?: CrossAlign;
  /** Whether to expand to fill available space on main axis */
  expanded?: boolean;
  children?: any;
}

registerWidget('Column', (node: WidgetNode) => new VectorWidget(node, true));

export function Column(props: ColumnProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Column', props: rest, children: childArray };
}
