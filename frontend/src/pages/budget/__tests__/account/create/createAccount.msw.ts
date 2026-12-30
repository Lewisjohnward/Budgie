import { http, HttpResponse } from "msw";
import { getSnapshot } from "@/pages/budget/account/__tests__/__helpers__/msw/state";
import { calculateCreateAccountResult } from "./createAccount.utils";
import { CreateAccountInput } from "@/core/api/budget/account/types";

const API_URL = import.meta.env.VITE_API_URL;

export const createAccountHandler = http.post(
  `${API_URL}/budget/account`,
  async ({ request }) => {
    const body = (await request.json()) as CreateAccountInput;

    const snapshot = getSnapshot();

    const result = calculateCreateAccountResult(snapshot, body);

    return HttpResponse.json(result, { status: 201 });
  }
);
