import { expect, test } from '@playwright/test';
import { at, items, newRoom } from './helpers';

test('phone: add from the sheet, move by touch, fix a problem', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await newRoom(page, 'موبايل');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('navigation').getByRole('button', { name: 'الأثاث' }).click();
  await page.locator('[data-kind="wardrobe"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0); // the sheet steps aside to show the result
  const [w] = await items(page, 'موبايل');

  const from = await at(page, Number(w!['x']), Number(w!['y'])), to = await at(page, 200, 200);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await touch('touchStart', from);
  for (let i = 1; i <= 6; i++) await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y - from.y) * i) / 6 });
  await touch('touchEnd');
  expect((await items(page, 'موبايل'))[0]).toMatchObject({ x: 200, y: 200 });

  await page.getByRole('button', { name: 'عدّل' }).click();
  await page.getByRole('dialog').getByRole('textbox', { name: 'العرض' }).fill('5000');
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('من 1 لـ 1000');
  expect((await items(page, 'موبايل'))[0]).toMatchObject({ width: 160 });
});

test('every control on the main screen is at least 44 px tall for a finger', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await newRoom(page, 'أحجام');
  const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => b.outerHTML.slice(0, 120)));
  expect(small).toEqual([]);
});
