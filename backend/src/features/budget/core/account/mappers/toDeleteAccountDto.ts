import { categoryMapper } from "../../category/core/category.mapper";
import { toTransactionNormalDto } from "../../transaction/mappers/toTransactionNormalDto";
import { type DeleteAccountResult } from "../account.contract";
import { accountMapper } from "../account.mapper";
import { type DeleteAccountDto } from "../account.types";

export const toDeleteAccountDto = (
  result: DeleteAccountResult
): DeleteAccountDto => ({
  deleted: {
    account: accountMapper.toAccountDto(result.deletedAccount),
    transactions: Object.fromEntries(
      result.deletedTransactions.map((transaction) => [
        transaction.id,
        toTransactionNormalDto(transaction),
      ])
    ),
  },
  updated: {
    accounts: result.updatedAccounts.map(({ id, position }) => ({
      id,
      position,
    })),
    months: Object.fromEntries(
      result.updatedMonths.map((month) => [
        month.id,
        categoryMapper.toMonthDto(month),
      ])
    ),
  },
});
