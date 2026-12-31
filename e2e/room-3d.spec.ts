import { expect, test } from '@playwright/test';
import { items, stored } from './helpers';

test('3D: switching layouts and dragging edit the same project the plan shows', async ({ page, isMobile }) => {
  test.skip(isMobile);
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const canvas = page.getByTestId('scene').locator('canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(4000);

  const one = await items(page, 'أوضتي');
  await page.getByRole('button', { name: 'تخطيط 2', exact: true }).click();
  const two = await items(page, 'أوضتي');
  expect(two.find((i) => i['id'] === 'bed')).not.toEqual(one.find((i) => i['id'] === 'bed'));
  await page.getByRole('button', { name: 'تخطيط 1', exact: true }).click();
  await page.waitForTimeout(6000);

  // Drag the middle of the bed in the view from above: it moves in the saved project, and only there.
  const box = (await canvas.boundingBox())!;
  const bed = one.find((i) => i['id'] === 'bed')!;
  const from = { x: box.x + box.width * (0.5 + 0.17), y: box.y + box.height * 0.42 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 40, from.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole('complementary', { name: 'الخصائص' }).getByRole('textbox', { name: 'العرض' })).toHaveValue('120');
  const moved = (await items(page, 'أوضتي')).find((i) => i['id'] === 'bed')!;
  expect(Number(moved['x'])).toBeLessThan(Number(bed['x']) - 10);
  expect(Number(moved['y'])).toBeGreaterThan(Number(bed['y']) + 5);
  const p = (await stored(page)).find((x) => x.name === 'أوضتي')!;
  expect(p.layouts[1]!.items.find((i) => i['id'] === 'bed')).toEqual(two.find((i) => i['id'] === 'bed'));

  await page.getByRole('button', { name: 'رجوع' }).click();
  expect((await items(page, 'أوضتي')).find((i) => i['id'] === 'bed')).toEqual(bed);
  expect(errors).toEqual([]);
});
