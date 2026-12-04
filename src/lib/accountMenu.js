import 'server-only';
import { cache } from 'react';
import { partnerBackend } from './partnerBackend';

export const readAccountMenu = cache(async token => {
  if (!token) return { profile: null, wallet: null };

  const [profileResult, walletResult] = await Promise.allSettled([
    partnerBackend('/web/profile', { token, signal: AbortSignal.timeout(2500) }),
    partnerBackend('/web/karsha', { token, signal: AbortSignal.timeout(2500) }),
  ]);

  let profileData = null;
  let walletData = null;

  if (profileResult.status === 'fulfilled' && profileResult.value.ok) {
    profileData = await profileResult.value.json().catch(() => null);
  }
  if (walletResult.status === 'fulfilled' && walletResult.value.ok) {
    walletData = await walletResult.value.json().catch(() => null);
  }

  const profile = profileData ? {
    fullName: typeof profileData.fullName === 'string' ? profileData.fullName : '',
    karshaBalance: Number.isFinite(Number(profileData.karshaBalance)) ? Number(profileData.karshaBalance) : 0,
    currencyPreference: profileData.currencyPreference === 'IRR' ? 'IRR' : 'KARSA',
    rateTomanPerKarsha: profileData.rateTomanPerKarsha != null && Number.isFinite(Number(profileData.rateTomanPerKarsha)) ? Number(profileData.rateTomanPerKarsha) : null,
    equivalentRial: profileData.equivalentRial != null && Number.isFinite(Number(profileData.equivalentRial)) ? Number(profileData.equivalentRial) : null,
    capabilities: {
      sell: profileData.capabilities?.sell === true,
      drive: profileData.capabilities?.drive === true,
    },
  } : null;

  const balance = walletData && Number.isFinite(Number(walletData.balance))
    ? Number(walletData.balance)
    : profile?.karshaBalance ?? null;

  return {
    profile,
    wallet: balance === null ? null : { balance, equivalentRial: profile?.equivalentRial ?? walletData?.equivalentRial ?? null, currencyPreference: profile?.currencyPreference || 'KARSA' },
  };
});
