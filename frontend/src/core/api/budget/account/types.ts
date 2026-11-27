import {
  AccountBranded,
  MonthBranded,
  TransactionNormal,
} from "@/core/types/NormalizedData";
import {
  AccountId,
  MonthId,
  TransactionId,
} from "@/pages/budget/allocation/types/types";

type AccountPositionPatch = {
  id: AccountId;
  position: number;
};

// Create
export type CreateAccountInput = {
  name: string;
  type: "BANK" | "CREDIT_CARD";
  balance: number;
};

export type CreateAccountResult = {
  created: {
    account: AccountBranded;
    transaction?: TransactionNormal;
  };
  updated: {
    months: Record<MonthId, MonthBranded>;
  };
};

// Delete
export type DeleteAccountResult = {
  deleted: {
    account: AccountBranded;
    transactions: Record<TransactionId, TransactionNormal>;
  };
  updated: {
    accounts: AccountPositionPatch[];
    months: Record<MonthId, MonthBranded>;
  };
};
