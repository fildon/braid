import { type Braid, getRopeOrders } from "./braid";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Width of a column and height of a row, in SVG units */
const CELL = 100;
const ROPE_WIDTH = 44;
const OUTLINE = 5;

/** One colour per rope, ordered so that neighbours contrast */
const ROPE_COLOURS = [
  "#e4572e",
  "#2e86ab",
  "#f2c14e",
  "#6a4c93",
  "#8ac926",
  "#f49ac2",
  "#1b4965",
  "#ff9f1c",
  "#2a9d8f",
  "#f5efe0",
];

const columnX = (colIndex: number) => (colIndex + 0.5) * CELL;

const svgElement = (name: string, attributes: Record<string, string>) => {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, value);
  return element;
};

/**
 * One rope's journey through one row: a black tube with a coloured tube inside it.
 * It overshoots the row by a unit at both ends, to hide the seam between rows.
 */
const ropeSegment = (
  rope: number,
  rowIndex: number,
  fromCol: number,
  toCol: number
): SVGElement[] => {
  const [x1, x2] = [columnX(fromCol), columnX(toCol)];
  const top = rowIndex * CELL;
  const middle = top + CELL / 2;
  const bottom = top + CELL;
  const d = `M ${x1} ${top - 1} V ${top} C ${x1} ${middle} ${x2} ${middle} ${x2} ${bottom} V ${bottom + 1}`;
  return [
    svgElement("path", { d, stroke: "black", "stroke-width": `${ROPE_WIDTH}` }),
    svgElement("path", {
      d,
      stroke: ROPE_COLOURS[rope % ROPE_COLOURS.length],
      "stroke-width": `${ROPE_WIDTH - 2 * OUTLINE}`,
    }),
  ];
};

export const drawRopes = (braid: Braid, group: SVGGElement): void => {
  const orders = getRopeOrders(braid);
  const behind: SVGElement[] = [];
  const inFront: SVGElement[] = [];

  for (let row = 0; row < braid.length; row++) {
    const crossed = new Set<number>();
    for (const { kind, rowIndex, colIndex: left } of braid.crossings) {
      if (rowIndex !== row) continue;
      const right = left + 1;
      crossed.add(left).add(right);
      const goingRight = ropeSegment(orders[row][left], row, left, right);
      const goingLeft = ropeSegment(orders[row][right], row, right, left);
      // In an S crossing the left rope passes over the right one
      inFront.push(...(kind === "S" ? goingRight : goingLeft));
      behind.push(...(kind === "S" ? goingLeft : goingRight));
    }
    for (let col = 0; col < braid.ropes; col++) {
      if (!crossed.has(col))
        behind.push(...ropeSegment(orders[row][col], row, col, col));
    }
  }
  group.replaceChildren(...behind, ...inFront);
};

/**
 * Create a clickable area over every gap between two ropes.
 * These are made once and kept, so keyboard focus survives a repaint.
 */
export const createGaps = (
  braid: Braid,
  group: SVGGElement,
  onSelect: (location: [colIndex: number, rowIndex: number]) => void
) => {
  const gaps: { element: SVGElement; location: [number, number] }[] = [];
  for (let row = 0; row < braid.length; row++) {
    for (let col = 0; col < braid.ropes - 1; col++) {
      const location: [number, number] = [col, row];
      const element = svgElement("rect", {
        x: `${columnX(col)}`,
        y: `${row * CELL}`,
        width: `${CELL}`,
        height: `${CELL}`,
        role: "button",
        tabindex: "0",
        "aria-label": `Row ${row + 1}, ropes ${col + 1} and ${col + 2}`,
      });
      element.addEventListener("click", () => onSelect(location));
      element.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect(location);
      });
      group.append(element);
      gaps.push({ element, location });
    }
  }
  return gaps;
};
