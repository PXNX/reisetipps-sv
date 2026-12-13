import { describe, expect, it } from 'vitest';
import { sheetStack } from './sheetStack.svelte';

describe('sheetStack', () => {
	it('reports depth in open order and only the top sheet as top', () => {
		const first = Symbol('first');
		const second = Symbol('second');
		const d0 = sheetStack.depth;
		expect(sheetStack.push(first)).toBe(d0);
		expect(sheetStack.push(second)).toBe(d0 + 1);
		expect(sheetStack.isTop(first)).toBe(false);
		expect(sheetStack.isTop(second)).toBe(true);
		sheetStack.remove(second);
		expect(sheetStack.isTop(first)).toBe(true);
		sheetStack.remove(first);
		expect(sheetStack.depth).toBe(d0);
	});

	it('ignores removing a sheet that is not open', () => {
		const ghost = Symbol('ghost');
		const before = sheetStack.depth;
		sheetStack.remove(ghost);
		expect(sheetStack.depth).toBe(before);
	});
});
