import { Page, expect } from "@playwright/test";
import { navigateToAccount } from "./navigation.helpers";

export async function assertSurvivesNavigation(
  page: Page,
  assertion: () => Promise<void>
) {
  await assertion();

  await navigateToAccount(page, "All Accounts");
  await page.getByRole("link", { name: "Budget" }).click();
  await expect(page).toHaveURL(/budget\/allocation/);

  await assertion();
}
