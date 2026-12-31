import { expect, test } from '@playwright/test';
import { at, drag, items, newRoom, stored } from './helpers';

/** Section 9 of the brief, step by step. */
test('first working room', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the phone flow has its own test');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await newRoom(page, 'تجربة'); // 1, 2: open the app, default room
  expect((await stored(page)).find((p) => p.name === 'تجربة')!.room).toMatchObject({ width: 400, length: 400 });

  // 3: drawn to scale, square, and inside the canvas
  const a = await at(page, 0, 0), b = await at(page, 400, 400);
  expect(b.x - a.x).toBeCloseTo(b.y - a.y, 3);
  const box = (await page.getByTestId('plan').boundingBox())!;
  expect(a.x).toBeGreaterThan(box.x); expect(b.x).toBeLessThan(box.x + box.width);

  await page.locator('[data-kind="bed-double"]').click(); // 4
  const [bed] = await items(page, 'تجربة');
  expect(bed).toMatchObject({ width: 160, depth: 200 });

  // 5: move it, snapped to the 5 cm grid
  await drag(page, await at(page, Number(bed!['x']), Number(bed!['y'])), await at(page, 200, 220));
  expect((await items(page, 'تجربة'))[0]).toMatchObject({ x: 200, y: 220 });

  // 6, 7: turn it and read its real size
  await page.keyboard.press('KeyR');
  expect(Number((await items(page, 'تجربة'))[0]!['rotation']) % 90).toBe(0);
  const side = page.getByRole('complementary', { name: 'الخصائص' });
  await expect(side.getByLabel('العرض')).toHaveValue('160');
  await expect(side.getByLabel('العمق')).toHaveValue('200');

  // 8: outside the wall is reported with the exact distance
  await expect(page.getByTestId('status')).toContainText('مفيش تعارض');
  await side.getByLabel('الدوران').fill('0');
  await side.getByLabel('المنتصف من اليسار').fill('65');
  await side.getByLabel('المنتصف من اليسار').press('Enter');
  await expect(side.locator('[data-code="OUT_OF_ROOM"]')).toContainText('15 سم');

  // 9, 10: saved without a button, and still there after a refresh
  const before = await items(page, 'تجربة');
  await page.reload();
  await expect(page.getByLabel('اسم الأوضة')).toHaveValue('تجربة');
  expect(await items(page, 'تجربة')).toEqual(before);
  await page.getByRole('button', { name: 'رسم' }).click();
  await expect(page.getByTestId('status')).toContainText('1 لازم تتصلح');
  expect(errors).toEqual([]);
});

test('zoom does not change measurements, and one drag is one undo', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await newRoom(page, 'زووم');
  await page.locator('[data-kind="nightstand"]').click();
  const [n] = await items(page, 'زووم');
  const over = await at(page, Number(n!['x']), Number(n!['y']));
  await page.mouse.move(over.x, over.y);
  const before = await page.getByTestId('plan').getAttribute('data-scale');
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -120);
  await expect(page.getByTestId('plan')).not.toHaveAttribute('data-scale', before!);
  const from = await at(page, Number(n!['x']), Number(n!['y']));
  const to = await at(page, 150, 150);
  await drag(page, from, to);
  expect((await items(page, 'زووم'))[0]).toMatchObject({ x: 150, y: 150 });
  await page.keyboard.press('Control+KeyZ');
  expect((await items(page, 'زووم'))[0]).toMatchObject({ x: n!['x'], y: n!['y'] });
});

test('resize handle keeps the far side still', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await newRoom(page, 'مقاس');
  await page.locator('[data-kind="bed-double"]').click();
  const [bed] = await items(page, 'مقاس');
  await drag(page, await at(page, Number(bed!['x']), Number(bed!['y'])), await at(page, 200, 200));
  const handle = await at(page, 280, 200);
  await drag(page, handle, await at(page, 300, 200));
  const [after] = await items(page, 'مقاس');
  const turned = Number(after!['rotation']) % 180 !== 0;
  expect(Number(after!['x']) - Number(after![turned ? 'depth' : 'width']) / 2).toBe(200 - (turned ? 100 : 80));
});
