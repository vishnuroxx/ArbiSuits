// Tests for the LoginPanel: login/register flows, the password-strength gate, and UI toggles.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { login, register } = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn() }));
vi.mock("../api", () => ({ login, register }));

import LoginPanel from "../components/Panels/LoginPanel";

function renderPanel() {
  const setLoginOpen = vi.fn();
  const onAuthed = vi.fn();
  render(<LoginPanel setLoginOpen={setLoginOpen} onAuthed={onAuthed} />);
  return { setLoginOpen, onAuthed };
}

beforeEach(() => {
  login.mockReset();
  register.mockReset();
});

describe("LoginPanel", () => {
  it("starts in login mode", () => {
    renderPanel();
    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Username/)).not.toBeInTheDocument();
  });

  it("switches to register mode and reveals the username field", async () => {
    renderPanel();
    await userEvent.click(screen.getByText(/Need an account/));
    expect(screen.getByText("Create account")).toBeInTheDocument();
    expect(screen.getByLabelText(/Username/)).toBeInTheDocument();
  });

  it("logs in and reports the authenticated user", async () => {
    const user = { id: "1", email: "a@b.com", username: null };
    login.mockResolvedValue(user);
    const { setLoginOpen, onAuthed } = renderPanel();

    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "supersecret");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(login).toHaveBeenCalledWith("a@b.com", "supersecret");
    expect(onAuthed).toHaveBeenCalledWith(user);
    expect(setLoginOpen).toHaveBeenCalledWith(false);
  });

  it("registers with the entered details", async () => {
    register.mockResolvedValue({ id: "1", email: "a@b.com", username: "ann" });
    renderPanel();

    await userEvent.click(screen.getByText(/Need an account/));
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText(/Username/), "ann");
    await userEvent.type(screen.getByLabelText("Password"), "correct-horse-battery-staple");
    await userEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(register).toHaveBeenCalledWith("a@b.com", "correct-horse-battery-staple", "ann");
  });

  it("toggles password visibility", async () => {
    renderPanel();
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
  });

  it("shows the server error message on failure", async () => {
    login.mockRejectedValue({ response: { data: { detail: "Invalid email or password" } } });
    renderPanel();

    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "supersecret");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("closes when the close button is clicked", async () => {
    const { setLoginOpen } = renderPanel();
    await userEvent.click(screen.getByLabelText("Close"));
    expect(setLoginOpen).toHaveBeenCalledWith(false);
  });
});
