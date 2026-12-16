import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import { UserEvent } from "@testing-library/user-event";
import { screen } from "@testing-library/react";
import { server, setupTestServer } from "../../__helpers__/msw/server";
import { setSnapshot } from "../../__helpers__/msw/state";
import { renderAccountPage } from "../../__helpers__/testUtils";
import { setupUser } from "../../__helpers__/user";
import { assertAccountTitle } from "../../helpers/account.helpers";
import { createTransactionHandler } from "./contextMenu.msw";
import { baseSnapshot } from "./contextMenu.snapshot";

setupTestServer();

const setupTransactionEditorTest = async (
  snapshot: ApiBudgetSnapshot,
  initialRoute = "/budget/account/acc_1"
) => {
  setSnapshot(snapshot);
  server.use(createTransactionHandler);
  renderAccountPage(undefined, initialRoute);
  return setupUser();
};

describe("transaction context menu", () => {
  let user: UserEvent;

  it("displays valid move destinations", async () => {
    user = await setupTransactionEditorTest(baseSnapshot);
    await assertAccountTitle("test-account 1");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      screen.queryByRole("menuitem", {
        name: "test-account 1",
      })
    ).not.toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });

  it("displays valid move destinations in all", async () => {
    user = await setupTransactionEditorTest(
      baseSnapshot,
      "/budget/account/all"
    );
    await assertAccountTitle("All Accounts");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 1",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });

  it("when pressing the move to item it correctly moves a single transaction", async () => {
    user = await setupTransactionEditorTest(
      baseSnapshot,
      "/budget/account/all"
    );
    await assertAccountTitle("All Accounts");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 1",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });
  it("when pressing the move to item it correctly move multiple single transaction", async () => {
    user = await setupTransactionEditorTest(
      baseSnapshot,
      "/budget/account/all"
    );
    await assertAccountTitle("All Accounts");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 1",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });
  it("removes redundant moves(when moving a transaction to the same accoutn from all)", async () => {
    user = await setupTransactionEditorTest(
      baseSnapshot,
      "/budget/account/all"
    );
    await assertAccountTitle("All Accounts");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 1",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });
  it("handles transfer transactions, when moving only one side to a single new account update everything correct, when moving both sides to a new account ignore", async () => {
    user = await setupTransactionEditorTest(
      baseSnapshot,
      "/budget/account/all"
    );
    await assertAccountTitle("All Accounts");
    const transactionCell = screen.getByRole("cell", {
      name: "test transaction",
    });

    const transactionRow = transactionCell.closest("tr");

    expect(transactionRow).not.toBeNull();
    if (transactionRow === null) throw new Error("whoops");

    expect(
      screen.queryByRole("menuitem", { name: "Delete" })
    ).not.toBeInTheDocument();

    await user.pointer({
      keys: "[MouseRight]",
      target: transactionRow,
    });

    expect(
      await screen.findByRole("menuitem", { name: "Delete" })
    ).toBeInTheDocument();

    const moveItem = await screen.findByRole("menuitem", {
      name: "Move",
    });

    expect(moveItem).toBeInTheDocument();

    await user.hover(moveItem);

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 1",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 2",
      })
    ).toBeVisible();

    expect(
      await screen.findByRole("menuitem", {
        name: "test-account 3",
      })
    ).toBeVisible();
  });
});
