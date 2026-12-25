import { createBraid, handleCrossingRequest } from "./braid";
import { createGaps, drawRopes } from "./render";

document.addEventListener("DOMContentLoaded", () => {
  const ropes = document.querySelector<SVGGElement>("#ropes")!;
  const gapGroup = document.querySelector<SVGGElement>("#gaps")!;

  let braid = createBraid();

  const gaps = createGaps(braid, gapGroup, (location) => {
    const updated = handleCrossingRequest(braid, location);
    if (!updated) return;
    braid = updated;
    paint();
  });

  const paint = () => {
    drawRopes(braid, ropes);
    for (const { element, location } of gaps) {
      const blocked = handleCrossingRequest(braid, location) === null;
      element.setAttribute("aria-disabled", `${blocked}`);
    }
  };

  paint();
});
