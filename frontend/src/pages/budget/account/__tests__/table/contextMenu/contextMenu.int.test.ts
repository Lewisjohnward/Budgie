import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { setupTestServer } from "../../__helpers__/msw/server";
import { setSnapshot } from "../../__helpers__/msw/state";
import { renderAccountPage } from "../../__helpers__/testUtils";
import { setupUser } from "../../__helpers__/user";
import { assertAccountTitle } from "../../helpers/account.helpers";
import { baseSnapshot } from "./contextMenu.snapshot";
import {
  openContextMenu,
  openMoveSubmenu,
  assertMoveDestinations,
  assertContextMenuIsHidden,
} from "../../helpers/contextMenu.helpers";
import {
  selectTransaction,
  assertTransactionIsSelected,
} from "../../helpers/table.helpers";

setupTestServer();

const setupTransactionEditorTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/acc_1"
) => {
  setSnapshot(snapshot);
  renderAccountPage(undefined, initialRoute);
  return setupUser();
};

describe("transaction context menu", () => {
  it("closes on Escape and keeps the selection", async () => {
    const user = await setupTransactionEditorTest(baseSnapshot);
    await assertAccountTitle("test-account 1");

    await selectTransaction(user, "test transaction");
    await openContextMenu(user, { memo: "test transaction" });
    await user.keyboard("{Escape}");

    await assertContextMenuIsHidden();
    await assertTransactionIsSelected("test transaction");
  });
  describe("move", () => {
    it("offers only the other accounts from a single account", async () => {
      const user = await setupTransactionEditorTest(baseSnapshot);
      await assertAccountTitle("test-account 1");

      await openContextMenu(user, { memo: "test transaction" });
      await openMoveSubmenu(user);

      await assertMoveDestinations(["test-account 2", "test-account 3"]);
    });

    it("offers every account from All Accounts", async () => {
      const user = await setupTransactionEditorTest(
        baseSnapshot,
        "/budget/account/all"
      );
      await assertAccountTitle("All Accounts");

      await openContextMenu(user, { memo: "test transaction" });
      await openMoveSubmenu(user);

      await assertMoveDestinations([
        "test-account 1",
        "test-account 2",
        "test-account 3",
      ]);
    });
  });
});
