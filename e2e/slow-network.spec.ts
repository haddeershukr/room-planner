import { expect, test } from '@playwright/test';

test('slow connection: the measured plan shows while the 3D view downloads', async ({ page }) => {
  let release: () => void = () => undefined;
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/Viewer3D-*.js', async (route) => { await held; await route.continue(); });
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'المجسم بيحمّل' })).toBeVisible();
  await expect(page.locator('main svg').first()).toBeVisible();
  await page.screenshot({ path: `test-results/slow-${test.info().project.name}.png` });
  release();
  await expect(page.getByTestId('scene').locator('canvas')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('المجسم بيحمّل')).toHaveCount(0);
});
