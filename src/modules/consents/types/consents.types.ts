import { consentType, userConsents } from '@/database/schema';

export type ConsentType = (typeof consentType.enumValues)[number];
export type UserConsent = typeof userConsents.$inferSelect;

export interface GrantConsentInput {
    userId: string;
    type: ConsentType;
    version: string;
    ipAddress: string;
    userAgent: string | null;
}

export interface UserConsentsOverview {
    active: UserConsent[];
    history: UserConsent[];
}
