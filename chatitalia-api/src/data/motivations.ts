export const MOTIVATIONS: Record<string, string> = {
  morar: 'Morar na Itália',
  cidadania: 'Cidadania italiana',
  viagem: 'Viajar para a Itália',
  trabalho: 'Trabalho ou estudos',
  familia: 'Família e origem italiana',
  prova: 'Prova de proficiência',
  cultura: 'Língua e cultura',
  outro: 'Outro',
};

const OTHER_MAX = 200;

export function parseMotivations(rawIds: unknown, rawOther: unknown): { ids: string[]; other: string } | null {
  if (!Array.isArray(rawIds)) return null;
  const ids = [...new Set(rawIds.map(String))].filter((id) => Object.keys(MOTIVATIONS).includes(id));
  const other = ids.includes('outro') ? String(rawOther ?? '').trim().slice(0, OTHER_MAX) : '';
  if (!ids.length || (ids.includes('outro') && !other)) return null;
  return { ids, other };
}

export function describeMotivations(user: Record<string, any>): string {
  if (!user.motivations?.length) return '—';
  return user.motivations
    .map((id: string) => (id === 'outro' && user.motivationOther ? `Outro (${user.motivationOther})` : MOTIVATIONS[id] ?? id))
    .join(', ');
}
