/* Linear least squares by Householder QR. The normal equations (X'X)b = X'y square the condition number and lose
   twice as many digits; QR works on X itself. Exposes Linear. No DOM access. */
(function (window) {
  "use strict";
  const EPSILON = 2 ** -52;
  /* a column whose own part is below this share of its length is a combination of the columns before it */
  const DEPENDENT = 1e-12;
  const SPLITTER = 2 ** 27 + 1;

  /* response − Σ beta·column for one row, accumulated with twice the working precision */
  /** @type {(columns: number[][], beta: number[], response: number[], row: number) => number} */
  function exactResidual(columns, beta, response, row) {
    let high = response[row];
    let low = 0;
    for (let index = 0; index < columns.length; index++) {
      const left = -beta[index];
      const right = columns[index][row];
      const product = left * right;
      let split = SPLITTER * left;
      const leftHigh = split - (split - left);
      split = SPLITTER * right;
      const rightHigh = split - (split - right);
      const leftLow = left - leftHigh;
      const rightLow = right - rightHigh;
      const productError =
        leftLow * rightLow - (product - leftHigh * rightHigh - leftLow * rightHigh - leftHigh * rightLow);
      const total = high + product;
      const part = total - high;
      low += high - (total - part) + (product - part) + productError;
      high = total;
    }
    return high + low;
  }

  /* columns: the columns of X (add a column of ones for a constant). Returns null when the fit is not unique,
     otherwise beta, inv = (X'X)⁻¹, fitted, resid and sse. */
  /** @type {LinearKit["solve"]} */
  function solve(columns, response) {
    const rowCount = response.length;
    const columnCount = columns.length;
    if (!columnCount || rowCount < columnCount) return null;
    const scales = columns.map(lengthOf);
    if (scales.some((scale) => !(scale > 0) || !Number.isFinite(scale))) return null;
    const work = columns.map((column, index) => column.map((value) => value / scales[index]));
    const diagonal = [];
    for (let index = 0; index < columnCount; index++) {
      const column = work[index];
      let squares = 0;
      for (let row = index; row < rowCount; row++) squares += column[row] ** 2;
      const length = Math.sqrt(squares);
      if (!(length > DEPENDENT)) return null;
      const pivot = column[index] > 0 ? -length : length;
      diagonal.push(pivot);
      column[index] -= pivot; // the column now holds the Householder vector
      for (let other = index + 1; other < columnCount; other++) reflect(column, index, pivot, work[other]);
    }
    /* least squares solution, in units of the scaled columns */
    const solveFor = (values) => {
      const rotated = values.slice();
      for (let index = 0; index < columnCount; index++) {
        reflect(work[index], index, diagonal[index], rotated);
      }
      const solution = Array(columnCount).fill(0);
      for (let index = columnCount - 1; index >= 0; index--) {
        let total = rotated[index];
        for (let other = index + 1; other < columnCount; other++)
          total -= work[other][index] * solution[other];
        solution[index] = total / diagonal[index];
      }
      return solution.map((value, index) => value / scales[index]);
    };
    const residuals = (beta) => response.map((_, row) => exactResidual(columns, beta, response, row));
    let beta = solveFor(response);
    let resid = residuals(beta);
    /* refinement: the residuals are known with more digits than the solution, so their fit corrects it */
    for (let step = 0; step < 4; step++) {
      const change = solveFor(resid);
      beta = beta.map((value, index) => value + change[index]);
      resid = residuals(beta);
      if (change.every((value, index) => Math.abs(value) <= EPSILON * Math.abs(beta[index]))) break;
    }
    /* R⁻¹, row by row, then (X'X)⁻¹ = R⁻¹R⁻ᵀ */
    const inverse = Array.from({ length: columnCount }, () => Array(columnCount).fill(0));
    for (let column = 0; column < columnCount; column++) {
      inverse[column][column] = 1 / diagonal[column];
      for (let row = column - 1; row >= 0; row--) {
        let total = 0;
        for (let other = row + 1; other <= column; other++)
          total -= work[other][row] * inverse[other][column];
        inverse[row][column] = total / diagonal[row];
      }
    }
    const inv = inverse.map((left, row) =>
      inverse.map((right, column) => {
        let total = 0;
        for (let index = Math.max(row, column); index < columnCount; index++) {
          total += left[index] * right[index];
        }
        return total / scales[row] / scales[column];
      }),
    );
    return {
      beta,
      inv,
      resid,
      fitted: response.map((value, row) => value - resid[row]),
      sse: resid.reduce((total, value) => total + value * value, 0),
    };
  }
  /** length of a column without overflow
   * @param {number[]} column */
  function lengthOf(column) {
    const largest = column.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    if (!(largest > 0)) return 0;
    return largest * Math.sqrt(column.reduce((total, value) => total + (value / largest) ** 2, 0));
  }
  function reflect(vector, start, pivot, target) {
    let total = 0;
    for (let row = start; row < target.length; row++) total += vector[row] * target[row];
    // |v|² = −2 · pivot · v[start]
    const factor = total / (pivot * vector[start]);
    for (let row = start; row < target.length; row++) target[row] += factor * vector[row];
  }

  /* Mean and sum of squares about the mean. The first value is taken off first, which is exact for values that
     lie close together, and the rounding of the mean is corrected. */
  /** @type {LinearKit["moments"]} */
  function moments(values) {
    const count = values.length;
    if (!count) return { origin: NaN, center: NaN, mean: NaN, squares: 0 };
    const origin = values[0];
    let total = 0;
    for (const value of values) total += value - origin;
    const center = total / count;
    let squares = 0;
    let rest = 0;
    for (const value of values) {
      const distance = value - origin - center;
      squares += distance * distance;
      rest += distance;
    }
    return { origin, center, mean: origin + center, squares: squares - (rest * rest) / count };
  }

  window.Linear = { solve, moments };
})(typeof window != "undefined" ? window : globalThis);
