export type Verb = {
    verbId: string,
    infinitive: string,
    translation: string,
    auxiliary: 'avere' | 'essere',
    isc: boolean,
    order: number,
    createdAt: string,
    examples?: Record<string, { italian: string, portuguese: string }>
}
