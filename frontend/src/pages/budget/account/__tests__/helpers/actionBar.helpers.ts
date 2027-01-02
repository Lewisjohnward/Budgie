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

// queries by text: a role query by name misses the bar while a menu makes it aria-hidden
export const assertActionBarIsHidden = async () => {
  await waitFor(() =>
    expect(screen.queryByText("Row selection modal")).not.toBeInTheDocument()
  );
};
