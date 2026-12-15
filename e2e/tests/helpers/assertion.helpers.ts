import { Page } from "@playwright/test";

export async function assertBeforeAndAfterReload(
  page: Page,
  assertion: () => Promise<void>
) {
  await assertion();

  await page.reload();

  await assertion();
}
