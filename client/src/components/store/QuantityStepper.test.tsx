import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuantityStepper } from "./QuantityStepper";

describe("QuantityStepper", () => {
  it("no disminuye por debajo de min=1 y permite aumentar", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <QuantityStepper
        value={1}
        min={1}
        max={5}
        onChange={onChange}
        label="Alimento seco"
      />,
    );

    const decreaseButton = screen.getByRole("button", {
      name: /disminuir cantidad/i,
    });
    const increaseButton = screen.getByRole("button", {
      name: /aumentar cantidad/i,
    });

    expect(decreaseButton).toBeDisabled();
    expect(screen.getByText("1")).toBeInTheDocument();

    await user.click(decreaseButton);
    expect(onChange).toHaveBeenCalledTimes(0);

    await user.click(increaseButton);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("no aumenta por encima de max=5 y permite disminuir", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <QuantityStepper
        value={5}
        min={1}
        max={5}
        onChange={onChange}
        label="Alimento seco"
      />,
    );

    const decreaseButton = screen.getByRole("button", {
      name: /disminuir cantidad/i,
    });
    const increaseButton = screen.getByRole("button", {
      name: /aumentar cantidad/i,
    });

    expect(increaseButton).toBeDisabled();
    expect(screen.getByText("5")).toBeInTheDocument();

    await user.click(increaseButton);
    expect(onChange).toHaveBeenCalledTimes(0);

    await user.click(decreaseButton);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it("permite aumentar y disminuir dentro del rango", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<QuantityStepper value={3} min={1} max={5} onChange={onChange} />);

    await user.click(
      screen.getByRole("button", { name: /disminuir cantidad/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /aumentar cantidad/i }),
    );

    expect(onChange).toHaveBeenNthCalledWith(1, 2);
    expect(onChange).toHaveBeenNthCalledWith(2, 4);
  });
});
