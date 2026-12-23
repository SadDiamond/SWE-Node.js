(function share(publish) {
const LIMIT = 10;
const STEPS_PER_UNIT = 10;
const COLUMNS = 2 * LIMIT * STEPS_PER_UNIT + 1;

const MAX_ATTEMPTS = 5;
const SOLVED_AT = 85;
const BANDS = [0.6, 1.25, 1.9, 2.6];
const SHORTEST_STROKE = 1.5;
const REACH = 10;
const SHAPE_SHIFTS = [-2, -1, 0, 1, 2];
const SHAPE_SIZES = [0.85, 1, 1.15];
const SHAPE_FLOOR = 30;
const SHAPE_TOLERANCE = 0.4;
const FINE_SHIFTS = [-0.5, -0.25, 0, 0.25, 0.5];
const NUDGE_FROM_LEVEL = 3;
const NUDGE_SPACING = 1.5;
const INK_TO_SPARE = 1.5;
const SMALLEST_INK = 30;
const SHARE_ON_SCREEN = 0.5;
const CROSSING_ZONE = 0.5;
const CROSSED = 5;
const MOST_POINTS = 3000;
const DAYS_OF_HISTORY = 30;

const LINE = 1;
const PARABOLA = 2;
const V_SHAPE = 3;
const CUBIC = 4;
const WAVE = 5;
const CUBE_ROOT = 6;
const EXPONENTIAL = 7;
const HYPERBOLA = 8;
const SLANTED = 9;
const BELL = 10;
const S_CURVE = 11;
const QUARTIC = 12;
const INVERSE_SQUARE = 13;
const TANGENT = 14;

function inputFor(column) {
  return column / STEPS_PER_UNIT - LIMIT;
}

function partValue(typeId, a, b, c, x) {
  switch (typeId) {
    case LINE:
      return (a / 2) * x + b;
    case PARABOLA:
      return (a / 4) * (x - b) ** 2 + c;
    case V_SHAPE:
      return (a / 2) * Math.abs(x - b) + c;
    case CUBIC:
      return (a / 16) * (x - b + c) * (x - b) * (x - b - c);
    case WAVE:
      return a * Math.sin((Math.PI * x) / b) + c;
    case CUBE_ROOT:
      return a * Math.cbrt(x - b) + c;
    case EXPONENTIAL:
      return a * 2 ** (x / b) + c;
    case HYPERBOLA:
      return x === b ? null : a / (x - b) + c;
    case BELL:
      return a * 2 ** (-((x - b) ** 2) / c);
    case S_CURVE:
      return a / (1 + 2 ** (b - x)) + c;
    case QUARTIC:
      return (a / 64) * ((x - b) ** 2 - c * c) ** 2;
    case INVERSE_SQUARE:
      return x === b ? null : a / (x - b) ** 2 + c;
    case TANGENT:
      return Math.abs(Math.cos((Math.PI * x) / b)) < 1e-9 ? null : a * Math.tan((Math.PI * x) / b) + c;
    default:
      return x === b ? null : (c / 2) * x + a / (x - b);
  }
}

function evaluate(curve, x) {
  const main = partValue(curve.type_id, curve.a, curve.b, curve.c, x);
  if (main === null || !curve.extra_type_id) return main;

  const extra = partValue(curve.extra_type_id, curve.extra_a, curve.extra_b, curve.extra_c, x);
  return extra === null ? null : main + extra;
}

function visibleBranch(whole) {
  const onGraph = (output) => output !== null && output !== undefined && Math.abs(output) <= LIMIT;

  return whole.map((output, column) => {
    if (output === null) return null;
    if (onGraph(output)) return Math.round(output * 100) / 100;
    const besideGraph = onGraph(whole[column - 1]) || onGraph(whole[column + 1]);
    return besideGraph ? Math.sign(output) * LIMIT : null;
  });
}

function visibleCurve(curve) {
  return visibleBranch(wholeCurve(curve));
}

function visibleBranches(curve) {
  return wholeBranches(curve).map(visibleBranch);
}

function stopsShort(curve) {
  const whole = wholeCurve(curve);
  const onGraph = (output) => output !== null && output !== undefined && Math.abs(output) <= LIMIT;
  return whole.some((output, column) => output === null
    && (onGraph(whole[column - 1]) || onGraph(whole[column + 1])));
}

function exits(curve) {
  const found = [];
  for (const whole of wholeBranches(curve)) {
    let before = null;
    for (let column = 0; column < COLUMNS; column += 1) {
      const output = whole[column];
      let now = 'on';
      if (output === null) now = 'none';
      else if (output > LIMIT) now = 'top';
      else if (output < -LIMIT) now = 'bottom';

      const offEdge = now === 'on' ? before : now;
      const crossed = before !== null && now !== before && (now === 'on' || before === 'on');
      if (crossed && (offEdge === 'top' || offEdge === 'bottom')) {
        found.push({ input: Math.round(inputFor(column) * 10) / 10, side: offEdge });
      }
      before = now;
    }
    for (const [column, side] of [[0, 'left'], [COLUMNS - 1, 'right']]) {
      const output = whole[column];
      if (output !== null && Math.abs(output) <= LIMIT) found.push({ output: Math.round(output * 10) / 10, side });
    }
  }
  return found;
}

function wholeCurve(curve) {
  const outputs = [];
  for (let column = 0; column < COLUMNS; column += 1) {
    outputs.push(evaluate(curve, inputFor(column)));
  }
  return outputs;
}

function wholeBranches(curve) {
  return [wholeCurve(curve)];
}

function closestOnPiece(x, y, x1, y1, x2, y2) {
  const lengthSquared = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  let along = lengthSquared === 0 ? 0 : ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / lengthSquared;
  along = Math.max(0, Math.min(1, along));
  return { x: x1 + along * (x2 - x1), y: y1 + along * (y2 - y1) };
}

function distanceToPiece(x, y, x1, y1, x2, y2) {
  const spot = closestOnPiece(x, y, x1, y1, x2, y2);
  return Math.hypot(x - spot.x, y - spot.y);
}

function nearestOnCurve(x, y, branches, walls) {
  const nearest = Math.round((x + LIMIT) * STEPS_PER_UNIT);
  const first = Math.max(0, nearest - REACH);
  const last = Math.min(COLUMNS - 1, nearest + REACH);
  let best = { distance: Infinity, x: null, y: null };

  for (const curve of branches) {
    for (let column = first; column <= last; column += 1) {
      const here = curve[column];
      if (here === null || sideOf(inputFor(column), walls) !== sideOf(x, walls)) continue;
      const next = column < last ? curve[column + 1] : null;

      const spot = next !== null
        ? closestOnPiece(x, y, inputFor(column), here, inputFor(column + 1), next)
        : { x: inputFor(column), y: here };
      const distance = Math.hypot(x - spot.x, y - spot.y);
      if (distance < best.distance) best = { distance, ...spot };
    }
  }
  return best;
}

function sideOf(x, walls) {
  return walls.filter((wall) => wall < x).length;
}

const SAME_WAY = 0.57;

function directionsOf(strokes) {
  return strokes.map((stroke) => stroke.map((_point, index) => {
    const [x1, y1] = stroke[Math.max(0, index - 3)];
    const [x2, y2] = stroke[Math.min(stroke.length - 1, index + 4)];
    const length = Math.hypot(x2 - x1, y2 - y1);
    return length === 0 ? null : [(x2 - x1) / length, (y2 - y1) / length];
  }));
}

function tangentsAt(whole, column) {
  const way = (from, to) => {
    if (whole[from] === null || whole[from] === undefined || whole[to] === null || whole[to] === undefined) return null;
    const rise = whole[to] - whole[from];
    const length = Math.hypot(1 / STEPS_PER_UNIT, rise);
    return [1 / STEPS_PER_UNIT / length, rise / length];
  };
  return [way(column - 1, column), way(column, column + 1)].filter(Boolean);
}

function distanceToDrawing(x, y, strokes, walls, tangents = [], directions = null) {
  const side = sideOf(x, walls);
  let best = Infinity;
  strokes.forEach((stroke, strokeIndex) => {
    for (let index = 0; index < stroke.length - 1; index += 1) {
      const [x1, y1] = stroke[index];
      const [x2, y2] = stroke[index + 1];
      if (sideOf(x1, walls) !== side || sideOf(x2, walls) !== side) continue;
      const way = directions ? directions[strokeIndex][index] : null;
      if (way && tangents.length > 0
        && tangents.every(([across, up]) => Math.abs(way[0] * across + way[1] * up) < SAME_WAY)) continue;
      best = Math.min(best, distanceToPiece(x, y, x1, y1, x2, y2));
    }
  });
  return best;
}

function levelFor(distance) {
  const rounded = Math.round(distance * 100) / 100;
  const level = BANDS.findIndex((band) => rounded <= band);
  return level === -1 ? BANDS.length : level;
}

function judge(strokes, curve) {
  const whole = wholeBranches(curve);
  const visible = whole.map(visibleBranch);
  const walls = asymptotes(curve).filter((line) => line.kind === 'vertical').map((line) => line.input);

  let inkLength = 0;
  let inkOnCurve = 0;
  const nudges = [];
  let sinceNudge = NUDGE_SPACING / 2;

  const levels = strokes.map((stroke) => {
    const crossedWalls = walls.filter((wall) => stroke.some(([x], index) => index > 0
      && sideOf(stroke[index - 1][0], [wall]) !== sideOf(x, [wall])));
    return stroke.map(([x, y], index) => {
      const spot = nearestOnCurve(x, y, whole, walls);
      const level = levelFor(spot.distance);
      const crossing = (index > 0 && sideOf(stroke[index - 1][0], walls) !== sideOf(x, walls))
        || crossedWalls.some((wall) => Math.abs(x - wall) <= CROSSING_ZONE);
      if (index > 0) {
        const [previousX, previousY] = stroke[index - 1];
        const length = Math.hypot(x - previousX, y - previousY);
        inkLength += length;
        inkOnCurve += length * (1 - (crossing ? BANDS.length : level) / BANDS.length);
        sinceNudge += length;
      }
      if (crossing) return CROSSED;
      const aim = spot;
      const away = Math.hypot(aim.x - x, aim.y - y);
      if (level >= NUDGE_FROM_LEVEL && sinceNudge >= NUDGE_SPACING && away > 0 && away < Infinity) {
        nudges.push({
          x,
          y,
          across: Math.round(((aim.x - x) / away) * 100) / 100,
          up: Math.round(((aim.y - y) / away) * 100) / 100
        });
        sinceNudge = 0;
      }
      return level;
    });
  });

  let curvePoints = 0;
  let curveCovered = 0;
  const missed = new Array(COLUMNS).fill(false);
  const missedRows = new Array(COLUMNS).fill(false);
  const rowFor = (output) => Math.round((output + LIMIT) * STEPS_PER_UNIT);
  const directions = directionsOf(strokes);
  visible.forEach((branch, branchIndex) => {
    let before = null;
    branch.forEach((output, column) => {
      if (output === null) {
        before = null;
        return;
      }
      const tangents = tangentsAt(whole[branchIndex], column);
      const level = levelFor(distanceToDrawing(inputFor(column), output, strokes, walls, tangents, directions));
      curvePoints += 1;
      curveCovered += 1 - level / BANDS.length;
      if (level === BANDS.length) {
        missed[column] = true;
        const from = before === null ? rowFor(output) : Math.min(rowFor(before), rowFor(output));
        const to = before === null ? rowFor(output) : Math.max(rowFor(before), rowFor(output));
        for (let row = from; row <= to; row += 1) missedRows[row] = true;
        before = output;
      } else {
        before = null;
      }
    });
  });

  const precision = inkLength === 0 ? 0 : inkOnCurve / inkLength;
  const coverage = curvePoints === 0 ? 0 : curveCovered / curvePoints;
  const accuracy = Math.round(((precision + coverage) / 2) * 100);

  const closeEnough = accuracy < SOLVED_AT && accuracy >= SHAPE_FLOOR && rightShape(strokes, whole, visible, walls);
  return { levels, nudges, missed, missedRows, accuracy, closeEnough, found: accuracy >= SOLVED_AT };
}

function accuracyOf(strokes, whole, visible, walls) {
  let inkLength = 0;
  let inkOnCurve = 0;
  for (const stroke of strokes) {
    for (let index = 1; index < stroke.length; index += 1) {
      const [x, y] = stroke[index];
      const length = Math.hypot(x - stroke[index - 1][0], y - stroke[index - 1][1]);
      inkLength += length;
      if (sideOf(stroke[index - 1][0], walls) !== sideOf(x, walls)) continue;
      inkOnCurve += length * (1 - levelFor(nearestOnCurve(x, y, whole, walls).distance) / BANDS.length);
    }
  }

  let curvePoints = 0;
  let curveCovered = 0;
  const directions = directionsOf(strokes);
  visible.forEach((branch, branchIndex) => branch.forEach((output, column) => {
    if (output === null) return;
    curvePoints += 1;
    const tangents = tangentsAt(whole[branchIndex], column);
    curveCovered += 1 - levelFor(distanceToDrawing(inputFor(column), output, strokes, walls, tangents, directions)) / BANDS.length;
  }));

  const precision = inkLength === 0 ? 0 : inkOnCurve / inkLength;
  const coverage = curvePoints === 0 ? 0 : curveCovered / curvePoints;
  return ((precision + coverage) / 2) * 100;
}

function curveLength(visible) {
  let length = 0;
  for (const branch of visible) {
    for (let column = 1; column < branch.length; column += 1) {
      if (branch[column] === null || branch[column - 1] === null) continue;
      length += Math.hypot(inputFor(column) - inputFor(column - 1), branch[column] - branch[column - 1]);
    }
  }
  return length;
}

function rightShape(strokes, whole, visible, walls) {
  if (inkUsed(strokes) * SHAPE_SIZES[SHAPE_SIZES.length - 1] < curveLength(visible) * 0.5) return false;
  const light = strokes.map((stroke) => stroke.filter((_point, index) => index % 4 === 0 || index === stroke.length - 1));
  const points = light.flat();
  const middleX = (Math.min(...points.map(([x]) => x)) + Math.max(...points.map(([x]) => x))) / 2;
  const middleY = (Math.min(...points.map(([, y]) => y)) + Math.max(...points.map(([, y]) => y))) / 2;

  for (const scale of SHAPE_SIZES) {
    for (const across of SHAPE_SHIFTS) {
      for (const up of SHAPE_SHIFTS) {
        const moved = light.map((stroke) => stroke.map(([x, y]) => [
          middleX + (x - middleX) * scale + across,
          middleY + (y - middleY) * scale + up
        ]));
        if (followsClosely(moved, whole, walls) && accuracyOf(moved, whole, visible, walls) >= SOLVED_AT) return true;
      }
    }
  }
  return false;
}

function followsClosely(strokes, whole, walls) {
  const points = strokes.flat();
  const tightest = (across, up) => {
    const distances = points.map(([x, y]) => nearestOnCurve(x + across, y + up, whole, walls).distance).sort((a, b) => a - b);
    return distances[Math.floor(distances.length * 0.9)];
  };
  if (tightest(0, 0) > SHAPE_TOLERANCE + 0.75) return false;
  for (const across of FINE_SHIFTS) {
    for (const up of FINE_SHIFTS) {
      if (tightest(across, up) <= SHAPE_TOLERANCE) return true;
    }
  }
  return false;
}

function validDrawing(strokes) {
  if (!Array.isArray(strokes) || strokes.length === 0 || strokes.length > 10) return false;

  let points = 0;
  for (const stroke of strokes) {
    if (!Array.isArray(stroke) || stroke.length < 2) return false;
    points += stroke.length;
    for (const point of stroke) {
      const isPair = Array.isArray(point) && point.length === 2
        && point.every((value) => typeof value === 'number' && Math.abs(value) <= LIMIT);
      if (!isPair) return false;
    }
  }
  return points <= MOST_POINTS;
}

const THINNEST = 0.04;

function thinned(strokes) {
  return strokes.map((stroke) => {
    const kept = [stroke[0]];
    for (const point of stroke.slice(1, -1)) {
      const [lastX, lastY] = kept[kept.length - 1];
      if (Math.hypot(point[0] - lastX, point[1] - lastY) >= THINNEST) kept.push(point);
    }
    return [...kept, stroke[stroke.length - 1]];
  });
}

const MAX_HINTS = 3;

function hintDots(curve) {
  const visible = [];
  visibleBranches(curve).forEach((branch, index) => {
    const points = [];
    branch.forEach((output, column) => {
      if (output !== null) points.push([Math.round(inputFor(column) * 10) / 10, output]);
    });
    visible.push(...(index % 2 === 1 ? points.reverse() : points));
  });

  const dots = [];
  for (let index = 1; index <= 3; index += 1) {
    dots.push(visible[Math.floor((visible.length * index) / 4)]);
  }
  return [dots[1], dots[0], dots[2]];
}

function inkFor(curve) {
  let length = 0;
  for (const visible of visibleBranches(curve)) {
    for (let column = 1; column < COLUMNS; column += 1) {
      const here = visible[column];
      const before = visible[column - 1];
      if (here !== null && before !== null) {
        length += Math.hypot(1 / STEPS_PER_UNIT, here - before);
      }
    }
  }
  return Math.round(Math.max(SMALLEST_INK, length * INK_TO_SPARE));
}

function inkUsed(strokes) {
  let length = 0;
  for (const stroke of strokes) {
    for (let index = 1; index < stroke.length; index += 1) {
      length += Math.hypot(stroke[index][0] - stroke[index - 1][0], stroke[index][1] - stroke[index - 1][1]);
    }
  }
  return length;
}

function pieces(curve) {
  let count = 0;
  for (const visible of visibleBranches(curve)) {
    let length = 0;
    visible.forEach((here, column) => {
      const before = column === 0 ? null : visible[column - 1];
      if (here === null || before === null) {
        length = 0;
        return;
      }
      const wasShort = length < SHORTEST_STROKE;
      length += Math.hypot(1 / STEPS_PER_UNIT, here - before);
      if (wasShort && length >= SHORTEST_STROKE) count += 1;
    });
  }
  return Math.max(1, count);
}

const TOP_SCORE = 1000;
const ATTEMPT_PENALTY = 100;
const HINT_PENALTY = 150;

function scoreFor(accuracy, attempts, hints) {
  const score = accuracy * (TOP_SCORE / 100) - ATTEMPT_PENALTY * (attempts - 1) - HINT_PENALTY * hints;
  return Math.max(0, Math.round(score));
}

function commonFactor(a, b) {
  return b === 0 ? Math.abs(a) : commonFactor(b, a % b);
}

function multiplier(top, bottom) {
  const factor = commonFactor(top, bottom);
  const sign = top < 0 ? '-' : '';
  const above = Math.abs(top) / factor;
  const below = bottom / factor;

  if (below === 1) return above === 1 ? sign : `${sign}${above}`;
  return `${sign}\\frac{${above}}{${below}}`;
}

function shifted(amount) {
  if (amount === 0) return 'x';
  return amount > 0 ? `x - ${amount}` : `x + ${-amount}`;
}

function plus(number) {
  if (number === 0) return '';
  return number > 0 ? ` + ${number}` : ` - ${-number}`;
}

function bracket(amount) {
  return amount === 0 ? 'x' : `(${shifted(amount)})`;
}

function expression(typeId, a, b, c) {
  switch (typeId) {
    case LINE:
      return `${multiplier(a, 2)}x${plus(b)}`;
    case PARABOLA:
      return `${multiplier(a, 4)}${bracket(b)}^2${plus(c)}`;
    case V_SHAPE:
      return `${multiplier(a, 2)}\\left|${shifted(b)}\\right|${plus(c)}`;
    case CUBIC:
      return `${multiplier(a, 16)}${bracket(b - c)}${bracket(b)}${bracket(b + c)}`;
    case WAVE:
      return `${multiplier(a, 1)}\\sin\\left(\\frac{\\pi x}{${b}}\\right)${plus(c)}`;
    case CUBE_ROOT:
      return `${multiplier(a, 1)}\\sqrt[3]{${shifted(b)}}${plus(c)}`;
    case EXPONENTIAL: {
      const size = Math.abs(b) === 1 ? 'x' : `\\frac{x}{${Math.abs(b)}}`;
      const power = `2^{${b < 0 ? '-' : ''}${size}}`;
      const front = Math.abs(a) === 1 ? multiplier(a, 1) : `${a} \\times `;
      return `${front}${power}${plus(c)}`;
    }
    case HYPERBOLA:
      return `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${shifted(b)}}${plus(c)}`;
    case BELL: {
      const front = Math.abs(a) === 1 ? multiplier(a, 1) : `${a} \\times `;
      return `${front}2^{-\\frac{${bracket(b)}^2}{${c}}}`;
    }
    case S_CURVE: {
      const power = b === 0 ? '-x' : `-${bracket(b)}`;
      return `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{1 + 2^{${power}}}${plus(c)}`;
    }
    case QUARTIC:
      return `${multiplier(a, 64)}\\left(${bracket(b)}^2 - ${c * c}\\right)^2`;
    case INVERSE_SQUARE:
      return `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{${bracket(b)}^2}${plus(c)}`;
    case TANGENT:
      return `${multiplier(a, 1)}\\tan\\left(\\frac{\\pi x}{${b}}\\right)${plus(c)}`;
    default:
      return `${multiplier(c, 2)}x ${a > 0 ? '+' : '-'} \\frac{${Math.abs(a)}}{${shifted(b)}}`;
  }
}

function describe(curve) {
  const main = expression(curve.type_id, curve.a, curve.b, curve.c);
  if (!curve.extra_type_id) return `y = ${main}`;

  const extra = expression(curve.extra_type_id, curve.extra_a, curve.extra_b, curve.extra_c);
  return extra.startsWith('-') ? `y = ${main} - ${extra.slice(1)}` : `y = ${main} + ${extra}`;
}

function asymptotes(curve) {
  const { a, b, c } = curve;
  const lines = [];
  const hugsVertical = [HYPERBOLA, SLANTED, INVERSE_SQUARE].includes(curve.type_id);
  if (hugsVertical) lines.push({ kind: 'vertical', input: b });
  if (curve.type_id === TANGENT) {
    for (let input = b / 2 - Math.ceil(LIMIT / b) * b; input < LIMIT; input += b) {
      if (input > -LIMIT) lines.push({ kind: 'vertical', input });
    }
  }

  let tilt = 0;
  if (curve.extra_type_id === LINE) tilt = curve.extra_a / 2;
  else if (curve.extra_type_id) return lines;

  if ([HYPERBOLA, EXPONENTIAL, INVERSE_SQUARE, S_CURVE].includes(curve.type_id)) {
    lines.push({ kind: 'sloped', slope: tilt, start: c });
  }
  if (curve.type_id === S_CURVE) lines.push({ kind: 'sloped', slope: tilt, start: a + c });
  if (curve.type_id === BELL) lines.push({ kind: 'sloped', slope: tilt, start: 0 });
  if (curve.type_id === SLANTED) {
    lines.push({ kind: 'sloped', slope: c / 2 + tilt, start: 0 });
  }
  return lines;
}

function scramble(seed) {
  let value = seed;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) & 0x7fffffff;
}

function numberMaker(seed) {
  let value = scramble(seed);
  return (limit) => {
    value = (Math.imul(value, 1103515245) + 12345) & 0x7fffffff;
    return Math.floor((value / 2147483648) * limit);
  };
}

function dayNumber(date) {
  return Math.floor(Date.parse(date) / 86400000);
}

function todayDate() {
  const now = new Date();
  const two = (number) => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function randomCurve(next, typeId) {
  const between = (low, high) => low + next(high - low + 1);
  const nonZero = (low, high) => {
    let value = 0;
    while (value === 0) value = between(low, high);
    return value;
  };
  const pick = (choices) => choices[next(choices.length)];

  switch (typeId) {
    case LINE:
      return { a: nonZero(-6, 6), b: between(-6, 6), c: 0 };
    case PARABOLA:
      return { a: pick([-4, -2, -1, 1, 2, 4]), b: between(-5, 5), c: between(-8, 8) };
    case V_SHAPE:
      return { a: nonZero(-4, 4), b: between(-5, 5), c: between(-6, 6) };
    case CUBIC:
      return { a: nonZero(-3, 3), b: between(-3, 3), c: pick([4, 5]) };
    case WAVE:
      return { a: between(1, 5), b: between(2, 5), c: between(-4, 4) };
    case CUBE_ROOT:
      return { a: nonZero(-3, 3), b: between(-5, 5), c: between(-5, 5) };
    case EXPONENTIAL:
      return { a: nonZero(-3, 3), b: nonZero(-3, 3), c: between(-6, 6) };
    case HYPERBOLA:
      return { a: nonZero(-6, 6), b: between(-5, 5), c: between(-5, 5) };
    case BELL:
      return { a: pick([-8, -6, -4, 4, 6, 8]), b: between(-5, 5), c: pick([2, 4, 8]) };
    case S_CURVE:
      return { a: pick([-8, -6, -4, 4, 6, 8]), b: between(-4, 4), c: between(-4, 4) };
    case QUARTIC:
      return { a: pick([-4, -2, -1, 1, 2, 4]), b: between(-3, 3), c: pick([2, 3, 4]) };
    case INVERSE_SQUARE:
      return { a: nonZero(-6, 6), b: between(-5, 5), c: between(-5, 5) };
    case TANGENT:
      return { a: pick([-2, -1, 1, 2]), b: pick([7, 8]), c: between(-3, 3) };
    default:
      return { a: pick([-6, -4, -2, 2, 4, 6]), b: between(-4, 4), c: pick([-2, -1, 1, 2]) };
  }
}

const RECIPES_FOR_SLOT = {
  1: [[LINE], [PARABOLA], [V_SHAPE]],
  2: [[CUBIC], [WAVE], [CUBE_ROOT], [EXPONENTIAL], [BELL], [S_CURVE], [QUARTIC], [V_SHAPE, LINE], [CUBE_ROOT, LINE]],
  3: [[HYPERBOLA], [SLANTED], [INVERSE_SQUARE], [TANGENT], [HYPERBOLA, PARABOLA], [HYPERBOLA, V_SHAPE],
    [EXPONENTIAL, LINE], [S_CURVE, LINE]]
};

function randomExtra(next, typeId) {
  const between = (low, high) => low + next(high - low + 1);
  const pick = (choices) => choices[next(choices.length)];

  switch (typeId) {
    case LINE:
      return { extra_a: pick([-3, -2, -1, 1, 2, 3]), extra_b: 0, extra_c: 0 };
    case PARABOLA:
      return { extra_a: pick([-1, 1]), extra_b: between(-3, 3), extra_c: 0 };
    default:
      return { extra_a: pick([-2, -1, 1, 2]), extra_b: between(-3, 3), extra_c: 0 };
  }
}

function curveFromSeed(seed, slot) {
  const next = numberMaker(seed);
  const recipes = RECIPES_FOR_SLOT[slot];
  const [typeId, extraTypeId] = recipes[next(recipes.length)];

  let curve;
  let onScreen = 0;
  while (onScreen < COLUMNS * SHARE_ON_SCREEN) {
    curve = {
      type_id: typeId,
      ...randomCurve(next, typeId),
      extra_type_id: null,
      extra_a: null,
      extra_b: null,
      extra_c: null
    };
    if (extraTypeId) {
      curve = { ...curve, extra_type_id: extraTypeId, ...randomExtra(next, extraTypeId) };
    }
    onScreen = visibleCurve(curve).filter((output) => output !== null).length;
    if (stopsShort(curve)) onScreen = 0;
  }
  return curve;
}

function kindName(curve) {
  return curve.extra_name
    ? `${curve.type_name} + ${curve.extra_name.toLowerCase()}`
    : curve.type_name;
}

function shapeOf(curve) {
  const added = curve.extra_name ? ` It has a ${curve.extra_name.toLowerCase()} added on to it.` : '';
  return `${kindName(curve)}. ${curve.type_description}${added}`;
}

function pastDates() {
  const today = dayNumber(todayDate());
  const dates = [];
  for (let day = today - 1; day >= today - DAYS_OF_HISTORY; day -= 1) {
    dates.push(new Date(day * 86400000).toISOString().slice(0, 10));
  }
  return dates;
}

const TYPES = {
  1: { name: "Straight line", difficulty: 1, description: "Goes up or down by the same amount with every step across." },
  2: { name: "Parabola", difficulty: 1, description: "A smooth U shape, or an upside-down U, with one turning point." },
  3: { name: "V shape", difficulty: 1, description: "Two straight lines meeting at a sharp corner, pointing up or down." },
  4: { name: "Cubic", difficulty: 2, description: "A curve with one hill and one dip, heading off in opposite directions at each end." },
  5: { name: "Wave", difficulty: 2, description: "Rises and falls in a repeating pattern, like ripples." },
  6: { name: "Cube root", difficulty: 2, description: "A sideways S: steep in the middle and flattening out towards both sides." },
  7: { name: "Exponential", difficulty: 2, description: "Almost flat on one side, then shoots away faster and faster on the other." },
  8: { name: "Hyperbola", difficulty: 3, description: "Two separate pieces that hug a vertical line and a flat line without touching them." },
  9: { name: "Slanted hyperbola", difficulty: 3, description: "Two pieces that hug a vertical line and a sloping line." },
  10: { name: "Bell curve", difficulty: 2, description: "A single smooth hump, or dip, that flattens out to nothing on both sides." },
  11: { name: "S-curve", difficulty: 2, description: "It's flat on one side, climbs or drops smoothly in the middle, and then attempts flat again at a new level." },
  12: { name: "Quartic", difficulty: 2, description: "A W shape, or an upside-down W, with two dips and a bump in between." },
  13: { name: "Inverse square", difficulty: 3, description: "Two pieces that both shoot up, or both shoot down, beside a vertical line." },
  14: { name: "Tangent", difficulty: 3, description: "Repeating S shapes, each squeezed between two vertical lines it never touches." }
};

function revealed(curve, accuracy, found, attempts, hints) {
  return {
    accuracy,
    found,
    finished: true,
    score: scoreFor(accuracy, attempts, hints),
    curve: visibleBranches(curve),
    typeName: kindName(curve),
    formula: describe(curve),
    asymptotes: asymptotes(curve)
  };
}

function markAttempt(drawing, curve, attempt, hints) {
  const result = judge(drawing, curve);
  const lastAttempt = attempt === MAX_ATTEMPTS;
  const found = result.found || (result.closeEnough && lastAttempt);
  const finished = found || lastAttempt;
  const reply = finished
    ? revealed(curve, result.accuracy, found, attempt, hints)
    : { accuracy: result.accuracy, found: false, finished: false };
  return {
    ...reply,
    closeEnough: result.closeEnough,
    levels: result.levels,
    nudges: result.nudges,
    missed: result.missed,
    missedRows: result.missedRows
  };
}

function hintFor(curve, number) {
  if (number === 1) return { shape: shapeOf(curve) };
  return { dot: hintDots(curve)[number - 2] };
}

publish({
  COLUMNS, CROSSED, ATTEMPT_PENALTY, HINT_PENALTY, LIMIT, MAX_ATTEMPTS, MAX_HINTS, MOST_POINTS, TOP_SCORE, SHORTEST_STROKE, STEPS_PER_UNIT,
  LINE, PARABOLA, V_SHAPE, CUBIC, WAVE, CUBE_ROOT, EXPONENTIAL, HYPERBOLA, SLANTED,
  BELL, S_CURVE, QUARTIC, INVERSE_SQUARE, TANGENT, TYPES,
  asymptotes, dayNumber, describe, numberMaker, evaluate, exits, hintFor, inputFor, judge, curveFromSeed, markAttempt, revealed,
  hintDots, inkFor, inkUsed, kindName, pastDates, pieces, scoreFor, shapeOf, thinned, todayDate, stopsShort, validDrawing, visibleBranches, visibleCurve, wholeCurve
});
}((api) => {
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.Curves = api;
}));
