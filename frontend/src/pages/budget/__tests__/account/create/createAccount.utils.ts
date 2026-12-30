import {
  ApiBudgetSnapshot,
  CreateAccountResponse,
} from "@/core/types/exported-types";
import { CreateAccountInput } from "@/core/api/budget/account/types";

export function calculateCreateAccountResult(
  snapshot: ApiBudgetSnapshot,
  input: CreateAccountInput
): CreateAccountResponse {
  const balance = input.balance ?? 0;

  const positions = Object.values(snapshot.accounts).map((a) => a.position);

  return {
    created: {
      account: {
        id: crypto.randomUUID(),
        name: input.name.trim(),
        type: input.type,
        balance,
        position: Math.max(-1, ...positions) + 1,
        open: true,
        deletable: true,
      },
    },
    updated: {
      months: {},
    },
  };
}
