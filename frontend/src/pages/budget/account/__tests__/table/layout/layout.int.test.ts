import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { createStore } from "@/core/store/store";
import { setupTestServer } from "../../__helpers__/msw/server";
import { setSnapshot } from "../../__helpers__/msw/state";
import { renderAccountPage } from "../../__helpers__/testUtils";
import { assertAccountTitle } from "../../helpers/account.helpers";
import { baseSnapshot } from "./layout.snapshot";
import { assertTableColumns } from "../../helpers/table.helpers";

setupTestServer();

const setupLayoutTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/all"
) => {
  setSnapshot(snapshot);
  renderAccountPage(createStore(), initialRoute);
  await assertAccountTitle(
    initialRoute === "/budget/account/all" ? "All Accounts" : "test-account 1"
  );
};

describe("layout", () => {
  it("displays account column when displaying all transactions", async () => {
    await setupLayoutTest(baseSnapshot, "/budget/account/all");

    assertTableColumns([
      "Account",
      "Date",
      "Payee",
      "Category",
      "Memo",
      "Outflow",
      "Inflow",
    ]);
  });

  it("does not display account column when displaying a specific account", async () => {
    await setupLayoutTest(baseSnapshot, "/budget/account/acc_1");

    assertTableColumns([
      "Date",
      "Payee",
      "Category",
      "Memo",
      "Outflow",
      "Inflow",
    ]);
  });
});
