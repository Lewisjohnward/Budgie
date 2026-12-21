import { expect, Page } from "@playwright/test";

export const createAccount = async (
  page: Page,
  {
    accountName,
    balance,
  }: {
    accountName: string;
    balance: string;
  }
): Promise<void> => {
  await page
    .getByRole("button", {
      name: /add account/i,
      exact: true,
    })
    .click();

  const dialog = page.getByRole("dialog");

  await dialog
    .getByRole("textbox", { name: "Give it a nickname" })
    .fill(accountName);

  await dialog
    .getByRole("button", {
      name: /select account type.../i,
      exact: true,
    })
    .click();

  await dialog
    .getByRole("button", {
      name: /bank account/i,
      exact: true,
    })
    .click();

  await dialog
    .getByRole("textbox", {
      name: "What is your current account balance?",
    })
    .fill(balance);

  await dialog
    .getByRole("button", {
      name: /next/i,
      exact: true,
    })
    .click();
};

export const openAddTransactionForm = async (page: Page) => {
  await page.getByRole("button", { name: "Add Transaction" }).click();
};

export const formatCurrency = (amount: number): string => {
  const formattedAmount = Math.abs(amount).toFixed(2);
  const sign = amount < 0 ? "-" : "";

  return `${sign}£ ${formattedAmount}`;
};

/** Verifies the account balance displayed on the account page. */
export const assertBalance = async (
  page: Page,
  expectedBalance: number
): Promise<void> => {
  const formattedExpectedBalance = formatCurrency(expectedBalance);

  const accountBalance = page.getByTestId("account-balance");
  await expect(accountBalance.locator("dd")).toHaveText(
    formattedExpectedBalance
  );
};

/** Verifies the account balance in the navbar */
export const assertAccountHasBalance = async (
  page: Page,
  accountName: string,
  expectedBalance: number
): Promise<void> => {
  const formattedExpectedBalance = formatCurrency(expectedBalance);

  const accountLink = page.getByRole("link", { name: accountName });
  await expect(accountLink.getByText(formattedExpectedBalance)).toBeVisible();
};

/** Verifies the account balance on account page and in the navbar */
export const assertAccountBalance = async (
  page: Page,
  accountName: string,
  expectedBalance: number
): Promise<void> => {
  await assertBalance(page, expectedBalance);
  await assertAccountHasBalance(page, accountName, expectedBalance);
};
