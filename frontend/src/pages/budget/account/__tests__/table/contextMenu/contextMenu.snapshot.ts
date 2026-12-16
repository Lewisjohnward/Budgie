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
import { createNormalTransaction } from "@/pages/budget/allocation/__tests__/utils/entities/createTransaction";
import { defaultMonth } from "@/pages/budget/allocation/__tests__/utils/entities/defaults";

const monthKey = defaultMonth;

export const baseSnapshot: ApiBudgetSnapshot = {
  categories: {
    user: {
      [categoryIds.groceries]: createUserCategory(
        categoryIds.groceries,
        categoryGroupIds.important,
        { name: "groceries" }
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
        categoryGroupIds.important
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
      balance: -10,
      name: "test-account 1",
    }),
    [accountIds.checking2]: createAccount(accountIds.checking2, {
      balance: 0,
      name: "test-account 2",
    }),
    [accountIds.checking3]: createAccount(accountIds.checking3, {
      balance: 0,
      name: "test-account 3",
    }),
  },
  transactions: {
    [transactionIds.groceries]: createNormalTransaction({
      id: transactionIds.groceries,
      accountId: accountIds.checking1,
      categoryId: categoryIds.groceries,
      outflow: 10,
      memo: "test transaction",
    }),
  },
  payees: {},
  memosByMonth: {
    [monthKey]: createMemo(memoIds.memoM1),
  },
};
