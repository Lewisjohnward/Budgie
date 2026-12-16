import { useBudgetSnapshot } from "@/pages/budget/allocation/hooks/useAllocation/useCategories";
import { AccountId } from "@/pages/budget/allocation/types/types";
import { useMemo } from "react";
import {
  CategoriesById,
  CategoryGroupsById,
  DetailedTransaction,
  AccountOverview,
} from "./types";
import { AccountBranded } from "@/core/types/NormalizedData";

// Input
type UseAccountDataParams = {
  accountId: AccountId;
};

// Output
export type UseAccountData = {
  selectedAccount: AccountOverview;
  transferableAccounts: AccountBranded[];
  accountsAvailable: boolean;
  numberOfUncategorisedTransactions: number;
};

export const useAccountData = ({
  accountId,
}: UseAccountDataParams): UseAccountData => {
  const {
    data: {
      categoryGroups,
      categories,
      accounts: accountsById,
      transactions,
      payees,
    },
  } = useBudgetSnapshot();

  const uncategorisedCategoryId = categories.uncategorised.id;

  const accounts = Object.values(accountsById);

  const chosenAccount = accountId === "all" ? "all" : accountsById[accountId];

  // generate transactions
  // - filter for account chosen
  // - add category group and category
  const detailedTransactions: DetailedTransaction[] = useMemo(() => {
    const categoriesById: CategoriesById = {
      ...categories.user,
      [categories.rta.id]: categories.rta,
      [categories.uncategorised.id]: categories.uncategorised,
    };

    const categoryGroupsById: CategoryGroupsById = {
      ...categoryGroups.user,
      [categoryGroups.inflow.id]: categoryGroups.inflow,
      [categoryGroups.uncategorised.id]: categoryGroups.uncategorised,
    };

    const allTransactions = Object.values(transactions);

    const filteredTransactions =
      chosenAccount === "all"
        ? allTransactions
        : allTransactions.filter(({ accountId: id }) => id === accountId);

    return filteredTransactions.map((transaction) => {
      const base = {
        id: transaction.id,
        accountId: transaction.accountId,
        accountName: accountsById[transaction.accountId].name,
        date: new Date(transaction.date),
        memo: transaction.memo,
        inflow: transaction.inflow,
        outflow: transaction.outflow,
      };

      if (transaction.type === "transfer") {
        return {
          ...base,
          type: "transfer" as const,
          transferAccount: accountsById[transaction.transferAccountId],
          transferTransactionId: transaction.transferTransactionId,
        };
      }

      const category = categoriesById[transaction.categoryId];
      const categoryGroup = categoryGroupsById[category.categoryGroupId];
      const payee =
        transaction.payeeId === null ? null : payees[transaction.payeeId];

      return {
        ...base,
        type: "normal" as const,
        payee,
        categoryGroup,
        category,
        unassigned: category.id === uncategorisedCategoryId,
      };
    });
  }, [transactions, accountsById, categories, categoryGroups, accountId]);

  // calculate the sum of the balance for top bar
  const sumBalance = accounts.reduce((acc, val) => acc + val.balance, 0);

  // create account overview object
  const selectedAccount: AccountOverview = useMemo(
    () =>
      chosenAccount === "all"
        ? {
            name: "All Accounts",
            type: "ALL_ACCOUNTS",
            balance: sumBalance,
            transactions: detailedTransactions,
          }
        : {
            name: chosenAccount.name,
            type: chosenAccount.type,
            balance: chosenAccount.balance,
            transactions: detailedTransactions,
            id: accountId,
          },
    [chosenAccount, sumBalance, detailedTransactions, accountId]
  );

  const transferableAccounts =
    selectedAccount.type === "ALL_ACCOUNTS"
      ? accounts
      : accounts.filter((account) => account.id !== selectedAccount.id);

  const accountsAvailable = accounts.length > 0;

  const numberOfUncategorisedTransactions = selectedAccount.transactions.filter(
    (transaction) => transaction.type === "normal" && transaction.unassigned
  ).length;

  return {
    selectedAccount,
    transferableAccounts,
    accountsAvailable,
    numberOfUncategorisedTransactions,
  };
};
