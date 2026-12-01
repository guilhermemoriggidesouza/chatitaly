export type ThemeConsideration = {
    themeId?: string,
    theme?: string,
    considerations: string
}

export type Lesson = {
    name: string,
    lessonId: string,
    finalConsiderations?: string,
    themeIds: string[],
    themeConsiderations?: ThemeConsideration[]
}

export type WhatsSchedule = {
    type: 'verbs' | 'lesson',
    weekDays: number[],
    hour: string
}

export type WhatsConfig = {
    phone: string,
    timezone: string,
    configs: WhatsSchedule[] | null,
}

export type User = {
    userId: string,
    email?: string,
    level: string,
    lessons: Lesson[],
    whatsConfig?: WhatsConfig | null,
    whatsLastSent?: Partial<Record<WhatsSchedule['type'], string>>,
    whatsReadVerbs?: string[],
    premium?: boolean,
    whatsTestAt?: string,
    premiumEnabledAt?: string,
    premiumRequestedAt?: string,
    motivations?: string[],
    motivationOther?: string,
    tutorialSeenAt?: string,
    contactConsentAt?: string,
    premiumCancelRequest?: { reason: string, comment?: string, at: string }
}