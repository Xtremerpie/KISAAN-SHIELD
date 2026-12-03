import { computeCropPopularityTrends } from '../lib/agriMath';
import type {
  CommunityMessage,
  CommunityPost,
  CropTrendItem,
  FarmerSurvey,
  PostComment,
  RegionalCommunity,
} from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const DEMO_COMMUNITIES: RegionalCommunity[] = [
  {
    id: 'demo-comm-ludhiana',
    state: 'Punjab',
    district: 'Ludhiana',
    block_tehsil: '',
    display_name: 'Ludhiana District Farmers',
    description: 'Regional community for Ludhiana, Punjab — Wheat, Paddy, Mustard & Vegetable growers.',
    is_demo: true,
  },
  {
    id: 'demo-comm-karnal',
    state: 'Haryana',
    district: 'Karnal',
    block_tehsil: '',
    display_name: 'Karnal District Farmers',
    description: 'Regional community for Karnal, Haryana — Wheat, Basmati & Mustard growers.',
    is_demo: true,
  },
  {
    id: 'demo-comm-nashik',
    state: 'Maharashtra',
    district: 'Nashik',
    block_tehsil: '',
    display_name: 'Nashik District Farmers',
    description: 'Regional community for Nashik, Maharashtra — Onion, Tomato & Grape growers.',
    is_demo: true,
  },
];

export const DEMO_POSTS: CommunityPost[] = [
  {
    id: 'demo-post-1',
    community_id: 'demo-comm-ludhiana',
    author_id: 'demo-farmer-001',
    author_name: 'Gurpreet Singh',
    author_district: 'Ludhiana',
    crop_tag: 'Wheat',
    title: 'First irrigation timing for late-sown Wheat (Demo)',
    content:
      'In our Jagraon block, Crown Root Initiation stage reached 22 days today. Light irrigation in calm evening weather prevented lodging.',
    likes_count: 14,
    comments_count: 2,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
  },
  {
    id: 'demo-post-2',
    community_id: 'demo-comm-ludhiana',
    author_id: 'demo-farmer-002',
    author_name: 'Harjinder Kaur',
    author_district: 'Ludhiana',
    crop_tag: 'Mustard',
    title: 'Yellow sticky traps helped monitor mustard aphids early (Demo)',
    content:
      'Placed 4 sticky traps per acre along field borders. Early detection kept the crop safe without unnecessary sprays.',
    likes_count: 19,
    comments_count: 1,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
  },
];

export const DEMO_MESSAGES: CommunityMessage[] = [
  {
    id: 'demo-msg-1',
    community_id: 'demo-comm-ludhiana',
    sender_id: 'demo-farmer-002',
    sender_name: 'Harjinder Kaur',
    content: 'Sat Sri Akal ji! Has anyone checked Soil Health Card lab turnaround time at PAU Ludhiana this week?',
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
  },
  {
    id: 'demo-msg-2',
    community_id: 'demo-comm-ludhiana',
    sender_id: 'demo-farmer-003',
    sender_name: 'Rajinder Kumar',
    content: 'Yes, got my soil sample report in 6 days. Good organic carbon noted after using Happy Seeder.',
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
];

export const DEMO_SURVEYS: FarmerSurvey[] = [
  {
    id: 'demo-survey-1',
    farmer_id: 'demo-farmer-001',
    state: 'Punjab',
    district: 'Ludhiana',
    reporting_period: '2025-Rabi',
    submitted_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    next_due_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18).toISOString(),
    is_demo: true,
    records: [
      {
        id: 'rec-1',
        crop_name: 'Wheat',
        season: 'Rabi',
        area_value: 4,
        area_unit: 'acre',
        standardized_acres: 4.0,
        sowing_month: 'November',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
      },
      {
        id: 'rec-2',
        crop_name: 'Mustard',
        season: 'Rabi',
        area_value: 4,
        area_unit: 'bigha',
        standardized_acres: 1.0,
        sowing_month: 'October',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
      },
    ],
  },
];

export function getDemoTrendsForRegion(state: string): CropTrendItem[] {
  if (state === 'Maharashtra') {
    return computeCropPopularityTrends(
      [
        { crop_name: 'Onion', total_area_acres: 920, farmer_count: 140, previous_rank: 1, is_demo: true },
        { crop_name: 'Tomato', total_area_acres: 480, farmer_count: 85, previous_rank: 2, is_demo: true },
        { crop_name: 'Maize', total_area_acres: 350, farmer_count: 54, previous_rank: 4, is_demo: true },
        { crop_name: 'Wheat', total_area_acres: 290, farmer_count: 42, previous_rank: 3, is_demo: true },
      ],
      210
    );
  }
  return computeCropPopularityTrends(
    [
      { crop_name: 'Wheat', total_area_acres: 1420, farmer_count: 185, previous_rank: 1, is_demo: true },
      { crop_name: 'Mustard', total_area_acres: 410, farmer_count: 72, previous_rank: 3, is_demo: true },
      { crop_name: 'Potato', total_area_acres: 365, farmer_count: 48, previous_rank: 2, is_demo: true },
      { crop_name: 'Berseem Fodder', total_area_acres: 245, farmer_count: 62, previous_rank: 4, is_demo: true },
    ],
    250
  );
}

export async function findOrCreateCommunity(
  state: string,
  district: string,
  blockTehsil = ''
): Promise<{ community: RegionalCommunity; isDemo: boolean }> {
  const normalizedTehsil = blockTehsil.trim();
  if (isSupabaseConfigured && supabase) {
    const { data: existing } = await supabase
      .from('regional_communities')
      .select('*')
      .eq('state', state)
      .eq('district', district)
      .eq('block_tehsil', normalizedTehsil)
      .maybeSingle();

    if (existing) return { community: existing as RegionalCommunity, isDemo: false };

    const displayName = normalizedTehsil
      ? `${normalizedTehsil}, ${district} Farmers`
      : `${district} District Farmers`;

    const { data: created, error } = await supabase
      .from('regional_communities')
      .insert({
        state,
        district,
        block_tehsil: normalizedTehsil,
        display_name: displayName,
        description: `Regional agricultural community for ${district}, ${state}.`,
        is_demo: false,
      })
      .select('*')
      .single();

    if (!error && created) {
      return { community: created as RegionalCommunity, isDemo: false };
    }
  }

  const demoMatch =
    DEMO_COMMUNITIES.find((c) => c.state === state && c.district === district) ?? {
      id: `demo-${state.toLowerCase()}-${district.toLowerCase()}`,
      state,
      district,
      block_tehsil: normalizedTehsil,
      display_name: `${district} District Farmers`,
      description: `Demonstration regional community for ${district}, ${state}.`,
      is_demo: true,
    };

  return { community: demoMatch, isDemo: true };
}

export async function joinCommunity(communityId: string, userId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;
  const { error } = await supabase
    .from('community_members')
    .upsert({ community_id: communityId, user_id: userId }, { onConflict: 'community_id,user_id' });
  return !error;
}

export async function fetchCommunityPosts(communityId: string): Promise<{
  posts: CommunityPost[];
  isDemo: boolean;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('community_posts')
      .select(`
        id, community_id, author_id, crop_tag, title, content, image_url, is_demo, created_at,
        profiles:author_id(full_name, district),
        post_likes(count),
        post_comments(count)
      `)
      .eq('community_id', communityId)
      .order('created_at', { ascending: false })
      .limit(25);

    if (!error && data && data.length > 0) {
      const mapped = data.map((row: Record<string, unknown>) => {
        const prof = row.profiles as { full_name?: string; district?: string } | null;
        const likes = (row.post_likes as Array<{ count: number }> | null)?.[0]?.count ?? 0;
        const comments = (row.post_comments as Array<{ count: number }> | null)?.[0]?.count ?? 0;
        return {
          id: String(row.id),
          community_id: String(row.community_id),
          author_id: String(row.author_id),
          author_name: prof?.full_name ?? 'Farmer',
          author_district: prof?.district ?? '',
          crop_tag: (row.crop_tag as string | null) ?? null,
          title: (row.title as string | null) ?? null,
          content: String(row.content),
          image_url: (row.image_url as string | null) ?? null,
          likes_count: likes,
          comments_count: comments,
          is_demo: Boolean(row.is_demo),
          created_at: String(row.created_at),
        };
      });
      return { posts: mapped, isDemo: false };
    }
  }

  return { posts: DEMO_POSTS, isDemo: true };
}

export async function createCommunityPost(payload: {
  communityId: string;
  authorId: string;
  cropTag?: string;
  title?: string;
  content: string;
  imageUrl?: string;
}): Promise<CommunityPost | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('community_posts')
    .insert({
      community_id: payload.communityId,
      author_id: payload.authorId,
      crop_tag: payload.cropTag || null,
      title: payload.title || null,
      content: payload.content,
      image_url: payload.imageUrl || null,
      is_demo: false,
    })
    .select('*')
    .single();
  if (error || !data) throw error;
  return {
    id: data.id,
    community_id: data.community_id,
    author_id: data.author_id,
    author_name: 'You',
    author_district: '',
    crop_tag: data.crop_tag,
    title: data.title,
    content: data.content,
    image_url: data.image_url,
    likes_count: 0,
    comments_count: 0,
    is_demo: false,
    created_at: data.created_at,
  };
}

export async function togglePostLike(postId: string, userId: string, currentlyLiked: boolean) {
  if (!isSupabaseConfigured || !supabase) return;
  if (currentlyLiked) {
    await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
  } else {
    await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
  }
}

export async function fetchCommentsForPost(postId: string): Promise<PostComment[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('post_comments')
    .select('id, post_id, author_id, content, created_at, profiles:author_id(full_name)')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    post_id: String(row.post_id),
    author_id: String(row.author_id),
    author_name: ((row.profiles as { full_name?: string } | null)?.full_name) ?? 'Farmer',
    content: String(row.content),
    created_at: String(row.created_at),
  }));
}

export async function addPostComment(postId: string, authorId: string, content: string) {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase
    .from('post_comments')
    .insert({ post_id: postId, author_id: authorId, content });
  if (error) throw error;
}

export async function fetchChatMessages(
  communityId: string,
  page = 0,
  pageSize = 20
): Promise<{ messages: CommunityMessage[]; hasMore: boolean; isDemo: boolean }> {
  if (isSupabaseConfigured && supabase) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await supabase
      .from('community_messages')
      .select('id, community_id, sender_id, content, is_demo, created_at, profiles:sender_id(full_name)')
      .eq('community_id', communityId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (!error && data) {
      const mapped: CommunityMessage[] = data
        .map((row: Record<string, unknown>) => ({
          id: String(row.id),
          community_id: String(row.community_id),
          sender_id: String(row.sender_id),
          sender_name: ((row.profiles as { full_name?: string } | null)?.full_name) ?? 'Member',
          content: String(row.content),
          is_demo: Boolean(row.is_demo),
          created_at: String(row.created_at),
        }))
        .reverse();
      return { messages: mapped, hasMore: data.length === pageSize, isDemo: false };
    }
  }
  return { messages: DEMO_MESSAGES, hasMore: false, isDemo: true };
}

export async function sendChatMessage(communityId: string, senderId: string, content: string) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('community_messages')
    .insert({ community_id: communityId, sender_id: senderId, content, is_demo: false })
    .select('id, community_id, sender_id, content, is_demo, created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function reportContent(
  reporterId: string,
  targetType: 'post' | 'message' | 'listing' | 'user',
  targetId: string,
  reason: string
) {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.from('moderation_reports').insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason,
  });
}

export async function fetchTrendSnapshots(state: string, district: string): Promise<{
  trends: CropTrendItem[];
  isDemo: boolean;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('crop_trend_snapshots')
      .select('*')
      .eq('state', state)
      .eq('district', district)
      .order('current_rank', { ascending: true });

    if (!error && data && data.length > 0) {
      return {
        trends: data as CropTrendItem[],
        isDemo: data.some((d: { is_demo?: boolean }) => d.is_demo),
      };
    }
  }
  return { trends: getDemoTrendsForRegion(state), isDemo: true };
}
