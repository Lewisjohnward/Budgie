import { http, HttpResponse } from "msw";
import { createStore } from "@/core/store/store";
import {
  ApiBudgetSnapshot,
  DeleteAccountResponse,
} from "@/core/types/exported-types";
import { budgetSnapshotSlice } from "../budgetSnapshotSlice";
import {
  categoryIds,
  categoryGroupIds,
  monthIds,
  memoIds,
  accountIds,
} from "@/pages/budget/allocation/__tests__/fixtures/ids";
import { createMonth } from "@/pages/budget/allocation/__tests__/utils/createMonth";
import { createAccount } from "@/pages/budget/allocation/__tests__/utils/entities/createAccount";
import {
  createUserCategory,
  createSystemCategory,
} from "@/pages/budget/allocation/__tests__/utils/entities/createCategory";
import {
  createUserCategoryGroup,
  createSystemCategoryGroup,
} from "@/pages/budget/allocation/__tests__/utils/entities/createCategoryGroup";
import { createMemo } from "@/pages/budget/allocation/__tests__/utils/entities/createMemo";
import { defaultMonth } from "@/pages/budget/allocation/__tests__/utils/entities/defaults";
import {
  server,
  setupTestServer,
} from "@/pages/budget/account/__tests__/__helpers__/msw/server";
import { accountApiSlice } from "./accountApiSlice";
import { setSnapshot } from "@/pages/budget/account/__tests__/__helpers__/msw/state";
import {
  asAccountId,
  asCategoryId,
  asMonthId,
  asTransactionId,
} from "@/pages/budget/allocation/types/types";
import { TransactionNormal } from "@/core/types/NormalizedData";

describe("accountApiSlice - deleteAccount", () => {
  setupTestServer();
  const monthKey = defaultMonth;

  const baseSnapshot: ApiBudgetSnapshot = {
    categories: {
      user: {
        [categoryIds.groceries]: createUserCategory(
          categoryIds.groceries,
          categoryGroupIds.important,
          { name: "Groceries" }
        ),
      },
      rta: createSystemCategory(categoryIds.rta, categoryGroupIds.inflow),
      uncategorised: createSystemCategory(
        categoryIds.uncategorised,
        categoryGroupIds.uncategorised
      ),
    },
    categoryGroups: {
      user: {
        [categoryGroupIds.important]: createUserCategoryGroup(
          categoryGroupIds.important,
          { name: "Important" }
        ),
      },
      inflow: createSystemCategoryGroup(categoryGroupIds.inflow),
      uncategorised: createSystemCategoryGroup(categoryGroupIds.uncategorised),
    },
    months: {
      [monthIds.rtaM1]: createMonth(monthIds.rtaM1, categoryIds.rta),
      [monthIds.uncategorisedM1]: createMonth(
        monthIds.uncategorisedM1,
        categoryIds.uncategorised
      ),
      [monthIds.groceriesM1]: createMonth(
        monthIds.groceriesM1,
        categoryIds.groceries
      ),
    },
    monthKeys: [monthKey],
    accounts: {
      [accountIds.checking1]: createAccount(accountIds.checking1, {
        balance: 0,
      }),
    },
    transactions: {},
    payees: {},
    memosByMonth: {
      [monthKey]: createMemo(memoIds.memoM1),
    },
  };

  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
  });

  const seedSnapshot = async (snapshot: ApiBudgetSnapshot = baseSnapshot) => {
    setSnapshot(snapshot);

    await store.dispatch(
      budgetSnapshotSlice.util.upsertQueryData(
        "getBudgetSnapshot",
        undefined,
        snapshot as unknown as any
      )
    );
  };

  const getSnapshot = () => {
    const result = budgetSnapshotSlice.endpoints.getBudgetSnapshot.select()(
      store.getState()
    );

    if (!result.data) {
      throw new Error("Budget snapshot is not in the cache");
    }

    return result.data;
  };

  const checkingAccountId = asAccountId(accountIds.checking1);
  const savingsId = asAccountId("savings-account-id");
  const checkingTransactionId = asTransactionId("checking-transaction-id");

  const checkingTransaction: TransactionNormal = {
    type: "normal",
    id: checkingTransactionId,
    accountId: checkingAccountId,
    categoryId: asCategoryId(categoryIds.rta),
    payeeId: null,
    date: new Date().toISOString(),
    memo: "Starting Balance",
    inflow: 100,
    outflow: 0,
  };

  const snapshotWithTwoAccounts: ApiBudgetSnapshot = {
    ...baseSnapshot,
    accounts: {
      [accountIds.checking1]: createAccount(accountIds.checking1, {
        balance: 100,
        position: 0,
      }),
      [savingsId]: createAccount(savingsId, {
        balance: 0,
        position: 1,
      }),
    },
    transactions: {
      [checkingTransactionId]: checkingTransaction,
    },
  };

  const deleteAccountResponse: DeleteAccountResponse = {
    deleted: {
      account: {
        id: accountIds.checking1,
        name: "test",
        position: 0,
        open: true,
        type: "BANK",
        deletable: true,
        balance: 100,
      },
      transactions: {
        [checkingTransactionId]: checkingTransaction,
      },
    },
    updated: {
      accounts: [{ id: savingsId, position: 0 }],
      months: {
        [monthIds.rtaM1]: {
          id: monthIds.rtaM1,
          categoryId: categoryIds.rta,
          month: "DD-YY",
          activity: 0,
          assigned: 0,
          available: 0,
        },
      },
    },
  };

  it("optimistically deletes an account before the API responds", async () => {
    await seedSnapshot(snapshotWithTwoAccounts);

    let resolveRequest!: () => void;
    let requestStarted!: () => void;

    const requestIsStarted = new Promise<void>((resolve) => {
      requestStarted = resolve;
    });

    server.use(
      http.delete("*/budget/account/:accountId", async () => {
        requestStarted();

        await new Promise<void>((resolve) => {
          resolveRequest = resolve;
        });

        return HttpResponse.json(deleteAccountResponse);
      })
    );

    const mutation = store.dispatch(
      accountApiSlice.endpoints.deleteAccount.initiate(checkingAccountId)
    );

    try {
      await requestIsStarted;

      const snapshot = getSnapshot();
      const accounts = Object.values(snapshot.accounts);

      expect(accounts).toHaveLength(1);
      expect(accounts).toEqual([
        expect.objectContaining({ id: savingsId, position: 0 }),
      ]);
      expect(snapshot.transactions[checkingTransactionId]).toBeUndefined();
    } finally {
      resolveRequest?.();
      await mutation;
    }
  });

  it("applies the server response after the request succeeds", async () => {
    await seedSnapshot(snapshotWithTwoAccounts);

    // Deliberately differs from the optimistic result (position 0), so the
    // assertion below can only pass if the server's patch was applied.
    const serverPatchedPosition = 3;

    const responseWithPatchedPosition: DeleteAccountResponse = {
      ...deleteAccountResponse,
      updated: {
        ...deleteAccountResponse.updated,
        accounts: [{ id: savingsId, position: serverPatchedPosition }],
      },
    };

    server.use(
      http.delete("*/budget/account/:accountId", () =>
        HttpResponse.json(responseWithPatchedPosition)
      )
    );

    const result = await store.dispatch(
      accountApiSlice.endpoints.deleteAccount.initiate(checkingAccountId)
    );

    expect(result).toHaveProperty("data");

    await vi.waitFor(() => {
      expect(Object.keys(getSnapshot().accounts)).toEqual([savingsId]);
    });

    const snapshot = getSnapshot();

    expect(snapshot.accounts[savingsId]).toEqual(
      expect.objectContaining({
        id: savingsId,
        position: serverPatchedPosition,
      })
    );

    expect(snapshot.transactions[checkingTransactionId]).toBeUndefined();

    expect(snapshot.months[asMonthId(monthIds.rtaM1)]).toMatchObject({
      id: monthIds.rtaM1,
      categoryId: categoryIds.rta,
      available: 0,
    });
  });

  it("rolls back the optimistic deletion when the request fails", async () => {
    await seedSnapshot(snapshotWithTwoAccounts);

    server.use(
      http.delete("*/budget/account/:accountId", () =>
        HttpResponse.json({ message: "Request failed" }, { status: 500 })
      )
    );

    const result = await store.dispatch(
      accountApiSlice.endpoints.deleteAccount.initiate(checkingAccountId)
    );

    expect(result).toHaveProperty("error");

    await vi.waitFor(() => {
      expect(Object.keys(getSnapshot().accounts).sort()).toEqual(
        [accountIds.checking1, savingsId].sort()
      );
    });

    const snapshot = getSnapshot();

    expect(snapshot.accounts[checkingAccountId]).toEqual(
      snapshotWithTwoAccounts.accounts[accountIds.checking1]
    );
    expect(snapshot.accounts[savingsId]).toEqual(
      snapshotWithTwoAccounts.accounts[savingsId]
    );
    expect(snapshot.transactions[checkingTransactionId]).toEqual(
      snapshotWithTwoAccounts.transactions[checkingTransactionId]
    );
  });
});
