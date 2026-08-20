import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { mountCalculator } from '../../src/app.js';

const html = readFileSync(`${process.cwd()}/index.html`, 'utf8');

describe('calculator UI', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = html;
    mountCalculator(document);
  });

  const display = () => document.querySelector('[data-display]');
  const button = (action, value) =>
    document.querySelector(
      value === undefined
        ? `[data-action="${action}"]`
        : `[data-action="${action}"][data-value="${value}"]`,
    );

  it('calculates through semantic button clicks', () => {
    button('digit', '3').click();
    button('operator', '+').click();
    button('digit', '5').click();
    button('equals').click();

    expect(display().textContent).toBe('8');
  });

  it('disables decimal only when the current operand has one', () => {
    const decimal = button('decimal');

    decimal.click();
    expect(decimal.disabled).toBe(true);

    button('operator', '+').click();
    expect(decimal.disabled).toBe(false);
  });

  it('re-enables decimal after a completed decimal result', () => {
    button('decimal').click();
    button('digit', '5').click();
    button('operator', '+').click();
    button('digit', '1').click();
    button('equals').click();

    const decimal = button('decimal');
    expect(decimal.disabled).toBe(false);

    decimal.click();
    expect(display().textContent).toBe('0.');
  });

  it('supports backspace and keyboard input through the same action path', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(display().textContent).toBe('3');
  });

  it('clears with Escape and ignores unrelated keys', () => {
    button('digit', '7').click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    expect(display().textContent).toBe('7');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(display().textContent).toBe('0');
  });
});
