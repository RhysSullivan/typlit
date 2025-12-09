import type { MainAlign, CrossAlign } from '../core/types';
import { registerWidget, type WidgetNode } from '../core/render';
import { VectorWidget } from './Vector';

export interface RowProps {
  mainAlign?: MainAlign;
  crossAlign?: CrossAlign;
  expanded?: boolean;
  children?: any;
}

registerWidget('Row', (node: WidgetNode) => new VectorWidget(node, false));

export function Row(props: RowProps): any {
  const { children, ...rest } = props;
  const childArray = children == null ? [] : Array.isArray(children) ? children : [children];
  return { type: 'Row', props: rest, children: childArray };
}
