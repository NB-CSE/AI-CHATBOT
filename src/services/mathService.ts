import { derivative, evaluate, format, parse, simplify, unit } from 'mathjs';

export interface MathStepResult {
  input: string;
  result: string;
  steps: string[];
  kind: 'equation' | 'expression' | 'calculus' | 'error';
  error?: string;
}

export interface UnitCategory {
  id: string;
  label: string;
  units: { id: string; label: string }[];
}

export interface FormulaItem {
  id: string;
  category: string;
  name: string;
  formula: string;
  explanation: string;
  exampleExpression: string;
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'm', label: 'Meters (m)' },
      { id: 'km', label: 'Kilometers (km)' },
      { id: 'cm', label: 'Centimeters (cm)' },
      { id: 'mm', label: 'Millimeters (mm)' },
      { id: 'inch', label: 'Inches (in)' },
      { id: 'ft', label: 'Feet (ft)' },
      { id: 'yd', label: 'Yards (yd)' },
      { id: 'mi', label: 'Miles (mi)' },
    ],
  },
  {
    id: 'mass',
    label: 'Mass & Weight',
    units: [
      { id: 'kg', label: 'Kilograms (kg)' },
      { id: 'g', label: 'Grams (g)' },
      { id: 'mg', label: 'Milligrams (mg)' },
      { id: 'lb', label: 'Pounds (lb)' },
      { id: 'oz', label: 'Ounces (oz)' },
      { id: 'tonne', label: 'Metric Tonnes (t)' },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'degC', label: 'Celsius (°C)' },
      { id: 'degF', label: 'Fahrenheit (°F)' },
      { id: 'K', label: 'Kelvin (K)' },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      { id: 's', label: 'Seconds (s)' },
      { id: 'min', label: 'Minutes (min)' },
      { id: 'h', label: 'Hours (h)' },
      { id: 'day', label: 'Days (d)' },
      { id: 'week', label: 'Weeks (wk)' },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      { id: 'm/s', label: 'Meters / sec (m/s)' },
      { id: 'km/h', label: 'Kilometers / hr (km/h)' },
      { id: 'mi/h', label: 'Miles / hr (mph)' },
    ],
  },
  {
    id: 'data',
    label: 'Digital Storage',
    units: [
      { id: 'b', label: 'Bits (b)' },
      { id: 'B', label: 'Bytes (B)' },
      { id: 'kB', label: 'Kilobytes (kB)' },
      { id: 'MB', label: 'Megabytes (MB)' },
      { id: 'GB', label: 'Gigabytes (GB)' },
      { id: 'TB', label: 'Terabytes (TB)' },
    ],
  },
];

export const FORMULA_LIBRARY: FormulaItem[] = [
  {
    id: 'f-quad',
    category: 'Algebra',
    name: 'Quadratic Formula',
    formula: 'x = (-b ± √(b² - 4ac)) / (2a)',
    explanation: 'Finds the roots of any quadratic equation ax² + bx + c = 0 where a ≠ 0.',
    exampleExpression: '2x^2 - 7x + 3 = 0',
  },
  {
    id: 'f-pythag',
    category: 'Geometry',
    name: 'Pythagorean Theorem',
    formula: 'c = √(a² + b²)',
    explanation: 'Relates the hypotenuse c to legs a and b of a right-angled triangle.',
    exampleExpression: 'sqrt(3^2 + 4^2)',
  },
  {
    id: 'f-circle',
    category: 'Geometry',
    name: 'Area of a Circle',
    formula: 'A = π × r²',
    explanation: 'Computes surface area inside a circle of radius r.',
    exampleExpression: 'pi * 7^2',
  },
  {
    id: 'f-deriv-power',
    category: 'Calculus',
    name: 'Power Rule (Derivative)',
    formula: 'd/dx (xⁿ) = n · xⁿ⁻¹',
    explanation: 'Differentiates polynomial powers cleanly by bringing down the exponent.',
    exampleExpression: 'd/dx(3x^4 - 5x^2 + 6x - 2)',
  },
  {
    id: 'f-compound',
    category: 'Finance',
    name: 'Compound Interest',
    formula: 'A = P(1 + r/n)^(n·t)',
    explanation: 'Future value A from principal P, annual rate r, compounding frequency n, and years t.',
    exampleExpression: '10000 * (1 + 0.08 / 12)^(12 * 5)',
  },
  {
    id: 'f-kinetic',
    category: 'Physics',
    name: 'Kinetic Energy',
    formula: 'KE = ½ · m · v²',
    explanation: 'Energy possessed by an object of mass m moving at velocity v.',
    exampleExpression: '0.5 * 12 * 15^2',
  },
];

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  return format(n, { precision: 10 });
}

function trySolveEquation(rawInput: string): MathStepResult | null {
  if (!rawInput.includes('=')) return null;
  const parts = rawInput.split('=');
  if (parts.length !== 2) {
    return {
      input: rawInput,
      result: '',
      steps: [],
      kind: 'error',
      error: 'Equations must contain a single "=" sign.',
    };
  }

  const [lhsRaw, rhsRaw] = parts.map((s) => s.trim());
  if (!lhsRaw || !rhsRaw) {
    return {
      input: rawInput,
      result: '',
      steps: [],
      kind: 'error',
      error: 'Both sides of "=" must be non-empty.',
    };
  }

  // Normalize (lhs) - (rhs) = 0 for variable x
  const exprStr = `(${lhsRaw}) - (${rhsRaw})`;
  try {
    const simplified = simplify(exprStr).toString();
    // Sample quadratic f(x) = a*x^2 + b*x + c using f(0), f(1), f(-1), f(2)
    const f = (xVal: number): number => {
      const val = evaluate(exprStr, { x: xVal });
      if (typeof val !== 'number') throw new Error('Expected numeric equation in x');
      return val;
    };

    const f0 = f(0);
    const f1 = f(1);
    const fm1 = f(-1);
    const f2 = f(2);

    const c = f0;
    const a = (f1 + fm1 - 2 * c) / 2;
    const b = (f1 - fm1) / 2;

    // Verify polynomial degree <= 2 against f(2)
    const predictedF2 = a * 4 + b * 2 + c;
    if (Math.abs(predictedF2 - f2) > 1e-6) {
      return {
        input: rawInput,
        result: `${simplified} = 0`,
        steps: [
          `1. Rearrange equation to standard zero form: (${lhsRaw}) - (${rhsRaw}) = 0`,
          `2. Simplified form: ${simplified} = 0`,
          `3. Higher-degree or transcendental equation detected — check symbolic curve or supply a numeric value.`,
        ],
        kind: 'equation',
      };
    }

    const steps: string[] = [
      `1. Rewrite as f(x) = 0: (${lhsRaw}) - (${rhsRaw}) = 0`,
      `2. Simplified expression: ${simplified} = 0`,
    ];

    if (Math.abs(a) < 1e-9) {
      if (Math.abs(b) < 1e-9) {
        const msg = Math.abs(c) < 1e-9 ? 'Infinite solutions (identity 0 = 0)' : 'No solution (contradiction)';
        steps.push(`3. ${msg}`);
        return { input: rawInput, result: msg, steps, kind: 'equation' };
      }
      const root = -c / b;
      steps.push(`3. Linear form ${formatNum(b)}x + (${formatNum(c)}) = 0`);
      steps.push(`4. Isolate x: x = ${formatNum(-c)} / ${formatNum(b)} = ${formatNum(root)}`);
      return {
        input: rawInput,
        result: `x = ${formatNum(root)}`,
        steps,
        kind: 'equation',
      };
    }

    const discriminant = b * b - 4 * a * c;
    steps.push(
      `3. Quadratic coefficients: a = ${formatNum(a)}, b = ${formatNum(b)}, c = ${formatNum(c)}`,
      `4. Discriminant Δ = b² - 4ac = (${formatNum(b)})² - 4(${formatNum(a)})(${formatNum(c)}) = ${formatNum(discriminant)}`,
    );

    if (discriminant > 1e-9) {
      const sqrtD = Math.sqrt(discriminant);
      const x1 = (-b + sqrtD) / (2 * a);
      const x2 = (-b - sqrtD) / (2 * a);
      steps.push(
        `5. Two real roots: x = (-b ± √Δ) / (2a)`,
        `6. x₁ = ${formatNum(x1)},  x₂ = ${formatNum(x2)}`,
      );
      return {
        input: rawInput,
        result: `x₁ = ${formatNum(x1)}, x₂ = ${formatNum(x2)}`,
        steps,
        kind: 'equation',
      };
    }

    if (Math.abs(discriminant) <= 1e-9) {
      const x0 = -b / (2 * a);
      steps.push(`5. Discriminant is 0 → one repeated root: x = -b / (2a) = ${formatNum(x0)}`);
      return {
        input: rawInput,
        result: `x = ${formatNum(x0)}`,
        steps,
        kind: 'equation',
      };
    }

    const real = -b / (2 * a);
    const imag = Math.sqrt(-discriminant) / (2 * a);
    steps.push(
      `5. Δ < 0 → two complex conjugate roots:`,
      `6. x = ${formatNum(real)} ± ${formatNum(Math.abs(imag))}i`,
    );
    return {
      input: rawInput,
      result: `x = ${formatNum(real)} ± ${formatNum(Math.abs(imag))}i`,
      steps,
      kind: 'equation',
    };
  } catch (err) {
    return {
      input: rawInput,
      result: '',
      steps: [],
      kind: 'error',
      error: err instanceof Error ? err.message : 'Unable to parse equation.',
    };
  }
}

export function solveMathProblem(rawInput: string): MathStepResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      input: rawInput,
      result: '',
      steps: [],
      kind: 'error',
      error: 'Enter a mathematical expression, derivative, or equation to solve.',
    };
  }

  // Handle everyday percentage problems ("20% of 450", "45 is what % of 180", "500 + 18%", "increase 500 by 18%")
  const pctOfMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*%\s+of\s+(-?\d+(?:\.\d+)?)\s*\??$/i);
  if (pctOfMatch) {
    const pct = Number(pctOfMatch[1]);
    const base = Number(pctOfMatch[2]);
    const ans = (pct / 100) * base;
    return {
      input: trimmed,
      result: formatNum(ans),
      steps: [
        `1. Convert percentage to decimal: ${pct}% = ${formatNum(pct / 100)}`,
        `2. Multiply by base value: ${formatNum(pct / 100)} × ${base} = ${formatNum(ans)}`,
      ],
      kind: 'expression',
    };
  }

  const whatPctMatch = trimmed.match(
    /^(-?\d+(?:\.\d+)?)\s+(?:is\s+)?what\s*(?:%|percent(?:age)?)\s+of\s+(-?\d+(?:\.\d+)?)\s*\??$/i,
  );
  if (whatPctMatch) {
    const part = Number(whatPctMatch[1]);
    const whole = Number(whatPctMatch[2]);
    if (whole === 0) {
      return { input: trimmed, result: '', steps: [], kind: 'error', error: 'Cannot divide by zero.' };
    }
    const ans = (part / whole) * 100;
    return {
      input: trimmed,
      result: `${formatNum(ans)}%`,
      steps: [
        `1. Compute ratio: ${part} / ${whole} = ${formatNum(part / whole)}`,
        `2. Multiply by 100: ${formatNum(part / whole)} × 100 = ${formatNum(ans)}%`,
      ],
      kind: 'expression',
    };
  }

  const pctChangeMatch = trimmed.match(
    /^(increase|decrease)\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)\s*%\s*\??$/i,
  );
  if (pctChangeMatch) {
    const dir = pctChangeMatch[1].toLowerCase();
    const base = Number(pctChangeMatch[2]);
    const pct = Number(pctChangeMatch[3]);
    const delta = (pct / 100) * base;
    const ans = dir === 'increase' ? base + delta : base - delta;
    return {
      input: trimmed,
      result: formatNum(ans),
      steps: [
        `1. Compute ${pct}% of ${base}: ${formatNum(delta)}`,
        `2. ${dir === 'increase' ? 'Add to' : 'Subtract from'} ${base}: ${base} ${dir === 'increase' ? '+' : '-'} ${formatNum(delta)} = ${formatNum(ans)}`,
      ],
      kind: 'expression',
    };
  }

  // Handle explicit derivative syntax: d/dx(...)
  const derivMatch = trimmed.match(/^d\/d([a-zA-Z])\s*\((.+)\)$/);
  if (derivMatch) {
    const [, variable, inner] = derivMatch;
    try {
      const rawDeriv = derivative(inner, variable);
      const simplifiedDeriv = simplify(rawDeriv);
      return {
        input: trimmed,
        result: simplifiedDeriv.toString(),
        steps: [
          `1. Target expression: f(${variable}) = ${inner}`,
          `2. Apply differentiation rules with respect to ${variable}: ${rawDeriv.toString()}`,
          `3. Simplify result: f'(${variable}) = ${simplifiedDeriv.toString()}`,
        ],
        kind: 'calculus',
      };
    } catch (err) {
      return {
        input: trimmed,
        result: '',
        steps: [],
        kind: 'error',
        error: err instanceof Error ? err.message : 'Invalid derivative expression.',
      };
    }
  }

  // Handle equations containing '='
  if (trimmed.includes('=')) {
    const eqResult = trySolveEquation(trimmed);
    if (eqResult) return eqResult;
  }

  try {
    const node = parse(trimmed);
    const simplified = simplify(node);
    const evaluated = evaluate(trimmed);
    const formatted =
      typeof evaluated === 'number' ? formatNum(evaluated) : String(evaluated);

    const steps = [`1. Parsed input expression: ${node.toString()}`];
    if (simplified.toString() !== node.toString()) {
      steps.push(`2. Symbolic simplification: ${simplified.toString()}`);
      steps.push(`3. Evaluated value: ${formatted}`);
    } else {
      steps.push(`2. Compute exact value following operator precedence: ${formatted}`);
    }

    return {
      input: trimmed,
      result: formatted,
      steps,
      kind: 'expression',
    };
  } catch {
    // Fallback: try symbolic simplify if expression contains free variables like 2x + 3x
    try {
      const simplified = simplify(trimmed);
      const deriv = derivative(trimmed, 'x');
      return {
        input: trimmed,
        result: simplified.toString(),
        steps: [
          `1. Symbolic expression detected: ${trimmed}`,
          `2. Simplified algebraic form: ${simplified.toString()}`,
          `3. Derivative w.r.t. x: ${simplify(deriv).toString()}`,
        ],
        kind: 'calculus',
      };
    } catch (err) {
      return {
        input: trimmed,
        result: '',
        steps: [],
        kind: 'error',
        error: err instanceof Error ? err.message : 'Could not evaluate expression.',
      };
    }
  }
}

const UNIT_ALIAS_MAP: Record<string, string> = {
  c: 'degC',
  '°c': 'degC',
  celsius: 'degC',
  f: 'degF',
  '°f': 'degF',
  fahrenheit: 'degF',
  k: 'K',
  kelvin: 'K',
  kb: 'kB',
  mb: 'MB',
  gb: 'GB',
  tb: 'TB',
  byte: 'B',
  bytes: 'B',
  bit: 'b',
  bits: 'b',
  mph: 'mi/h',
  kmph: 'km/h',
  kph: 'km/h',
  meter: 'm',
  meters: 'm',
  kilometer: 'km',
  kilometers: 'km',
  kilogram: 'kg',
  kilograms: 'kg',
  pound: 'lb',
  pounds: 'lb',
  lbs: 'lb',
  feet: 'ft',
  inches: 'inch',
  hour: 'h',
  hours: 'h',
  hr: 'h',
  hrs: 'h',
  minute: 'min',
  minutes: 'min',
  mins: 'min',
  second: 's',
  seconds: 's',
  secs: 's',
};

export function normalizeUnitAlias(raw: string): string {
  const cleaned = raw.trim().replace(/^°/, 'deg');
  return UNIT_ALIAS_MAP[cleaned.toLowerCase()] ?? cleaned;
}

export function convertUnitValue(
  value: number,
  fromUnit: string,
  toUnit: string,
): { result: number; formatted: string } {
  if (!Number.isFinite(value)) {
    throw new Error('Please enter a valid finite number.');
  }

  const fromNorm = normalizeUnitAlias(fromUnit);
  const toNorm = normalizeUnitAlias(toUnit);

  // Explicit byte/bit conversions with clean binary factors when mathjs aliases differ
  const dataFactorsInBytes: Record<string, number> = {
    b: 1 / 8,
    B: 1,
    kB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
  };

  if (fromNorm in dataFactorsInBytes && toNorm in dataFactorsInBytes) {
    const bytes = value * dataFactorsInBytes[fromNorm];
    const converted = bytes / dataFactorsInBytes[toNorm];
    return {
      result: converted,
      formatted: formatNum(converted),
    };
  }

  const converted = unit(value, fromNorm).toNumber(toNorm);
  return {
    result: converted,
    formatted: formatNum(converted),
  };
}
