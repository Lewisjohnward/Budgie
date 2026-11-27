import {
  AccountBranded,
  TransactionBranded,
} from "@/core/types/NormalizedData";
import {
  AccountId,
  TransactionId,
} from "@/pages/budget/allocation/types/types";
import { Draft } from "immer";

export type AccountDeleteDraft = {
  accounts: Record<
    AccountId,
    Pick<
      AccountBranded,
      "id" | "position" | "name" | "balance" | "type" | "open" | "deletable"
    >
  >;
  transactions: Record<
    TransactionId,
    Pick<TransactionBranded, "id" | "accountId">
  >;
};

export const applyOptimisticAccountDelete = (
  draft: Draft<AccountDeleteDraft>,
  accountId: AccountId
): void => {
  const account = draft.accounts[accountId];
  delete draft.accounts[accountId];

  for (const transaction of Object.values(draft.transactions)) {
    if (transaction.accountId === accountId) {
      delete draft.transactions[transaction.id];
    }
  }

  for (const other of Object.values(draft.accounts)) {
    if (other.type === account.type && other.position > account.position) {
      other.position -= 1;
    }
  }
};
