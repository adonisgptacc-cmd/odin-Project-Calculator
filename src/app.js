import { createInitialState, reduceCalculator } from './calculator.js';

const mountedDocuments = new WeakMap();

const actionFromKey = (key) => {
  if (/^\d$/.test(key)) return { type: 'digit', value: key };
  if (key === '.') return { type: 'decimal' };
  if (['+', '-', '*', '/'].includes(key)) return { type: 'operator', value: key };
  if (key === 'Enter' || key === '=') return { type: 'equals' };
  if (key === 'Backspace') return { type: 'backspace' };
  if (key === 'Escape' || key === 'Delete') return { type: 'clear' };
  return null;
};

const actionFromButton = (button) => {
  const action = { type: button.dataset.action };
  return button.dataset.value === undefined
    ? action
    : { ...action, value: button.dataset.value };
};

export const mountCalculator = (documentRoot = document) => {
  const calculator = documentRoot.querySelector('[data-calculator]');

  if (!calculator) return null;

  mountedDocuments.get(documentRoot)?.();

  const display = calculator.querySelector('[data-display]');
  const expression = calculator.querySelector('[data-expression]');
  const decimalButton = calculator.querySelector('[data-action="decimal"]');
  let state = createInitialState();

  const render = () => {
    display.textContent = state.displayValue;
    expression.textContent = state.expression || 'Ready';
    decimalButton.disabled = state.decimalDisabled;
    calculator.dataset.error = String(state.error);
  };

  const dispatch = (action) => {
    state = reduceCalculator(state, action);
    render();
  };

  const handleClick = (event) => {
    const button = event.target.closest('button[data-action]');
    if (button && calculator.contains(button)) dispatch(actionFromButton(button));
  };

  const handleKeydown = (event) => {
    const action = actionFromKey(event.key);
    if (!action) return;

    event.preventDefault();
    dispatch(action);
  };

  calculator.addEventListener('click', handleClick);
  documentRoot.addEventListener('keydown', handleKeydown);
  render();

  const destroy = () => {
    calculator.removeEventListener('click', handleClick);
    documentRoot.removeEventListener('keydown', handleKeydown);
  };

  mountedDocuments.set(documentRoot, destroy);
  return { destroy, getState: () => state };
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountCalculator(document), { once: true });
  } else {
    mountCalculator(document);
  }
}
