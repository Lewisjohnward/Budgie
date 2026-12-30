import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { openCreateAccountMenu } from "./navBar.helpers";

type NewAccount = {
  name: string;
  type: "Bank Account" | "Credit Account";
  balance?: string;
};

export const createAccount = async (
  user: UserEvent,
  { name, type, balance = "0" }: NewAccount
) => {
  const dialog = await openCreateAccountMenu(user);
  const form = within(dialog);

  await user.type(form.getByLabelText("Give it a nickname"), name);

  await user.click(form.getByTestId("select-account-type"));
  await user.click(await form.findByRole("button", { name: type }));

  await user.type(
    await form.findByLabelText("What is your current account balance?"),
    balance
  );

  await user.click(form.getByRole("button", { name: "Next" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
};
