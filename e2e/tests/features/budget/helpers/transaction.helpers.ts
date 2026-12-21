import { expect, Locator, Page } from "@playwright/test";

export const expectTransactionCategoryVisible = async (
  page: Page,
  categoryGroup: string,
  category: string
): Promise<void> => {
  const row = page.getByRole("row").filter({
    hasText: `${categoryGroup} : ${category}`,
  });

  await expect(row).toBeVisible();
};

type CreateTransactionInput = {
  date?: Date;
  payee?: string;
  memo: string;
  category?: string;
} & ({ outflow: number; inflow?: never } | { inflow: number; outflow?: never });

export const createTransaction = async (
  page: Page,
  input: CreateTransactionInput
) => {
  await page.getByRole("button", { name: "Add Transaction" }).click();

  if (input.date) {
    await selectDate(page, input.date);
  }

  if (input.payee) {
    await selectPayee(page, input.payee);
  }

  if (input.category !== undefined) {
    await selectCategory(page, input.category);
  }

  await fillMemo(page, input.memo);

  if (input.outflow !== undefined) {
    await fillOutflow(page, input.outflow);
  }

  if (input.inflow !== undefined) {
    await fillInflow(page, input.inflow);
  }

  await page.getByRole("button", { name: /submit/i }).click();
};

export const selectDate = async (page: Page, date: Date) => {
  await page.getByRole("textbox", { name: "Date" }).click();
  const calendar = page.getByRole("grid");

  await expect(calendar).toBeVisible();

  const targetMonth = date.getMonth();
  const targetYear = date.getFullYear();

  const displayedMonth = page.locator(
    '[id^="react-day-picker-"][aria-live="polite"]'
  );

  while (true) {
    const monthText = await displayedMonth.textContent();

    if (!monthText) {
      throw new Error("Could not read the displayed calendar month");
    }

    const currentDate = new Date(`${monthText} 1`);
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    if (currentMonth === targetMonth && currentYear === targetYear) {
      break;
    }

    const isTargetEarlier =
      targetYear < currentYear ||
      (targetYear === currentYear && targetMonth < currentMonth);

    await page
      .getByRole("button", {
        name: isTargetEarlier ? "Go to previous month" : "Go to next month",
      })
      .click();
  }

  const day = calendar.locator(`button[name="day"]:not(.day-outside)`).filter({
    hasText: new RegExp(`^${date.getDate()}$`),
  });

  await day.click();
};

export const selectPayee = async (page: Page, payee: string) => {
  const textBox = page.getByRole("textbox", { name: "Payee" });
  await textBox.click();
  await textBox.clear();

  if (payee === "") {
    return;
  }
  await page.getByRole("button", { name: `To/From ${payee}` }).click();
};

export const selectCategory = async (page: Page, category: string) => {
  await page.getByRole("textbox", { name: "Category" }).click();
  await page.getByRole("button", { name: category }).click();
};

export const fillOutflow = async (page: Page, outflow: number) => {
  await page.getByRole("textbox", { name: "Outflow" }).fill(outflow.toFixed(2));
};

export const fillInflow = async (page: Page, inflow: number) => {
  await page.getByRole("textbox", { name: "Inflow" }).fill(inflow.toFixed(2));
};

export const fillMemo = async (page: Page, memo: string) => {
  await page.getByRole("textbox", { name: "Memo" }).fill(memo);
};

export const activateTransactionEditView = async (page: Page, memo: string) => {
  const transactionRow = getTransactionRow(page, memo);
  await transactionRow.dblclick();

  await page.getByRole("textbox", { name: "Memo" }).waitFor({
    state: "visible",
  });
};

export type EditTransactionInput = {
  date?: Date;
  payee?: string;
  category?: string;
  memo?: string;
  outflow?: number;
  inflow?: number;
};

export const editTransaction = async (
  page: Page,
  memo: string,
  input: EditTransactionInput
) => {
  await activateTransactionEditView(page, memo);

  if (input.date !== undefined) {
    await selectDate(page, input.date);
  }

  if (input.payee !== undefined) {
    await selectPayee(page, input.payee);
  }

  if (input.category !== undefined) {
    await selectCategory(page, input.category);
  }

  if (input.memo !== undefined) {
    await fillMemo(page, input.memo);
  }

  if (input.outflow !== undefined) {
    await fillOutflow(page, input.outflow);
  }

  if (input.inflow !== undefined) {
    await fillInflow(page, input.inflow);
  }

  await page.getByRole("button", { name: /save/i }).click();
};

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);

export const getTransactionRow = (page: Page, memo: string) =>
  page.getByRole("row", { name: new RegExp(memo, "i") });

export const getTransactionRows = (page: Page, memos: string[]) => {
  const table = page.getByRole("table", {
    name: "Transactions",
  });

  const memoRegex = new RegExp(
    `^(?:${memos.map((memo) => memo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`
  );

  return table.getByRole("row").filter({
    has: page.getByText(memoRegex, { exact: true }),
  });
};

type TransactionPayee =
  | {
    type: "transfer";
    account: string;
  }
  | {
    type: "payee";
    name: string;
  };

type TransactionExpectation = {
  date: Date;
  payee?: TransactionPayee;
  category?: string;
  memo: string;
  outflow: number;
  inflow: number;
};

export const assertTransactions = async (
  page: Page,
  expected: TransactionExpectation[]
) => {
  for (const transaction of expected) {
    await assertTransaction(page, transaction);
  }
};

export const assertTransaction = async (
  page: Page,
  expected: TransactionExpectation
) => {
  const transactions = page.getByRole("table", {
    name: "Transactions",
  });

  const expectedPayee = expected.payee
    ? expected.payee.type === "transfer"
      ? `Transfer: ${expected.payee.account}`
      : expected.payee.name
    : "";

  const transaction = transactions
    .getByRole("row")
    .filter({ hasText: expected.memo })
    .filter({ hasText: expectedPayee });

  await expect(transaction).toBeVisible();

  const columnNames = [
    "Date",
    "Payee",
    "Category",
    "Memo",
    "Outflow",
    "Inflow",
  ] as const;

  const columnIndices = await Promise.all(
    columnNames.map(async (name) =>
      transactions
        .getByRole("columnheader", { name, exact: true })
        .evaluate((element) =>
          Array.from(element.parentElement!.children).indexOf(element)
        )
    )
  );

  const cells = transaction.getByRole("cell");

  await expect(cells.nth(columnIndices[0])).toHaveText(
    expected.date.toLocaleDateString("en-GB")
  );

  await expect(cells.nth(columnIndices[1])).toHaveText(expectedPayee);

  await expect(cells.nth(columnIndices[2])).toHaveText(
    expected.category ? expected.category : ""
  );

  await expect(cells.nth(columnIndices[3])).toHaveText(expected.memo);

  await expect(cells.nth(columnIndices[4])).toHaveText(
    expected.outflow === 0 ? "" : formatCurrency(expected.outflow)
  );

  await expect(cells.nth(columnIndices[5])).toHaveText(
    expected.inflow === 0 ? "" : formatCurrency(expected.inflow)
  );
};

export const assertTransactionRows = async (
  page: Page,
  rows: Locator,
  expected: TransactionExpectation
) => {
  const count = await rows.count();

  await Promise.all(
    Array.from({ length: count }, (_, i) =>
      assertTransactionRowByLocator(page, rows.nth(i), expected)
    )
  );
};

export const assertTransactionRowByLocator = async (
  page: Page,
  row: Locator,
  expected: TransactionExpectation
) => {
  await expect(row).toBeVisible();

  const columnNames = [
    "Date",
    "Payee",
    "Category",
    "Memo",
    "Outflow",
    "Inflow",
  ] as const;

  const columnIndices = await Promise.all(
    columnNames.map(async (name) =>
      page
        .getByRole("table", { name: "Transactions" })
        .getByRole("columnheader", { name, exact: true })
        .evaluate((element) =>
          Array.from(element.parentElement!.children).indexOf(element)
        )
    )
  );

  const cells = row.getByRole("cell");

  const expectedPayee = !expected.payee
    ? ""
    : expected.payee.type === "transfer"
      ? `Transfer: ${expected.payee.account}`
      : expected.payee.name;

  const expectedValues = [
    expected.date.toLocaleDateString("en-GB"),
    expectedPayee,
    expected.category ?? "",
    expected.memo,
    expected.outflow === 0 ? "" : formatCurrency(expected.outflow),
    expected.inflow === 0 ? "" : formatCurrency(expected.inflow),
  ];

  await Promise.all(
    columnIndices.map((index, i) =>
      expect(cells.nth(index)).toHaveText(expectedValues[i])
    )
  );
};

export const getTransactionCount = async (page: Page) => {
  const transactions = page.getByRole("table", {
    name: "Transactions",
  });

  // Exclude the header row.
  return (await transactions.getByRole("row").count()) - 1;
};

export const assertTransactionCount = async (
  page: Page,
  expectedCount: number
) => {
  const transactions = page.getByRole("table", {
    name: "Transactions",
  });

  await expect(transactions.getByRole("row")).toHaveCount(expectedCount + 1);
};

export const assertNewTransactionsToCategorise = async (
  page: Page,
  count: number = 1
) => {
  const button = page.getByRole("button", {
    name: new RegExp(`^${count} new transactions? to categorise`),
  });

  await expect(button).toBeVisible();
};

export const openContextMenu = async (
  page: Page,
  { memo }: { memo: string }
) => {
  const transaction = getTransactionRow(page, memo);

  await transaction.click({ button: "right" });

  await expect(page.getByRole("menu")).toBeVisible();
};

export const duplicateTransactions = async (page: Page, memos: string[]) => {
  for (const memo of memos) {
    const transaction = getTransactionRow(page, memo);
    await transaction.click({ modifiers: ["Control"] });
  }

  const lastSelectedMemo = memos[memos.length - 1];

  await openContextMenu(page, { memo: lastSelectedMemo });

  await page
    .getByRole("menuitem", {
      name: "duplicate",
    })
    .click();
};

type TransactionSelector = {
  memo: string;
  payee?: string;
};

export const moveTransactionsViaContextMenu = async (
  page: Page,
  transactions: TransactionSelector[],
  account: string
) => {
  for (const { memo, payee } of transactions) {
    let transaction = getTransactionRow(page, memo);

    if (payee) {
      transaction = transaction.filter({
        hasText: `Transfer: ${payee}`,
      });
    }

    await transaction.click({ modifiers: ["ControlOrMeta"] });
  }

  const { memo, payee } = transactions[transactions.length - 1];
  let lastTransaction = getTransactionRow(page, memo);

  if (payee) {
    lastTransaction = lastTransaction.filter({
      hasText: `Transfer: ${payee}`,
    });
  }

  await lastTransaction.click({ button: "right" });

  await page.getByRole("menuitem", { name: "move" }).hover();
  await page.getByRole("menuitem", { name: account }).click();
};

export const moveTransactionsViaActionBar = async (
  page: Page,
  transactions: TransactionSelector[],
  account: string
) => {
  for (const { memo, payee } of transactions) {
    let transaction = getTransactionRow(page, memo);

    if (payee) {
      transaction = transaction.filter({
        hasText: `Transfer: ${payee}`,
      });
    }

    await transaction.click({ modifiers: ["ControlOrMeta"] });
  }

  await page.getByRole("button", { name: "more" }).click();
  await page.getByRole("menuitem", { name: "move" }).hover();
  await page.getByRole("menuitem", { name: account }).click();
};

export const deleteTransactions = async (page: Page, memos: string[]) => {
  for (const memo of memos) {
    const transaction = getTransactionRow(page, memo);
    await transaction.click({ modifiers: ["Control"] });
  }

  const lastSelectedMemo = memos[memos.length - 1];

  await openContextMenu(page, { memo: lastSelectedMemo });

  await page
    .getByRole("menuitem", {
      name: "delete",
    })
    .click();
};
