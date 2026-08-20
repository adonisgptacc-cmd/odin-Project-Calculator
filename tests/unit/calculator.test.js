import { describe, expect, it } from 'vitest';
import {
  add,
  createInitialState,
  divide,
  multiply,
  operate,
  reduceCalculator,
  subtract,
} from '../../src/calculator.js';

const enter = (state, actions) =>
  actions.reduce((currentState, action) => reduceCalculator(currentState, action), state);

describe('arithmetic operations', () => {
  it('adds two numbers', () => expect(add(2, 3)).toBe(5));
  it('subtracts two numbers', () => expect(subtract(7, 10)).toBe(-3));
  it('multiplies two numbers', () => expect(multiply(-4, 2)).toBe(-8));
  it('divides two numbers', () => expect(divide(7, 2)).toBe(3.5));

  it('dispatches supported operators without evaluating code', () => {
    expect(operate('+', 0.1, 0.2)).toBeCloseTo(0.3);
    expect(operate('-', 8, 3)).toBe(5);
    expect(operate('*', 3, 4)).toBe(12);
    expect(operate('/', 9, 3)).toBe(3);
  });

  it('rejects division by zero and unknown operators', () => {
    expect(() => divide(8, 0)).toThrow('Cannot divide by zero');
    expect(() => operate('%', 8, 2)).toThrow('Unknown operator');
  });
});

describe('calculator state', () => {
  it('enters multi-digit numbers and replaces the leading zero', () => {
    const state = enter(createInitialState(), [
      { type: 'digit', value: '1' },
      { type: 'digit', value: '2' },
      { type: 'digit', value: '3' },
    ]);

    expect(state.displayValue).toBe('123');
  });

  it('caps an operand at a display-safe length', () => {
    const actions = Array.from({ length: 24 }, () => ({ type: 'digit', value: '9' }));
    const state = enter(createInitialState(), actions);

    expect(state.displayValue).toBe('9999999999999999');
  });

  it('allows one decimal separator per operand', () => {
    const firstOperand = enter(createInitialState(), [
      { type: 'decimal' },
      { type: 'digit', value: '5' },
      { type: 'decimal' },
    ]);
    const secondOperand = enter(firstOperand, [
      { type: 'operator', value: '+' },
      { type: 'decimal' },
      { type: 'digit', value: '2' },
    ]);

    expect(firstOperand.displayValue).toBe('0.5');
    expect(secondOperand.displayValue).toBe('0.2');
    expect(secondOperand.decimalDisabled).toBe(true);
  });

  it('evaluates a complete operation and normalizes floating-point noise', () => {
    const state = enter(createInitialState(), [
      { type: 'digit', value: '0' },
      { type: 'decimal' },
      { type: 'digit', value: '1' },
      { type: 'operator', value: '+' },
      { type: 'digit', value: '0' },
      { type: 'decimal' },
      { type: 'digit', value: '2' },
      { type: 'equals' },
    ]);

    expect(state.displayValue).toBe('0.3');
    expect(state.expression).toBe('0.1 + 0.2 =');
    expect(state.justEvaluated).toBe(true);
  });

  it('evaluates chained operations from left to right', () => {
    const state = enter(createInitialState(), [
      { type: 'digit', value: '1' },
      { type: 'digit', value: '2' },
      { type: 'operator', value: '+' },
      { type: 'digit', value: '7' },
      { type: 'operator', value: '-' },
      { type: 'digit', value: '5' },
      { type: 'equals' },
    ]);

    expect(state.displayValue).toBe('14');
  });

  it('replaces a pending operator and ignores incomplete equals', () => {
    const pending = enter(createInitialState(), [
      { type: 'digit', value: '8' },
      { type: 'operator', value: '+' },
      { type: 'operator', value: '*' },
      { type: 'equals' },
    ]);
    const result = enter(pending, [
      { type: 'digit', value: '2' },
      { type: 'equals' },
      { type: 'equals' },
    ]);

    expect(pending.operator).toBe('*');
    expect(pending.displayValue).toBe('8');
    expect(result.displayValue).toBe('16');
  });

  it('continues from a result with an operator and starts fresh with a digit', () => {
    const result = enter(createInitialState(), [
      { type: 'digit', value: '2' },
      { type: 'operator', value: '+' },
      { type: 'digit', value: '3' },
      { type: 'equals' },
    ]);
    const continued = enter(result, [
      { type: 'operator', value: '*' },
      { type: 'digit', value: '4' },
      { type: 'equals' },
    ]);
    const fresh = reduceCalculator(result, { type: 'digit', value: '9' });

    expect(continued.displayValue).toBe('20');
    expect(fresh.displayValue).toBe('9');
  });

  it('backspaces editable input and safely clears', () => {
    const edited = enter(createInitialState(), [
      { type: 'digit', value: '1' },
      { type: 'digit', value: '2' },
      { type: 'digit', value: '3' },
      { type: 'backspace' },
      { type: 'backspace' },
      { type: 'backspace' },
    ]);
    const cleared = reduceCalculator(
      { ...edited, displayValue: '42' },
      { type: 'clear' },
    );

    expect(edited.displayValue).toBe('0');
    expect(cleared).toEqual(createInitialState());
  });

  it('reports division by zero and recovers on the next digit', () => {
    const errorState = enter(createInitialState(), [
      { type: 'digit', value: '9' },
      { type: 'operator', value: '/' },
      { type: 'digit', value: '0' },
      { type: 'equals' },
    ]);
    const ignored = reduceCalculator(errorState, { type: 'operator', value: '+' });
    const recovered = reduceCalculator(errorState, { type: 'digit', value: '4' });

    expect(errorState.displayValue).toBe('Cannot divide by zero');
    expect(errorState.error).toBe(true);
    expect(ignored).toEqual(errorState);
    expect(recovered).toEqual({ ...createInitialState(), displayValue: '4' });
  });
});
