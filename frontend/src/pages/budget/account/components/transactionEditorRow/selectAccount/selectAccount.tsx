import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverArrow,
} from "@radix-ui/react-popover";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { useMemo } from "react";
import { useBudgetSnapshot } from "@/pages/budget/allocation/hooks/useAllocation/useCategories";

export function SelectAccount() {
  const {
    data: { accounts },
  } = useBudgetSnapshot();

  const { setValue, watch } = useFormContext();

  const accountId = watch("accountId");

  const { cashAccounts, creditAccounts } = useMemo(() => {
    const accountsArray = Object.values(accounts);

    return {
      cashAccounts: accountsArray.filter((account) => account.type === "BANK"),
      creditAccounts: accountsArray.filter(
        (account) => account.type === "CREDIT_CARD"
      ),
    };
  }, [accounts]);

  const handleSelectAccount = (accountId: string) => {
    setValue("accountId", accountId, { shouldDirty: true });
  };

  return (
    <Popover>
      <PopoverTrigger className="w-full">
        <div className="flex items-center pr-2 bg-white ring-[1px] focus-visible:ring-sky-700 ring-sky-700 rounded-sm overflow-hidden">
          <input
            aria-label="Select account"
            readOnly
            className="px-2 w-full caret-transparent rounded-sm text-ellipsis focus:outline-none focus:ring-0"
            value={accounts[accountId]?.name || "Account"}
          />
          <ChevronDown className="size-4 text-sky-950" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] h-[200px] text-sm">
        <PopoverArrow className="w-8 h-2 fill-white" />
        <div className="h-full flex flex-col justify-between">
          <div className="py-2 text-gray-700">
            {cashAccounts.length > 0 && (
              <>
                <p className="px-4 py-2 font-bold text-sm">Cash Accounts</p>
                {cashAccounts.map((account) => (
                  <button
                    key={account.id}
                    className={clsx(
                      "flex w-full px-4 py-2 hover:bg-gray-100 cursor-pointer",
                      account.id === accountId && "bg-gray-100"
                    )}
                    onClick={() => handleSelectAccount(account.id)}
                  >
                    {account.name}
                  </button>
                ))}
              </>
            )}
            {creditAccounts.length > 0 && (
              <>
                <p className="px-4 py-2 font-bold text-sm">Credit Accounts</p>
                {creditAccounts.map((account) => (
                  <button
                    key={account.id}
                    className={clsx(
                      "flex w-full px-4 py-2 hover:bg-gray-100 cursor-pointer",
                      account.id === accountId && "bg-gray-100"
                    )}
                    onClick={() => handleSelectAccount(account.id)}
                  >
                    {account.name}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
