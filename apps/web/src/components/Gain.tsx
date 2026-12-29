import { formatGain } from '../format.ts';

export function Gain({ cents }: { cents: number }) {
  return <span className={cents > 0 ? 'gain' : cents < 0 ? 'loss' : undefined}>{formatGain(cents)}</span>;
}
