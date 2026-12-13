import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Article } from '../../types';
import { CompatibilityMatrix } from '../common/CompatibilityMatrix';
import { SubmitArticleModal } from '../common/SubmitArticleModal';
import { ArticleEditorModal } from '../common/ArticleEditorModal';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  Heart,
  Droplet,
  Search,
  PenTool,
  ShieldAlert,
  Calendar,
  UserCheck,
  Award,
  ChevronRight,
  Edit3,
  Plus,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
} from 'lucide-react';

export const GuidePage: React.FC = () => {
  const { articles, navigate, currentRole, moveArticle } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewTab, setViewTab] = useState<'approved' | 'pending'>('approved');
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('edit');
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const canManageArticles = currentRole === 'admin' || currentRole === 'coordinator';

  const categories = [
    'all',
    'Eligibility',
    'Health & Safety',
    'Thalassemia Care',
    'Science & Myths',
    'Emergency Guide',
    'Medical Science',
  ];

  // Distinguish approved vs pending
  const approvedArticles = useMemo(() => {
    return articles.filter((a) => !a.approvalStatus || a.approvalStatus === 'approved');
  }, [articles]);

  const pendingArticles = useMemo(() => {
    return articles.filter((a) => a.approvalStatus === 'pending');
  }, [articles]);

  const displayedArticles = useMemo(() => {
    const sourceList = viewTab === 'pending' ? pendingArticles : approvedArticles;

    const filtered = sourceList.filter((a) => {
      // Category filter
      if (selectedCategory !== 'all') {
        const catLower = selectedCategory.toLowerCase();
        const articleCatLower = a.category.toLowerCase();
        const hasMatchingTag = a.tags ? a.tags.some((t) => t.toLowerCase() === catLower) : false;
        if (articleCatLower !== catLower && !hasMatchingTag) {
          return false;
        }
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = a.title.toLowerCase().includes(q);
        const inSummary = a.summary.toLowerCase().includes(q);
        const inAuthor = a.author.toLowerCase().includes(q);
        const inTags = a.tags ? a.tags.some((t) => t.toLowerCase().includes(q)) : false;
        if (!inTitle && !inSummary && !inAuthor && !inTags) return false;
      }

      return true;
    });

    return filtered;
  }, [approvedArticles, pendingArticles, viewTab, selectedCategory, searchQuery]);

  return (
    <div className="py-12 bg-[#FAF9F7] min-h-screen" id="guide-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        
        {/* Top Header & Contributor Call-to-Action */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200/80">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100/80 text-[#8F1D25] text-xs font-bold mb-3">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Evidence-Based Health Literacy & Clinical Guidance</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Educational Library & Clinical Guide
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              Explore medical insights on transfusion science, pre-donation preparation, post-donation recovery, universal donor safety,
              and pediatric care for Thalassemia patients across Pakistan.
            </p>
          </div>

          {/* Action to Submit Article / Contributor Program */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {canManageArticles && (
              <button
                type="button"
                onClick={() => {
                  setEditingArticle(null);
                  setEditorMode('create');
                  setEditorOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New / Publish Guide</span>
              </button>
            )}
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-[#B4232C] hover:bg-[#8F1D25] text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-sm hover:shadow transition-all group cursor-pointer"
              id="submit-guide-btn"
            >
              <PenTool className="w-4 h-4 group-hover:rotate-12 transition-transform" />
              <span>Contribute a Guide / Article</span>
            </button>
          </div>
        </div>

        {/* Educational Library Core Section */}
        <div className="space-y-8" id="educational-library-section">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8F1D25] uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Verified Clinical Knowledge</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Educational Library</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Explore donor eligibility, clinical safety standards, Thalassemia care, and verified medical publications.
              </p>
            </div>

            {/* View Mode Toggle: Published vs Pending Review Queue */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 p-1 rounded-2xl self-start md:self-auto shadow-xs">
              <button
                onClick={() => setViewTab('approved')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewTab === 'approved'
                    ? 'bg-[#B4232C] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Published Guides ({approvedArticles.length})
              </button>
              <button
                onClick={() => setViewTab('pending')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewTab === 'pending'
                    ? 'bg-[#B4232C] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Pending Verification</span>
                <span className="px-1.5 py-0.2 rounded-full bg-red-100 text-[#8F1D25] text-[10px]">
                  {pendingArticles.length}
                </span>
              </button>
            </div>
          </div>

          {/* Search bar and Category Pills */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search educational library (e.g., Eligibility, Hemoglobin, Thalassemia, Safety)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-slate-50/50"
                />
              </div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 font-semibold cursor-pointer"
                >
                  Clear search
                </button>
              )}
            </div>

            {/* Category pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-[#B4232C] text-white shadow-xs shadow-red-900/20'
                      : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat === 'all' ? 'All Topics' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* In-Library Interactive Pre-Donation & Post-Donation Cards */}
          {selectedCategory === 'all' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="educational-library-care-cards">
              {/* Pre-Donation Card */}
              <div
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4"
                id="pre-donation-checklist-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        Phase 1: Preparation
                      </span>
                      <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">Pre-Donation Checklist</h3>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline-block">24 Hours Prior</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Preparing your body before giving blood ensures a smooth donation, prevents lightheadedness, and optimizes recipient blood product quality.
                </p>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">•</span>
                    <span><strong>Hydration:</strong> Drink at least 500ml–1L extra water or fresh juice to maintain high blood volume.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">•</span>
                    <span><strong>Nutritious Meal:</strong> Eat an iron-rich meal (lentils, eggs, spinach, dates) 2–3 hours prior. Avoid greasy fast foods.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">•</span>
                    <span><strong>Quality Sleep:</strong> Ensure 7 to 8 hours of restful sleep the night before donation.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold mt-0.5">•</span>
                    <span><strong>ID & Attire:</strong> Bring your official CNIC or UET Student ID and wear loose-sleeved clothes.</span>
                  </li>
                </ul>

                <div className="pt-2">
                  <button
                    onClick={() => navigate('article-detail', { articleSlug: 'who-can-donate-blood-complete-eligibility-guide' })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B4232C] hover:text-[#8F1D25] hover:underline cursor-pointer"
                  >
                    <span>Read Complete Preparation & Recovery Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Post-Donation Card */}
              <div
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4"
                id="post-donation-recovery-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-[#B4232C] flex items-center justify-center font-bold">
                      <Heart className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded-md">
                        Phase 2: Recovery
                      </span>
                      <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">Post-Donation Recovery</h3>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline-block">First 24 Hours</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Your body replaces plasma volume within 24 to 48 hours. Follow these key steps to feel energetic and healthy right after giving blood.
                </p>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#B4232C] font-bold mt-0.5">•</span>
                    <span><strong>Rest in Lounge:</strong> Relax in the refreshment area for 10–15 minutes and enjoy juice & biscuits.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#B4232C] font-bold mt-0.5">•</span>
                    <span><strong>Bandage Care:</strong> Keep the adhesive bandage on your arm for at least 4 to 5 hours. Keep it clean.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#B4232C] font-bold mt-0.5">•</span>
                    <span><strong>Avoid Strenuous Effort:</strong> Do not lift heavy weights, run, or engage in rigorous gym workouts for 24 hours.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#B4232C] font-bold mt-0.5">•</span>
                    <span><strong>Continuous Hydration:</strong> Drink plenty of water and natural fluids throughout the entire day.</span>
                  </li>
                </ul>

                <div className="pt-2">
                  <button
                    onClick={() => navigate('article-detail', { articleSlug: 'who-can-donate-blood-complete-eligibility-guide' })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B4232C] hover:text-[#8F1D25] hover:underline cursor-pointer"
                  >
                    <span>Read Complete Preparation & Recovery Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Pending Verification Notice banner if in pending view */}
          {viewTab === 'pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Articles Pending Verification</strong>
                <span>
                  These articles have been submitted by community members, doctors, and students. They undergo
                  credential verification and medical check by BDS UET Medical Officers before being approved.
                </span>
                {currentRole === 'admin' && (
                  <button
                    onClick={() => navigate('admin')}
                    className="mt-2 block font-bold text-[#B4232C] hover:underline"
                  >
                    Open Admin Console to approve or review submissions →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Articles Grid */}
          {displayedArticles.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">No Guides Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No articles match your selected topic &ldquo;{selectedCategory}&rdquo; and search query. Try another keyword
                or be the first to contribute a guide!
              </p>
              <button
                onClick={() => setIsSubmitModalOpen(true)}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#B4232C] hover:underline"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Submit an Article Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayedArticles.map((article) => (
                <div
                  key={article.id}
                  className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  id={`article-card-${article.id}`}
                >
                  <div>
                    <div
                      className={
                        article.id === 'art-1' || article.id === 'art-3' || article.id === 'art-5' || article.id === 'art-7'
                          ? 'aspect-video w-full overflow-hidden bg-white relative'
                          : 'h-44 overflow-hidden bg-slate-100 relative'
                      }
                    >
                      <img
                        src={article.featuredImage}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        className={
                          article.id === 'art-1' || article.id === 'art-3' || article.id === 'art-5' || article.id === 'art-7'
                            ? 'w-full h-full object-contain'
                            : 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
                        }
                      />
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-slate-900 font-bold text-[11px] px-2.5 py-1 rounded-lg shadow-xs">
                        {article.category}
                      </div>

                      {article.approvalStatus === 'pending' ? (
                        <div className="absolute top-3 right-3 bg-amber-500 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-lg shadow-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Pending Review</span>
                        </div>
                      ) : (
                        <div className="absolute top-3 right-3 bg-emerald-600/95 backdrop-blur-xs text-white font-bold text-[10px] px-2 py-0.5 rounded-lg shadow-xs flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified</span>
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-2 flex-wrap">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{article.readTime}</span>
                        <span>•</span>
                        <span className="font-semibold text-slate-700">{article.author}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug group-hover:text-[#B4232C] transition-colors line-clamp-2">
                        {article.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                        {article.summary}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-0 space-y-2.5">
                    {currentRole === 'admin' && (() => {
                      const globalIdx = articles.findIndex((a) => a.id === article.id);
                      if (globalIdx === -1) return null;
                      return (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[11px]">
                          <span className="font-extrabold text-slate-700 uppercase tracking-wider">
                            Priority #{globalIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveArticle(article.id, 0)}
                              className="px-1.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-[#B4232C] disabled:opacity-40 text-slate-700 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed flex items-center gap-0.5"
                              title="Move guide to top priority (#1)"
                            >
                              <ArrowUpToLine className="w-3 h-3" />
                              <span>Top</span>
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveArticle(article.id, 'up')}
                              className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                              title="Move guide earlier"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx >= articles.length - 1}
                              onClick={() => moveArticle(article.id, 'down')}
                              className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                              title="Move guide later"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <select
                              aria-label={`Priority for ${article.title}`}
                              value={globalIdx + 1}
                              onChange={(e) => moveArticle(article.id, Number(e.target.value) - 1)}
                              className="px-1.5 py-0.5 rounded-lg bg-white border border-slate-200 font-bold text-slate-800 outline-none cursor-pointer"
                            >
                              {articles.map((_, idx) => (
                                <option key={idx} value={idx + 1}>
                                  #{idx + 1}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate('article-detail', { articleSlug: article.slug })}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-red-50 text-[#B4232C] font-bold text-xs py-2.5 rounded-xl transition-all border border-slate-200 hover:border-red-200"
                      >
                        <span>Read Guide</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      {canManageArticles && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArticle(article);
                            setEditorMode('edit');
                            setEditorOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all shrink-0"
                          title="Edit Guide"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Community Contributor Callout Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-red-950 rounded-3xl p-6 sm:p-10 text-white border border-slate-800 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-red-300 uppercase tracking-wider">
              <Award className="w-4 h-4 text-amber-400" />
              <span>BDS UET Medical Authorship Program</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              Want to share health insights or clinical research?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Medical students, certified doctors, dietitians, and student leaders can publish educational articles
              on our platform. All submissions are verified for clinical accuracy before going live.
            </p>
          </div>
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="bg-white text-[#8F1D25] hover:bg-red-50 font-extrabold text-xs sm:text-sm px-6 py-3.5 rounded-2xl shadow-lg transition-all shrink-0 flex items-center gap-2"
          >
            <PenTool className="w-4 h-4" />
            <span>Submit Your Article</span>
          </button>
        </div>

        {/* Interactive Compatibility Matrix Section */}
        <div className="bg-white rounded-3xl p-4 sm:p-8 lg:p-10 border border-slate-200/80 shadow-xs">
          <div className="max-w-2xl mb-4 sm:mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#B4232C]">Interactive Tool</span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Check Blood Compatibility</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select any donor or recipient blood group to inspect medical cross-match permissions instantly.
            </p>
          </div>
          <CompatibilityMatrix />
        </div>
      </div>

      {/* Contributor Submission Modal */}
      <SubmitArticleModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
      />

      {/* Officer Article Create / Edit Modal */}
      <ArticleEditorModal
        isOpen={editorOpen}
        mode={editorMode}
        article={editingArticle}
        onClose={() => {
          setEditorOpen(false);
          setEditingArticle(null);
        }}
      />
    </div>
  );
};
