import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  MessageSquare,
  Minus,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Users,
} from 'lucide-react';
import {
  DataLoading,
  DataSourceLabel,
  LastUpdated,
} from '../components/DataStatus';
import { DemoBadge } from '../components/DemoBadge';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { CropPopularityChart } from '../components/charts/AgriCharts';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { INDIAN_REGIONS } from '../data/indianRegions';
import {
  convertAcresToHectares,
  convertToAcres,
  getBighaFactorForState,
  type LandUnit,
} from '../lib/agriMath';
import type {
  CommunityMessage,
  CommunityPost,
  CropTrendItem,
  FarmerSurvey,
  PostComment,
  RegionalCommunity,
} from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  addPostComment,
  createCommunityPost,
  DEMO_SURVEYS,
  fetchChatMessages,
  fetchCommentsForPost,
  fetchCommunityPosts,
  fetchTrendSnapshots,
  findOrCreateCommunity,
  joinCommunity,
  reportContent,
  sendChatMessage,
  togglePostLike,
} from '../services/community.service';
import {
  fetchLiveMandiPrices,
  type MandiPriceResponse,
} from '../services/mandi-data.service';

type MandiTab = 'feed' | 'chat' | 'survey' | 'trends';

export function MandiConnectPage() {
  const { user, isDemoSession } = useAuth();
  const { t } = useLanguage();

  const [selectedState, setSelectedState] = useState(user?.state ?? 'Punjab');
  const [selectedDistrict, setSelectedDistrict] = useState(user?.district ?? 'Ludhiana');
  const [tehsil, setTehsil] = useState(user?.block_tehsil ?? '');
  const [regionOpen, setRegionOpen] = useState(false);
  const [community, setCommunity] = useState<RegionalCommunity | null>(null);
  const [joined, setJoined] = useState(false);
  const [activeTab, setActiveTab] = useState<MandiTab>('feed');

  // Community Feed state
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postsDemo, setPostsDemo] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCropTag, setPostCropTag] = useState('Wheat');
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, PostComment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Chat state + proper bounded scroll refs
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [chatDemo, setChatDemo] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatPage, setChatPage] = useState(0);
  const [hasMoreChat, setHasMoreChat] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const pendingPrependScrollHeightRef = useRef<number | null>(null);

  // My Crops (30-day survey) state
  const [surveys, setSurveys] = useState<FarmerSurvey[]>(DEMO_SURVEYS);
  const [surveyCrop, setSurveyCrop] = useState('Wheat');
  const [surveyVariety, setSurveyVariety] = useState('');
  const [surveyHarvestPeriod, setSurveyHarvestPeriod] = useState('April');
  const [editingSurveyId, setEditingSurveyId] = useState<string | null>(null);
  const [surveySeason, setSurveySeason] = useState<'Kharif' | 'Rabi' | 'Zaid' | 'Perennial'>('Rabi');
  const [surveyArea, setSurveyArea] = useState('2');
  const [surveyUnit, setSurveyUnit] = useState<LandUnit>('acre');
  const [surveySavedMsg, setSurveySavedMsg] = useState<string | null>(null);
  const [showConverter, setShowConverter] = useState(false);
  const [convVal, setConvVal] = useState('4');
  const [convUnit, setConvUnit] = useState<LandUnit>('bigha');

  // Crop Trends + Official Mandi Prices state
  const [trends, setTrends] = useState<CropTrendItem[]>([]);
  const [trendsDemo, setTrendsDemo] = useState(true);
  const [showTrendDetails, setShowTrendDetails] = useState(false);
  const [mandiCropFilter, setMandiCropFilter] = useState('Wheat');
  const [mandiNameFilter, setMandiNameFilter] = useState('');
  const [mandiDateFilter, setMandiDateFilter] = useState('');
  const [mandiLoading, setMandiLoading] = useState(false);
  const [mandiPrices, setMandiPrices] = useState<MandiPriceResponse | null>(null);

  const [statusNote, setStatusNote] = useState<string | null>(null);
  const stateObj = INDIAN_REGIONS.find((r) => r.state === selectedState) ?? INDIAN_REGIONS[0];

  useEffect(() => {
    let cancelled = false;
    async function loadCommunityData() {
      const { community: comm } = await findOrCreateCommunity(selectedState, selectedDistrict, tehsil);
      if (cancelled) return;
      setCommunity(comm);

      const [feedRes, chatRes, trendRes] = await Promise.all([
        fetchCommunityPosts(comm.id),
        fetchChatMessages(comm.id, 0, 20),
        fetchTrendSnapshots(selectedState, selectedDistrict),
      ]);

      if (cancelled) return;
      setPosts(feedRes.posts);
      setPostsDemo(feedRes.isDemo);
      setMessages(chatRes.messages);
      setChatDemo(chatRes.isDemo);
      setHasMoreChat(chatRes.hasMore);
      setChatPage(0);
      isNearBottomRef.current = true;
      setTrends(trendRes.trends);
      setTrendsDemo(trendRes.isDemo);
    }
    loadCommunityData();
    return () => {
      cancelled = true;
    };
  }, [selectedState, selectedDistrict, tehsil]);

  // Real-time chat subscription
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !community || community.is_demo) return;
    const channel = supabase
      .channel(`comm-chat-${community.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'community_messages',
          filter: `community_id=eq.${community.id}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            community_id: string;
            sender_id: string;
            content: string;
            is_demo: boolean;
            created_at: string;
          };
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [
              ...prev,
              {
                id: row.id,
                community_id: row.community_id,
                sender_id: row.sender_id,
                sender_name: row.sender_id === user?.id ? user.full_name : 'Community Member',
                content: row.content,
                is_demo: row.is_demo,
                created_at: row.created_at,
              },
            ];
          });
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [community, user?.id, user?.full_name]);

  // Controlled scroll behavior: restore position when prepending older messages,
  // auto-scroll ONLY if user is already near bottom.
  useLayoutEffect(() => {
    const el = chatScrollRef.current;
    if (!el || activeTab !== 'chat') return;

    if (pendingPrependScrollHeightRef.current !== null) {
      const delta = el.scrollHeight - pendingPrependScrollHeightRef.current;
      el.scrollTop = Math.max(0, delta);
      pendingPrependScrollHeightRef.current = null;
      return;
    }

    if (isNearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      setShowScrollBottom(false);
    }
  }, [messages, activeTab]);

  const handleChatScroll = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isNearBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom);
  };

  const scrollToChatBottom = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    isNearBottomRef.current = true;
    setShowScrollBottom(false);
  };

  const loadMandiPrices = async () => {
    setMandiLoading(true);
    const res = await fetchLiveMandiPrices({
      crop: mandiCropFilter,
      state: selectedState,
      district: selectedDistrict,
      mandi: mandiNameFilter,
      date: mandiDateFilter,
    });
    setMandiPrices(res);
    setMandiLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'trends' && !mandiPrices && !mandiLoading) {
      loadMandiPrices();
    }
  }, [activeTab]);

  const handleJoinCommunity = async () => {
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    if (!community) return;
    if (!isDemoSession && isSupabaseConfigured) {
      await joinCommunity(community.id, user.id);
    }
    setJoined(true);
    setStatusNote(`Joined ${community.display_name}`);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    if (!postContent.trim() || !community) return;

    let imageUrl: string | undefined;
    if (postImageFile) {
      imageUrl = URL.createObjectURL(postImageFile);
    }

    if (isSupabaseConfigured && !isDemoSession && !community.is_demo) {
      const created = await createCommunityPost({
        communityId: community.id,
        authorId: user.id,
        cropTag: postCropTag,
        title: postTitle,
        content: postContent.trim(),
        imageUrl,
      });
      if (created) {
        setPosts((prev) => [
          { ...created, author_name: user.full_name, author_district: user.district },
          ...prev,
        ]);
      }
    } else {
      const demoNew: CommunityPost = {
        id: `demo-local-${Date.now()}`,
        community_id: community.id,
        author_id: user.id,
        author_name: user.full_name,
        author_district: selectedDistrict,
        crop_tag: postCropTag,
        title: postTitle || undefined,
        content: postContent.trim(),
        image_url: imageUrl,
        likes_count: 0,
        comments_count: 0,
        is_demo: true,
        created_at: new Date().toISOString(),
      };
      setPosts((prev) => [demoNew, ...prev]);
    }

    setPostTitle('');
    setPostContent('');
    setPostImageFile(null);
    setShowPostForm(false);
  };

  const handleLikePost = async (post: CommunityPost) => {
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    const nextLiked = !post.liked_by_me;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              liked_by_me: nextLiked,
              likes_count: Math.max(0, p.likes_count + (nextLiked ? 1 : -1)),
            }
          : p
      )
    );
    if (isSupabaseConfigured && !isDemoSession && !post.is_demo) {
      await togglePostLike(post.id, user.id, Boolean(post.liked_by_me));
    }
  };

  const handleLoadComments = async (postId: string) => {
    if (expandedComments[postId]) {
      const next = { ...expandedComments };
      delete next[postId];
      setExpandedComments(next);
      return;
    }
    const list = await fetchCommentsForPost(postId);
    setExpandedComments((prev) => ({ ...prev, [postId]: list }));
  };

  const handleAddComment = async (postId: string) => {
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    const text = (commentDrafts[postId] ?? '').trim();
    if (!text) return;

    if (isSupabaseConfigured && !isDemoSession) {
      await addPostComment(postId, user.id, text);
    }
    setExpandedComments((prev) => ({
      ...prev,
      [postId]: [
        ...(prev[postId] ?? []),
        {
          id: `c-${Date.now()}`,
          post_id: postId,
          author_id: user.id,
          author_name: user.full_name,
          content: text,
          created_at: new Date().toISOString(),
        },
      ],
    }));
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p))
    );
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    if (!chatInput.trim() || !community) return;

    const text = chatInput.trim();
    setChatInput('');
    // Scroll to bottom when the current user sends a message
    isNearBottomRef.current = true;

    if (isSupabaseConfigured && !isDemoSession && !community.is_demo) {
      await sendChatMessage(community.id, user.id, text);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: `demo-msg-${Date.now()}`,
          community_id: community.id,
          sender_id: user.id,
          sender_name: user.full_name,
          content: text,
          is_demo: true,
          created_at: new Date().toISOString(),
        },
      ]);
    }
  };

  const handleLoadOlderChat = async () => {
    if (!community || loadingOlder) return;
    setLoadingOlder(true);
    const el = chatScrollRef.current;
    if (el) {
      pendingPrependScrollHeightRef.current = el.scrollHeight;
    }
    const nextPage = chatPage + 1;
    const res = await fetchChatMessages(community.id, nextPage, 20);
    setMessages((prev) => [...res.messages, ...prev]);
    setHasMoreChat(res.hasMore);
    setChatPage(nextPage);
    setLoadingOlder(false);
  };

  const latestSurvey = surveys[0];
  const isSurveyDue =
    !latestSurvey || new Date(latestSurvey.next_due_at).getTime() <= Date.now();
  const convertedSurveyAcres = convertToAcres(Number(surveyArea) || 0, surveyUnit, selectedState);
  const bighaInfo = getBighaFactorForState(selectedState);

  const handleSaveSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusNote(t.common.requiresLogin);
      return;
    }
    const val = Number(surveyArea);
    if (!Number.isFinite(val) || val <= 0) return;
    const acres = Number(convertToAcres(val, surveyUnit, selectedState).toFixed(3));
    const now = new Date();
    const nextDue = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (isSupabaseConfigured && !isDemoSession) {
      const { data: surveyRow } = await supabase!
        .from('farmer_surveys')
        .insert({
          farmer_id: user.id,
          community_id: community?.is_demo ? null : community?.id ?? null,
          state: selectedState,
          district: selectedDistrict,
          reporting_period: `${now.getFullYear()}-${surveySeason}`,
          next_due_at: nextDue.toISOString(),
          is_demo: false,
        })
        .select('*')
        .single();

      if (surveyRow) {
        await supabase!.from('farmer_crop_records').insert({
          survey_id: surveyRow.id,
          farmer_id: user.id,
          crop_name: surveyCrop,
          season: surveySeason,
          area_value: val,
          area_unit: surveyUnit,
          standardized_acres: acres,
        });
      }
    }

    const cropDisplay = surveyVariety.trim()
      ? `${surveyCrop.trim()} (${surveyVariety.trim()})`
      : surveyCrop.trim();

    const newSurvey: FarmerSurvey = {
      id: editingSurveyId || `survey-${Date.now()}`,
      farmer_id: user.id,
      state: selectedState,
      district: selectedDistrict,
      reporting_period: `${now.getFullYear()}-${surveySeason} • Harvest: ${surveyHarvestPeriod}`,
      submitted_at: now.toISOString(),
      next_due_at: nextDue.toISOString(),
      is_demo: isDemoSession || !isSupabaseConfigured,
      records: [
        {
          id: `rec-${Date.now()}`,
          crop_name: cropDisplay,
          season: surveySeason,
          area_value: val,
          area_unit: surveyUnit,
          standardized_acres: acres,
          sowing_month: surveyHarvestPeriod,
          created_at: now.toISOString(),
        },
      ],
    };

    if (editingSurveyId) {
      setSurveys((prev) => prev.map((s) => (s.id === editingSurveyId ? newSurvey : s)));
      setEditingSurveyId(null);
    } else {
      setSurveys((prev) => [newSurvey, ...prev]);
    }
    setSurveySavedMsg(
      `Saved ${cropDisplay} (${val} ${surveyUnit} = ${acres} acres, harvest ${surveyHarvestPeriod}).`
    );
  };

  const convAcres = convertToAcres(Number(convVal) || 0, convUnit, selectedState);
  const convHectares = convertAcresToHectares(convAcres);

  return (
    <div className="space-y-5">
      {/* Compact Header + District Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {t.nav.mandi}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {selectedDistrict}, {selectedState} {tehsil ? `(${tehsil})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRegionOpen(!regionOpen)}
            className="ks-btn-secondary py-2 text-xs"
          >
            <span>Change District</span>
            {regionOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleJoinCommunity}
            className={joined ? 'ks-btn-secondary border-brand-500 py-2 text-xs text-brand-700' : 'ks-btn-primary py-2 text-xs'}
          >
            <Users className="h-4 w-4" />
            <span>{joined ? t.mandi.joinedBadge : t.mandi.joinCommunity}</span>
          </button>
        </div>
      </div>

      {/* Collapsible District Selector */}
      {regionOpen && (
        <section className="ks-card grid gap-3 p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">{t.mandi.state}</label>
            <select
              value={selectedState}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedState(next);
                const found = INDIAN_REGIONS.find((r) => r.state === next);
                if (found) setSelectedDistrict(found.districts[0]);
                setJoined(false);
              }}
              className="ks-input"
            >
              {INDIAN_REGIONS.map((r) => (
                <option key={r.state} value={r.state}>
                  {r.state}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{t.mandi.district}</label>
            <select
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setJoined(false);
              }}
              className="ks-input"
            >
              {stateObj.districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{t.mandi.tehsil}</label>
            <input
              type="text"
              value={tehsil}
              onChange={(e) => setTehsil(e.target.value)}
              placeholder="Optional block/tehsil"
              className="ks-input"
            />
          </div>
        </section>
      )}

      {statusNote && (
        <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-900 dark:bg-brand-950/60 dark:text-brand-200">
          <span>{statusNote}</span>
          {!user && (
            <Link to="/auth" className="underline">
              {t.common.signInNow}
            </Link>
          )}
        </div>
      )}

      {/* Exactly 4 Simple Categories */}
      <div role="tablist" aria-label="Mandi Connect sections" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { id: 'feed', label: t.mandi.tabFeed, icon: Users },
          { id: 'chat', label: t.mandi.tabChat, icon: MessageSquare },
          { id: 'survey', label: t.mandi.tabSurvey, icon: CalendarClock },
          { id: 'trends', label: t.mandi.tabTrends, icon: BarChart3 },
        ].map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as MandiTab)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              activeTab === tab.id
                ? 'bg-brand-700 text-white shadow-sm'
                : 'border border-stone-300 bg-white text-slate-800 hover:bg-stone-100 dark:border-emerald-900 dark:bg-[#131d17] dark:text-slate-200'
            }`}
          >
            <tab.icon className="h-4 w-4 shrink-0" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. COMMUNITY TAB */}
      {activeTab === 'feed' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {postsDemo && <DemoBadge label={t.common.demoData} />}
            <button
              type="button"
              onClick={() => setShowPostForm(!showPostForm)}
              className="ks-btn-primary py-2.5 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{t.mandi.createPost}</span>
            </button>
          </div>

          {showPostForm && (
            <form onSubmit={handleCreatePost} className="ks-card space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {community?.display_name}
                </span>
                <VoiceInputButton
                  compact
                  onTranscript={(txt) => setPostContent((prev) => (prev ? `${prev} ${txt}` : txt))}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Topic (optional)"
                  className="ks-input"
                />
                <select
                  value={postCropTag}
                  onChange={(e) => setPostCropTag(e.target.value)}
                  className="ks-input"
                >
                  <option value="Wheat">Wheat</option>
                  <option value="Paddy">Paddy</option>
                  <option value="Mustard">Mustard</option>
                  <option value="Cotton">Cotton</option>
                  <option value="Potato">Potato</option>
                  <option value="General">General</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder={t.mandi.postPlaceholder}
                className="ks-input"
              />
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Attach Field / Crop Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPostImageFile(e.target.files?.[0] ?? null)}
                  className="ks-input text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowPostForm(false)} className="ks-btn-secondary">
                  {t.common.cancel}
                </button>
                <button type="submit" className="ks-btn-primary">
                  {t.mandi.postBtn}
                </button>
              </div>
            </form>
          )}

          {posts.map((post) => (
            <article key={post.id} className="ks-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{post.author_name}</span>
                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                    {post.author_district} • {new Date(post.created_at).toLocaleDateString()}
                  </span>
                </div>
                {post.crop_tag && (
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
                    {post.crop_tag}
                  </span>
                )}
              </div>

              {post.title && (
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{post.title}</h2>
              )}
              <p className="text-sm text-slate-700 dark:text-slate-300">{post.content}</p>
              {post.image_url && (
                <img
                  src={post.image_url}
                  alt={post.title || 'Community crop photo'}
                  className="max-h-64 w-full rounded-xl object-cover"
                  loading="lazy"
                />
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 pt-3 text-xs dark:border-emerald-950">
                <button
                  type="button"
                  onClick={() => handleLikePost(post)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${
                    post.liked_by_me
                      ? 'bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-200'
                      : 'bg-stone-100 text-slate-700 dark:bg-[#18261e] dark:text-slate-300'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>
                    {t.mandi.like} ({post.likes_count})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadComments(post.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 font-semibold text-slate-700 dark:bg-[#18261e] dark:text-slate-300"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>
                    {t.mandi.comment} ({post.comments_count})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (user && !post.is_demo) reportContent(user.id, 'post', post.id, 'Flagged by member');
                    setStatusNote('Report submitted for community review.');
                  }}
                  className="ml-auto inline-flex items-center gap-1 text-slate-500 hover:text-red-600 dark:text-slate-400"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{t.mandi.report}</span>
                </button>
              </div>

              {expandedComments[post.id] && (
                <div className="space-y-2 rounded-xl bg-stone-50 p-3 dark:bg-[#0f1712]">
                  {expandedComments[post.id].length === 0 ? (
                    <p className="text-xs text-slate-500">No replies yet.</p>
                  ) : (
                    expandedComments[post.id].map((c) => (
                      <div key={c.id} className="text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{c.author_name}: </span>
                        <span className="text-slate-700 dark:text-slate-300">{c.content}</span>
                      </div>
                    ))
                  )}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Write a reply..."
                      className="ks-input py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(post.id)}
                      className="ks-btn-primary px-3 py-1.5 text-xs"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* 2. BOUNDED CHAT PANEL (Internal vertical scrolling, sticky composer, scroll-to-bottom control) */}
      {activeTab === 'chat' && (
        <section
          aria-label="District farmer chat"
          className="ks-card relative flex h-[calc(100dvh-18rem)] min-h-[340px] max-h-[580px] flex-col overflow-hidden sm:h-[64vh]"
        >
          {/* Chat Header */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3 dark:border-emerald-950">
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                {community?.display_name} — {t.mandi.tabChat}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chatDemo ? 'Example chat history' : 'Live Supabase Realtime Chat'}
              </p>
            </div>
            {chatDemo && <DemoBadge label={t.common.demoData} />}
          </div>

          {/* Internally Scrollable Message List */}
          <div
            ref={chatScrollRef}
            onScroll={handleChatScroll}
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-stone-50 p-4 dark:bg-[#0d1510]"
          >
            {hasMoreChat && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  onClick={handleLoadOlderChat}
                  disabled={loadingOlder}
                  className="ks-btn-secondary py-1.5 text-xs"
                >
                  {loadingOlder ? t.common.loading : t.mandi.loadOlder}
                </button>
              </div>
            )}

            {messages
              .filter((m) => !blockedUsers.includes(m.sender_id))
              .map((msg) => {
                const isMine = user && msg.sender_id === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] break-words rounded-2xl px-4 py-2.5 text-sm ${
                        isMine
                          ? 'bg-brand-700 text-white'
                          : 'border border-stone-200 bg-white text-slate-800 dark:border-emerald-900 dark:bg-[#16221b] dark:text-slate-100'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-80">
                        <span className="font-bold">{msg.sender_name}</span>
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="break-words">{msg.content}</p>
                      {!isMine && (
                        <div className="mt-1.5 flex gap-3 text-[10px] opacity-75">
                          <button
                            type="button"
                            onClick={() => {
                              if (user && !msg.is_demo) reportContent(user.id, 'message', msg.id, 'Flagged message');
                              setStatusNote('Message reported.');
                            }}
                            className="hover:underline"
                          >
                            Report
                          </button>
                          <button
                            type="button"
                            onClick={() => setBlockedUsers((prev) => [...prev, msg.sender_id])}
                            className="hover:underline"
                          >
                            Block
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Scroll-to-Bottom Button when user reads older messages */}
          {showScrollBottom && (
            <button
              type="button"
              onClick={scrollToChatBottom}
              className="absolute bottom-20 right-4 z-10 inline-flex items-center gap-1 rounded-full bg-brand-700 px-3.5 py-2 text-xs font-bold text-white shadow-md hover:bg-brand-800"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Latest</span>
            </button>
          )}

          {/* Sticky / Fixed Composer inside the chat container */}
          <form
            onSubmit={handleSendChat}
            className="flex shrink-0 items-center gap-2 border-t border-stone-200 bg-white p-3 dark:border-emerald-950 dark:bg-[#131d17]"
          >
            <VoiceInputButton
              compact
              onTranscript={(txt) => setChatInput((prev) => (prev ? `${prev} ${txt}` : txt))}
            />
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={t.mandi.chatPlaceholder}
              className="ks-input min-w-0 flex-1"
            />
            <button
              type="submit"
              aria-label={t.mandi.send}
              className="ks-btn-primary shrink-0 px-3.5 py-2.5 sm:px-4"
            >
              <Send className="h-4 w-4" />
              <span>{t.mandi.send}</span>
            </button>
          </form>
        </section>
      )}

      {/* 3. MY CROPS (30-DAY SURVEY + OPTIONAL CONVERTER) */}
      {activeTab === 'survey' && (
        <div className="space-y-4">
          <div className="ks-card space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.mandi.surveyTitle}</h2>

            <div
              className={`rounded-xl border p-3.5 text-sm ${
                isSurveyDue
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {isSurveyDue ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <p>{isSurveyDue ? t.mandi.surveyDue : t.mandi.surveyComplete}</p>
              </div>
            </div>

            {surveySavedMsg && (
              <div className="rounded-xl bg-brand-50 p-3 text-sm font-medium text-brand-900 dark:bg-brand-950/60 dark:text-brand-200">
                {surveySavedMsg}
              </div>
            )}

            <form onSubmit={handleSaveSurvey} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">{t.mandi.cropName}</label>
                  <input
                    type="text"
                    required
                    value={surveyCrop}
                    onChange={(e) => setSurveyCrop(e.target.value)}
                    className="ks-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Crop Variety (Optional)</label>
                  <input
                    type="text"
                    value={surveyVariety}
                    onChange={(e) => setSurveyVariety(e.target.value)}
                    placeholder="e.g., HD-3086, PB-1121"
                    className="ks-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">{t.mandi.season}</label>
                  <select
                    value={surveySeason}
                    onChange={(e) =>
                      setSurveySeason(e.target.value as 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial')
                    }
                    className="ks-input"
                  >
                    <option value="Rabi">Rabi</option>
                    <option value="Kharif">Kharif</option>
                    <option value="Zaid">Zaid</option>
                    <option value="Perennial">Perennial</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Expected Harvest Period</label>
                  <input
                    type="text"
                    value={surveyHarvestPeriod}
                    onChange={(e) => setSurveyHarvestPeriod(e.target.value)}
                    placeholder="e.g., April / October"
                    className="ks-input"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">{t.mandi.areaValue}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.05"
                    required
                    value={surveyArea}
                    onChange={(e) => setSurveyArea(e.target.value)}
                    className="ks-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">{t.mandi.areaUnit}</label>
                  <select
                    value={surveyUnit}
                    onChange={(e) => setSurveyUnit(e.target.value as LandUnit)}
                    className="ks-input"
                  >
                    <option value="acre">Acres</option>
                    <option value="hectare">Hectares</option>
                    <option value="bigha">Bigha ({selectedState})</option>
                    <option value="kanal">Kanal</option>
                    <option value="marla">Marla</option>
                    <option value="guntha">Guntha</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-stone-100 p-3 text-xs text-slate-700 dark:bg-emerald-950/60 dark:text-slate-300">
                <p className="font-semibold">
                  {t.mandi.convertedAcres}: {convertedSurveyAcres.toFixed(3)} acres
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">{bighaInfo.bighaNote}</p>
              </div>

              <button type="submit" className="ks-btn-primary w-full">
                {t.mandi.saveSurvey}
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={() => setShowConverter(!showConverter)}
            className="ks-btn-secondary w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              {t.mandi.unitConverterTitle} & History
            </span>
            {showConverter ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showConverter && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="ks-card space-y-3 p-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.mandi.unitConverterTitle} ({selectedState})
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={convVal}
                    onChange={(e) => setConvVal(e.target.value)}
                    className="ks-input"
                  />
                  <select
                    value={convUnit}
                    onChange={(e) => setConvUnit(e.target.value as LandUnit)}
                    className="ks-input"
                  >
                    <option value="bigha">Bigha</option>
                    <option value="acre">Acres</option>
                    <option value="hectare">Hectares</option>
                    <option value="kanal">Kanal</option>
                    <option value="guntha">Guntha</option>
                  </select>
                </div>
                <p className="text-sm font-bold text-brand-700 dark:text-brand-300">
                  = {convAcres.toFixed(3)} Acres ({convHectares.toFixed(3)} Hectares)
                </p>
              </div>

              <div className="ks-card space-y-2 p-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Your Recorded Crops
                </h3>
                <ul className="space-y-2 text-xs">
                  {surveys.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 p-2.5 dark:bg-[#0e1611]">
                      <div>
                        <span className="font-bold">{s.reporting_period}</span> —{' '}
                        {s.records.map((r) => `${r.crop_name} (${r.standardized_acres} ac)`).join(', ')}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const rec = s.records[0];
                            if (rec) {
                              setSurveyCrop(rec.crop_name);
                              setSurveySeason(rec.season);
                              setSurveyArea(String(rec.area_value));
                              setSurveyUnit((rec.area_unit as LandUnit) || 'acre');
                              setEditingSurveyId(s.id);
                            }
                          }}
                          className="font-semibold text-brand-700 hover:underline dark:text-brand-400"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setSurveys((prev) => prev.filter((item) => item.id !== s.id))}
                          className="font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. CROP TRENDS & OFFICIAL LIVE MANDI PRICES */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          {/* Real Official Mandi Prices (AGMARKNET / data.gov.in) */}
          <section className="ks-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Official Mandi Prices ({selectedDistrict}, {selectedState})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Mandi prices vary by market, crop grade, and trading conditions.
                </p>
              </div>
              {mandiPrices?.available && (
                <div className="flex flex-wrap items-center gap-2">
                  <DataSourceLabel
                    source={mandiPrices.source}
                    status={mandiPrices.cacheStatus}
                  />
                  <LastUpdated isoDate={mandiPrices.lastUpdated} />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                value={mandiCropFilter}
                onChange={(e) => setMandiCropFilter(e.target.value)}
                placeholder="Crop (e.g., Wheat)"
                className="ks-input text-sm"
              />
              <input
                type="text"
                value={mandiNameFilter}
                onChange={(e) => setMandiNameFilter(e.target.value)}
                placeholder="Mandi name (optional)"
                className="ks-input text-sm"
              />
              <input
                type="date"
                value={mandiDateFilter}
                onChange={(e) => setMandiDateFilter(e.target.value)}
                className="ks-input text-sm"
              />
              <button type="button" onClick={loadMandiPrices} className="ks-btn-primary py-2 text-sm">
                <Search className="h-4 w-4" />
                <span>Check Mandi Prices</span>
              </button>
            </div>

            {mandiLoading && <DataLoading message="Checking official AGMARKNET mandi prices..." />}

            {!mandiLoading && mandiPrices && !mandiPrices.available && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/30">
                <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
                  Live prices are not available for this search right now.
                </p>
                <p className="mt-1 text-xs text-sky-800 dark:text-sky-200">
                  No market rate has been estimated or substituted. You can check the latest published figures on an official market portal.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href="https://agmarknet.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ks-btn-secondary py-2 text-xs"
                  >
                    AGMARKNET Portal ↗
                  </a>
                  <a
                    href="https://www.enam.gov.in/web/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ks-btn-secondary py-2 text-xs"
                  >
                    e-NAM Portal ↗
                  </a>
                  <button type="button" onClick={loadMandiPrices} className="ks-btn-secondary py-2 text-xs">
                    Try again
                  </button>
                </div>
              </div>
            )}

            {!mandiLoading && mandiPrices?.available && (
              <div className="space-y-3">
                {mandiPrices.records.length === 0 ? (
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    No mandi records matched your selected filters for {selectedDistrict}, {selectedState}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="border-b border-stone-200 text-xs uppercase text-slate-500 dark:border-emerald-950">
                        <tr>
                          <th className="py-2 pr-3">Crop</th>
                          <th className="py-2 pr-3">Mandi</th>
                          <th className="py-2 pr-3">Market Date</th>
                          <th className="py-2 pr-3">Min (₹/q)</th>
                          <th className="py-2 pr-3">Modal (₹/q)</th>
                          <th className="py-2">Max (₹/q)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                        {mandiPrices.records.map((rec, idx) => (
                          <tr key={`${rec.mandi}-${idx}`}>
                            <td className="py-2 pr-3 font-semibold">{rec.crop}</td>
                            <td className="py-2 pr-3">
                              {rec.mandi}, {rec.district}
                            </td>
                            <td className="py-2 pr-3">{rec.marketDate}</td>
                            <td className="py-2 pr-3">{rec.minPriceInr ?? '—'}</td>
                            <td className="py-2 pr-3 font-bold text-brand-700 dark:text-brand-400">
                              {rec.modalPriceInr ?? '—'}
                            </td>
                            <td className="py-2">{rec.maxPriceInr ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Regional Community Crop Popularity */}
          <section className="ks-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t.mandi.trendsTitle} — {selectedDistrict}
              </h2>
              {trendsDemo && <DemoBadge label={t.common.communityEstimate} />}
            </div>

            <CropPopularityChart trends={trends} />

            <button
              type="button"
              onClick={() => setShowTrendDetails(!showTrendDetails)}
              className="ks-btn-secondary text-xs"
            >
              <span>{showTrendDetails ? 'Hide Details' : 'View Details & Formula'}</span>
              {showTrendDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showTrendDetails && (
              <div className="space-y-3 border-t border-stone-200 pt-3 dark:border-emerald-950">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.mandi.trendsFormulaNote}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left text-xs">
                    <thead className="border-b border-stone-200 uppercase text-slate-500 dark:border-emerald-950">
                      <tr>
                        <th className="py-2 pr-3">Rank</th>
                        <th className="py-2 pr-3">Crop</th>
                        <th className="py-2 pr-3">Area Share</th>
                        <th className="py-2 pr-3">Farmers</th>
                        <th className="py-2 pr-3">Index</th>
                        <th className="py-2">Change</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                      {trends.map((item) => {
                        const diff =
                          item.previous_rank !== null ? item.previous_rank - item.current_rank : 0;
                        return (
                          <tr key={item.crop_name}>
                            <td className="py-2 pr-3 font-bold">#{item.current_rank}</td>
                            <td className="py-2 pr-3 font-semibold">{item.crop_name}</td>
                            <td className="py-2 pr-3">{item.area_share_pct}%</td>
                            <td className="py-2 pr-3">{item.farmer_count}</td>
                            <td className="py-2 pr-3 font-bold">{item.popularity_index}</td>
                            <td className="py-2">
                              {diff > 0 ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                  <ArrowUp className="h-3 w-3" /> +{diff}
                                </span>
                              ) : diff < 0 ? (
                                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                                  <ArrowDown className="h-3 w-3" /> {diff}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <Minus className="h-3 w-3" /> Steady
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
