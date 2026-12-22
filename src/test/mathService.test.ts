import { evaluate } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { convertUnitValue, solveMathProblem } from '../services/mathService';

describe('mathService', () => {
  it('solves arithmetic expressions with steps', () => {
    const res = solveMathProblem('(18 * 4) / sqrt(81)');
    expect(res.kind).toBe('expression');
    expect(res.result).toBe('8');
    expect(res.steps.length).toBeGreaterThanOrEqual(2);
  });

  it('solves quadratic equations step by step', () => {
    const res = solveMathProblem('2x^2 - 7x + 3 = 0');
    expect(res.kind).toBe('equation');
    expect(res.result).toContain('3');
    expect(res.result).toContain('0.5');
    expect(res.steps.some((s) => s.includes('Discriminant'))).toBe(true);
  });

  it('computes basic calculus derivatives', () => {
    const res = solveMathProblem('d/dx(3x^4 - 5x^2 + 6x)');
    expect(res.kind).toBe('calculus');
    expect(evaluate(res.result, { x: 2 })).toBe(12 * 8 - 10 * 2 + 6);
  });

  it('returns error state for empty or invalid math', () => {
    const empty = solveMathProblem('   ');
    expect(empty.kind).toBe('error');

    const badEq = solveMathProblem('x = 1 = 2');
    expect(badEq.kind).toBe('error');
  });

  it('converts standard and digital storage units accurately including natural aliases', () => {
    const temp = convertUnitValue(100, 'degC', 'degF');
    expect(temp.result).toBeCloseTo(212, 5);

    const aliasTemp = convertUnitValue(212, 'f', 'c');
    expect(aliasTemp.result).toBeCloseTo(100, 5);

    const data = convertUnitValue(2, 'GB', 'MB');
    expect(data.result).toBe(2048);

    const aliasData = convertUnitValue(512, 'mb', 'gb');
    expect(aliasData.result).toBe(0.5);
  });

  it('solves everyday percentage problems with clear steps', () => {
    expect(solveMathProblem('20% of 450').result).toBe('90');
    expect(solveMathProblem('45 is what % of 180').result).toBe('25%');
    expect(solveMathProblem('increase 500 by 18%').result).toBe('590');
  });
});
