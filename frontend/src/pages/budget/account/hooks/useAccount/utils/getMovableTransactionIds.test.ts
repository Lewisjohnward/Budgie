import {
  BudgetSnapshot,
  TransactionNormal,
  TransactionTransfer,
} from "@/core/types/NormalizedData";
import {
  asCategoryId,
  asAccountId,
  asTransactionId,
} from "../../../../allocation/types/types";
import { getMovableTransactionIds } from "./getMovableTransactionIds";

const a = asAccountId("acc_a");
const b = asAccountId("acc_b");
const c = asAccountId("acc_c");

const normal = asTransactionId("normal");
const fromA = asTransactionId("from_a");
const toB = asTransactionId("to_b");

const base = { date: "2026-01-01", memo: "", inflow: 0, outflow: 10 };

const normalTransaction: TransactionNormal = {
  ...base,
  type: "normal",
  id: normal,
  accountId: a,
  categoryId: asCategoryId("category"),
  payeeId: null,
};

const transferFromA: TransactionTransfer = {
  ...base,
  type: "transfer",
  id: fromA,
  accountId: a,
  transferAccountId: b,
  transferTransactionId: toB,
};

const transferToB: TransactionTransfer = {
  ...base,
  type: "transfer",
  id: toB,
  accountId: b,
  inflow: 10,
  outflow: 0,
  transferAccountId: a,
  transferTransactionId: fromA,
};

const transactions: BudgetSnapshot["transactions"] = {
  [normal]: normalTransaction,
  [fromA]: transferFromA,
  [toB]: transferToB,
};

describe("getMovableTransactionIds", () => {
  it.each([
    {
      name: "moves a normal transaction",
      selected: [normal],
      target: b,
      expected: [normal],
    },
    {
      name: "skips a transaction already in the target",
      selected: [normal],
      target: a,
      expected: [],
    },
    {
      name: "moves one side of a transfer to a third account",
      selected: [fromA],
      target: c,
      expected: [fromA],
    },
    {
      name: "skips a transfer to its counterpart's account",
      selected: [fromA],
      target: b,
      expected: [],
    },
    {
      name: "skips both sides of a transfer",
      selected: [fromA, toB],
      target: c,
      expected: [],
    },
    {
      name: "keeps valid moves in a mixed selection",
      selected: [normal, fromA, toB],
      target: c,
      expected: [normal],
    },
  ])("$name", ({ selected, target, expected }) => {
    expect(getMovableTransactionIds(selected, transactions, target)).toEqual(
      expected
    );
  });
});
