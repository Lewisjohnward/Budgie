import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { setupTestServer } from "../../__helpers__/msw/server";
import { setSnapshot } from "../../__helpers__/msw/state";
import { renderAccountPage } from "../../__helpers__/testUtils";
import { setupUser } from "../../__helpers__/user";
import { assertAccountTitle } from "../../helpers/account.helpers";
import { baseSnapshot } from "./actionBar.snapshot";
import {
  openMoveSubmenu,
  assertMoveDestinations,
  openContextMenu,
} from "../../helpers/contextMenu.helpers";
import {
  assertTransactionIsSelected,
  selectTransaction,
} from "../../helpers/table.helpers";
import {
  assertActionBarIsHidden,
  assertActionBarIsVisible,
  openActionBarMenu,
} from "../../helpers/actionBar.helpers";
import { UserEvent } from "@testing-library/user-event";

setupTestServer();

const setupTransactionEditorTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/acc_1"
) => {
  setSnapshot(snapshot);
  renderAccountPage(undefined, initialRoute);
  return setupUser();
};

describe("transaction action bar", () => {
  let user: UserEvent;

  describe("move", () => {
    it("offers only the other accounts from the action bar", async () => {
      user = await setupTransactionEditorTest(baseSnapshot);

      await assertAccountTitle("test-account 1");

      await selectTransaction(user, "test transaction");

      await openActionBarMenu(user);
      await openMoveSubmenu(user);

      await assertMoveDestinations(["test-account 2", "test-account 3"]);
    });

    it("offers every account from All Accounts", async () => {
      user = await setupTransactionEditorTest(
        baseSnapshot,
        "/budget/account/all"
      );

      await assertAccountTitle("All Accounts");

      await selectTransaction(user, "test transaction");
      await openActionBarMenu(user);
      await openMoveSubmenu(user);

      await assertMoveDestinations([
        "test-account 1",
        "test-account 2",
        "test-account 3",
      ]);
    });

    it("hides while the context menu is open", async () => {
      user = await setupTransactionEditorTest(baseSnapshot);
      await selectTransaction(user, "test transaction");
      await assertActionBarIsVisible();

      await openContextMenu(user, { memo: "test transaction" });
      await assertActionBarIsHidden();

      await user.keyboard("{Escape}");
      await assertActionBarIsVisible();
      await assertTransactionIsSelected("test transaction");

      await user.keyboard("{Escape}");
      await assertActionBarIsHidden();
    });
  });
});
