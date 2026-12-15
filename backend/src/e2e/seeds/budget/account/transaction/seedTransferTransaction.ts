import { type Prisma } from "@prisma/client";
import { registerUser, testCredentials } from "../../../../helpers/auth";
import { createBankAccount } from "../../../../helpers/account";

export async function seedTransferTransaction(tx: Prisma.TransactionClient) {
  const user = await registerUser(tx, testCredentials);

  await createBankAccount(tx, user.id, {
    name: "test account a",
    balance: 0,
  });

  await createBankAccount(tx, user.id, {
    name: "test account b",
    balance: 10,
  });

  return testCredentials;
}
