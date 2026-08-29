import { createElement } from "react";

/** Two offset frames on a dark ground — "same frame, different time". */
export function iconElement(size: number) {
  const border = Math.max(2, Math.round(size * 0.055));
  const radius = Math.round(size * 0.09);
  const frame = (color: string, offset: number) =>
    createElement("div", {
      style: {
        position: "absolute",
        left: `${offset}%`,
        top: `${offset}%`,
        width: "54%",
        height: "54%",
        border: `${border}px solid ${color}`,
        borderRadius: radius,
      },
    });
  return createElement(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0a0a0a",
      },
    },
    frame("#fbbf24", 15),
    frame("#ffffff", 31),
  );
}
