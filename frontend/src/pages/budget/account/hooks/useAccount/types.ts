import {
  CategoryGroupUserBranded,
  CategoryGroupSystemBranded,
  CategoryUserBranded,
  CategorySystemBranded,
  AccountBranded,
  PayeeBranded,
} from "@/core/types/NormalizedData";
import {
  AccountId,
  TransactionId,
  CategoryId,
  CategoryGroupId,
} from "@/pages/budget/allocation/types/types";

type DetailedTransactionBase = {
  id: TransactionId;
  accountId: AccountId;
  accountName: string;
  date: Date;
  memo: string;
  inflow: number;
  outflow: number;
};

type DetailedTransferTransaction = DetailedTransactionBase & {
  type: "transfer";
  transferAccount: AccountBranded;
  transferTransactionId: TransactionId;
};

type DetailedNormalTransaction = DetailedTransactionBase & {
  type: "normal";
  payee: PayeeBranded | null;
  categoryGroup: CategoryGroupUserBranded | CategoryGroupSystemBranded;
  category: CategoryUserBranded | CategorySystemBranded;
  unassigned: boolean;
};

export type DetailedTransaction =
  | DetailedTransferTransaction
  | DetailedNormalTransaction;

type AccountOverviewBase = {
  name: string;
  balance: number;
  transactions: DetailedTransaction[];
};

export type AccountOverview =
  | (AccountOverviewBase & {
    type: "BANK" | "CREDIT_CARD";
    id: AccountId;
  })
  | (AccountOverviewBase & {
    type: "ALL_ACCOUNTS";
  });

export type CategoriesById = Record<
  CategoryId,
  CategoryUserBranded | CategorySystemBranded
>;

export type CategoryGroupsById = Record<
  CategoryGroupId,
  CategoryGroupUserBranded | CategoryGroupSystemBranded
>;
