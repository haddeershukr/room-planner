import { type Page, expect } from '@playwright/test';

/** Screen position of a room point (cm) in the plan, read from the app's own viewport. */
export async function at(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const plan = page.getByTestId('plan');
  const box = (await plan.boundingBox())!;
  const n = async (k: string) => Number(await plan.getAttribute(k));
  const scale = await n('data-scale');
  return { x: box.x + (await n('data-offset-x')) + x * scale, y: box.y + (await n('data-offset-y')) + y * scale };
}

export async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
}

/** What is really stored on disk, not what the screen says. */
export async function stored(page: Page): Promise<Array<{ name: string; room: { width: number; length: number }; activeLayoutId: string; layouts: Array<{ id: string; items: Array<Record<string, number | string>> }> }>> {
  await expect(page.locator('[data-save="saved"]')).toBeVisible();
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('room-planner');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const req = open.result.transaction('projects').objectStore('projects').getAll();
      req.onsuccess = () => { open.result.close(); resolve(req.result); };
      req.onerror = () => reject(req.error);
    };
  }));
}
export async function items(page: Page, project: string) {
  const p = (await stored(page)).find((x) => x.name === project)!;
  return p.layouts.find((l) => l.id === p.activeLayoutId)!.items;
}

export async function newRoom(page: Page, name: string): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'كل الأوض' }).click();
  await page.getByRole('button', { name: 'أوضة جديدة' }).click();
  await page.getByLabel('اسم الأوضة').fill(name);
  await page.getByRole('button', { name: 'اعمل الأوضة' }).click();
  await expect(page.getByTestId('plan')).toBeVisible();
}
