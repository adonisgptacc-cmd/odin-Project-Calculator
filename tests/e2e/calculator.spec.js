import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('completes a decimal calculation with buttons', async ({ page }) => {
  for (const name of ['1', '2', 'Decimal', '5', 'Add', '7', 'Decimal', '5', 'Equals']) {
    await page.getByRole('button', { name, exact: true }).click();
  }

  await expect(page.locator('[data-display]')).toHaveText('20');
});

test('supports keyboard input, error recovery, and backspace', async ({ page }) => {
  await page.keyboard.type('9/0');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-display]')).toHaveText('Cannot divide by zero');

  await page.keyboard.type('45');
  await page.keyboard.press('Backspace');
  await expect(page.locator('[data-display]')).toHaveText('4');
});

test('replaces a pending operator', async ({ page }) => {
  await page.keyboard.type('8+*2');
  await page.keyboard.press('Enter');

  await expect(page.locator('[data-display]')).toHaveText('16');
});
