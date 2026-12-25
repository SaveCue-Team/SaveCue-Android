/** Small render helpers over `test-renderer`, which jest-expo already installs. */
import { act, type ReactElement } from 'react';
import { createRoot, type TestInstance } from 'test-renderer';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export async function renderScreen(element: ReactElement) {
  const root = createRoot();
  await act(async () => { root.render(element); });
  const all = (predicate: (node: TestInstance) => boolean) => root.container.queryAll(predicate);
  const text = (node: TestInstance): string =>
    node.children.map((child) => (typeof child === 'string' ? child : text(child))).join('');
  const byLabel = (label: string) => all((node) => node.props.accessibilityLabel === label);
  /** The innermost pressable whose label or text is `name`. */
  const button = (name: string) => {
    const found = all((node) => typeof node.props.onClick === 'function'
      && (node.props.accessibilityLabel === name || text(node) === name));
    if (found.length === 0) throw new Error(`No button "${name}"`);
    return found[found.length - 1];
  };
  return {
    all,
    byLabel,
    button,
    text: () => text(root.container),
    isDisabled: (name: string) => Boolean(button(name).props.accessibilityState?.disabled),
    press: (name: string) => act(async () => { await button(name).props.onClick({ stopPropagation() {} }); }),
    type: (label: string, value: string) => act(async () => {
      byLabel(label).find((node) => node.props.onChangeText)!.props.onChangeText(value);
    }),
    update: (next: ReactElement) => act(async () => { root.render(next); }),
    unmount: () => act(async () => { root.unmount(); }),
  };
}
