import { type Prisma } from "@prisma/client";
import { registerUser, testCredentials } from "../../../../helpers/auth";
import { createBankAccount } from "../../../../helpers/account";
import { Decimal } from "@prisma/client/runtime/library";
import { transactionService } from "../../../../../features/budget/core/transaction/transaction.service";
import { asAccountId } from "../../../../../features/budget/core/account/account.types";
import { asUserId } from "../../../../../features/user/auth/auth.types";

export async function seedMoveTransaction(tx: Prisma.TransactionClient) {
  const user = await registerUser(tx, testCredentials);

  const accountA = await createBankAccount(tx, user.id, {
    name: "test account a",
    balance: 0,
  });

  const accountB = await createBankAccount(tx, user.id, {
    name: "test account b",
    balance: 0,
  });

  await createBankAccount(tx, user.id, {
    name: "test account c",
    balance: 0,
  });

  await transactionService.createNormalTransaction(tx, {
    type: "normal",
    userId: asUserId(user.id),
    accountId: asAccountId(accountA.id),
    date: new Date(),
    memo: "test normal transaction",
    outflow: new Decimal(10),
    inflow: new Decimal(0),
    origin: "USER",
  });

  await transactionService.createTransferTransaction(tx, {
    type: "transfer",
    userId: user.id,
    accountId: accountA.id,
    date: new Date(),
    memo: "test transfer transaction",
    outflow: new Decimal(10),
    inflow: new Decimal(0),
    origin: "USER",
    transferAccountId: accountB.id,
  });

  return testCredentials;
}
