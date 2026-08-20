const DIVIDE_BY_ZERO_MESSAGE = 'Cannot divide by zero';
const MAX_ENTRY_LENGTH = 16;

export const add = (firstNumber, secondNumber) => firstNumber + secondNumber;

export const subtract = (firstNumber, secondNumber) => firstNumber - secondNumber;

export const multiply = (firstNumber, secondNumber) => firstNumber * secondNumber;

export const divide = (firstNumber, secondNumber) => {
  if (secondNumber === 0) {
    throw new Error(DIVIDE_BY_ZERO_MESSAGE);
  }

  return firstNumber / secondNumber;
};

const operations = Object.freeze({
  '+': add,
  '-': subtract,
  '*': multiply,
  '/': divide,
});

export const operate = (operator, firstNumber, secondNumber) => {
  const operation = operations[operator];

  if (!operation) {
    throw new Error(`Unknown operator: ${operator}`);
  }

  return operation(firstNumber, secondNumber);
};

const operatorLabels = Object.freeze({
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
});

const deriveState = (state) => ({
  ...state,
  decimalDisabled:
    !state.error &&
    !state.justEvaluated &&
    !state.waitingForOperand &&
    state.displayValue.includes('.'),
});

export const createInitialState = () => ({
  displayValue: '0',
  expression: '',
  firstOperand: null,
  operator: null,
  waitingForOperand: false,
  justEvaluated: false,
  error: false,
  decimalDisabled: false,
});

const formatNumber = (number) => {
  if (!Number.isFinite(number)) {
    throw new Error('Result is not a finite number');
  }

  return Number.parseFloat(number.toPrecision(12)).toString();
};

const inputDigit = (state, digit) => {
  if (!/^\d$/.test(digit)) {
    return state;
  }

  const baseState = state.error || state.justEvaluated ? createInitialState() : state;
  const shouldReplace = baseState.waitingForOperand || baseState.displayValue === '0';

  if (!shouldReplace && baseState.displayValue.length >= MAX_ENTRY_LENGTH) {
    return baseState;
  }

  return deriveState({
    ...baseState,
    displayValue: shouldReplace ? digit : `${baseState.displayValue}${digit}`,
    waitingForOperand: false,
    justEvaluated: false,
  });
};

const inputDecimal = (state) => {
  if (state.error) {
    return deriveState({ ...createInitialState(), displayValue: '0.' });
  }

  const baseState = state.justEvaluated ? createInitialState() : state;

  if (!baseState.waitingForOperand && baseState.displayValue.includes('.')) {
    return baseState;
  }

  return deriveState({
    ...baseState,
    displayValue: baseState.waitingForOperand ? '0.' : `${baseState.displayValue}.`,
    waitingForOperand: false,
    justEvaluated: false,
  });
};

const createErrorState = (state, secondOperand) =>
  deriveState({
    ...state,
    displayValue: DIVIDE_BY_ZERO_MESSAGE,
    expression: `${formatNumber(state.firstOperand)} ${operatorLabels[state.operator]} ${secondOperand} =`,
    firstOperand: null,
    operator: null,
    waitingForOperand: false,
    justEvaluated: false,
    error: true,
  });

const calculatePendingOperation = (state) => {
  const secondOperandText = state.displayValue;
  const secondOperand = Number(secondOperandText);

  try {
    const result = operate(state.operator, state.firstOperand, secondOperand);

    return {
      state: deriveState({
        ...state,
        displayValue: formatNumber(result),
        error: false,
      }),
      secondOperandText,
    };
  } catch (error) {
    if (error.message !== DIVIDE_BY_ZERO_MESSAGE) {
      throw error;
    }

    return {
      state: createErrorState(state, secondOperandText),
      secondOperandText,
    };
  }
};

const chooseOperator = (state, operator) => {
  if (state.error || !operations[operator]) {
    return state;
  }

  if (state.operator && state.waitingForOperand) {
    return deriveState({
      ...state,
      operator,
      expression: `${formatNumber(state.firstOperand)} ${operatorLabels[operator]}`,
    });
  }

  if (state.operator) {
    const calculation = calculatePendingOperation(state);

    if (calculation.state.error) {
      return calculation.state;
    }

    return deriveState({
      ...calculation.state,
      expression: `${calculation.state.displayValue} ${operatorLabels[operator]}`,
      firstOperand: Number(calculation.state.displayValue),
      operator,
      waitingForOperand: true,
      justEvaluated: false,
    });
  }

  return deriveState({
    ...state,
    expression: `${state.displayValue} ${operatorLabels[operator]}`,
    firstOperand: Number(state.displayValue),
    operator,
    waitingForOperand: true,
    justEvaluated: false,
  });
};

const evaluate = (state) => {
  if (
    state.error ||
    state.operator === null ||
    state.firstOperand === null ||
    state.waitingForOperand ||
    state.justEvaluated
  ) {
    return state;
  }

  const operator = state.operator;
  const firstOperand = state.firstOperand;
  const calculation = calculatePendingOperation(state);

  if (calculation.state.error) {
    return calculation.state;
  }

  return deriveState({
    ...calculation.state,
    expression: `${formatNumber(firstOperand)} ${operatorLabels[operator]} ${calculation.secondOperandText} =`,
    firstOperand: null,
    operator: null,
    waitingForOperand: false,
    justEvaluated: true,
  });
};

const backspace = (state) => {
  if (state.error) {
    return createInitialState();
  }

  if (state.waitingForOperand || state.justEvaluated) {
    return state;
  }

  const shortenedValue = state.displayValue.slice(0, -1);
  const displayValue = shortenedValue === '' || shortenedValue === '-' ? '0' : shortenedValue;

  return deriveState({ ...state, displayValue });
};

export const reduceCalculator = (state, action) => {
  switch (action.type) {
    case 'digit':
      return inputDigit(state, action.value);
    case 'decimal':
      return inputDecimal(state);
    case 'operator':
      return chooseOperator(state, action.value);
    case 'equals':
      return evaluate(state);
    case 'backspace':
      return backspace(state);
    case 'clear':
      return createInitialState();
    default:
      return state;
  }
};
