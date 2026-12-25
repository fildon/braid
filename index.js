(() => {
  // src/braid.ts
  var createBraid = () => ({
    length: 10,
    ropes: 10,
    crossings: /* @__PURE__ */ new Set()
  });
  var cloneBraid = (braid) => ({
    length: braid.length,
    ropes: braid.ropes,
    crossings: new Set([...braid.crossings].map((crossing) => ({ ...crossing })))
  });
  var createCrossing = (crossing, braid) => {
    const newBraid = cloneBraid(braid);
    newBraid.crossings = /* @__PURE__ */ new Set([...newBraid.crossings, crossing]);
    return newBraid;
  };
  var updateCrossing = (crossing, braid) => createCrossing(
    crossing,
    removeCrossing(crossing.rowIndex, crossing.colIndex, braid)
  );
  var removeCrossing = (rowIndex, colIndex, braid) => {
    const newBraid = cloneBraid(braid);
    newBraid.crossings = new Set(
      [...newBraid.crossings].filter(
        (crossing) => !(crossing.rowIndex === rowIndex && crossing.colIndex === colIndex)
      )
    );
    return newBraid;
  };
  var handleCrossingRequest = (braid, [colIndex, rowIndex]) => {
    if (rowIndex < 0)
      throw new Error(`Negative y index: ${rowIndex} is not supported`);
    if (colIndex < 0)
      throw new Error(`Negative x index: ${colIndex} is not supported`);
    if (rowIndex > braid.length - 1)
      throw new Error(
        `y index of ${rowIndex} is too high for braid with height: ${braid.length}`
      );
    if (colIndex > braid.ropes - 2)
      throw new Error(
        `x index of ${colIndex} is too high for braid with width: ${braid.ropes}`
      );
    const crossingsInRow = [...braid.crossings].filter(
      (crossing) => crossing.rowIndex === rowIndex
    );
    if (crossingsInRow.some(
      (crossing) => Math.abs(crossing.colIndex - colIndex) === 1
    ))
      return null;
    const crossingAtLocation = crossingsInRow.find(
      (crossing) => crossing.colIndex === colIndex
    );
    if (!crossingAtLocation)
      return createCrossing({ kind: "S", rowIndex, colIndex }, braid);
    if (crossingAtLocation.kind === "S")
      return updateCrossing({ kind: "Z", rowIndex, colIndex }, braid);
    return removeCrossing(rowIndex, colIndex, braid);
  };
  var getRopeOrders = (braid) => {
    const orders = [Array.from({ length: braid.ropes }, (_, i) => i)];
    for (let rowIndex = 0; rowIndex < braid.length; rowIndex++) {
      const next = [...orders[rowIndex]];
      for (const { rowIndex: row, colIndex: col } of braid.crossings) {
        if (row === rowIndex) [next[col], next[col + 1]] = [next[col + 1], next[col]];
      }
      orders.push(next);
    }
    return orders;
  };

  // src/render.ts
  var SVG_NS = "http://www.w3.org/2000/svg";
  var CELL = 100;
  var ROPE_WIDTH = 44;
  var OUTLINE = 5;
  var ROPE_COLOURS = [
    "#e4572e",
    "#2e86ab",
    "#f2c14e",
    "#6a4c93",
    "#8ac926",
    "#f49ac2",
    "#1b4965",
    "#ff9f1c",
    "#2a9d8f",
    "#f5efe0"
  ];
  var columnX = (colIndex) => (colIndex + 0.5) * CELL;
  var svgElement = (name, attributes) => {
    const element = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes))
      element.setAttribute(key, value);
    return element;
  };
  var ropeSegment = (rope, rowIndex, fromCol, toCol) => {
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
        "stroke-width": `${ROPE_WIDTH - 2 * OUTLINE}`
      })
    ];
  };
  var drawRopes = (braid, group) => {
    const orders = getRopeOrders(braid);
    const behind = [];
    const inFront = [];
    for (let row = 0; row < braid.length; row++) {
      const crossed = /* @__PURE__ */ new Set();
      for (const { kind, rowIndex, colIndex: left } of braid.crossings) {
        if (rowIndex !== row) continue;
        const right = left + 1;
        crossed.add(left).add(right);
        const goingRight = ropeSegment(orders[row][left], row, left, right);
        const goingLeft = ropeSegment(orders[row][right], row, right, left);
        inFront.push(...kind === "S" ? goingRight : goingLeft);
        behind.push(...kind === "S" ? goingLeft : goingRight);
      }
      for (let col = 0; col < braid.ropes; col++) {
        if (!crossed.has(col))
          behind.push(...ropeSegment(orders[row][col], row, col, col));
      }
    }
    group.replaceChildren(...behind, ...inFront);
  };
  var createGaps = (braid, group, onSelect) => {
    const gaps = [];
    for (let row = 0; row < braid.length; row++) {
      for (let col = 0; col < braid.ropes - 1; col++) {
        const location = [col, row];
        const element = svgElement("rect", {
          x: `${columnX(col)}`,
          y: `${row * CELL}`,
          width: `${CELL}`,
          height: `${CELL}`,
          role: "button",
          tabindex: "0",
          "aria-label": `Row ${row + 1}, ropes ${col + 1} and ${col + 2}`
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

  // src/index.ts
  document.addEventListener("DOMContentLoaded", () => {
    const ropes = document.querySelector("#ropes");
    const gapGroup = document.querySelector("#gaps");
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
})();
