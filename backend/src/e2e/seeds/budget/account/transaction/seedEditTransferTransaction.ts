import { type Prisma } from "@prisma/client";
import { registerUser, testCredentials } from "../../../../helpers/auth";
import { createBankAccount } from "../../../../helpers/account";
import { Decimal } from "@prisma/client/runtime/library";
import { transactionService } from "../../../../../features/budget/core/transaction/transaction.service";

export async function seedEditTransferTransaction(
  tx: Prisma.TransactionClient
) {
  const user = await registerUser(tx, testCredentials);

  const accountA = await createBankAccount(tx, user.id, {
    name: "test account a",
    balance: 0,
  });

  const accountB = await createBankAccount(tx, user.id, {
    name: "test account b",
    balance: 0,
  });

  const accountC = await createBankAccount(tx, user.id, {
    name: "test account c",
    balance: 0,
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
