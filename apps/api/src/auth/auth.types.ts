export type AccountKind = 'patient' | 'clinician';

/** What a verified access token tells us about the caller. */
export interface AuthUser {
  userId: string;
  accountType: AccountKind;
  /** Patient.id for patient accounts, Clinician.id for clinician accounts. */
  profileId: string;
}

export interface AccessTokenPayload {
  sub: string;
  typ: AccountKind;
  pid: string;
}
