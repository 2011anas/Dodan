import { getCurrentSession, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabaseClient';

export type HazardVote = {
  hazard_id: string;
  voter_id: string;
  vote: 'exists' | 'gone';
};

export type CommunityHazard = {
  id: string;
  reporter_id: string;
  hazard_type: 'dodan' | 'hole';
  latitude: number;
  longitude: number;
  description: string;
  severity: number;
  photo_url: string | null;
  state: number;
  status: 'not_confirmed' | 'confirmed';
  created_at: string;
};

export type CommunityProfile = {
  id: string;
  display_name: string | null;
  reputation: number;
};

function sessionHeaders(extra: Record<string, string> = {}) {
  const session = getCurrentSession();
  if (!session?.access_token) throw new Error('Please sign in to use community reports.');
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${session.access_token}`,
    ...extra,
  };
}

async function dataRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...sessionHeaders(),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.message || body?.details || body?.hint || 'The community service could not complete the request.');
  }
  return body;
}

export async function loadCommunityData() {
  const [hazards, votes, profiles] = await Promise.all([
    dataRequest('hazards?select=id,reporter_id,hazard_type,latitude,longitude,description,severity,photo_url,state,status,created_at&order=created_at.desc'),
    dataRequest('hazard_votes?select=hazard_id,voter_id,vote'),
    dataRequest('profiles?select=id,display_name,reputation'),
  ]);
  return {
    hazards: hazards as CommunityHazard[],
    votes: votes as HazardVote[],
    profiles: profiles as CommunityProfile[],
  };
}

export async function uploadHazardPhoto(file: File, userId: string) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG or WebP photo.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('The photo must be 5 MB or smaller.');
  }
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/hazard-photos/${path}`, {
    method: 'POST',
    headers: sessionHeaders({ 'Content-Type': file.type, 'x-upsert': 'false' }),
    body: file,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || 'Photo upload failed.');
  return `${SUPABASE_URL}/storage/v1/object/public/hazard-photos/${path}`;
}

export async function createHazard(input: {
  userId: string;
  type: 'dodan' | 'hole';
  latitude: number;
  longitude: number;
  description: string;
  severity: number;
  photoUrl: string | null;
}) {
  const rows = await dataRequest('hazards?select=id,reporter_id,hazard_type,latitude,longitude,description,severity,photo_url,state,status,created_at', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({
      reporter_id: input.userId,
      hazard_type: input.type,
      latitude: input.latitude,
      longitude: input.longitude,
      description: input.description,
      severity: input.severity,
      photo_url: input.photoUrl,
    }),
  });
  return (rows as CommunityHazard[])[0];
}

async function processHazardPhotoCleanup() {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/cleanup-hazard-photos`, {
      method: 'POST',
      headers: sessionHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({}),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => null);
      console.warn('Photo cleanup will be retried later:', result?.message || response.status);
    }
  } catch (error) {
    // The database queue keeps failed cleanup work for the next community action.
    console.warn('Photo cleanup is temporarily unavailable:', error);
  }
}

export async function castHazardVote(hazardId: string, userId: string, vote: 'exists' | 'gone') {
  let result: unknown;
  try {
    result = await dataRequest('hazard_votes?on_conflict=hazard_id,voter_id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({ hazard_id: hazardId, voter_id: userId, vote }),
    });
  } finally {
    // Also drain the queue if the hazard was removed by a trigger during this vote.
    await processHazardPhotoCleanup();
  }
  return result;
}

export async function deleteOwnHazard(hazardId: string, userId: string) {
  try {
    await dataRequest(`hazards?id=eq.${encodeURIComponent(hazardId)}&reporter_id=eq.${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    });
  } finally {
    await processHazardPhotoCleanup();
  }
}
