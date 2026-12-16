import { useEffect, useRef, useState } from "react";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSelectCategory } from "../components/transactionEditorRow/selectCategory/useSelectCategory";
import { useSelectPayee } from "../components/transactionEditorRow/selectPayee/useSelectPayee";
import { useSelectDate } from "../components/transactionEditorRow/selectDate/useSelectDate";
import { normaliseDate } from "../utils/normaliseDate";
import {
  useCreateTransactionMutation,
  useEditTransactionMutation,
} from "@/core/api/budget/transaction/transactionApiSlice";
import {
  AccountId,
  asAccountId,
  asCategoryId,
  asPayeeId,
  asTransactionId,
  TransactionId,
} from "../../allocation/types/types";
import { CategoryBranded } from "@/core/types/NormalizedData";
import { calculateNetChange } from "./useTransactionEditor/utils/calculateNetChange";
import { DetailedTransaction } from "./useAccountData/types";
import { useBudgetSnapshot } from "../../allocation/hooks/useAllocation/useCategories";

const TransactionFormSchema = z.object({
  // TODO:(lewis 2026-10-27 11:07) need to decide if this is a good idea or not, a hook refactor will probably answer the question
  accountId: z.string().min(1, "Account ID is required"),
  date: z.date(),
  payeeId: z.string().nullish(),
  transferAccountId: z.string().nullish(),
  categoryName: z.string(),
  categoryId: z.string().optional(),
  memo: z.string(),
  outflow: z.string().optional(),
  inflow: z.string().optional(),
});

export type TransactionFormData = z.infer<typeof TransactionFormSchema>;

export type TransactionForm = UseFormReturn<TransactionFormData>;

export enum TransactionEditorMode {
  Add = "add",
  Edit = "edit",
}

const dateStringSchema = z
  .string()
  .regex(/^\d{2}\/\d{2}\/\d{2,4}$/, "Invalid date format (dd/mm/yy)")
  .refine((val) => {
    const match = val.match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/);
    if (!match) return false;

    const [, day, month, year] = match;
    const fullYear = year.length === 2 ? `20${year}` : year;
    const date = new Date(
      parseInt(fullYear),
      parseInt(month) - 1,
      parseInt(day)
    );

    return (
      date.getDate() === parseInt(day) &&
      date.getMonth() === parseInt(month) - 1 &&
      date.getFullYear() === parseInt(fullYear)
    );
  }, "Invalid date");

export type TransactionEditorState = {
  open: boolean;
  mode: TransactionEditorMode;
  displayAccountField: boolean;
  accountId: string | undefined;
  transactionId?: string;
  showWarning: boolean;
  editingTransactionId?: string;
};

const defaultTransactionEditorState = {
  open: false,
  mode: TransactionEditorMode.Add,
  displayAccountField: false,
  accountId: "",
  showWarning: false,
  editingTransactionId: undefined,
};

type TransactionEditorContext =
  | {
    type: "ACCOUNT";
    accountId: AccountId;
  }
  | {
    type: "ALL_ACCOUNTS";
  };

export const useTransactionEditor = (context: TransactionEditorContext) => {
  const [createTransaction] = useCreateTransactionMutation();
  const [editTransaction] = useEditTransactionMutation();
  const [transactionEditorState, setTransactionEditorState] =
    useState<TransactionEditorState>(defaultTransactionEditorState);

  const accountId = context.type === "ACCOUNT" ? context.accountId : undefined;

  const {
    data: { payees, accounts },
  } = useBudgetSnapshot();

  const transactionForm: TransactionForm = useForm<TransactionFormData>({
    defaultValues: {
      accountId: accountId,
      date: new Date(),
      categoryName: "",
      categoryId: "",
      memo: "",
      outflow: "",
      inflow: "",
    },
    resolver: zodResolver(TransactionFormSchema),
  });

  const { setValue } = transactionForm;
  const { isDirty } = transactionForm.formState;

  const selectDate = useSelectDate();
  const selectPayee = useSelectPayee(
    accountId,
    () => {
      setValue("transferAccountId", null);
      setValue("payeeId", null);
    },
    () => selectCategory.enable()
  );
  const selectCategory = useSelectCategory();

  const handleSelectDate = () => {
    selectDate.popover.close();
    selectPayee.focus();
  };

  const handleInputChangeDate = (e: React.ChangeEvent<HTMLInputElement>) => {
    // if date is invalid update input but don't update form
    const value = e.target.value;
    selectDate.setInput(value);

    const result = dateStringSchema.safeParse(value);
    if (result.success) {
      // Convert to Date object
      const match = value.match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/);
      const [, day, month, year] = match!;

      // Only accept 2-digit years
      if (year.length !== 2) {
        return;
      }

      const fullYear = `20${year}`;
      const date = new Date(
        parseInt(fullYear),
        parseInt(month) - 1,
        parseInt(day)
      );

      // Check if date is more than 5 years old
      const fiveYearsAgo = new Date();
      fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);

      if (date < fiveYearsAgo) {
        return;
      }

      setValue("date", date, { shouldDirty: true });
    }
  };

  const handleSelectPayee = (payee: {
    name: string;
    id: string;
    type: "payee" | "account";
  }) => {
    selectPayee.select({ name: payee.name, id: payee.id, type: payee.type });

    setValue("payeeId", payee.type === "payee" ? payee.id : undefined, {
      shouldDirty: true,
    });

    setValue(
      "transferAccountId",
      payee.type === "account" ? payee.id : undefined,
      { shouldDirty: true }
    );
    // if (item.type === "account") {
    //   console.log("disable category");
    // }
    // dispatchReducer({
    //   type: "SELECT",
    //   input: item.name,
    // });
    selectPayee.popover.close();
    transactionForm.setFocus("memo");
    selectCategory.disable();
  };

  const handleSelectCategory = (
    categoryGroupName: string,
    category: CategoryBranded
  ) => {
    // TODO:(lewis 2025-12-05 13:53) if user doesn't add category then just give uncategorised
    if (!categoryGroupName || !category) {
      selectCategory.popover.handleClose();
      transactionForm.setFocus("memo");
    }

    // TODO:(lewis 2025-12-05 11:49) this is moaning because it expects a HTMLINPUT event this needs sorting out
    const value = `${categoryGroupName}: ${category.name}`;
    selectCategory.handleSelect(value);
    // const e = { target: { value: `${categoryGroupName}: ${category.name}` } };
    // selectCategory.handleInputChange(e);

    transactionForm.setValue(
      "categoryName",
      `${categoryGroupName}: ${category.name}`,
      { shouldDirty: true }
    );
    transactionForm.setValue("categoryId", category.id, { shouldDirty: true });
    selectCategory.popover.handleClose();
    transactionForm.setFocus("memo");
    // Future: Add cross-control logic here if needed
  };

  // when user is inputing text reset transaction form
  const handleInputChangeCategory = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    // don't reset form on input change, only when user focuses next input should it reset
    // transactionForm.setValue("categoryName", ``, { shouldDirty: true });
    // transactionForm.setValue("categoryId", "", { shouldDirty: true });
    selectCategory.handleInputChange(e);
  };

  const handleBlurCategory = () => {
    const selection = selectCategory.getHighlightedSelection();
    if (selection) {
      transactionForm.setValue("categoryId", selection.category.id, {
        shouldDirty: true,
      });
    }
    // Let the hook's blur handle input value update and popover close
    selectCategory.handleBlur();
  };

  useEffect(() => {
    if (
      transactionEditorState.open &&
      transactionEditorState.mode === TransactionEditorMode.Add
    ) {
      selectDate.focus();
    }
  }, [transactionEditorState.open]);

  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }
    };
  }, []);

  const resetWarning = () => {
    setTransactionEditorState((prev) => ({
      ...prev,
      showWarning: false,
    }));
    // Clear any existing timeout
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
    }
  };

  // this should not be here - maybe should expose a warning function to call?
  const handleTableInteraction = () => {
    if (isDirty) {
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }

      setTransactionEditorState((prev) => ({
        ...prev,
        showWarning: true,
      }));

      setTimeout(() => {
        setTransactionEditorState((prev) => ({
          ...prev,
          showWarning: false,
        }));
      }, 200);

      setTimeout(() => {
        setTransactionEditorState((prev) => ({
          ...prev,
          showWarning: true,
        }));
      }, 400);

      warningTimeoutRef.current = setTimeout(() => {
        setTransactionEditorState((prev) => ({
          ...prev,
          showWarning: false,
        }));
        warningTimeoutRef.current = null;
      }, 600);
    } else {
      setTransactionEditorState({
        open: false,
        mode: TransactionEditorMode.Add,
        displayAccountField: context.type === "ALL_ACCOUNTS",
        accountId: "",
        showWarning: false,
        editingTransactionId: undefined,
      });
    }
  };

  const saveTransaction = () => {
    const formValues = transactionForm.getValues();

    const { inflow, outflow } = calculateNetChange(
      Number(formValues.inflow) || 0,
      Number(formValues.outflow) || 0
    );

    const accountId = asAccountId(formValues.accountId);

    const transferAccountId = formValues.transferAccountId
      ? asAccountId(formValues.transferAccountId)
      : undefined;

    const payeeId = formValues.payeeId
      ? asPayeeId(formValues.payeeId)
      : undefined;

    const categoryId = transferAccountId
      ? undefined
      : formValues.categoryId
        ? asCategoryId(formValues.categoryId)
        : undefined;

    const date = normaliseDate(formValues.date).toISOString();

    const amounts = {
      inflow: inflow?.toString(),
      outflow: outflow?.toString(),
    };

    if (transactionEditorState.mode === TransactionEditorMode.Edit) {
      const transactionId = asTransactionId(
        transactionEditorState.transactionId!
      );

      const isPayeeInputEmpty = selectPayee.input.value === "";

      const commonUpdates = {
        accountId,
        payeeId: isPayeeInputEmpty ? null : payeeId,
        memo: formValues.memo,
        date,
        ...amounts,
      };

      if (transferAccountId == null) {
        editTransaction({
          transactionId,
          updates: {
            ...commonUpdates,
            transferAccountId: null,
            categoryId,
          },
        });
      } else {
        editTransaction({
          transactionId,
          updates: {
            ...commonUpdates,
            transferAccountId,
          },
        });
      }
    } else {
      createTransaction({
        accountId,
        categoryId,
        transferAccountId,
        payeeId,
        memo: formValues.memo,
        date,
        ...amounts,
      });
    }

    cancel();
  };

  // handle and add another transaction
  const saveAndAddAnotherTransaction = () => {
    transactionForm.handleSubmit((data: TransactionFormData) => {
      const { inflow, outflow } = calculateNetChange(
        Number(data.inflow) ?? 0,
        Number(data.outflow) ?? 0
      );

      createTransaction({
        accountId: asAccountId(data.accountId),
        categoryId: data.categoryId ? asCategoryId(data.categoryId) : undefined,
        payeeId: data.payeeId ? asPayeeId(data.payeeId) : undefined,
        memo: data.memo || undefined,
        date: normaliseDate(data.date).toISOString(),
        inflow: inflow?.toString(),
        outflow: outflow?.toString(),
      });
    })();

    transactionForm.reset();
  };

  const open = () => {
    resetToNewTransaction();
    setTransactionEditorState({
      open: true,
      mode: TransactionEditorMode.Add,
      displayAccountField: context.type === "ALL_ACCOUNTS",
      accountId: accountId || "",
      showWarning: false,
      editingTransactionId: undefined,
    });
  };

  const cancel = () => {
    transactionForm.reset();
    selectDate.reset();
    selectPayee.reset();
    selectCategory.reset();

    setTransactionEditorState(defaultTransactionEditorState);
  };

  // TODO:(lewis 2025-12-03 13:30) replace this with a function that creates default data
  const resetToNewTransaction = () => {
    transactionForm.reset({
      accountId: accountId,
      date: new Date(),
      payeeId: null,
      categoryName: "",
      categoryId: "",
      memo: "",
      outflow: "",
      inflow: "",
    });
  };

  const loadTransactionForEdit = (
    transaction: DetailedTransaction,
    txId: TransactionId
  ) => {
    const isTransfer = transaction.type === "transfer";

    const categoryName =
      !isTransfer && !transaction.unassigned
        ? `${transaction.categoryGroup.name}: ${transaction.category.name}`
        : "";

    const categoryId = isTransfer ? "" : transaction.category.id;
    const payeeId = isTransfer ? null : transaction.payee?.id;
    const transferAccountId = isTransfer ? transaction.transferAccount.id : "";

    if (isTransfer) {
      const account = accounts[transaction.transferAccount.id];

      if (account) {
        selectPayee.loadPayee({
          name: `To/From ${account.name}`,
          id: account.id,
          type: "account",
        });
      }
    } else if (transaction.payee) {
      const payee = payees[transaction.payee.id];

      if (payee) {
        selectPayee.loadPayee({
          name: payee.name,
          id: payee.id,
          type: "payee",
        });
      }
    }

    const formatAmount = (amount: number) =>
      amount === 0 ? "" : amount.toFixed(2);

    const formValues: TransactionFormData = {
      accountId: transaction.accountId,
      date: new Date(transaction.date),
      payeeId,
      categoryName,
      categoryId,
      transferAccountId,
      memo: transaction.memo,
      outflow: formatAmount(transaction.outflow),
      inflow: formatAmount(transaction.inflow),
    };

    transactionForm.reset(formValues);

    setTransactionEditorState({
      open: true,
      mode: TransactionEditorMode.Edit,
      displayAccountField: context.type === "ALL_ACCOUNTS",
      accountId,
      transactionId: transaction.id,
      showWarning: false,
      editingTransactionId: txId,
    });
  };

  return {
    form: transactionForm,
    transactionEditorState,
    setTransactionEditorState,
    open,
    cancel,
    saveTransaction,
    saveAndAddAnotherTransaction,
    handleTableInteraction,
    resetWarning,
    isDirty,
    loadTransactionForEdit,
    resetToNewTransaction,
    selectDate: {
      ...selectDate,
      onChange: handleInputChangeDate,
      select: handleSelectDate,
    },
    selectPayee: {
      ...selectPayee,
      select: handleSelectPayee,
    },
    selectCategory: {
      ...selectCategory,
      handleInputChange: handleInputChangeCategory,
      handleSelect: handleSelectCategory,
      handleBlur: handleBlurCategory,
    },
  };
};

//   Unify keyboard + focus logic
// Create useTransactionFormRow to own field order and focusNextFrom(). Wire payee/category/date “commit → close popover → focus next”.
// Add a HotkeysProvider with scopes (global, account, transactionRow, popover). Replace ad‑hoc window listeners in
// Account.tsx
// .

type TransactionEditor = ReturnType<typeof useTransactionEditor>;
export type SelectDateModel = TransactionEditor["selectDate"];
export type SelectCategoryModel = TransactionEditor["selectCategory"];
