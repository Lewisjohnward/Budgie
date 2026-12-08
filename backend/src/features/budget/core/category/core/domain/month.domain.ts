import { Decimal } from "@prisma/client/runtime/library";
import { groupBy } from "../utils/groupBy";
import type { DomainMonth } from "../types/month.domain";

type MonthSlice = Pick<
  DomainMonth,
  "month" | "activity" | "available" | "assigned"
>;

/**
 * Returns the given value if it is positive; otherwise, returns ZERO.
 */
const positive = (d: Decimal) => (d.gt(0) ? d : ZERO);

/**
 * Recalculates monthly category balances after a change to assigned funds.
 *
 * Applies the assigned change to the first month and propagates its effect
 * through subsequent months using the change in positive available balance.
 *
 * Only positive availability carries forward. As a result, changes that move
 * a month's availability across zero (from negative to positive or vice versa)
 * affect the amount carried into subsequent months.
 *
 * Each month's `available` value is adjusted by the incoming change, while
 * subsequent months retain their original `assigned` values.
 *
 * @template M - A subtype of MonthSlice representing the shape of each month.
 * @param categoryMonths - Chronologically ordered monthly category data.
 * @param changeInAssigned - The amount to add to the first month's assigned funds.
 * @returns A new array of months with recalculated `assigned` and `available` values.
 */
export const calculateCategoryMonths = <M extends MonthSlice>(
  categoryMonths: M[],
  changeInAssigned: Decimal
): M[] => {
  let carryChange: Decimal = ZERO;

  return categoryMonths.map((month, i) => {
    const isFirst = i === 0;

    const assigned = isFirst
      ? month.assigned.add(changeInAssigned)
      : month.assigned;
    const availableBefore = month.available;
    const availableAfter = availableBefore.add(
      isFirst ? changeInAssigned : carryChange
    );

    // what flows to the next month is the change in max(0, available)
    carryChange = positive(availableAfter).sub(positive(availableBefore));

    return { ...month, assigned, available: availableAfter };
  });
};

/**
 * Calculates and returns the updated months per category based on a set of transactions
 * and an operation mode (e.g., adding or deleting transactions).
 *
 * For each category ID:
 * - Fetches its related transactions and months.
 * - Uses `adjustMonthsForMultipleTransactions` to apply balance adjustments to the months,
 *   depending on the operation mode (add/delete).
 *
 * @param categorisedTransactionsGroupedByCategoryId - A mapping of category ID to a list of its transactions.
 * @param monthsGroupedByCategoryId - A mapping of category ID to a list of its corresponding months.
 * @param mode - Indicates whether transactions are being added or deleted.
 * @returns An updated mapping of category ID to the adjusted list of months.
 */
export function calculateMonthsByCategoryId<M extends MonthSlice>(
  categorisedTransactionsGroupedByCategoryId: Record<
    string,
    // TODO:(lewis 2026-02-10 13:47) dont like this type
    (Omit<DomainNormalTransaction, "id"> & { id?: string })[]
  >,
  monthsGroupedByCategoryId: Record<string, M[]>,
  mode: OperationMode
) {
  const updatedMonthsByCategoryId: Record<string, M[]> = {};

  // loop over each category Id: [txs]
  for (const categoryId in categorisedTransactionsGroupedByCategoryId) {
    // transactions for given category
    const txs = categorisedTransactionsGroupedByCategoryId[categoryId];
    // months for given category
    const months = monthsGroupedByCategoryId[categoryId];
    if (!months) continue;

    let updatedMonths = adjustMonthsForMultipleTransactions(txs, months, mode);

    updatedMonthsByCategoryId[categoryId] = updatedMonths;
  }
  return updatedMonthsByCategoryId;
}

import { ZERO } from "../../../../../../shared/constants/zero";
import { OperationMode } from "../../../../../../shared/enums/operation-mode";
import { DomainNormalTransaction } from "../../../transaction/transaction.types";

type TxSlice = { inflow: Decimal; outflow: Decimal; date: Date };

/**
 * Adjusts each month's `activity` and `available` fields based on a list of transactions,
 * either adding or removing them depending on the operation mode.
 *
 * Behavior:
 * - Transactions affect the first matching month and all subsequent months.
 * - If a month matches the transaction date, its `activity` and `available` are adjusted.
 * - Subsequent months get updated `available = activity + remaining positive availability`.
 *
 * @param txs - List of transactions to apply.
 * @param months - List of months to adjust (sorted by date ascending).
 * @param mode - Whether transactions are being added or removed.
 * @returns A new array of adjusted months.
 */
export const adjustMonthsForMultipleTransactions = <
  M extends Pick<DomainMonth, "month" | "activity" | "available" | "assigned">,
>(
  txs: Array<TxSlice>,
  months: M[],
  mode: OperationMode
) => {
  const clone = months.map((m) => ({ ...m }));

  for (const tx of txs) {
    const { inflow, outflow, date: txDate } = tx;
    const baseChange = inflow.sub(outflow);
    const change = mode === OperationMode.Add ? baseChange.neg() : baseChange;

    const monthIndex = clone.findIndex(
      (m) => m.month.getTime() >= txDate.getTime()
    );

    if (monthIndex === -1) continue;
    let remainingPositiveAvailable: Decimal = ZERO;
    for (let i = monthIndex; i < clone.length; i++) {
      const month = clone[i];
      if (month.month.getTime() === txDate.getTime()) {
        month.activity = month.activity.sub(change);
        month.available = month.available.sub(change);
      }

      if (month.month.getTime() > txDate.getTime()) {
        month.available = month.activity
          .add(month.assigned)
          .add(remainingPositiveAvailable);
      }
      remainingPositiveAvailable = month.available.gte(0)
        ? month.available
        : ZERO;
    }
  }

  return clone;
};

/**
 * Groups an array of `Month` records by their `categoryId`.
 *
 * - Returns a mapping of `categoryId` to an array of corresponding `Month` entries.
 * - Useful for organizing months by category for bulk operations or summaries.
 *
 * @param categoryMonths - An array of `Month` objects, each with a `categoryId`.
 * @returns A record mapping each `categoryId` to an array of `Month` instances.
 */
export function groupMonthsByCategoryId<M extends { categoryId: string }>(
  categoryMonths: M[]
) {
  return groupBy(categoryMonths, (m) => m.categoryId);
}
