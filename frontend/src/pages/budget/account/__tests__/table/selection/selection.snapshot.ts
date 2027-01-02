import { ApiBudgetSnapshot } from "@/core/types/exported-types";
import {
  accountIds,
  categoryGroupIds,
  categoryIds,
  memoIds,
  monthIds,
  transactionIds,
} from "@/pages/budget/allocation/__tests__/fixtures/ids";
import { createMonth } from "@/pages/budget/allocation/__tests__/utils/createMonth";
import { createAccount } from "@/pages/budget/allocation/__tests__/utils/entities/createAccount";
import {
  createSystemCategory,
  createUserCategory,
} from "@/pages/budget/allocation/__tests__/utils/entities/createCategory";
import {
  createSystemCategoryGroup,
  createUserCategoryGroup,
} from "@/pages/budget/allocation/__tests__/utils/entities/createCategoryGroup";
import { createMemo } from "@/pages/budget/allocation/__tests__/utils/entities/createMemo";
import { defaultMonth } from "@/pages/budget/allocation/__tests__/utils/entities/defaults";
import {
  createNormalTransaction,
  createTransferTransaction,
} from "@/pages/budget/allocation/__tests__/utils/entities/createTransaction";

const monthKey = defaultMonth;

export const baseSnapshot: ApiBudgetSnapshot = {
  categories: {
    user: {
      [categoryIds.groceries]: createUserCategory(
        categoryIds.groceries,
        categoryGroupIds.important,
        {
          name: "Groceries",
        }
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
      name: "test-account",
    }),
    [accountIds.checking2]: createAccount(accountIds.checking2, {
      balance: 0,
      name: "test-account other",
    }),
  },
  transactions: {
    [transactionIds.groceries]: createNormalTransaction({
      id: transactionIds.groceries,
      accountId: accountIds.checking1,
      categoryId: categoryIds.groceries,
      memo: "test transaction 1",
      outflow: 10,
    }),
    [transactionIds.groceries2]: createNormalTransaction({
      id: transactionIds.groceries2,
      accountId: accountIds.checking1,
      categoryId: categoryIds.groceries,
      memo: "test transaction 2",
      outflow: 10,
    }),
    [transactionIds.groceries3]: createNormalTransaction({
      id: transactionIds.groceries3,
      accountId: accountIds.checking1,
      categoryId: categoryIds.groceries,
      memo: "test transaction 3",
      outflow: 10,
    }),
    [transactionIds.groceries4]: createNormalTransaction({
      id: transactionIds.groceries4,
      accountId: accountIds.checking1,
      categoryId: categoryIds.groceries,
      memo: "test transaction 4",
      outflow: 10,
    }),
    tx_transfer_out: createTransferTransaction({
      id: "tx_transfer_out",
      accountId: accountIds.checking1,
      transferAccountId: accountIds.checking2,
      transferTransactionId: "tx_transfer_in",
      memo: "test transfer",
      outflow: 10,
    }),
    tx_transfer_in: createTransferTransaction({
      id: "tx_transfer_in",
      accountId: accountIds.checking2,
      transferAccountId: accountIds.checking1,
      transferTransactionId: "tx_transfer_out",
      inflow: 10,
    }),
  },
  payees: {},
  memosByMonth: {
    [monthKey]: createMemo(memoIds.memoM1),
  },
};
