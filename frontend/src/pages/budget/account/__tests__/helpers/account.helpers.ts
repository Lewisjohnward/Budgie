import { screen } from "@testing-library/react";
import { UserEvent } from "@testing-library/user-event";

export const assertAccountTitle = async (title: string) => {
  expect(
    await screen.findByRole("heading", { name: title })
  ).toBeInTheDocument();
};

export const goToAccount = async (user: UserEvent, name: string) => {
  const link = await screen.findByRole("link", {
    name: new RegExp(name, "i"),
  });

  await user.click(link);

  await assertAccountTitle(name);
};
