import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export const openCreateAccountMenu = async (
  user: UserEvent
): Promise<HTMLElement> => {
  await user.click(screen.getByRole("button", { name: "Add Account" }));

  return screen.findByRole("dialog");
};
