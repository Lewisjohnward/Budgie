import { type DomainMonth } from "../../category/core/category.types";
import { type DomainNormalTransaction } from "../../transaction/transaction.types";
import { type DomainAccount } from "../account.types";

/**
 * Represents the result of deleting an account, including the
 * account, any transactions, the updated accounts and the updated months.
 */
export type DeleteAccountResult = {
  deletedAccount: DomainAccount;
  deletedTransactions: DomainNormalTransaction[];
  updatedAccounts: DomainAccount[];
  updatedMonths: DomainMonth[];
};
