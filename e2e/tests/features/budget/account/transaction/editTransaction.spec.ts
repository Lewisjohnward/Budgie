import { expect, test } from "@playwright/test";
import { resetDatabase, setupScenario } from "../../../../../helpers/setup";
import { navigateToAccount } from "../../helpers/navigation.helpers";
import {
  getTransactionRows,
  assertTransactionRows,
  editTransaction,
  assertTransaction,
} from "../../helpers/transaction.helpers";
import { uncategorisedCategory } from "../transaction.constants";
import { assertAccountBalance } from "../../helpers/account.helpers";
import { assertBeforeAndAfterReload } from "../../../../helpers/assertion.helpers";

test.describe("edit transaction", () => {
  test.beforeEach(async () => {
    await resetDatabase();
  });

  test.describe("normal transaction", () => {
    test.beforeEach(async ({ page, request }) => {
      await setupScenario(page, request, "edit-normal-transaction");
      await navigateToAccount(page, "test account a");
    });

    test("can edit the date of a transaction", async ({ page }) => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      await editTransaction(page, "test transaction", { date: yesterday });

      await assertBeforeAndAfterReload(page, async () => {
        const editedRow = getTransactionRows(page, ["test transaction"]);

        await assertTransactionRows(page, editedRow, {
          date: yesterday,
          category: uncategorisedCategory,
          memo: "test transaction",
          outflow: 10,
          inflow: 0,
        });
      });
    });

    test("can edit the category of a transaction", async ({ page }) => {
      await editTransaction(page, "test transaction", { category: "e2e-test" });

      await assertBeforeAndAfterReload(page, async () => {
        const editedRow = getTransactionRows(page, ["test transaction"]);

        await assertTransactionRows(page, editedRow, {
          date: new Date(),
          category: "test : e2e-test",
          memo: "test transaction",
          outflow: 10,
          inflow: 0,
        });
      });
    });

    test("can edit the memo of a transaction", async ({ page }) => {
      await editTransaction(page, "test transaction", { memo: "edited memo" });

      await assertBeforeAndAfterReload(page, async () => {
        const editedRow = getTransactionRows(page, ["edited memo"]);

        await assertTransactionRows(page, editedRow, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "edited memo",
          outflow: 10,
          inflow: 0,
        });
      });
    });

    test("can edit the outflow of a transaction", async ({ page }) => {
      await editTransaction(page, "test transaction", { outflow: 20 });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", -20);

        const editedRow = getTransactionRows(page, ["test transaction"]);

        await assertTransactionRows(page, editedRow, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "test transaction",
          outflow: 20,
          inflow: 0,
        });
      });
    });

    test("can edit the inflow of a transaction", async ({ page }) => {
      await editTransaction(page, "test transaction", {
        outflow: 0,
        inflow: 20,
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", 20);

        const editedRow = getTransactionRows(page, ["test transaction"]);

        await assertTransactionRows(page, editedRow, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "test transaction",
          outflow: 0,
          inflow: 20,
        });
      });
    });

    test("can edit multiple transaction fields", async ({ page }) => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      await editTransaction(page, "test transaction", {
        date: yesterday,
        memo: "updated transaction",
        outflow: 20,
        category: "e2e-test",
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", -20);

        const editedRow = getTransactionRows(page, ["updated transaction"]);

        await assertTransactionRows(page, editedRow, {
          date: yesterday,
          category: "test : e2e-test",
          memo: "updated transaction",
          outflow: 20,
          inflow: 0,
        });
      });
    });

    test("can change a normal transaction into a transfer transaction", async ({
      page,
    }) => {
      await editTransaction(page, "test transaction", {
        payee: "test account b",
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account b",
          },
          memo: "test transaction",
          outflow: 10,
          inflow: 0,
        });

        await assertAccountBalance(page, "test account a", -10);
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account a",
          },
          memo: "test transaction",
          outflow: 0,
          inflow: 10,
        });

        await assertAccountBalance(page, "test account b", 10);
      });
    });
  });

  test.describe("transfer transaction", () => {
    test.beforeEach(async ({ page, request }) => {
      await setupScenario(page, request, "edit-transfer-transaction");
      await navigateToAccount(page, "test account a");
    });

    test("can change the counterpart account of a transfer", async ({
      page,
    }) => {
      await editTransaction(page, "test transfer transaction", {
        payee: "test account c",
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", -10);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account c",
          },
          category: "",
          memo: "test transfer transaction",
          outflow: 10,
          inflow: 0,
        });
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account b", 0);

        await expect(
          getTransactionRows(page, ["test transfer transaction"])
        ).toHaveCount(0);
      });

      await navigateToAccount(page, "test account c");

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account c", 10);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account a",
          },
          category: "",
          memo: "test transfer transaction",
          outflow: 0,
          inflow: 10,
        });
      });
    });

    test("can change a transfer into a normal transaction", async ({
      page,
    }) => {
      await editTransaction(page, "test transfer transaction", {
        payee: "",
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", -10);

        await assertTransaction(page, {
          date: new Date(),
          category: uncategorisedCategory,
          memo: "test transfer transaction",
          outflow: 10,
          inflow: 0,
        });
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account b", 0);

        await expect(
          getTransactionRows(page, ["test transfer transaction"])
        ).toHaveCount(0);
      });
    });

    test("can edit the outflow", async ({ page }) => {
      await editTransaction(page, "test transfer transaction", { outflow: 5 });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", -5);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account b",
          },
          category: "",
          memo: "test transfer transaction",
          inflow: 0,
          outflow: 5,
        });
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account b", 5);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account a",
          },
          category: "",
          memo: "test transfer transaction",
          inflow: 5,
          outflow: 0,
        });
      });
    });

    test("can change the outflow to an inflow", async ({ page }) => {
      await editTransaction(page, "test transfer transaction", {
        outflow: 0,
        inflow: 5,
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account a", 5);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account b",
          },
          category: "",
          memo: "test transfer transaction",
          inflow: 5,
          outflow: 0,
        });
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertAccountBalance(page, "test account b", -5);

        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account a",
          },
          category: "",
          memo: "test transfer transaction",
          inflow: 0,
          outflow: 5,
        });
      });
    });

    test("memo changes affect both sides", async ({ page }) => {
      await editTransaction(page, "test transfer transaction", {
        memo: "new memo",
      });

      await assertBeforeAndAfterReload(page, async () => {
        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account b",
          },
          category: "",
          memo: "new memo",
          inflow: 0,
          outflow: 10,
        });
      });

      await navigateToAccount(page, "test account b");

      await assertBeforeAndAfterReload(page, async () => {
        await assertTransaction(page, {
          date: new Date(),
          payee: {
            type: "transfer",
            account: "test account a",
          },
          category: "",
          memo: "new memo",
          inflow: 10,
          outflow: 0,
        });
      });
    });
  });
});
