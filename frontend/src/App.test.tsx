import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("Monster Maker App", () => {
  it("renders title", () => {
    render(<App />);
    expect(screen.getByText("Monster Maker")).toBeInTheDocument();
  });
});
