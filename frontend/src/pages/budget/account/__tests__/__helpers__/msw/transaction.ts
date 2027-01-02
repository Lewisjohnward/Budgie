import { http, HttpResponse } from "msw";
import { EditBulkTransactionsInput } from "@/core/api/budget/transaction/types";
import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { addMoney, subtractMoney } from "@/core/utils/money";
import { getSnapshot } from "../../__helpers__/msw/state";

const API_URL = import.meta.env.VITE_API_URL;

export const editBulkTransactionsHandler = http.patch(
  `${API_URL}/budget/transaction/bulk`,
  async ({ request }) => {
    const { transactionIds, updates } =
      (await request.json()) as EditBulkTransactionsInput;

    const snapshot = getSnapshot();

    if (transactionIds.some((id) => !snapshot.transactions[id])) {
      return HttpResponse.json(
        { message: "Transaction not found" },
        { status: 404 }
      );
    }

    const selected = new Set<string>(transactionIds);
    const transactions: ApiBudgetSnapshot["transactions"] = {};
    const accounts: ApiBudgetSnapshot["accounts"] = {};
    const getAccount = (id: string) => accounts[id] ?? snapshot.accounts[id];

    for (const id of transactionIds) {
      const transaction = snapshot.transactions[id];

      if ("accountId" in updates) {
        const { accountId } = updates;
        if (transaction.accountId === accountId) continue;

        if (transaction.type === "transfer") {
          const other =
            snapshot.transactions[transaction.transferTransactionId];

          if (
            other?.type !== "transfer" ||
            other.accountId === accountId ||
            selected.has(other.id)
          ) {
            continue;
          }

          transactions[other.id] = { ...other, transferAccountId: accountId };
        }

        const amount = subtractMoney(transaction.inflow, transaction.outflow);
        const from = getAccount(transaction.accountId);
        const to = getAccount(accountId);

        accounts[from.id] = {
          ...from,
          balance: subtractMoney(from.balance, amount),
        };
        accounts[to.id] = { ...to, balance: addMoney(to.balance, amount) };
        transactions[id] = { ...transaction, accountId };
      } else if ("categoryId" in updates) {
        // transfers have no category
        if (transaction.type === "normal") {
          transactions[id] = { ...transaction, categoryId: updates.categoryId };
        }
      } else {
        transactions[id] = { ...transaction, memo: updates.memo.trim() };
      }
    }

    return HttpResponse.json({
      updated: { transactions, accounts, months: {} },
    });
  }
);
