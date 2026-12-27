export type Card = { color: 'gold' | 'blue'; shape: 'circle' | 'triangle' };
export type Team = 'Moon' | 'Star';
export type Example = Card & { team: Team };
export const firstExamples: Example[] = [
  { color: 'gold', shape: 'circle', team: 'Moon' },
  { color: 'blue', shape: 'triangle', team: 'Star' },
];
export const newExample: Example = { color: 'gold', shape: 'triangle', team: 'Star' };
export const testCard: Card = { color: 'blue', shape: 'circle' };

// A deliberately small learning model: fit two candidate rules, then use the
// more accurate one. Color wins a tie so the initial shortcut is reproducible.
export function learn(examples: readonly Example[]) {
  function fit(feature: keyof Card) {
    const predict = (card: Card): Team => {
      const matches = examples.filter(e => e[feature] === card[feature]);
      return matches.filter(e => e.team === 'Star').length > matches.length / 2 ? 'Star' : 'Moon';
    };
    return { feature, predict, score: examples.filter(e => predict(e) === e.team).length };
  }
  const color = fit('color'), shape = fit('shape');
  return shape.score > color.score ? shape : color;
}
