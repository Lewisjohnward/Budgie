import { describe, it, expect } from "vitest";
import type { EditTransactionInput } from "../types";
import {
  applyOptimisticTransactionEdit,
  TransactionEditDraft,
} from "./applyOptimisticTransactionEdit";
import {
  asAccountId,
  asTransactionId,
  asCategoryId,
  asPayeeId,
  TransactionId,
} from "@/pages/budget/allocation/types/types";
import { produce } from "immer";

const account1 = asAccountId("account1");
const account2 = asAccountId("account2");
const account3 = asAccountId("account3");

const normalTransaction1 = asTransactionId("normalTransaction1");
const normalTransaction2 = asTransactionId("normalTransaction2");

const transferTransaction1 = asTransactionId("transferTransaction1");
const transferTransaction2 = asTransactionId("transferTransaction2");

const category1 = asCategoryId("category1");
const category2 = asCategoryId("category2");
const uncategorisedCategory = asCategoryId("uncategorisedCategory");

const payee1 = asPayeeId("payee1");
const payee2 = asPayeeId("payee2");

describe("applyOptimisticTransactionEdit", () => {
  const createSnapshot = (): TransactionEditDraft => ({
    accounts: {
      [account1]: {
        balance: 1000,
      },
      [account2]: {
        balance: 500,
      },
      [account3]: {
        balance: 250,
      },
    },
    payees: {},
    categories: {
      uncategorised: { id: uncategorisedCategory },
    },
    transactions: {
      [normalTransaction1]: {
        id: normalTransaction1,
        accountId: account1,
        type: "normal",
        categoryId: category1,
        payeeId: payee1,
        date: "2026-01-01",
        memo: "Transaction 1",
        inflow: 0,
        outflow: 100,
      },
      [normalTransaction2]: {
        id: normalTransaction2,
        accountId: account1,
        type: "normal",
        categoryId: category1,
        payeeId: payee1,
        date: "2026-01-02",
        memo: "Transaction 2",
        inflow: 200,
        outflow: 0,
      },
      [transferTransaction1]: {
        id: transferTransaction1,
        accountId: account1,
        type: "transfer",
        date: "2026-01-03",
        memo: "Transfer",
        inflow: 0,
        outflow: 100,
        transferTransactionId: transferTransaction2,
        transferAccountId: account2,
      },
      [transferTransaction2]: {
        id: transferTransaction2,
        accountId: account2,
        type: "transfer",
        date: "2026-01-03",
        memo: "Transfer",
        inflow: 100,
        outflow: 0,
        transferTransactionId: transferTransaction1,
        transferAccountId: account1,
      },
    },
  });

  const editTransactionWithResult = (
    transactionId: TransactionId,
    updates: EditTransactionInput["updates"],
    initialSnapshot = createSnapshot()
  ) => {
    let editResult: ReturnType<typeof applyOptimisticTransactionEdit> = {};

    const snapshot = produce(initialSnapshot, (draft) => {
      editResult = applyOptimisticTransactionEdit(
        draft,
        transactionId,
        updates
      );
    });

    return {
      snapshot,
      ...editResult,
    };
  };

  describe("normal transactions", () => {
    it("updates the memo", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        memo: "Updated memo",
      });

      expect(result.snapshot.transactions[normalTransaction1].memo).toBe(
        "Updated memo"
      );
    });

    it("updates the date", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        date: "2026-02-01",
      });

      expect(result.snapshot.transactions[normalTransaction1].date).toBe(
        "2026-02-01"
      );
    });

    it("updates the category", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        categoryId: category2,
      });

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        type: "normal",
        categoryId: category2,
      });
    });

    it("updates the payee", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        payeeId: payee2,
      });

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        type: "normal",
        payeeId: payee2,
      });
    });

    it("updates the inflow and adjusts the account balance", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        inflow: "200",
      });

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        inflow: 200,
        outflow: 0,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1300);
    });

    it("updates the outflow and adjusts the account balance", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        outflow: "200",
      });

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        inflow: 0,
        outflow: 200,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(900);
    });

    it("moves to another account and adjusts both balances", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        accountId: account2,
      });

      expect(result.snapshot.transactions[normalTransaction1].accountId).toBe(
        account2
      );

      expect(result.snapshot.accounts[account1].balance).toBe(1100);
      expect(result.snapshot.accounts[account2].balance).toBe(400);
    });

    it("does not change balances when moved to the current account", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        accountId: account1,
      });

      expect(result.snapshot.transactions[normalTransaction1].accountId).toBe(
        account1
      );

      expect(result.snapshot.accounts[account1].balance).toBe(1000);
      expect(result.snapshot.accounts[account2].balance).toBe(500);
    });

    it("converts into a transfer", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        transferAccountId: account2,
      });

      expect(result.createdTransactionId).toBeDefined();

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        id: normalTransaction1,
        type: "transfer",
        accountId: account1,
        transferAccountId: account2,
        outflow: 100,
        inflow: 0,
      });

      expect(
        result.snapshot.transactions[result.createdTransactionId!]
      ).toMatchObject({
        type: "transfer",
        accountId: account2,
        transferAccountId: account1,
        transferTransactionId: normalTransaction1,
        inflow: 100,
        outflow: 0,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1000);
      expect(result.snapshot.accounts[account2].balance).toBe(600);
    });

    it("converts into a transfer with an updated amount", () => {
      const result = editTransactionWithResult(normalTransaction1, {
        transferAccountId: account2,
        outflow: "200",
      });

      expect(result.createdTransactionId).toBeDefined();

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        type: "transfer",
        outflow: 200,
        inflow: 0,
      });

      expect(
        result.snapshot.transactions[result.createdTransactionId!]
      ).toMatchObject({
        type: "transfer",
        inflow: 200,
        outflow: 0,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(900);
      expect(result.snapshot.accounts[account2].balance).toBe(700);
    });
  });

  describe("transfer transactions", () => {
    it("updates the memo on both sides", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        memo: "Updated transfer memo",
      });

      expect(result.snapshot.transactions[transferTransaction1].memo).toBe(
        "Updated transfer memo"
      );

      expect(result.snapshot.transactions[transferTransaction2].memo).toBe(
        "Updated transfer memo"
      );
    });

    it("updates the date on both sides", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        date: "2026-02-01",
      });

      expect(result.snapshot.transactions[transferTransaction1].date).toBe(
        "2026-02-01"
      );

      expect(result.snapshot.transactions[transferTransaction2].date).toBe(
        "2026-02-01"
      );
    });

    it("updates the outflow and adjusts both account balances", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        outflow: "200",
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        inflow: 0,
        outflow: 200,
      });

      expect(result.snapshot.transactions[transferTransaction2]).toMatchObject({
        inflow: 200,
        outflow: 0,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(900);
      expect(result.snapshot.accounts[account2].balance).toBe(600);
    });

    it("updates the inflow and adjusts both account balances", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        inflow: "200",
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        inflow: 200,
        outflow: 0,
      });

      expect(result.snapshot.transactions[transferTransaction2]).toMatchObject({
        inflow: 0,
        outflow: 200,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1300);
      expect(result.snapshot.accounts[account2].balance).toBe(200);
    });

    it("moves to another source account and updates the counterpart", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        accountId: account3,
      });

      expect(result.snapshot.transactions[transferTransaction1].accountId).toBe(
        account3
      );

      expect(result.snapshot.transactions[transferTransaction2]).toMatchObject({
        type: "transfer",
        transferAccountId: account3,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1100);
      expect(result.snapshot.accounts[account3].balance).toBe(150);
      expect(result.snapshot.accounts[account2].balance).toBe(500);
    });

    it("changes the destination account and updates the counterpart", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        transferAccountId: account3,
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        accountId: account1,
        transferAccountId: account3,
      });

      expect(result.snapshot.transactions[transferTransaction2]).toMatchObject({
        accountId: account3,
        transferAccountId: account1,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1000);
      expect(result.snapshot.accounts[account2].balance).toBe(400);
      expect(result.snapshot.accounts[account3].balance).toBe(350);
    });

    it("does not change balances when keeping the existing destination", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        transferAccountId: account2,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(1000);
      expect(result.snapshot.accounts[account2].balance).toBe(500);
    });

    it("updates the amount and destination account simultaneously", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        transferAccountId: account3,
        outflow: "200",
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        accountId: account1,
        transferAccountId: account3,
        outflow: 200,
        inflow: 0,
      });

      expect(result.snapshot.transactions[transferTransaction2]).toMatchObject({
        accountId: account3,
        transferAccountId: account1,
        inflow: 200,
        outflow: 0,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(900);
      expect(result.snapshot.accounts[account2].balance).toBe(400);
      expect(result.snapshot.accounts[account3].balance).toBe(450);
    });

    it("converts into a normal transaction", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        transferAccountId: null,
        categoryId: category1,
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        id: transferTransaction1,
        type: "normal",
        accountId: account1,
        categoryId: category1,
        inflow: 0,
        outflow: 100,
      });

      expect(
        result.snapshot.transactions[transferTransaction2]
      ).toBeUndefined();

      expect(result.snapshot.accounts[account1].balance).toBe(1000);
      expect(result.snapshot.accounts[account2].balance).toBe(400);
    });

    it("converts into a normal transaction with an updated amount", () => {
      const result = editTransactionWithResult(transferTransaction1, {
        transferAccountId: null,
        categoryId: category1,
        outflow: "200",
      });

      expect(result.snapshot.transactions[transferTransaction1]).toMatchObject({
        type: "normal",
        accountId: account1,
        categoryId: category1,
        inflow: 0,
        outflow: 200,
      });

      expect(
        result.snapshot.transactions[transferTransaction2]
      ).toBeUndefined();

      expect(result.snapshot.accounts[account1].balance).toBe(900);
      expect(result.snapshot.accounts[account2].balance).toBe(400);
    });
  });

  describe("immutability", () => {
    it("does not mutate the original snapshot", () => {
      const originalSnapshot = createSnapshot();

      const result = editTransactionWithResult(
        normalTransaction1,
        {
          memo: "Updated memo",
          outflow: "200",
        },
        originalSnapshot
      );

      expect(originalSnapshot.transactions[normalTransaction1]).toMatchObject({
        memo: "Transaction 1",
        outflow: 100,
      });

      expect(originalSnapshot.accounts[account1].balance).toBe(1000);

      expect(result.snapshot.transactions[normalTransaction1]).toMatchObject({
        memo: "Updated memo",
        outflow: 200,
      });

      expect(result.snapshot.accounts[account1].balance).toBe(900);
    });
  });
});
