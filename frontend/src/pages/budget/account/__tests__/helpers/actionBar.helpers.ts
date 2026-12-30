import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export const openActionBarMenu = async (user: UserEvent) => {
  const actionBar = await screen.findByRole("dialog", {
    name: "Row selection modal",
  });

  await user.click(within(actionBar).getByRole("button", { name: "More" }));
};
