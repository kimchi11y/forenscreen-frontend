// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import VerdictBanner, { VerdictPill } from "./verdict-banner";

afterEach(cleanup);

describe("VerdictPill", () => {
  it("shows the verdict label, or a custom one", () => {
    render(<VerdictPill status="TAMPERED_MANIPULATED" />);
    expect(screen.getByText("Modified copy detected")).toBeTruthy();
    cleanup();
    render(<VerdictPill status="TAMPERED_MANIPULATED" label="Custom" />);
    expect(screen.getByText("Custom")).toBeTruthy();
  });
});

describe("VerdictBanner", () => {
  it("shows owner wording by default and third-party wording when not the owner", () => {
    render(<VerdictBanner status="VERIFIED_AUTHENTIC" />);
    expect(screen.getByRole("status").textContent).toContain("This is your original");
    cleanup();
    render(<VerdictBanner status="VERIFIED_AUTHENTIC" ownsOriginal={false} />);
    expect(screen.getByRole("status").textContent).toContain("An exact match is found");
  });

  it("does not crash on an unknown status", () => {
    render(<VerdictBanner status="NOPE" />);
    expect(screen.getByRole("status").textContent).toContain("Not checked yet");
  });
});
