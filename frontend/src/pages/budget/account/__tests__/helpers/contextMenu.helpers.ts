import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export const openContextMenu = async (
  user: UserEvent,
  { memo }: { memo: string }
) => {
  const row = screen.getByRole("cell", { name: memo }).closest("tr");
  if (!row) throw new Error(`No transaction row with memo "${memo}"`);

  await user.pointer({ keys: "[MouseRight]", target: row });
};

export const openMoveSubmenu = async (user: UserEvent) => {
  await user.hover(
    await screen.findByRole("menuitem", { name: "Move to account" })
  );
};

export const assertMoveDestinations = async (expected: string[]) => {
  const submenu = await screen.findByRole("menu", { name: "Move to account" });
  const destinations = within(submenu)
    .getAllByRole("menuitem")
    .map((item) => item.textContent);

  expect(destinations).toEqual(expected);
};
