import assert from "node:assert/strict";
import { test } from "node:test";
import { type Braid, createBraid, getRopeOrders, handleCrossingRequest } from "./braid.ts";

/** Click each [column, row] in turn, failing if any click is refused */
const click = (...locations: [number, number][]): Braid =>
  locations.reduce<Braid>((braid, location) => {
    const next = handleCrossingRequest(braid, location);
    assert.ok(next, `click at ${location} was refused`);
    return next;
  }, createBraid());

const kinds = (braid: Braid) =>
  [...braid.crossings].map((c) => `${c.kind}@${c.colIndex},${c.rowIndex}`).sort();

test("clicking a gap cycles none, S, Z, none", () => {
  assert.deepEqual(kinds(click([2, 3])), ["S@2,3"]);
  assert.deepEqual(kinds(click([2, 3], [2, 3])), ["Z@2,3"]);
  assert.deepEqual(kinds(click([2, 3], [2, 3], [2, 3])), []);
});

test("changing or removing a crossing leaves the others alone", () => {
  assert.deepEqual(kinds(click([0, 0], [5, 5], [5, 5])), ["S@0,0", "Z@5,5"]);
  assert.deepEqual(kinds(click([0, 0], [5, 5], [5, 5], [5, 5])), ["S@0,0"]);
});

test("neighbouring gaps in the same row are refused", () => {
  const braid = click([4, 4]);
  assert.equal(handleCrossingRequest(braid, [3, 4]), null);
  assert.equal(handleCrossingRequest(braid, [5, 4]), null);
  assert.ok(handleCrossingRequest(braid, [6, 4]));
  assert.ok(handleCrossingRequest(braid, [5, 5]));
});

test("crossings swap ropes from their row downwards", () => {
  const orders = getRopeOrders(click([0, 0], [1, 1]));
  assert.equal(orders.length, 11);
  assert.deepEqual(orders[0].slice(0, 3), [0, 1, 2]);
  assert.deepEqual(orders[1].slice(0, 3), [1, 0, 2]);
  assert.deepEqual(orders[2].slice(0, 3), [1, 2, 0]);
  assert.deepEqual(orders[10], [1, 2, 0, 3, 4, 5, 6, 7, 8, 9]);
});
