import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export const openActionBarMenu = async (user: UserEvent) => {
  const actionBar = await screen.findByRole("dialog", {
    name: "Row selection modal",
  });

  await user.click(within(actionBar).getByRole("button", { name: "More" }));
};

export const assertActionBarIsVisible = async () => {
  expect(
    await screen.findByRole("dialog", { name: "Row selection modal" })
  ).toBeVisible();
};

export const assertActionBarIsHidden = async () => {
  // hidden: true, so an open menu or dialog can't make this pass falsely
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", {
        name: "Row selection modal",
        hidden: true,
      })
    ).not.toBeInTheDocument()
  );
};
