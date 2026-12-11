import { useState } from 'react';
import { ArrowLeftRight, BookOpen, Calculator, Sigma } from 'lucide-react';
import {
  convertUnitValue,
  FORMULA_LIBRARY,
  MathStepResult,
  solveMathProblem,
  UNIT_CATEGORIES,
} from '../services/mathService';

const KEYPAD_BUTTONS = [
  '(',
  ')',
  '^',
  'sqrt(',
  'sin(',
  'cos(',
  'pi',
  'd/dx(',
  '7',
  '8',
  '9',
  '/',
  '4',
  '5',
  '6',
  '*',
  '1',
  '2',
  '3',
  '-',
  '0',
  '.',
  'x',
  '+',
];

export function MathUnitsView() {
  const [expression, setExpression] = useState('2x^2 - 7x + 3 = 0');
  const [solution, setSolution] = useState<MathStepResult>(() =>
    solveMathProblem('2x^2 - 7x + 3 = 0'),
  );

  const [categoryId, setCategoryId] = useState(UNIT_CATEGORIES[0].id);
  const activeCategory = UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0];
  const [fromUnit, setFromUnit] = useState(activeCategory.units[0].id);
  const [toUnit, setToUnit] = useState(activeCategory.units[1].id);
  const [unitInput, setUnitInput] = useState('10');

  const handleCategoryChange = (nextId: string) => {
    setCategoryId(nextId);
    const cat = UNIT_CATEGORIES.find((c) => c.id === nextId) ?? UNIT_CATEGORIES[0];
    setFromUnit(cat.units[0].id);
    setToUnit(cat.units[1]?.id ?? cat.units[0].id);
  };

  let conversionDisplay = '';
  let conversionError = '';
  try {
    const num = Number(unitInput);
    if (unitInput.trim() === '' || Number.isNaN(num)) {
      conversionError = 'Enter a numeric value to convert.';
    } else {
      const res = convertUnitValue(num, fromUnit, toUnit);
      conversionDisplay = `${unitInput} ${fromUnit} = ${res.formatted} ${toUnit}`;
    }
  } catch (err) {
    conversionError = err instanceof Error ? err.message : 'Conversion failed.';
  }

  const runSolve = (expr = expression) => {
    setSolution(solveMathProblem(expr));
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Math & Units Assistant</h1>
          <p className="page-subtitle">
            Step-by-step algebra, equations, basic calculus derivatives, scientific calculations, unit conversions, and formulas.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={18} /> Step-by-Step Math Solver
          </h3>

          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              aria-label="Math expression or equation"
              className="input"
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runSolve();
              }}
              placeholder="e.g. 2x^2 - 7x + 3 = 0, d/dx(3x^4 - 5x^2), sqrt(144) + 8*3"
            />
            <button type="button" className="btn btn-primary" onClick={() => runSolve()}>
              Solve
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {['2x^2 - 7x + 3 = 0', '3x + 12 = 27', 'd/dx(3x^4 - 5x^2 + 6x)', '(18 * 4) / sqrt(81)'].map(
              (sample) => (
                <button
                  key={sample}
                  type="button"
                  className="smart-chip"
                  onClick={() => {
                    setExpression(sample);
                    runSolve(sample);
                  }}
                >
                  {sample}
                </button>
              ),
            )}
          </div>

          <div className="keypad-grid">
            {KEYPAD_BUTTONS.map((token) => (
              <button
                key={token}
                type="button"
                className="btn btn-sm"
                style={{ justifyContent: 'center', fontFamily: 'var(--font-mono)' }}
                onClick={() => setExpression((prev) => `${prev}${token}`)}
              >
                {token}
              </button>
            ))}
          </div>

          {solution.kind === 'error' ? (
            <div className="status-banner error" style={{ marginTop: 14, marginBottom: 0 }}>
              {solution.error}
            </div>
          ) : (
            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Result</div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-hover)',
                  marginBottom: 10,
                }}
              >
                {solution.result}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                Step-by-Step Breakdown
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13 }}>
                {solution.steps.map((step, i) => (
                  <div key={i} style={{ color: 'var(--text-secondary)' }}>
                    {step}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ArrowLeftRight size={18} /> Unit Converter
          </h3>

          <div className="field">
            <label htmlFor="unit-category">Measurement Category</label>
            <select
              id="unit-category"
              className="select"
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              {UNIT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="unit-value">Value</label>
            <input
              id="unit-value"
              type="number"
              className="input"
              value={unitInput}
              onChange={(e) => setUnitInput(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'end' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="from-unit">From</label>
              <select
                id="from-unit"
                className="select"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
              >
                {activeCategory.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="icon-btn"
              aria-label="Swap units"
              onClick={() => {
                setFromUnit(toUnit);
                setToUnit(fromUnit);
              }}
            >
              <ArrowLeftRight size={15} />
            </button>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="to-unit">To</label>
              <select
                id="to-unit"
                className="select"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
              >
                {activeCategory.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              padding: 14,
              borderRadius: 12,
              background: 'var(--accent-soft)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            {conversionError || conversionDisplay}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={18} /> Interactive Formula Reference
        </h3>
        <div className="grid-3">
          {FORMULA_LIBRARY.map((item) => (
            <div
              key={item.id}
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <span className="badge badge-accent">{item.category}</span>
                <div style={{ fontWeight: 700, marginTop: 6 }}>{item.name}</div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13.5,
                    color: 'var(--accent-hover)',
                    margin: '6px 0',
                  }}
                >
                  {item.formula}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{item.explanation}</div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setExpression(item.exampleExpression);
                  runSolve(item.exampleExpression);
                }}
              >
                <Sigma size={13} /> Try Example
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
