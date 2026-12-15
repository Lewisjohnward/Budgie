import {
  AccountBranded,
  CategorySystemBranded,
  PayeeBranded,
  TransactionNormal,
  TransactionTransfer,
} from "@/core/types/NormalizedData";
import {
  AccountId,
  PayeeId,
  TransactionId,
} from "@/pages/budget/allocation/types/types";
import { Draft } from "immer";
import { EditTransactionInput } from "../types";
import { addMoney } from "@/core/utils/money";

export type TransactionEditDraft = {
  accounts: Record<AccountId, Pick<AccountBranded, "balance">>;
  payees: Record<
    PayeeId,
    Pick<
      PayeeBranded,
      "id" | "defaultCategoryId" | "automaticallyCategorisePayee"
    >
  >;
  categories: {
    uncategorised: Pick<CategorySystemBranded, "id">;
  };
  transactions: Record<
    TransactionId,
    | Pick<
        TransactionNormal,
        | "id"
        | "accountId"
        | "type"
        | "categoryId"
        | "payeeId"
        | "date"
        | "memo"
        | "inflow"
        | "outflow"
      >
    | Pick<
        TransactionTransfer,
        | "id"
        | "accountId"
        | "type"
        | "date"
        | "memo"
        | "inflow"
        | "outflow"
        | "transferTransactionId"
        | "transferAccountId"
      >
  >;
};

type TransactionSnapshot = TransactionNormal | TransactionTransfer;

export type OptimisticTransactionEditResult = {
  createdTransactionId?: TransactionId;
};

export const applyOptimisticTransactionEdit = (
  draft: Draft<TransactionEditDraft>,
  transactionId: TransactionId,
  updates: EditTransactionInput["updates"]
): OptimisticTransactionEditResult => {
  const transaction = draft.transactions[transactionId];

  if (!transaction) return {};

  const original: TransactionSnapshot = { ...transaction };

  const originalCounterpart =
    original.type === "transfer"
      ? draft.transactions[original.transferTransactionId]
      : undefined;

  const counterpart =
    originalCounterpart?.type === "transfer"
      ? { ...originalCounterpart }
      : undefined;

  const isTransfer =
    updates.transferAccountId === undefined
      ? original.type === "transfer"
      : updates.transferAccountId !== null;

  const accountBalanceDelta = new Map<AccountId, number>();

  const addBalanceDelta = (
    accountId: AccountId,
    inflow: number,
    outflow: number
  ) => {
    const currentDelta = accountBalanceDelta.get(accountId) ?? 0;

    accountBalanceDelta.set(
      accountId,
      addMoney(currentDelta, inflow, -outflow)
    );
  };

  const removeTransactionBalance = (transaction: TransactionSnapshot) => {
    addBalanceDelta(
      transaction.accountId,
      -transaction.inflow,
      -transaction.outflow
    );
  };

  const addTransactionBalance = (transaction: TransactionSnapshot) => {
    addBalanceDelta(
      transaction.accountId,
      transaction.inflow,
      transaction.outflow
    );
  };

  removeTransactionBalance(original);

  if (counterpart) {
    removeTransactionBalance(counterpart);
  }

  let inflow = original.inflow;
  let outflow = original.outflow;

  if (updates.inflow !== undefined) {
    inflow = addMoney(0, updates.inflow);
    outflow = 0;
  } else if (updates.outflow !== undefined) {
    outflow = addMoney(0, updates.outflow);
    inflow = 0;
  }

  const accountId = updates.accountId ?? original.accountId;
  const date = updates.date ?? original.date;
  const memo = updates.memo ?? original.memo;

  const payeeId =
    updates.payeeId !== undefined
      ? updates.payeeId
      : original.type === "normal"
        ? original.payeeId
        : null;

  let createdTransactionId: TransactionId | undefined;

  if (isTransfer) {
    const transferAccountId =
      updates.transferAccountId ??
      (original.type === "transfer" ? original.transferAccountId : undefined);

    if (!transferAccountId) {
      throw new Error("A transferAccountId is required for a transfer.");
    }

    const counterpartId =
      original.type === "transfer"
        ? original.transferTransactionId
        : (crypto.randomUUID() as TransactionId);

    if (original.type === "normal") {
      createdTransactionId = counterpartId;
    }

    const source: TransactionTransfer = {
      id: transactionId,
      type: "transfer",
      accountId,
      transferAccountId,
      transferTransactionId: counterpartId,
      date,
      memo,
      inflow,
      outflow,
    };

    const destination: TransactionTransfer = {
      id: counterpartId,
      type: "transfer",
      accountId: transferAccountId,
      transferAccountId: accountId,
      transferTransactionId: transactionId,
      date,
      memo,
      inflow: outflow,
      outflow: inflow,
    };

    draft.transactions[transactionId] = source;
    draft.transactions[counterpartId] = destination;

    addTransactionBalance(source);
    addTransactionBalance(destination);
  } else {
    const payee = payeeId ? draft.payees[payeeId] : undefined;

    const categoryId =
      updates.categoryId ??
      (original.type === "normal" ? original.categoryId : null) ??
      (payee?.automaticallyCategorisePayee ? payee.defaultCategoryId : null) ??
      draft.categories.uncategorised.id;

    const normal: TransactionNormal = {
      id: transactionId,
      type: "normal",
      accountId,
      categoryId,
      payeeId,
      date,
      memo,
      inflow,
      outflow,
    };

    draft.transactions[transactionId] = normal;

    if (original.type === "transfer") {
      delete draft.transactions[original.transferTransactionId];
    }

    addTransactionBalance(normal);
  }

  for (const [accountId, balanceDelta] of accountBalanceDelta) {
    const account = draft.accounts[accountId];

    if (!account) {
      throw new Error(`Account not found: ${accountId}`);
    }

    account.balance = addMoney(account.balance, balanceDelta);
  }

  return { createdTransactionId };
};
