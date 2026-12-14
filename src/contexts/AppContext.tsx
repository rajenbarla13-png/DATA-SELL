import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  facebookProvider,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_MEMBERSHIP_PLANS,
  STARTER_DATASET_LISTINGS,
  STARTER_EVENTS,
  STARTER_SURVEYS,
} from '../data/catalog';
import {
  AppMode,
  AvatarConfig,
  ConsentRecord,
  DatasetListing,
  DatasetSubmission,
  DepositRequest,
  LedgerTransaction,
  MembershipPlan,
  MembershipTier,
  PlatformEvent,
  PublicProfile,
  RedeemCatalogItem,
  RedemptionOrder,
  ReferralRecord,
  Survey,
  SurveySubmission,
  UserAccount,
  WithdrawalRequest,
} from '../types';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isEmailVerified: boolean;
  isAdmin: boolean;
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  enterDemoSandbox: () => void;
  loadingData: boolean;
  notice: { type: 'success' | 'error' | 'info'; text: string } | null;
  clearNotice: () => void;
  showNotice: (type: 'success' | 'error' | 'info', text: string) => void;

  // Auth Actions
  loginWithGoogle: () => Promise<void>;
  loginWithFacebook: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (name: string, email: string, pass: string, referralCode?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerification: () => Promise<void>;
  logout: () => Promise<void>;

  // Active State (Live Firestore or Demo Sandbox)
  account: UserAccount | null;
  listings: DatasetListing[];
  submissions: DatasetSubmission[];
  consents: ConsentRecord[];
  surveys: Survey[];
  surveySubmissions: SurveySubmission[];
  plans: MembershipPlan[];
  events: PlatformEvent[];
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  redemptions: RedemptionOrder[];
  transactions: LedgerTransaction[];
  referrals: ReferralRecord[];
  leaderboard: PublicProfile[];

  // Admin Collections (populated when isAdmin)
  adminUsers: UserAccount[];
  adminDeposits: DepositRequest[];
  adminWithdrawals: WithdrawalRequest[];
  adminSubmissions: DatasetSubmission[];
  adminSurveySubmissions: SurveySubmission[];
  adminConsents: ConsentRecord[];

  // User Actions
  reloadLiveState: () => Promise<void>;
  saveProfileAndAvatar: (displayName: string, avatarConfig: AvatarConfig) => Promise<void>;
  claimDailyCheckIn: () => Promise<void>;
  claimSpinReward: (basePrizeInr: number) => Promise<number>;
  submitDatasetWithConsent: (
    listing: DatasetListing,
    summary: string,
    recordCount: number,
    consentText: string,
    payoutInrOverride?: number,
  ) => Promise<void>;
  withdrawPendingDataset: (submissionId: string) => Promise<void>;
  submitSurveyAnswers: (survey: Survey, answers: string[]) => Promise<void>;
  createDepositRequest: (amountInr: number, utrRef: string, gatewaySessionId: string) => Promise<void>;
  createWithdrawalRequest: (grossAmountInr: number, destinationLabel: string) => Promise<void>;
  redeemCatalogItem: (item: RedeemCatalogItem, targetAccountId: string) => Promise<RedemptionOrder>;
  upgradeMembership: (plan: MembershipPlan) => Promise<void>;

  // Admin Actions
  adminSeedStarterCatalog: () => Promise<void>;
  adminReviewDeposit: (deposit: DepositRequest, approve: boolean, note?: string) => Promise<void>;
  adminReviewWithdrawal: (withdrawal: WithdrawalRequest, approve: boolean, note?: string) => Promise<void>;
  adminReviewSubmission: (
    submission: DatasetSubmission,
    decision: 'paid' | 'rejected',
    note?: string,
  ) => Promise<void>;
  adminReviewSurveySubmission: (sub: SurveySubmission, approve: boolean) => Promise<void>;
  adminToggleUserSuspend: (target: UserAccount) => Promise<void>;
  adminGrantAdmin: (target: UserAccount) => Promise<void>;
  adminSaveListing: (listing: Omit<DatasetListing, 'createdAt'>) => Promise<void>;
  adminSaveSurvey: (survey: Omit<Survey, 'createdAt'>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

const INITIAL_DEMO_ACCOUNT: UserAccount = {
  uid: 'demo_sandbox_user',
  email: 'sandbox@datasellpro.demo',
  displayName: 'Sakura Explorer (Demo)',
  role: 'user',
  walletBalance: 1250,
  rewardBalance: 180,
  totalEarnings: 1430,
  membershipTier: 'silver',
  streakDays: 3,
  referralCode: 'DSP-DEMO99',
  isSuspended: false,
  avatarConfig: DEFAULT_AVATAR_CONFIG,
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [mode, setMode] = useState<AppMode>('live');
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [pendingReferralCode, setPendingReferralCode] = useState<string>('');

  // Live Firestore states
  const [liveAccount, setLiveAccount] = useState<UserAccount | null>(null);
  const [liveListings, setLiveListings] = useState<DatasetListing[]>([]);
  const [liveSubmissions, setLiveSubmissions] = useState<DatasetSubmission[]>([]);
  const [liveConsents, setLiveConsents] = useState<ConsentRecord[]>([]);
  const [liveSurveys, setLiveSurveys] = useState<Survey[]>([]);
  const [liveSurveySubmissions, setLiveSurveySubmissions] = useState<SurveySubmission[]>([]);
  const [livePlans, setLivePlans] = useState<MembershipPlan[]>(DEFAULT_MEMBERSHIP_PLANS);
  const [liveEvents, setLiveEvents] = useState<PlatformEvent[]>([]);
  const [liveDeposits, setLiveDeposits] = useState<DepositRequest[]>([]);
  const [liveWithdrawals, setLiveWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [liveRedemptions, setLiveRedemptions] = useState<RedemptionOrder[]>([]);
  const [liveTransactions, setLiveTransactions] = useState<LedgerTransaction[]>([]);
  const [liveReferrals, setLiveReferrals] = useState<ReferralRecord[]>([]);
  const [liveLeaderboard, setLiveLeaderboard] = useState<PublicProfile[]>([]);

  // Admin states
  const [adminUsers, setAdminUsers] = useState<UserAccount[]>([]);
  const [adminDeposits, setAdminDeposits] = useState<DepositRequest[]>([]);
  const [adminWithdrawals, setAdminWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [adminSubmissions, setAdminSubmissions] = useState<DatasetSubmission[]>([]);
  const [adminSurveySubmissions, setAdminSurveySubmissions] = useState<SurveySubmission[]>([]);
  const [adminConsents, setAdminConsents] = useState<ConsentRecord[]>([]);

  // Isolated Demo Sandbox states
  const [demoAccount, setDemoAccount] = useState<UserAccount>(INITIAL_DEMO_ACCOUNT);
  const [demoSubmissions, setDemoSubmissions] = useState<DatasetSubmission[]>([]);
  const [demoConsents, setDemoConsents] = useState<ConsentRecord[]>([]);
  const [demoSurveySubmissions, setDemoSurveySubmissions] = useState<SurveySubmission[]>([]);
  const [demoDeposits, setDemoDeposits] = useState<DepositRequest[]>([]);
  const [demoWithdrawals, setDemoWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [demoRedemptions, setDemoRedemptions] = useState<RedemptionOrder[]>([]);
  const [demoTransactions, setDemoTransactions] = useState<LedgerTransaction[]>([
    {
      id: 'demo_tx_init',
      userId: 'demo_sandbox_user',
      type: 'dataset_payout',
      amountInr: 1250,
      direction: 'credit',
      status: 'completed',
      description: 'Simulated Demo Sandbox Starting Balance (Not Real Money)',
      createdAt: new Date().toISOString(),
    },
  ]);

  const showNotice = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setNotice({ type, text });
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const isEmailVerified = Boolean(firebaseUser?.emailVerified);
  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      (firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL || isAdminDoc),
  );

  const ensureUserProfile = useCallback(
    async (user: User) => {
      if (!user.emailVerified) return;
      const uid = user.uid;
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const batch = writeBatch(db);
          const cleanName = (user.displayName || user.email?.split('@')[0] || 'Contributor').slice(0, 64);
          const refCode = `DSP-${uid.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}`;

          const newAccount: Record<string, unknown> = {
            uid,
            email: user.email || `${uid}@users.local`,
            displayName: cleanName,
            role: 'user',
            walletBalance: 0,
            rewardBalance: 0,
            totalEarnings: 0,
            membershipTier: 'free',
            streakDays: 0,
            referralCode: refCode,
            isSuspended: false,
            avatarConfig: DEFAULT_AVATAR_CONFIG,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (pendingReferralCode.trim()) {
            newAccount.referredBy = pendingReferralCode.trim().toUpperCase().slice(0, 24);
          }
          batch.set(userRef, newAccount);

          const pubRef = doc(db, 'publicProfiles', uid);
          batch.set(pubRef, {
            uid,
            displayName: cleanName,
            membershipTier: 'free',
            totalEarnings: 0,
            referralCount: 0,
            referralCode: refCode,
            badges: ['Verified Contributor'],
            avatarConfig: DEFAULT_AVATAR_CONFIG,
            isPublic: true,
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        }

        const adminSnap = await getDoc(doc(db, 'admins', uid));
        setIsAdminDoc(adminSnap.exists());
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [pendingReferralCode],
  );

  const loadLiveState = useCallback(async () => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    setLoadingData(true);
    try {
      await ensureUserProfile(firebaseUser);

      const [
        userSnap,
        listingsSnap,
        submissionsSnap,
        consentsSnap,
        surveysSnap,
        surveySubsSnap,
        plansSnap,
        eventsSnap,
        depositsSnap,
        withdrawalsSnap,
        redemptionsSnap,
        txSnap,
        referralsSnap,
        leaderboardSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'users', uid)),
        getDocs(query(collection(db, 'datasetListings'), where('isActive', '==', true), limit(40))),
        getDocs(query(collection(db, 'datasetSubmissions'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'consents'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'surveys'), where('isActive', '==', true), limit(30))),
        getDocs(query(collection(db, 'surveySubmissions'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'membershipPlans'), where('isActive', '==', true), limit(10))),
        getDocs(query(collection(db, 'events'), where('isActive', '==', true), limit(20))),
        getDocs(query(collection(db, 'depositRequests'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'withdrawals'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'redemptions'), where('userId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'transactions'), where('userId', '==', uid), limit(60))),
        getDocs(query(collection(db, 'referrals'), where('referrerId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'publicProfiles'), where('isPublic', '==', true), orderBy('totalEarnings', 'desc'), limit(20))),
      ]);

      if (userSnap.exists()) {
        setLiveAccount(userSnap.data() as UserAccount);
      }
      setLiveListings(listingsSnap.docs.map((d) => d.data() as DatasetListing));
      setLiveSubmissions(submissionsSnap.docs.map((d) => d.data() as DatasetSubmission));
      setLiveConsents(consentsSnap.docs.map((d) => d.data() as ConsentRecord));
      setLiveSurveys(surveysSnap.docs.map((d) => d.data() as Survey));
      setLiveSurveySubmissions(surveySubsSnap.docs.map((d) => d.data() as SurveySubmission));
      if (!plansSnap.empty) {
        const order: Record<string, number> = { free: 0, silver: 1, gold: 2, diamond: 3 };
        const sortedPlans = plansSnap.docs
          .map((d) => d.data() as MembershipPlan)
          .sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9));
        setLivePlans(sortedPlans);
      } else {
        setLivePlans(DEFAULT_MEMBERSHIP_PLANS);
      }
      setLiveEvents(eventsSnap.docs.map((d) => d.data() as PlatformEvent));
      setLiveDeposits(depositsSnap.docs.map((d) => d.data() as DepositRequest));
      setLiveWithdrawals(withdrawalsSnap.docs.map((d) => d.data() as WithdrawalRequest));
      setLiveRedemptions(redemptionsSnap.docs.map((d) => d.data() as RedemptionOrder));
      setLiveTransactions(txSnap.docs.map((d) => d.data() as LedgerTransaction));
      setLiveReferrals(referralsSnap.docs.map((d) => d.data() as ReferralRecord));
      setLiveLeaderboard(leaderboardSnap.docs.map((d) => d.data() as PublicProfile));

      const adminActive = firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL || isAdminDoc;
      if (adminActive) {
        const [aUsers, aDeps, aWds, aSubs, aSrvs, aCons] = await Promise.all([
          getDocs(query(collection(db, 'users'), limit(50))),
          getDocs(query(collection(db, 'depositRequests'), limit(50))),
          getDocs(query(collection(db, 'withdrawals'), limit(50))),
          getDocs(query(collection(db, 'datasetSubmissions'), limit(50))),
          getDocs(query(collection(db, 'surveySubmissions'), limit(50))),
          getDocs(query(collection(db, 'consents'), limit(50))),
        ]);
        setAdminUsers(aUsers.docs.map((d) => d.data() as UserAccount));
        setAdminDeposits(aDeps.docs.map((d) => d.data() as DepositRequest));
        setAdminWithdrawals(aWds.docs.map((d) => d.data() as WithdrawalRequest));
        setAdminSubmissions(aSubs.docs.map((d) => d.data() as DatasetSubmission));
        setAdminSurveySubmissions(aSrvs.docs.map((d) => d.data() as SurveySubmission));
        setAdminConsents(aCons.docs.map((d) => d.data() as ConsentRecord));
      }
    } catch (err) {
      console.error('Error loading Firestore state:', err);
      showNotice('error', err instanceof Error ? err.message : 'Unable to sync account records.');
    } finally {
      setLoadingData(false);
    }
  }, [ensureUserProfile, firebaseUser, isAdminDoc, showNotice]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setLiveAccount(null);
        setIsAdminDoc(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (authReady && firebaseUser && firebaseUser.emailVerified && mode === 'live') {
      void loadLiveState();
    }
  }, [authReady, firebaseUser, mode, loadLiveState]);

  const enterDemoSandbox = useCallback(() => {
    setMode('demo');
    showNotice('info', 'Switched to Demo Sandbox Mode. Simulated balances do not affect Live Firestore accounts.');
  }, [showNotice]);

  // Auth Handlers
  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setMode('live');
  }, []);

  const loginWithFacebook = useCallback(async () => {
    await signInWithPopup(auth, facebookProvider);
    setMode('live');
  }, []);

  const loginWithEmail = useCallback(async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), pass);
    setMode('live');
  }, []);

  const signupWithEmail = useCallback(
    async (name: string, email: string, pass: string, referralCode?: string) => {
      if (referralCode) setPendingReferralCode(referralCode);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 64) });
      await sendEmailVerification(cred.user);
      setMode('live');
    },
    [],
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerification = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setFirebaseUser({ ...auth.currentUser } as User);
      if (auth.currentUser.emailVerified) {
        await loadLiveState();
      }
    }
  }, [loadLiveState]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setMode('live');
  }, []);

  // Active exposed collections depending on Demo vs Live mode
  const account = mode === 'demo' ? demoAccount : liveAccount;
  const listings =
    mode === 'demo'
      ? STARTER_DATASET_LISTINGS.map((l) => ({ ...l, createdAt: new Date().toISOString() }))
      : liveListings;
  const submissions = mode === 'demo' ? demoSubmissions : liveSubmissions;
  const consents = mode === 'demo' ? demoConsents : liveConsents;
  const surveys =
    mode === 'demo'
      ? STARTER_SURVEYS.map((s) => ({ ...s, createdAt: new Date().toISOString() }))
      : liveSurveys;
  const surveySubmissions = mode === 'demo' ? demoSurveySubmissions : liveSurveySubmissions;
  const plans = mode === 'demo' ? DEFAULT_MEMBERSHIP_PLANS : livePlans;
  const events = mode === 'demo' ? STARTER_EVENTS : liveEvents;
  const deposits = mode === 'demo' ? demoDeposits : liveDeposits;
  const withdrawals = mode === 'demo' ? demoWithdrawals : liveWithdrawals;
  const redemptions = mode === 'demo' ? demoRedemptions : liveRedemptions;
  const transactions = mode === 'demo' ? demoTransactions : liveTransactions;
  const referrals = mode === 'demo' ? [] : liveReferrals;
  const leaderboard = mode === 'demo' ? [] : liveLeaderboard;

  // Save Profile & Avatar
  const saveProfileAndAvatar = useCallback(
    async (displayName: string, avatarConfig: AvatarConfig) => {
      const cleanName = displayName.trim().slice(0, 64);
      if (!cleanName) throw new Error('Display name is required.');

      if (mode === 'demo') {
        setDemoAccount((prev) => ({ ...prev, displayName: cleanName, avatarConfig }));
        showNotice('success', 'Demo Sandbox avatar & profile updated.');
        return;
      }

      if (!firebaseUser || !account) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          displayName: cleanName,
          avatarConfig,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'publicProfiles', uid), {
          displayName: cleanName,
          avatarConfig,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', 'Profile and anime avatar saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  // Daily Check-in
  const claimDailyCheckIn = useCallback(async () => {
    if (!account) throw new Error('Account not loaded.');
    const today = todayKey();
    if (account.lastCheckInDate === today) {
      throw new Error('Daily check-in already claimed today.');
    }

    const activePlan = plans.find((p) => p.id === account.membershipTier) || plans[0];
    const amount = Math.min(100, Math.round(15 * (activePlan?.rewardMultiplier || 1)));
    const nextStreak = account.streakDays + 1;

    if (mode === 'demo') {
      setDemoAccount((prev) => ({
        ...prev,
        rewardBalance: prev.rewardBalance + amount,
        streakDays: nextStreak,
        lastCheckInDate: today,
      }));
      setDemoTransactions((prev) => [
        {
          id: makeId('demo_tx'),
          userId: account.uid,
          type: 'daily_checkin',
          amountInr: amount,
          direction: 'credit',
          status: 'completed',
          description: `Daily Check-in Day ${nextStreak} Bonus`,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showNotice('success', `Claimed ₹${amount} daily check-in reward!`);
      return;
    }

    if (!firebaseUser) throw new Error('Sign in required.');
    const uid = firebaseUser.uid;
    const claimId = makeId('chk');
    const txId = makeId('tx');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        rewardBalance: account.rewardBalance + amount,
        streakDays: nextStreak,
        lastCheckInDate: today,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'rewardClaims', claimId), {
        id: claimId,
        userId: uid,
        claimType: 'checkin',
        amountInr: amount,
        claimDate: today,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'transactions', txId), {
        id: txId,
        userId: uid,
        type: 'daily_checkin',
        amountInr: amount,
        direction: 'credit',
        status: 'completed',
        description: `Daily Check-in Day ${nextStreak} Bonus`,
        referenceId: claimId,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      await loadLiveState();
      showNotice('success', `Claimed ₹${amount} daily check-in reward!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rewardClaims/${claimId}`);
    }
  }, [account, firebaseUser, loadLiveState, mode, plans, showNotice]);

  // Spin & Win
  const claimSpinReward = useCallback(
    async (basePrizeInr: number): Promise<number> => {
      if (!account) throw new Error('Account not loaded.');
      const today = todayKey();
      const activePlan = plans.find((p) => p.id === account.membershipTier) || plans[0];
      const finalPrize = Math.min(100, Math.max(1, Math.round(basePrizeInr * (activePlan?.rewardMultiplier || 1))));

      if (mode === 'demo') {
        setDemoAccount((prev) => ({
          ...prev,
          rewardBalance: prev.rewardBalance + finalPrize,
          lastSpinDate: today,
        }));
        setDemoTransactions((prev) => [
          {
            id: makeId('demo_tx'),
            userId: account.uid,
            type: 'spin_reward',
            amountInr: finalPrize,
            direction: 'credit',
            status: 'completed',
            description: `Spin & Win Prize (₹${finalPrize})`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        showNotice('success', `Spin & Win awarded ₹${finalPrize} to your Reward Balance!`);
        return finalPrize;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      const claimId = makeId('spn');
      const txId = makeId('tx');

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          rewardBalance: account.rewardBalance + finalPrize,
          lastSpinDate: today,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'rewardClaims', claimId), {
          id: claimId,
          userId: uid,
          claimType: 'spin',
          amountInr: finalPrize,
          claimDate: today,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'spin_reward',
          amountInr: finalPrize,
          direction: 'credit',
          status: 'completed',
          description: `Spin & Win Prize (₹${finalPrize})`,
          referenceId: claimId,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', `Spin & Win awarded ₹${finalPrize} to your Reward Balance!`);
        return finalPrize;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `rewardClaims/${claimId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, plans, showNotice],
  );

  // Submit Dataset with Explicit Consent
  const submitDatasetWithConsent = useCallback(
    async (
      listing: DatasetListing,
      summary: string,
      recordCount: number,
      consentText: string,
      payoutInrOverride?: number,
    ) => {
      if (!account) throw new Error('Account not loaded.');
      const cleanSummary = summary.trim().slice(0, 1000);
      if (cleanSummary.length < 10) throw new Error('Summary must be at least 10 characters.');

      const effectivePayout =
        typeof payoutInrOverride === 'number' && Number.isFinite(payoutInrOverride) && payoutInrOverride >= 1
          ? Math.min(100000, Math.round(payoutInrOverride * 100) / 100)
          : listing.payoutInr;

      const subId = makeId('dsub');
      const consentId = makeId('cns');

      if (mode === 'demo') {
        const now = new Date().toISOString();
        setDemoConsents((prev) => [
          {
            id: consentId,
            userId: account.uid,
            listingId: listing.id,
            submissionId: subId,
            consentText,
            accepted: true,
            consentedAt: now,
          },
          ...prev,
        ]);
        setDemoSubmissions((prev) => [
          {
            id: subId,
            userId: account.uid,
            listingId: listing.id,
            consentId,
            listingTitle: listing.title,
            category: listing.category,
            summary: cleanSummary,
            recordCount,
            payoutInr: effectivePayout,
            status: 'pending',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        showNotice('success', 'Demo dataset submission & explicit consent recorded.');
        return;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'consents', consentId), {
          id: consentId,
          userId: uid,
          listingId: listing.id,
          submissionId: subId,
          consentText: consentText.slice(0, 600),
          accepted: true,
          consentedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'datasetSubmissions', subId), {
          id: subId,
          userId: uid,
          listingId: listing.id,
          consentId,
          listingTitle: listing.title.slice(0, 120),
          category: listing.category.slice(0, 48),
          summary: cleanSummary,
          recordCount: Math.max(1, Math.min(1000000, Math.round(recordCount))),
          payoutInr: effectivePayout,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', 'Dataset submitted with verified explicit consent for Admin review.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `datasetSubmissions/${subId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  const withdrawPendingDataset = useCallback(
    async (submissionId: string) => {
      if (mode === 'demo') {
        setDemoSubmissions((prev) => prev.filter((s) => s.id !== submissionId));
        showNotice('info', 'Pending dataset submission removed.');
        return;
      }
      try {
        await deleteDoc(doc(db, 'datasetSubmissions', submissionId));
        await loadLiveState();
        showNotice('info', 'Pending dataset submission removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `datasetSubmissions/${submissionId}`);
      }
    },
    [loadLiveState, mode, showNotice],
  );

  // Submit Survey
  const submitSurveyAnswers = useCallback(
    async (survey: Survey, answers: string[]) => {
      if (!account) throw new Error('Account not loaded.');
      const subId = makeId('ssub');

      if (mode === 'demo') {
        const now = new Date().toISOString();
        setDemoSurveySubmissions((prev) => [
          {
            id: subId,
            userId: account.uid,
            surveyId: survey.id,
            surveyTitle: survey.title,
            answers,
            rewardInr: survey.rewardInr,
            status: 'pending',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        showNotice('success', 'Survey submitted for reward approval!');
        return;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      try {
        await setDoc(doc(db, 'surveySubmissions', subId), {
          id: subId,
          userId: firebaseUser.uid,
          surveyId: survey.id,
          surveyTitle: survey.title.slice(0, 120),
          answers: answers.map((a) => a.slice(0, 500)),
          rewardInr: survey.rewardInr,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await loadLiveState();
        showNotice('success', 'Survey response submitted for Admin reward approval.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `surveySubmissions/${subId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  // UPI Deposit Request
  const createDepositRequest = useCallback(
    async (amountInr: number, utrRef: string, gatewaySessionId: string) => {
      if (!account) throw new Error('Account not loaded.');
      const cleanUtr = utrRef.trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (cleanUtr.length < 6 || cleanUtr.length > 36) {
        throw new Error('UTR / Transaction Reference must be 6–36 alphanumeric characters.');
      }
      const depId = makeId('dep');
      const txId = makeId('tx');

      if (mode === 'demo') {
        const now = new Date().toISOString();
        setDemoDeposits((prev) => [
          {
            id: depId,
            userId: account.uid,
            amountInr,
            utrRef: cleanUtr,
            gatewaySessionId,
            status: 'approved',
            adminNote: 'Simulated Instant Demo Top-up',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        setDemoAccount((prev) => ({
          ...prev,
          walletBalance: prev.walletBalance + amountInr,
        }));
        setDemoTransactions((prev) => [
          {
            id: txId,
            userId: account.uid,
            type: 'deposit_credit',
            amountInr,
            direction: 'credit',
            status: 'completed',
            description: `Demo UPI Deposit (${gatewaySessionId})`,
            referenceId: depId,
            createdAt: now,
          },
          ...prev,
        ]);
        showNotice('success', `Demo wallet credited ₹${amountInr}.`);
        return;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'depositRequests', depId), {
          id: depId,
          userId: uid,
          amountInr,
          utrRef: cleanUtr,
          gatewaySessionId,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'deposit_request',
          amountInr,
          direction: 'credit',
          status: 'pending',
          description: `UPI Deposit Verification (${gatewaySessionId})`,
          referenceId: depId,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', 'Deposit submitted! An Admin will verify your UTR and credit your wallet.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `depositRequests/${depId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  // Withdrawal Request
  const createWithdrawalRequest = useCallback(
    async (grossAmountInr: number, destinationLabel: string) => {
      if (!account) throw new Error('Account not loaded.');
      if (grossAmountInr < 100) throw new Error('Minimum withdrawal is ₹100.');
      if (grossAmountInr > account.walletBalance) throw new Error('Insufficient wallet balance.');
      const cleanDest = destinationLabel.trim().slice(0, 80);
      if (cleanDest.length < 4) throw new Error('Enter a valid payout destination label.');

      const plan = plans.find((p) => p.id === account.membershipTier) || plans[0];
      const feeInr = Math.round(((grossAmountInr * (plan?.withdrawalFeePct ?? 5)) / 100) * 100) / 100;
      const netAmountInr = Math.max(1, Math.round((grossAmountInr - feeInr) * 100) / 100);
      const wdId = makeId('wd');
      const txId = makeId('tx');

      if (mode === 'demo') {
        const now = new Date().toISOString();
        setDemoAccount((prev) => ({ ...prev, walletBalance: prev.walletBalance - grossAmountInr }));
        setDemoWithdrawals((prev) => [
          {
            id: wdId,
            userId: account.uid,
            grossAmountInr,
            feeInr,
            netAmountInr,
            destinationLabel: cleanDest,
            status: 'pending',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
        setDemoTransactions((prev) => [
          {
            id: txId,
            userId: account.uid,
            type: 'withdrawal_request',
            amountInr: grossAmountInr,
            direction: 'debit',
            status: 'pending',
            description: `Withdrawal Request (Net ₹${netAmountInr})`,
            referenceId: wdId,
            createdAt: now,
          },
          ...prev,
        ]);
        showNotice('success', 'Demo withdrawal request queued.');
        return;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          walletBalance: account.walletBalance - grossAmountInr,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'withdrawals', wdId), {
          id: wdId,
          userId: uid,
          grossAmountInr,
          feeInr,
          netAmountInr,
          destinationLabel: cleanDest,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'withdrawal_request',
          amountInr: grossAmountInr,
          direction: 'debit',
          status: 'pending',
          description: `Withdrawal Request · Net ₹${netAmountInr}`,
          referenceId: wdId,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', 'Withdrawal request submitted for Admin & fraud review.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `withdrawals/${wdId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, plans, showNotice],
  );

  // Instant Redeem Store (Google Gift Card, Free Fire Diamonds, BGMI UC, Weekly/Monthly Membership)
  const redeemCatalogItem = useCallback(
    async (item: RedeemCatalogItem, targetAccountId: string): Promise<RedemptionOrder> => {
      if (!account) throw new Error('Account not loaded.');
      const cleanTarget = targetAccountId.trim().slice(0, 80);
      if (cleanTarget.length < 3) throw new Error(`Please provide a valid ${item.targetLabel}.`);

      const totalAvailable = account.walletBalance + account.rewardBalance;
      if (item.costInr > totalAvailable) {
        throw new Error(`Insufficient balance. Need ₹${item.costInr}, available ₹${totalAvailable.toFixed(2)}.`);
      }

      // Deduct from rewardBalance first, then walletBalance
      const rewardSpend = Math.min(account.rewardBalance, item.costInr);
      const walletSpend = item.costInr - rewardSpend;
      const nextReward = Math.round((account.rewardBalance - rewardSpend) * 100) / 100;
      const nextWallet = Math.round((account.walletBalance - walletSpend) * 100) / 100;

      const receiptResp = await fetch('/api/redemptions/issue-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: item.category,
          costInr: item.costInr,
          targetAccountId: cleanTarget,
          mode,
        }),
      });
      if (!receiptResp.ok) {
        const errBody = (await receiptResp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Unable to generate instant redemption delivery code.');
      }
      const receipt = (await receiptResp.json()) as { deliveryCode: string; status: 'delivered' };

      const orderId = makeId('rdm');
      const txId = makeId('tx');

      if (mode === 'demo') {
        const now = new Date().toISOString();
        const order: RedemptionOrder = {
          id: orderId,
          userId: account.uid,
          catalogId: item.id,
          category: item.category,
          itemName: item.name,
          costInr: item.costInr,
          targetAccountId: cleanTarget,
          deliveryCode: receipt.deliveryCode,
          status: 'delivered',
          createdAt: now,
          updatedAt: now,
        };
        setDemoAccount((prev) => ({
          ...prev,
          walletBalance: nextWallet,
          rewardBalance: nextReward,
        }));
        setDemoRedemptions((prev) => [order, ...prev]);
        setDemoTransactions((prev) => [
          {
            id: txId,
            userId: account.uid,
            type: 'redemption',
            amountInr: item.costInr,
            direction: 'debit',
            status: 'completed',
            description: `Instant Redeem: ${item.name}`,
            referenceId: orderId,
            createdAt: now,
          },
          ...prev,
        ]);
        showNotice('success', `Instant delivery complete! Code: ${receipt.deliveryCode}`);
        return order;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          walletBalance: nextWallet,
          rewardBalance: nextReward,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'redemptions', orderId), {
          id: orderId,
          userId: uid,
          catalogId: item.id,
          category: item.category,
          itemName: item.name,
          costInr: item.costInr,
          targetAccountId: cleanTarget,
          deliveryCode: receipt.deliveryCode,
          status: 'delivered',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'redemption',
          amountInr: item.costInr,
          direction: 'debit',
          status: 'completed',
          description: `Instant Redeem: ${item.name} (${cleanTarget})`,
          referenceId: orderId,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', `Instant delivery complete! Code: ${receipt.deliveryCode}`);
        return {
          id: orderId,
          userId: uid,
          catalogId: item.id,
          category: item.category,
          itemName: item.name,
          costInr: item.costInr,
          targetAccountId: cleanTarget,
          deliveryCode: receipt.deliveryCode,
          status: 'delivered',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `redemptions/${orderId}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  // Membership Upgrade
  const upgradeMembership = useCallback(
    async (plan: MembershipPlan) => {
      if (!account) throw new Error('Account not loaded.');
      if (plan.monthlyPriceInr > account.walletBalance) {
        throw new Error(`Deposit ₹${plan.monthlyPriceInr} to your Wallet Balance to activate ${plan.name}.`);
      }
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const txId = makeId('tx');

      if (mode === 'demo') {
        setDemoAccount((prev) => ({
          ...prev,
          walletBalance: prev.walletBalance - plan.monthlyPriceInr,
          membershipTier: plan.id,
          membershipExpiresAt: expiresAt,
        }));
        setDemoTransactions((prev) => [
          {
            id: txId,
            userId: account.uid,
            type: 'membership_purchase',
            amountInr: plan.monthlyPriceInr,
            direction: 'debit',
            status: 'completed',
            description: `Upgraded to ${plan.name}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        showNotice('success', `Demo membership upgraded to ${plan.name}!`);
        return;
      }

      if (!firebaseUser) throw new Error('Sign in required.');
      const uid = firebaseUser.uid;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          walletBalance: account.walletBalance - plan.monthlyPriceInr,
          membershipTier: plan.id,
          membershipExpiresAt: expiresAt,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'publicProfiles', uid), {
          membershipTier: plan.id,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
          id: txId,
          userId: uid,
          type: 'membership_purchase',
          amountInr: plan.monthlyPriceInr,
          direction: 'debit',
          status: 'completed',
          description: `Activated ${plan.name} (30 days)`,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        await loadLiveState();
        showNotice('success', `${plan.name} membership activated!`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [account, firebaseUser, loadLiveState, mode, showNotice],
  );

  // Admin Operations
  const adminSeedStarterCatalog = useCallback(async () => {
    if (!isAdmin) throw new Error('Admin privileges required.');
    try {
      const batch = writeBatch(db);
      for (const item of STARTER_DATASET_LISTINGS) {
        batch.set(doc(db, 'datasetListings', item.id), { ...item, createdAt: serverTimestamp() });
      }
      for (const srv of STARTER_SURVEYS) {
        batch.set(doc(db, 'surveys', srv.id), { ...srv, createdAt: serverTimestamp() });
      }
      for (const evt of STARTER_EVENTS) {
        batch.set(doc(db, 'events', evt.id), evt);
      }
      for (const plan of DEFAULT_MEMBERSHIP_PLANS) {
        batch.set(doc(db, 'membershipPlans', plan.id), plan);
      }
      await batch.commit();
      await loadLiveState();
      showNotice('success', 'Starter Marketplace listings, surveys, events, and plans published to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'datasetListings');
    }
  }, [isAdmin, loadLiveState, showNotice]);

  const adminReviewDeposit = useCallback(
    async (deposit: DepositRequest, approve: boolean, note = '') => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      const txId = makeId('tx');
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'depositRequests', deposit.id), {
          status: approve ? 'approved' : 'rejected',
          adminNote: note.slice(0, 240) || (approve ? 'UTR verified' : 'UTR not matched'),
          updatedAt: serverTimestamp(),
        });
        if (approve) {
          batch.update(doc(db, 'users', deposit.userId), {
            walletBalance: increment(deposit.amountInr),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'transactions', txId), {
            id: txId,
            userId: deposit.userId,
            type: 'deposit_credit',
            amountInr: deposit.amountInr,
            direction: 'credit',
            status: 'completed',
            description: `Approved UPI Deposit (UTR: ${deposit.utrRef})`,
            referenceId: deposit.id,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await loadLiveState();
        showNotice('success', approve ? 'Deposit approved and credited.' : 'Deposit rejected.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `depositRequests/${deposit.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminReviewWithdrawal = useCallback(
    async (withdrawal: WithdrawalRequest, approve: boolean, note = '') => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'withdrawals', withdrawal.id), {
          status: approve ? 'approved' : 'rejected',
          adminNote: note.slice(0, 240) || (approve ? 'Payout settled' : 'Rejected & refunded'),
          updatedAt: serverTimestamp(),
        });
        if (!approve) {
          batch.update(doc(db, 'users', withdrawal.userId), {
            walletBalance: increment(withdrawal.grossAmountInr),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await loadLiveState();
        showNotice('success', approve ? 'Withdrawal marked approved.' : 'Withdrawal rejected & refunded.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `withdrawals/${withdrawal.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminReviewSubmission = useCallback(
    async (submission: DatasetSubmission, decision: 'paid' | 'rejected', note = '') => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      const txId = makeId('tx');
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'datasetSubmissions', submission.id), {
          status: decision,
          reviewNote: note.slice(0, 300) || (decision === 'paid' ? 'Consent & quality verified' : 'Did not meet buyer criteria'),
          updatedAt: serverTimestamp(),
        });
        if (decision === 'paid') {
          batch.update(doc(db, 'users', submission.userId), {
            walletBalance: increment(submission.payoutInr),
            totalEarnings: increment(submission.payoutInr),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'publicProfiles', submission.userId), {
            totalEarnings: increment(submission.payoutInr),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'transactions', txId), {
            id: txId,
            userId: submission.userId,
            type: 'dataset_payout',
            amountInr: submission.payoutInr,
            direction: 'credit',
            status: 'completed',
            description: `Dataset Payout: ${submission.listingTitle.slice(0, 80)}`,
            referenceId: submission.id,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await loadLiveState();
        showNotice('success', decision === 'paid' ? 'Dataset approved & paid!' : 'Dataset submission rejected.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `datasetSubmissions/${submission.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminReviewSurveySubmission = useCallback(
    async (sub: SurveySubmission, approve: boolean) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      const txId = makeId('tx');
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'surveySubmissions', sub.id), {
          status: approve ? 'approved' : 'rejected',
          updatedAt: serverTimestamp(),
        });
        if (approve && sub.rewardInr > 0) {
          batch.update(doc(db, 'users', sub.userId), {
            rewardBalance: increment(sub.rewardInr),
            totalEarnings: increment(sub.rewardInr),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'publicProfiles', sub.userId), {
            totalEarnings: increment(sub.rewardInr),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'transactions', txId), {
            id: txId,
            userId: sub.userId,
            type: 'survey_reward',
            amountInr: sub.rewardInr,
            direction: 'credit',
            status: 'completed',
            description: `Survey Reward: ${sub.surveyTitle.slice(0, 80)}`,
            referenceId: sub.id,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await loadLiveState();
        showNotice('success', approve ? 'Survey reward credited.' : 'Survey submission rejected.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `surveySubmissions/${sub.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminToggleUserSuspend = useCallback(
    async (target: UserAccount) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await updateDoc(doc(db, 'users', target.uid), {
          isSuspended: !target.isSuspended,
          updatedAt: serverTimestamp(),
        });
        await loadLiveState();
        showNotice('info', `${target.displayName} ${target.isSuspended ? 'reactivated' : 'suspended'}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminGrantAdmin = useCallback(
    async (target: UserAccount) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          email: target.email,
          grantedAt: serverTimestamp(),
        });
        await loadLiveState();
        showNotice('success', `Admin privileges granted to ${target.email}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `admins/${target.uid}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminSaveListing = useCallback(
    async (listing: Omit<DatasetListing, 'createdAt'>) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await setDoc(doc(db, 'datasetListings', listing.id), {
          ...listing,
          createdAt: serverTimestamp(),
        });
        await loadLiveState();
        showNotice('success', 'Dataset listing saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `datasetListings/${listing.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const adminSaveSurvey = useCallback(
    async (survey: Omit<Survey, 'createdAt'>) => {
      if (!isAdmin) throw new Error('Admin privileges required.');
      try {
        await setDoc(doc(db, 'surveys', survey.id), {
          ...survey,
          createdAt: serverTimestamp(),
        });
        await loadLiveState();
        showNotice('success', 'Survey published.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `surveys/${survey.id}`);
      }
    },
    [isAdmin, loadLiveState, showNotice],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      authReady,
      firebaseUser,
      isEmailVerified,
      isAdmin,
      mode,
      setMode,
      enterDemoSandbox,
      loadingData,
      notice,
      clearNotice,
      showNotice,
      loginWithGoogle,
      loginWithFacebook,
      loginWithEmail,
      signupWithEmail,
      resetPassword,
      resendVerification,
      refreshVerification,
      logout,
      account,
      listings,
      submissions,
      consents,
      surveys,
      surveySubmissions,
      plans,
      events,
      deposits,
      withdrawals,
      redemptions,
      transactions,
      referrals,
      leaderboard,
      adminUsers,
      adminDeposits,
      adminWithdrawals,
      adminSubmissions,
      adminSurveySubmissions,
      adminConsents,
      reloadLiveState: loadLiveState,
      saveProfileAndAvatar,
      claimDailyCheckIn,
      claimSpinReward,
      submitDatasetWithConsent,
      withdrawPendingDataset,
      submitSurveyAnswers,
      createDepositRequest,
      createWithdrawalRequest,
      redeemCatalogItem,
      upgradeMembership,
      adminSeedStarterCatalog,
      adminReviewDeposit,
      adminReviewWithdrawal,
      adminReviewSubmission,
      adminReviewSurveySubmission,
      adminToggleUserSuspend,
      adminGrantAdmin,
      adminSaveListing,
      adminSaveSurvey,
    }),
    [
      authReady,
      firebaseUser,
      isEmailVerified,
      isAdmin,
      mode,
      enterDemoSandbox,
      loadingData,
      notice,
      clearNotice,
      showNotice,
      loginWithGoogle,
      loginWithFacebook,
      loginWithEmail,
      signupWithEmail,
      resetPassword,
      resendVerification,
      refreshVerification,
      logout,
      account,
      listings,
      submissions,
      consents,
      surveys,
      surveySubmissions,
      plans,
      events,
      deposits,
      withdrawals,
      redemptions,
      transactions,
      referrals,
      leaderboard,
      adminUsers,
      adminDeposits,
      adminWithdrawals,
      adminSubmissions,
      adminSurveySubmissions,
      adminConsents,
      loadLiveState,
      saveProfileAndAvatar,
      claimDailyCheckIn,
      claimSpinReward,
      submitDatasetWithConsent,
      withdrawPendingDataset,
      submitSurveyAnswers,
      createDepositRequest,
      createWithdrawalRequest,
      redeemCatalogItem,
      upgradeMembership,
      adminSeedStarterCatalog,
      adminReviewDeposit,
      adminReviewWithdrawal,
      adminReviewSubmission,
      adminReviewSurveySubmission,
      adminToggleUserSuspend,
      adminGrantAdmin,
      adminSaveListing,
      adminSaveSurvey,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
