import { useAppDispatch } from "@/core/hooks/reduxHooks";
import { toggleManagePayees } from "@/core/slices/dialogSlice";
import { useMemo, useReducer, useRef } from "react";
import { usePopover } from "../selectCategory";
import { AccountId } from "@/pages/budget/allocation/types/types";
import { PayeeBranded } from "@/core/types/NormalizedData";
import { useBudgetSnapshot } from "@/pages/budget/allocation/hooks/useAllocation/useCategories";

const initialState: State = { status: "idle" };

type State =
  | { status: "idle" }
  | { status: "filtering"; input: string }
  | { status: "exactMatch"; input: string }
  | { status: "noMatch"; input: string }
  | {
      status: "selected";
      input: string;
      id: string;
      type: "payee" | "account";
    };

type Action =
  | {
      type: "INPUT_CHANGED";
      input: string;
      hasExactMatch: boolean;
      hasResults: boolean;
    }
  | {
      type: "SELECT";
      input: string;
      id: string;
      itemType: "payee" | "account";
    }
  | { type: "RESET" };

function reducer(_state: State, action: Action): State {
  switch (action.type) {
    case "INPUT_CHANGED":
      if (action.hasExactMatch) {
        return { status: "exactMatch", input: action.input };
      }

      if (!action.hasResults) {
        return { status: "noMatch", input: action.input };
      }

      return { status: "filtering", input: action.input };

    case "SELECT":
      return {
        status: "selected",
        input: action.input,
        id: action.id,
        type: action.itemType,
      };

    case "RESET":
      return { status: "idle" };
  }
}

export const useSelectPayee = (
  accountId?: AccountId,
  onClear?: () => void,
  payeeIsNotATransfer?: () => void
) => {
  const popover = usePopover();

  const ref = useRef<HTMLInputElement>(null);

  const dispatch = useAppDispatch();
  const [inputState, dispatchReducer] = useReducer(reducer, initialState);

  const {
    data: { payees, accounts },
  } = useBudgetSnapshot();

  const { userPayees } = useMemo(() => {
    const user: PayeeBranded[] = [];
    const system: PayeeBranded[] = [];

    for (const payee of Object.values(payees)) {
      switch (payee.origin) {
        case "SYSTEM":
          system.push(payee);
          break;

        case "USER":
          user.push(payee);
          break;

        default: {
          const exhaustiveCheck: never = payee.origin;
          throw new Error(`Unhandled payee origin: ${exhaustiveCheck}`);
        }
      }
    }

    return { userPayees: user, systemPayees: system };
  }, [payees]);

  const transferableAccounts = useMemo(
    () => Object.values(accounts).filter((acc) => acc.id !== accountId),
    [accounts, accountId]
  );

  const value = inputState.status !== "idle" ? inputState.input : "";

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    onClear?.();
    payeeIsNotATransfer?.();

    if (value === "") {
      dispatchReducer({ type: "RESET" });
      return;
    }

    const hasExactMatch =
      userPayees.some((p) => p.name === value) ||
      transferableAccounts.some((a) => a.name === value);

    const hasResults =
      userPayees.some((p) => p.name.includes(value)) ||
      transferableAccounts.some((a) => a.name.includes(value));

    dispatchReducer({
      type: "INPUT_CHANGED",
      input: value,
      hasExactMatch,
      hasResults,
    });
  };

  const filteredPayees = useMemo(
    () =>
      inputState.status === "idle"
        ? userPayees
        : userPayees.filter((p) => p.name.includes(value)),
    [userPayees, value, inputState.status]
  );

  const filteredAccounts = useMemo(
    () =>
      inputState.status === "idle"
        ? transferableAccounts
        : transferableAccounts.filter((a) => a.name.includes(value)),
    [transferableAccounts, value, inputState.status]
  );

  // TODO:(lewis 2025-12-03 12:18) when selecting account needs to say to/from acc
  // TODO:(lewis 2025-12-03 12:18) do i need a select action?
  // TODO:(lewis 2025-12-03 12:18) i think so, when selected state it displays all options and highlights selected
  const handleSelect = (item: {
    name: string;
    id: string;
    type: "payee" | "account";
  }) => {
    if (item.type === "account") {
      console.log("disable category");
    }
    dispatchReducer({
      type: "SELECT",
      input: item.name,
      id: item.id,
      itemType: item.type,
    });
  };

  const loadPayee = (item: {
    name: string;
    id: string;
    type: "payee" | "account";
  }) => {
    dispatchReducer({
      type: "SELECT",
      input: item.name,
      id: item.id,
      itemType: item.type,
    });
  };

  const handleOpenManagePayeesDialog = () => {
    dispatch(toggleManagePayees());
  };

  const focus = () => {
    ref.current?.focus();
  };

  const reset = () => {
    dispatchReducer({
      type: "RESET",
    });
  };

  return {
    input: {
      value,
      ref,
      onChange: handleInputChange,
      status: inputState.status,
      isIdle: inputState.status === "idle",
      isFiltering: inputState.status === "filtering",
      isNoMatch: inputState.status === "noMatch",
      isExactMatch: inputState.status === "exactMatch",
    },
    filteredPayees,
    filteredAccounts,
    select: handleSelect,
    reset,
    loadPayee,
    openManagePayeesDialog: handleOpenManagePayeesDialog,
    focus,
    popover: {
      isOpen: popover.isOpen,
      open: popover.handleOpen,
      close: popover.handleClose,
    },
  };
};

export type SelectPayeeModel = ReturnType<typeof useSelectPayee>;
