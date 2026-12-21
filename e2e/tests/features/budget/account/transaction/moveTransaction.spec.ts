import { test } from "@playwright/test";
import { resetDatabase, setupScenario } from "../../../../../helpers/setup";
import { navigateToAccount } from "../../helpers/navigation.helpers";
import {
  assertTransaction,
  assertTransactionCount,
  assertTransactions,
  getTransactionCount,
  moveTransactionsViaActionBar,
  moveTransactionsViaContextMenu,
} from "../../helpers/transaction.helpers";
import {
  assertAccountBalance,
  assertAccountHasBalance,
  assertBalance,
} from "../../helpers/account.helpers";
import { uncategorisedCategory } from "../transaction.constants";
import { assertBeforeAndAfterReload } from "../../../../helpers/assertion.helpers";

test.describe("move transaction", () => {
  test.beforeEach(async ({ page, request }) => {
    await resetDatabase();
    await setupScenario(page, request, "move-transaction");
    await navigateToAccount(page, "test account a");
  });

  test.describe("context menu", () => {
    test("can move a single transaction", async ({ page }) => {
      await assertAccountBalance(page, "test account a", -20);

      const countBefore = await getTransactionCount(page);

      await moveTransactionsViaContextMenu(
        page,
        [{ memo: "test normal transaction" }],
        "test account b"
      );

      const assertion = async () => {
        await navigateToAccount(page, "test account a");
        await assertTransactionCount(page, countBefore - 1);

        await assertAccountBalance(page, "test account a", -10);

        await navigateToAccount(page, "test account b");

        await assertAccountBalance(page, "test account b", 0);

        await assertTransaction(page, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "test normal transaction",
          outflow: 10,
          inflow: 0,
        });
      };

      await assertBeforeAndAfterReload(page, assertion);
    });

    test("can move a transfer transaction", async ({ page }) => {
      await assertAccountBalance(page, "test account a", -20);

      const countBefore = await getTransactionCount(page);

      await moveTransactionsViaContextMenu(
        page,
        [{ memo: "test transfer transaction", payee: "test account b" }],
        "test account c"
      );

      const assertion = async () => {
        await navigateToAccount(page, "test account a");

        await assertTransactionCount(page, countBefore - 1);

        await assertAccountBalance(page, "test account a", -10);

        await navigateToAccount(page, "test account b");
        await assertTransaction(page, {
          date: new Date(),
          payee: { type: "transfer", account: "test account c" },
          memo: "test transfer transaction",
          outflow: 0,
          inflow: 10,
        });

        await navigateToAccount(page, "test account c");
        await assertAccountBalance(page, "test account c", -10);

        await assertTransaction(page, {
          date: new Date(),
          payee: { type: "transfer", account: "test account b" },
          memo: "test transfer transaction",
          outflow: 10,
          inflow: 0,
        });
      };

      await assertBeforeAndAfterReload(page, assertion);
    });

    test("can move multiple transactions", async ({ page }) => {
      await assertAccountBalance(page, "test account a", -20);

      const countBefore = await getTransactionCount(page);

      await moveTransactionsViaContextMenu(
        page,
        [
          { memo: "test normal transaction" },
          { memo: "test transfer transaction", payee: "test account b" },
        ],
        "test account c"
      );

      const assertion = async () => {
        await navigateToAccount(page, "test account a");

        await assertTransactionCount(page, countBefore - 2);
        await assertAccountBalance(page, "test account a", 0);

        await navigateToAccount(page, "test account b");

        await assertTransaction(page, {
          date: new Date(),
          payee: { type: "transfer", account: "test account c" },
          memo: "test transfer transaction",
          outflow: 0,
          inflow: 10,
        });

        await navigateToAccount(page, "test account c");
        await assertAccountBalance(page, "test account c", -20);

        await assertTransactions(page, [
          {
            date: new Date(),
            category: uncategorisedCategory,
            memo: "test normal transaction",
            outflow: 10,
            inflow: 0,
          },
          {
            date: new Date(),
            payee: { type: "transfer", account: "test account b" },
            memo: "test transfer transaction",
            outflow: 10,
            inflow: 0,
          },
        ]);
      };

      await assertBeforeAndAfterReload(page, assertion);
    });

    test("can move multiple transactions, including transfers, to the same account from all accounts", async ({
      page,
    }) => {
      await navigateToAccount(page, "All Accounts");
      await assertBalance(page, -10);
      await assertTransactionCount(page, 3);

      await assertAccountHasBalance(page, "test account a", -20);
      await assertAccountHasBalance(page, "test account b", 10);
      await assertAccountHasBalance(page, "test account c", 0);

      await moveTransactionsViaContextMenu(
        page,
        [
          { memo: "test normal transaction" },
          { memo: "test transfer transaction", payee: "test account b" },
          { memo: "test transfer transaction", payee: "test account a" },
        ],
        "test account b"
      );

      const assertion = async () => {
        await assertAccountHasBalance(page, "test account a", -10);
        await assertAccountHasBalance(page, "test account b", 0);
        await assertAccountHasBalance(page, "test account c", 0);

        await assertBalance(page, -10);

        await assertTransactions(page, [
          {
            date: new Date(),
            category: uncategorisedCategory,
            memo: "test normal transaction",
            outflow: 10,
            inflow: 0,
          },
          {
            date: new Date(),
            payee: { type: "transfer", account: "test account b" },
            memo: "test transfer transaction",
            outflow: 10,
            inflow: 0,
          },
          {
            date: new Date(),
            payee: { type: "transfer", account: "test account a" },
            memo: "test transfer transaction",
            outflow: 0,
            inflow: 10,
          },
        ]);

        await assertTransactionCount(page, 3);
      };

      await assertBeforeAndAfterReload(page, assertion);
    });

    test("can move multiple transactions from all accounts to a different account", async ({
      page,
    }) => {
      await navigateToAccount(page, "All Accounts");
      await assertBalance(page, -10);
      await assertTransactionCount(page, 3);

      await assertAccountHasBalance(page, "test account a", -20);
      await assertAccountHasBalance(page, "test account b", 10);
      await assertAccountHasBalance(page, "test account c", 0);

      await moveTransactionsViaContextMenu(
        page,
        [
          { memo: "test normal transaction" },
          { memo: "test transfer transaction", payee: "test account b" },
        ],
        "test account c"
      );

      const assertion = async () => {
        await assertAccountHasBalance(page, "test account a", 0);
        await assertAccountHasBalance(page, "test account b", 10);
        await assertAccountHasBalance(page, "test account c", -20);

        await assertBalance(page, -10);

        await assertTransactions(page, [
          {
            date: new Date(),
            category: uncategorisedCategory,
            memo: "test normal transaction",
            outflow: 10,
            inflow: 0,
          },
          {
            date: new Date(),
            payee: { type: "transfer", account: "test account c" },
            memo: "test transfer transaction",
            outflow: 0,
            inflow: 10,
          },
          {
            date: new Date(),
            payee: { type: "transfer", account: "test account b" },
            memo: "test transfer transaction",
            outflow: 10,
            inflow: 0,
          },
        ]);

        await assertTransactionCount(page, 3);
      };

      await assertBeforeAndAfterReload(page, assertion);
    });
  });

  test.describe("action bar", () => {
    test("can move a single transaction to another account", async ({
      page,
    }) => {
      await assertAccountBalance(page, "test account a", -20);

      const countBefore = await getTransactionCount(page);

      await moveTransactionsViaActionBar(
        page,
        [{ memo: "test normal transaction" }],
        "test account b"
      );

      const assertion = async () => {
        await navigateToAccount(page, "test account a");

        await assertTransactionCount(page, countBefore - 1);

        await assertAccountBalance(page, "test account a", -10);

        await navigateToAccount(page, "test account b");
        await assertAccountBalance(page, "test account b", 0);

        await assertTransaction(page, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "test normal transaction",
          outflow: 10,
          inflow: 0,
        });
      };

      await assertBeforeAndAfterReload(page, assertion);
    });
  });
});
