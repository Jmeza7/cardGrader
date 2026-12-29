import { RARITIES, type Rarity } from '@card-grader/core';

/** Rarity name with one to five filled marks. */
export function RarityLabel({ rarity }: { rarity: Rarity }) {
  const level = RARITIES.indexOf(rarity);
  return (
    <span className="rarity">
      <svg viewBox="0 0 38 10" width="38" height="10" aria-hidden="true">
        {RARITIES.map((name, index) => (
          <rect key={name} x={index * 8} width="5" height="10" rx="1" className={index <= level ? 'on' : 'off'} />
        ))}
      </svg>
      {rarity}
    </span>
  );
}
