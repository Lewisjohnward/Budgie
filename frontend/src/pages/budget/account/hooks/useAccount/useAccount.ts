import { useEffect, useRef, useState } from "react";
import {
  useDeleteTransactionsMutation,
  useDuplicateTransactionsMutation,
  useEditBulkTransactionsMutation,
} from "@/core/api/budget/transaction/transactionApiSlice";
import { useBudgetSnapshot } from "@/pages/budget/allocation/hooks/useAllocation/useCategories";
import { AccountId } from "@/pages/budget/allocation/types/types";
import { useAccountData } from "./useAccountData/useAccountData";
import { useTransactionEditor } from "./useTransactionEditor/useTransactionEditor";
import { useTransactionTable } from "./useTransactionTable/useTransactionTable";
import { getMovableTransactionIds } from "./utils/getMovableTransactionIds";

export const useAccount = (accountId: AccountId) => {
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);

  const {
    data: { transactions },
  } = useBudgetSnapshot();

  const {
    selectedAccount,
    accountsAvailable,
    transferableAccounts,
    numberOfUncategorisedTransactions,
  } = useAccountData({ accountId });
  const transactionTable = useTransactionTable(selectedAccount);
  const transactionEditor = useTransactionEditor(
    selectedAccount.type === "ALL_ACCOUNTS"
      ? { type: "ALL_ACCOUNTS" }
      : { type: "ACCOUNT", accountId: selectedAccount.id }
  );

  const isDisplayingAllAccounts = selectedAccount.type === "ALL_ACCOUNTS";

  const handleRowSelection = (
    e: React.MouseEvent<HTMLTableRowElement, MouseEvent>,
    row: any
  ) => {
    if (transactionEditor.isDirty) return;
    if (transactionEditor.transactionEditorState.open) {
      transactionEditor.cancel();
    }

    if (e.ctrlKey) {
      transactionTable.onRowSelection(e, row);
      return;
    }

    if (e.shiftKey) {
      transactionTable.onRowSelection(e, row);
      return;
    }

    if (row.getIsSelected()) {
      transactionTable.table.resetRowSelection();
      transactionEditor.loadTransactionForEdit(row.original, row.id);
      return;
    }
    transactionTable.onRowSelection(e, row);
  };

  const selectedAccountKey =
    selectedAccount.type === "ALL_ACCOUNTS" ? "all" : selectedAccount.id;

  useEffect(() => {
    transactionTable.table.resetRowSelection();
    transactionEditor.cancel();
  }, [selectedAccountKey]);

  const openTransactionEditor = () => {
    transactionTable.cancelSelection();
    transactionEditor.open();
  };

  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }
    };
  }, []);

  const handleTableInteraction = () => {
    transactionEditor.handleTableInteraction();
  };

  const [deleteTransactions] = useDeleteTransactionsMutation();
  const [duplicateTransactions] = useDuplicateTransactionsMutation();
  const [editTransactions] = useEditBulkTransactionsMutation();

  const handleMoveTransactions = (accountId: AccountId) => {
    const transactionIds = getMovableTransactionIds(
      transactionTable.selectedRowIds,
      transactions,
      accountId
    );

    if (transactionIds.length === 0) return;

    if (!isDisplayingAllAccounts) {
      transactionTable.cancelSelection();
    }

    editTransactions({ transactionIds, updates: { accountId } });
  };

  const handleDeleteSelectedTransactions = () => {
    deleteTransactions({ transactionIds: transactionTable.selectedRowIds });
    transactionTable.cancelSelection();
  };

  const handleDuplicateTransactions = () => {
    const rows = transactionTable.table.getRowModel().rows;
    const selectedRowIds = Object.keys(
      transactionTable.table.getState().rowSelection
    ).filter((id) => transactionTable.table.getState().rowSelection[id]);

    const transactionIds = rows
      .filter((row) => selectedRowIds.includes(row.id))
      .map((row) => row.original.id);

    duplicateTransactions({ transactionIds });
  };

  return {
    //account
    account: selectedAccount,
    isDisplayingAllAccounts,
    accountsAvailable,
    //table
    table: {
      ...transactionTable,
      onRowSelection: handleRowSelection,
      onInteraction: handleTableInteraction,
      displaySelectionModal:
        transactionTable.displaySelectionModal && !isContextMenuOpen,
      onContextMenuOpenChange: setIsContextMenuOpen,
    },
    // crud
    handleDeleteSelectedTransactions,
    handleDuplicateTransactions,
    handleMoveTransactions,
    transferableAccounts,

    openTransactionEditor,
    transactionEditor: {
      form: transactionEditor.form,
      state: transactionEditor.transactionEditorState,
      cancel: transactionEditor.cancel,
      resetWarning: transactionEditor.resetWarning,
      saveTransaction: transactionEditor.saveTransaction,
      saveAndAddAnotherTransaction:
        transactionEditor.saveAndAddAnotherTransaction,
      isDirty: transactionEditor.isDirty,
      selectDate: transactionEditor.selectDate,
      selectCategory: transactionEditor.selectCategory,
      selectPayee: transactionEditor.selectPayee,
    },
    uncategorisedTransactions: {
      count: numberOfUncategorisedTransactions,
      onClick: () => {
        console.log("view uncat trans");
      },
    },
  };
};

export type AccountTableState = ReturnType<typeof useAccount>;
export type TransactionEditor = AccountTableState["transactionEditor"];
export type TransactionTable = AccountTableState["table"];

// const handleSubmitTransaction = async () => {
//   const dummyTransaction = {
//     accountId,
//     // categoryId, doesn't need to be sent, by default will be this needs a category
//     // date, default is today
//     // inflow: 0.31,
//     outflow: 5.69,
//     // payee, not needed
//     // TODO: FIX BUG BELOW
//     // date: "2024-12-31", SENDING THIS will pass zod but fail db BUG!!!
//     date: "2025-01-03T00:00:00.000Z",
//     memo: "Sainsbury's hyper cheese bargs",
//   };
// };
