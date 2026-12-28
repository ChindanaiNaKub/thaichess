/// <reference types="@testing-library/jest-dom" />

import 'vitest';

declare module 'vitest' {
  interface Matchers<R = unknown> {
    toBeInTheDocument(): R;
    toHaveAttribute(name: string, value?: string | RegExp | number): R;
    toHaveClass(...classNames: string[]): R;
    toHaveStyle(style: Partial<CSSStyleDeclaration>): R;
    toHaveTextContent(text: string | RegExp): R;
    toBeChecked(): R;
    toBeDisabled(): R;
    toBeEmpty(): R;
    toBeFocused(): R;
    toBeInTheDocument(): R;
    toBeInvalid(): R;
    toBeRequired(): R;
    toBeVisible(): R;
    toBeDisabled(): R;
    toContainElement(element: HTMLElement | null): R;
    toHaveFocus(): R;
    toHaveFormValues(expectedValues: Record<string, unknown>): R;
  }
}
