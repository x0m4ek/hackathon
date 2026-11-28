import { describe, expect, it } from 'vitest';
import { delta } from '@/features/admin/pages/dashboard/delta';

describe('delta', () => {
  it('is the percent change against the previous period', () => {
    expect(delta(15, 10)).toEqual({ direction: 'up', label: '+50%' });
    expect(delta(5, 10)).toEqual({ direction: 'down', label: '−50%' });
    expect(delta(10, 10)).toEqual({ direction: 'flat', label: '0%' });
  });

  it('says "new" when there was nothing before', () => {
    expect(delta(3, 0)).toEqual({ direction: 'up', label: 'new' });
  });

  it('has nothing to compare for all time or an empty pair', () => {
    expect(delta(3, null)).toBeNull();
    expect(delta(0, 0)).toBeNull();
  });
});
