import { BudgetSnapshot } from "@/core/types/NormalizedData";
import {
  TransactionId,
  AccountId,
} from "@/pages/budget/allocation/types/types";

/**
 * Filters the selected transactions down to those that can be moved to the
 * target account.
 *
 * Skips a transaction if:
 * - it is already in the target account
 * - it is a transfer whose other side is in the target account, as the account
 *   would be transferring to itself
 * - it is a transfer with both sides selected
 *
 * @param selectedIds - IDs of the selected transactions. Each must exist in
 *   `transactions`.
 * @param transactions - All transactions, keyed by ID.
 * @param targetAccountId - The account to move the transactions to.
 * @returns The movable IDs, in selection order.
 */
export function getMovableTransactionIds(
  selectedIds: TransactionId[],
  transactions: BudgetSnapshot["transactions"],
  targetAccountId: AccountId
): TransactionId[] {
  const selected = new Set<TransactionId>(selectedIds);

  return selectedIds.filter((id) => {
    const transaction = transactions[id];

    if (transaction.accountId === targetAccountId) return false;
    if (transaction.type !== "transfer") return true;

    return (
      transaction.transferAccountId !== targetAccountId &&
      !selected.has(transaction.transferTransactionId)
    );
  });
}
