import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { UserEvent } from "@testing-library/user-event";
import { screen } from "@testing-library/react";
import { server, setupTestServer } from "../../__helpers__/msw/server";
import { setSnapshot } from "../../__helpers__/msw/state";
import { renderAccountPage } from "../../__helpers__/testUtils";
import { setupUser } from "../../__helpers__/user";
import { assertAccountTitle, goToAccount } from "../../helpers/account.helpers";
import {
  openTransactionEditor,
  closeTransactionEditor,
  assertTransaction,
  assertTransactionEditorIsClosed,
  assertTransactionFormHasDefaultValues,
  createTransaction,
  setPayeeField,
  assertCategoryFieldState,
  focusPayeeInput,
  assertTransferOptions,
} from "../../helpers/table.helpers";
import { createTransactionHandler } from "./transactionEditor.msw";
import { baseSnapshot } from "./transactionEditor.snapshot";
import { createStore } from "@/core/store/store";

setupTestServer();

const setupTransactionEditorTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/acc_1"
) => {
  setSnapshot(snapshot);
  server.use(createTransactionHandler);
  renderAccountPage(createStore(), initialRoute);

  await assertAccountTitle(
    initialRoute === "/budget/account/all" ? "All Accounts" : "test-account 1"
  );

  return setupUser();
};

describe("transaction editor row", () => {
  describe("layout", () => {
    it("displays account chooser when displaying all transactions", async () => {
      const user = await setupTransactionEditorTest(
        baseSnapshot,
        "/budget/account/all"
      );

      await openTransactionEditor(user);

      expect(
        screen.getByRole("textbox", { name: "Select account" })
      ).toBeInTheDocument();
    });

    it("does not display account chooser when displaying a specific account", async () => {
      const user = await setupTransactionEditorTest(baseSnapshot);

      await openTransactionEditor(user);

      expect(
        screen.queryByRole("textbox", { name: "Select account" })
      ).not.toBeInTheDocument();
    });
  });

  describe("behaviour", () => {
    let user: UserEvent;
    beforeEach(async () => {
      user = await setupTransactionEditorTest(baseSnapshot);
    });

    it("opens when the user clicks add transaction", async () => {
      await openTransactionEditor(user);
    });

    it("closes when the user clicks cancel", async () => {
      await openTransactionEditor(user);

      await closeTransactionEditor(user);
    });

    it("creates a transaction when the user clicks submit", async () => {
      await assertAccountTitle("test-account 1");

      await openTransactionEditor(user);

      await createTransaction(user, {
        memo: "test transaction",
        outflow: 10,
      });

      await assertTransaction({
        date: new Date(),
        category: "This needs a category",
        memo: "test transaction",
        outflow: 10,
        inflow: 0,
      });

      await assertTransactionEditorIsClosed();
    });

    it("creates a transaction and keeps the editor open with an empty form when saving and adding another", async () => {
      await createTransaction(user, {
        memo: "test transaction",
        outflow: 10,
        saveAndAddAnother: true,
      });

      await assertTransaction({
        date: new Date(),
        category: "This needs a category",
        memo: "test transaction",
        outflow: 10,
        inflow: 0,
      });

      await assertTransactionFormHasDefaultValues();
    });

    it("form should be cleared after submiting a transfer transaction", async () => {
      await createTransaction(user, {
        payee: "test-account 2",
        memo: "test transaction",
        outflow: 10,
      });

      await openTransactionEditor(user);
      await assertTransactionFormHasDefaultValues();
    });

    it("form should be cleared after submiting a categorised transaction", async () => {
      await createTransaction(user, {
        category: "groceries",
        memo: "test transaction",
        outflow: 10,
      });

      await openTransactionEditor(user);
      await assertTransactionFormHasDefaultValues();
    });

    it("disables category input when a transfer account is selected", async () => {
      await openTransactionEditor(user);

      await setPayeeField(user, "test-account 2");

      assertCategoryFieldState("disabled");
    });

    it("enables category input when a transfer payee is edited", async () => {
      await openTransactionEditor(user);

      const payeeInput = await setPayeeField(user, "test-account 2");

      await user.click(payeeInput);
      await user.keyboard("{Backspace}");

      assertCategoryFieldState("enabled");
    });

    describe("payee", () => {
      it("lists the other accounts as transfer options after switching accounts", async () => {
        await openTransactionEditor(user);
        await focusPayeeInput(user);
        await assertTransferOptions(["test-account 2"]);

        await goToAccount(user, "test-account 2");

        await openTransactionEditor(user);
        await focusPayeeInput(user);
        await assertTransferOptions(["test-account 1"]);
      });
    });
  });

  describe("keyboard", () => {
    let user: UserEvent;
    beforeEach(async () => {
      user = await setupTransactionEditorTest(baseSnapshot);
    });

    it("escape closes transaction editor", async () => {
      await openTransactionEditor(user);
      await user.keyboard("{Escape}");
      expect(
        screen.queryByRole("row", { name: "Transaction editor" })
      ).not.toBeInTheDocument();
    });
    it("shift+n opens transaction editor", async () => {
      await user.keyboard("{Shift>}N{/Shift}");

      expect(
        await screen.findByRole("row", { name: "Transaction editor" })
      ).toBeInTheDocument();
    });

    it("doesn't reset editor when typing N into memo field", async () => {
      await openTransactionEditor(user);
    });
  });
});
