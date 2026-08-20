# Odin Project Calculator

A responsive, accessible on-screen calculator built with vanilla HTML, CSS, and JavaScript. It supports mouse, touch, and keyboard input without using `eval()` or `Function()`.

## Features

- Addition, subtraction, multiplication, and division
- Left-to-right operation chaining
- Decimal input with duplicate-separator prevention
- Backspace, clear, and friendly divide-by-zero recovery
- Keyboard controls: numbers, operators, `Enter`, `Backspace`, and `Escape`
- Immutable, testable calculator state

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm test
npm run test:coverage
npm run build
npm run test:e2e
```
