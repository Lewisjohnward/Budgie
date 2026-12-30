import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { UserEvent } from "@testing-library/user-event";
import { createAccountHandler } from "./createAccount.msw";
import { baseSnapshot } from "./createAccount.snapshot";
import { setupUser } from "../../__helpers__/user";
import {
  server,
  setupTestServer,
} from "@/pages/budget/account/__tests__/__helpers__/msw/server";
import { setSnapshot } from "@/pages/budget/account/__tests__/__helpers__/msw/state";
import { renderAccountPage } from "@/pages/budget/account/__tests__/__helpers__/testUtils";
import {
  assertTransferOptions,
  openTransactionEditor,
} from "@/pages/budget/account/__tests__/helpers/table.helpers";
import { createAccount } from "../../__helpers__/createAccountDialog.helpers";

setupTestServer();

const setupTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/all"
) => {
  setSnapshot(snapshot);
  server.use(createAccountHandler);
  renderAccountPage(undefined, initialRoute);
  return setupUser();
};

describe("create account", () => {
  let user: UserEvent;
  beforeEach(async () => {
    user = await setupTest(baseSnapshot);
  });

  it("makes the new account available as a transfer payee", async () => {
    await openTransactionEditor(user);

    await assertTransferOptions(user, ["test-account 1", "test-account 2"]);

    await createAccount(user, { name: "new account", type: "Bank Account" });

    await assertTransferOptions(user, [
      "test-account 1",
      "test-account 2",
      "new account",
    ]);
  });
});
