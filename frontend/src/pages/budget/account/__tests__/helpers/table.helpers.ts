import { formatCurrency } from "@/core/utils/formatCurrency";
import { screen, within } from "@testing-library/react";
import { UserEvent } from "@testing-library/user-event";

export const assertTableColumns = (expectedColumns: string[]) => {
  const transactions = screen.getByRole("table", {
    name: "Transactions",
  });

  const headers = within(transactions).getAllByRole("columnheader");

  const actualColumns = headers
    .map((header) => header.textContent?.trim())
    .filter(Boolean);

  expect(actualColumns).toEqual(expectedColumns);
};

export const selectTransaction = async (user: UserEvent, memo: string) => {
  const row = await getTransactionRow(memo);

  await user.click(row);

  expect(row).toHaveAttribute("aria-selected", "true");
};

export const getTransactionRow = async (memo: string) =>
  screen.findByRole("row", { name: new RegExp(memo, "i") });

export const openTransactionEditor = async (user: UserEvent) => {
  const addTransactionButton = await screen.findByRole("button", {
    name: /add transaction/i,
  });

  await user.click(addTransactionButton);

  expect(
    await screen.findByRole("row", { name: "Transaction editor" })
  ).toBeInTheDocument();
};

export const closeTransactionEditor = async (user: UserEvent) => {
  const closeEditButton = await screen.findByRole("button", {
    name: /cancel/i,
  });
  await user.click(closeEditButton);

  expect(
    screen.queryByRole("row", { name: "Transaction editor" })
  ).not.toBeInTheDocument();
};

export const assertTransactionEditorIsClosed = async () => {
  expect(
    screen.queryByRole("row", { name: "Transaction editor" })
  ).not.toBeInTheDocument();
};

type CreateTransactionOptions = {
  payee?: string;
  category?: string;
  memo: string;
  outflow?: number;
  inflow?: number;
  saveAndAddAnother?: boolean;
};

export const setMemoField = async (user: UserEvent, memo: string) => {
  const memoInput = await screen.findByRole("textbox", { name: /memo/i });
  await user.type(memoInput, memo);
};

export const focusPayeeInput = async (
  user: UserEvent
): Promise<HTMLElement> => {
  const payeeInput = await screen.findByRole("textbox", {
    name: /payee/i,
  });

  await user.click(payeeInput);

  return payeeInput;
};

export const setPayeeField = async (
  user: UserEvent,
  payee: string
): Promise<HTMLElement> => {
  const payeeInput = await focusPayeeInput(user);

  const payeeOption = await screen.findByRole("button", {
    name: `To/From ${payee}`,
  });

  await user.click(payeeOption);

  return payeeInput;
};

export const assertTransferOptions = async (
  user: UserEvent,
  accountNames: string[]
) => {
  const payeeInput = await screen.findByRole("textbox", { name: /payee/i });
  await user.click(payeeInput);

  const heading = await screen.findByText("Payments and Transfers");
  const section = within(heading.parentElement!);

  const options = section
    .queryAllByRole("button")
    .map((option) => option.textContent);

  expect(options).toEqual(accountNames.map((name) => `To/From ${name}`));
};

export const createTransaction = async (
  user: UserEvent,
  options: CreateTransactionOptions
) => {
  await openTransactionEditor(user);

  if (options.payee) {
    await setPayeeField(user, options.payee);
  }

  if (options.category) {
    const categoryInput = await screen.findByRole("textbox", {
      name: /category/i,
    });

    await user.click(categoryInput);

    const categoryOption = await screen.findByText(options.category, {
      selector: "p",
      exact: true,
    });

    await user.click(categoryOption);
  }

  await setMemoField(user, options.memo);

  if (options.outflow) {
    const outflowInput = await screen.findByRole("textbox", {
      name: /outflow/i,
    });
    await user.type(outflowInput, options.outflow.toString());
  }

  if (options.inflow) {
    const inflowInput = await screen.findByRole("textbox", {
      name: /inflow/i,
    });
    await user.type(inflowInput, options.inflow.toString());
  }

  const buttonName = options.saveAndAddAnother
    ? /save and add another/i
    : /submit/i;

  const submitButton = await screen.findByRole("button", {
    name: buttonName,
  });

  await user.click(submitButton);
};

type TransactionExpectation = {
  date: Date;
  payee?: string;
  category: string;
  memo: string;
  outflow: number;
  inflow: number;
};

export const assertTransaction = async (expected: TransactionExpectation) => {
  const transactions = screen.getByRole("table", {
    name: "Transactions",
  });
  const rows = within(transactions).getAllByRole("row");
  const transaction = rows.find((row) =>
    within(row).queryByText(expected.memo, { exact: true })
  );

  expect(transaction).toBeDefined();

  if (!transaction) {
    return;
  }

  const cells = within(transaction).getAllByRole("cell");

  expect(cells[1]).toHaveTextContent(expected.date.toLocaleDateString("en-GB"));

  expect(cells[2]).toHaveTextContent(expected.payee ?? "");

  expect(cells[3]).toHaveTextContent(expected.category);

  expect(cells[4]).toHaveTextContent(expected.memo);

  expect(cells[5]).toHaveTextContent(
    expected.outflow === 0 ? "" : formatCurrency(expected.outflow)
  );

  expect(cells[6]).toHaveTextContent(
    expected.inflow === 0 ? "" : formatCurrency(expected.inflow)
  );
};

export const assertTransactionFormHasDefaultValues = async () => {
  expect(await screen.findByRole("textbox", { name: /date/i })).toHaveValue(
    new Date().toLocaleDateString("en-GB")
  );

  expect(await screen.findByRole("textbox", { name: /payee/i })).toHaveValue(
    ""
  );

  expect(await screen.findByRole("textbox", { name: /category/i })).toHaveValue(
    ""
  );

  expect(await screen.findByRole("textbox", { name: /memo/i })).toHaveValue("");

  expect(await screen.findByRole("textbox", { name: /inflow/i })).toHaveValue(
    ""
  );

  expect(await screen.findByRole("textbox", { name: /outflow/i })).toHaveValue(
    ""
  );
};

export const assertCategoryFieldState = (state: "enabled" | "disabled") => {
  const categoryInput = screen.getByRole("textbox", {
    name: /category/i,
  });

  if (state === "disabled") {
    expect(categoryInput).toBeDisabled();
  } else {
    expect(categoryInput).toBeEnabled();
  }
};

export const assertTransactionIsSelected = async (memo: string) => {
  expect(await getTransactionRow(memo)).toHaveAttribute(
    "aria-selected",
    "true"
  );
};

export const assertTransactionAccount = async (
  memo: string,
  account: string
) => {
  const row = await getTransactionRow(memo);
  expect(await within(row).findByText(account)).toBeInTheDocument();
};
