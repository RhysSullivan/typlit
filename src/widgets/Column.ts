import type { MainAlign, CrossAlign } from '../core/types';
import { registerWidget, type WidgetNode } from '../core/render';
import { VectorWidget } from './Vector';

export interface ColumnProps {
  mainAlign?: MainAlign;
  crossAlign?: CrossAlign;
  expanded?: boolean;
  children?: any;
}

registerWidget('Column', (node: WidgetNode) => new VectorWidget(node, true));

export function Column(props: ColumnProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Column', props: rest, children: childArray };
}
