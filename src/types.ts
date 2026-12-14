export type AppMode = 'live' | 'demo';

export type MembershipTier = 'free' | 'silver' | 'gold' | 'diamond';

export type RedemptionCategory =
  | 'google_gift_card'
  | 'free_fire_diamonds'
  | 'bgmi_uc'
  | 'weekly_membership'
  | 'monthly_membership';

export interface AvatarConfig {
  gender: 'female' | 'male';
  hairStyle: string;
  hairColor: string;
  outfit: string;
  accessory: string;
  bgStyle: string;
  frameStyle: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  walletBalance: number;
  rewardBalance: number;
  totalEarnings: number;
  membershipTier: MembershipTier;
  membershipExpiresAt?: string;
  streakDays: number;
  lastCheckInDate?: string;
  lastSpinDate?: string;
  referralCode: string;
  referredBy?: string;
  isSuspended: boolean;
  avatarConfig: AvatarConfig;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  membershipTier: MembershipTier;
  totalEarnings: number;
  referralCount: number;
  referralCode: string;
  badges: string[];
  avatarConfig: AvatarConfig;
  isPublic: boolean;
  updatedAt?: unknown;
}

export interface DatasetListing {
  id: string;
  title: string;
  category: string;
  buyerOrg: string;
  description: string;
  requirements: string;
  payoutInr: number;
  minTier: MembershipTier;
  isActive: boolean;
  createdAt?: unknown;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  listingId: string;
  submissionId: string;
  consentText: string;
  accepted: boolean;
  consentedAt?: unknown;
}

export interface DatasetSubmission {
  id: string;
  userId: string;
  listingId: string;
  consentId: string;
  listingTitle: string;
  category: string;
  summary: string;
  recordCount: number;
  payoutInr: number;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  reviewNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SurveyQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  type: 'free' | 'paid' | 'vip';
  minTier: MembershipTier;
  rewardInr: number;
  estimatedMinutes: number;
  questions: SurveyQuestion[];
  isActive: boolean;
  createdAt?: unknown;
}

export interface SurveySubmission {
  id: string;
  userId: string;
  surveyId: string;
  surveyTitle: string;
  answers: string[];
  rewardInr: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MembershipPlan {
  id: MembershipTier;
  name: string;
  audience: string;
  monthlyPriceInr: number;
  rewardMultiplier: number;
  dailySpins: number;
  withdrawalFeePct: number;
  benefits: string[];
  isActive: boolean;
}

export interface DepositRequest {
  id: string;
  userId: string;
  amountInr: number;
  utrRef: string;
  gatewaySessionId: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  grossAmountInr: number;
  feeInr: number;
  netAmountInr: number;
  destinationLabel: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RedemptionOrder {
  id: string;
  userId: string;
  catalogId: string;
  category: RedemptionCategory;
  itemName: string;
  costInr: number;
  targetAccountId: string;
  deliveryCode: string;
  status: 'delivered' | 'processing' | 'failed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LedgerTransaction {
  id: string;
  userId: string;
  type:
    | 'deposit_request'
    | 'deposit_credit'
    | 'withdrawal_request'
    | 'dataset_payout'
    | 'survey_reward'
    | 'daily_checkin'
    | 'spin_reward'
    | 'referral_bonus'
    | 'redemption'
    | 'membership_purchase';
  amountInr: number;
  direction: 'credit' | 'debit';
  status: 'pending' | 'completed' | 'rejected';
  description: string;
  referenceId?: string;
  createdAt?: unknown;
}

export interface PlatformEvent {
  id: string;
  title: string;
  cadence: 'daily' | 'weekly' | 'mission';
  description: string;
  rewardPoints: number;
  isActive: boolean;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredDisplayName: string;
  referralCode: string;
  rewardInr: number;
  status: 'pending' | 'credited';
  createdAt?: unknown;
}

export interface RedeemCatalogItem {
  id: string;
  category: RedemptionCategory;
  name: string;
  subtitle: string;
  costInr: number;
  targetLabel: string;
  targetPlaceholder: string;
  badgeText: string;
}

// Validation constants synchronized with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  UTR_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 64,
  SUMMARY_MIN: 10,
  SUMMARY_MAX: 1000,
  UTR_MIN: 6,
  UTR_MAX: 36,
  MIN_DEPOSIT_INR: 10,
  MAX_DEPOSIT_INR: 100000,
  MIN_WITHDRAWAL_INR: 100,
  MAX_WITHDRAWAL_INR: 100000,
};
