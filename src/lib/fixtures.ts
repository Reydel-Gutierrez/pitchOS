/** Circle-method round robin. Returns rounds of [home, away] pairs. */
export function roundRobin<T>(items: T[], doubleRound = false): [T, T][][] {
  const list: (T | null)[] = [...items];
  if (list.length < 2) return [];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: [T, T][][] = [];
  const arr = [...list];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [T, T][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a === null || b === null) continue;
      // alternate home/away so teams don't always play at home
      pairs.push((r + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    // rotate all but first
    arr.splice(1, 0, arr.pop()!);
  }
  if (doubleRound) {
    const second = rounds.map((pairs) => pairs.map(([h, a]) => [a, h] as [T, T]));
    return [...rounds, ...second];
  }
  return rounds;
}
