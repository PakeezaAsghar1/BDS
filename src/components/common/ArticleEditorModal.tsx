import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleApprovalStatus } from '../../types';
import {
  X,
  Edit3,
  BookOpen,
  Save,
  Image as ImageIcon,
  Upload,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Mail,
  Sparkles,
} from 'lucide-react';

interface ArticleEditorModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  article?: Article | null;
  onClose: () => void;
  onSaved?: (saved: Article) => void;
}

const IMAGE_PRESETS = [
  {
    label: 'Medical Science / Lab',
    url: '/images/guide/why-donate-blood.jpeg',
  },
  {
    label: 'Donor Care / Phlebotomy',
    url: '/images/guide/donate-blood-save-a-life.jpg',
  },
  {
    label: 'Hospital & Emergency Care',
    url: '/images/guide/myth-vs-facts.jpeg',
  },
  {
    label: 'Nutrition & Iron Foods',
    url: '/images/guide/balanced-diet-hemoglobin.jpeg',
  },
  {
    label: 'Thalassemia Care',
    url: '/images/guide/thalassemia-lifeline.jpg',
  },
  {
    label: 'Eligibility & Preparation',
    url: '/images/guide/who-can-donate.png',
  },
];

const BASE_CATEGORIES = [
  'Health & Safety',
  'Eligibility',
  'Medical Science',
  'Myths & Facts',
  'Science & Myths',
  'Thalassemia Care',
  'Emergency Guide',
];

export const ArticleEditorModal: React.FC<ArticleEditorModalProps> = ({
  isOpen,
  mode,
  article,
  onClose,
  onSaved,
}) => {
  const { currentUser, currentRole, articles, submitArticle, updateArticle, moveArticle, showToast } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Health & Safety');
  const [approvalStatus, setApprovalStatus] = useState<ArticleApprovalStatus>('approved');
  const [rejectionReason, setRejectionReason] = useState('');
  const [readTime, setReadTime] = useState('4 min read');
  const [tagsInput, setTagsInput] = useState('Blood Donation, Health Literacy, UET Narowal');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [featuredImage, setFeaturedImage] = useState(IMAGE_PRESETS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');

  const [author, setAuthor] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [authorPhone, setAuthorPhone] = useState('');
  const [authorAffiliation, setAuthorAffiliation] = useState('');
  const [authorCnicOrRoll, setAuthorCnicOrRoll] = useState('');

  const [notifyAuthor, setNotifyAuthor] = useState(false);
  const [priorityPosition, setPriorityPosition] = useState<number>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setNotifyAuthor(false);

    if (mode === 'edit' && article) {
      setTitle(article.title || '');
      setCategory(article.category || 'Health & Safety');
      setApprovalStatus(article.approvalStatus || 'approved');
      setRejectionReason(article.rejectionReason || '');
      setReadTime(article.readTime || '4 min read');
      setTagsInput((article.tags || []).join(', '));
      setSummary(article.summary || '');
      setContent(article.content || '');

      const img = article.featuredImage || IMAGE_PRESETS[0].url;
      const isPreset = IMAGE_PRESETS.some((p) => p.url === img);
      setFeaturedImage(isPreset ? img : IMAGE_PRESETS[0].url);
      setCustomImageUrl(isPreset ? '' : img);

      setAuthor(article.author || '');
      setAuthorRole(article.authorRole || '');
      setAuthorEmail(article.authorEmail || '');
      setAuthorPhone(article.authorPhone || '');
      setAuthorAffiliation(article.authorAffiliation || '');
      setAuthorCnicOrRoll(article.authorCnicOrRoll || '');
      const currentIdx = articles.findIndex((a) => a.id === article.id);
      setPriorityPosition(currentIdx >= 0 ? currentIdx + 1 : 1);
    } else {
      setTitle('');
      setCategory('Health & Safety');
      setApprovalStatus('approved');
      setRejectionReason('');
      setReadTime('4 min read');
      setTagsInput('Blood Donation, Health Literacy, UET Narowal');
      setSummary('');
      setContent('');
      setFeaturedImage(IMAGE_PRESETS[0].url);
      setCustomImageUrl('');

      setAuthor(currentUser?.name || '');
      setAuthorRole(
        currentRole === 'admin'
          ? 'BDS Executive Administrator'
          : 'BDS Medical Coordinator'
      );
      setAuthorEmail(currentUser?.email || '');
      setAuthorPhone(currentUser?.phone || '');
      setAuthorAffiliation(currentUser?.campus || 'UET Narowal Campus');
      setAuthorCnicOrRoll(currentUser?.specialId || '');
      setPriorityPosition(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, article?.id]);

  if (!isOpen) return null;

  const categoryOptions = BASE_CATEGORIES.includes(category)
    ? BASE_CATEGORIES
    : [category, ...BASE_CATEGORIES];

  const activeImagePreview = customImageUrl.trim() || featuredImage;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Please choose an image under 5MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        setCustomImageUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || title.trim().length < 5) {
      setError('Please enter a descriptive article title (at least 5 characters).');
      return;
    }
    if (!summary.trim() || summary.trim().length < 15) {
      setError('Please enter a summary (at least 15 characters).');
      return;
    }
    if (!content.trim() || content.trim().length < 30) {
      setError('Please provide the article body content (at least 30 characters).');
      return;
    }
    if (!author.trim()) {
      setError('Author name cannot be empty.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Partial<Article> = {
      title: title.trim(),
      category: category.trim() || 'Health & Safety',
      approvalStatus,
      rejectionReason: approvalStatus === 'rejected' ? rejectionReason.trim() : undefined,
      readTime: readTime.trim() || '4 min read',
      tags: parsedTags.length > 0 ? parsedTags : ['Blood Donation', 'UET Narowal'],
      summary: summary.trim(),
      content: content.trim(),
      featuredImage: activeImagePreview || '/images/guide/why-donate-blood.jpeg',
      author: author.trim(),
      authorRole: authorRole.trim() || 'BDS Editorial Contributor',
      authorEmail: authorEmail.trim() || undefined,
      authorPhone: authorPhone.trim() || undefined,
      authorAffiliation: authorAffiliation.trim() || undefined,
      authorCnicOrRoll: authorCnicOrRoll.trim() || undefined,
    };

    setIsSaving(true);
    try {
      if (mode === 'edit' && article) {
        const updated = await updateArticle(article.id, payload, { notifyAuthor });
        if (updated) {
          if (currentRole === 'admin' && priorityPosition >= 1) {
            const currentIdx = articles.findIndex((a) => a.id === article.id);
            if (currentIdx !== -1 && currentIdx !== priorityPosition - 1) {
              moveArticle(article.id, priorityPosition - 1);
            }
          }
          onSaved?.(updated);
          onClose();
        }
      } else {
        const created = await submitArticle(
          {
            ...payload,
            isCommunitySubmission: approvalStatus === 'pending',
          },
          currentRole === 'admin' ? { priorityPosition } : undefined
        );
        onSaved?.(created);
        onClose();
      }
    } catch {
      setError('Failed to save article changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-red-900 to-[#B4232C] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center text-white">
              {mode === 'edit' ? <Edit3 className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {mode === 'edit' ? 'Edit Educational Guide / Article' : 'Create & Publish New Guide'}
                </h3>
                {mode === 'edit' && article && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/15 text-white">
                    Currently: {article.approvalStatus || 'approved'}
                  </span>
                )}
              </div>
              <p className="text-xs text-red-100">
                {mode === 'edit'
                  ? 'Modify approved/published, pending, or rejected article content and metadata'
                  : 'Authoritative Admin & Team publishing desk for BDS UET Educational Library'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Publication Status & Core Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Publication Status
              </label>
              <select
                value={approvalStatus}
                onChange={(e) => setApprovalStatus(e.target.value as ArticleApprovalStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-white"
              >
                <option value="approved">Approved & Published Live</option>
                <option value="pending">Pending Editorial Review</option>
                <option value="rejected">Rejected / Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-white"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Read Time</label>
              <input
                type="text"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                placeholder="e.g. 5 min read"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-white"
              />
            </div>

            {currentRole === 'admin' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Admin Display Priority
                </label>
                <select
                  value={priorityPosition}
                  onChange={(e) => setPriorityPosition(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-white"
                >
                  {Array.from(
                    { length: mode === 'edit' ? Math.max(1, articles.length) : articles.length + 1 },
                    (_, idx) => (
                      <option key={idx} value={idx + 1}>
                        #{idx + 1}{idx === 0 ? ' (Top Priority)' : ''}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            {approvalStatus === 'rejected' && (
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-rose-800 mb-1">
                  Rejection / Revision Note
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide reason or requested editorial revisions..."
                  className="w-full px-3 py-2 rounded-xl border border-rose-200 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
                />
              </div>
            )}
          </div>

          {/* Title, Summary, Tags */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Article Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter clear, descriptive guide title"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Summary / Key Takeaway <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="2-3 sentences displayed on guide preview cards"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Topics / Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. Eligibility, Safety, Hemoglobin"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
              />
            </div>
          </div>

          {/* Cover Image Picker & Upload */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#B4232C]" />
                <span>Featured Cover Image</span>
              </label>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#B4232C] text-xs font-bold text-slate-700 cursor-pointer shadow-2xs transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#B4232C]" />
                <span>Upload Image File</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {IMAGE_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.url}
                  onClick={() => {
                    setFeaturedImage(preset.url);
                    setCustomImageUrl('');
                  }}
                  className={`p-1.5 rounded-xl border text-left text-[10px] font-semibold transition-all ${
                    featuredImage === preset.url && !customImageUrl
                      ? 'border-[#B4232C] bg-red-50 text-[#8F1D25] ring-2 ring-[#B4232C]/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                  }`}
                >
                  <div className="h-10 rounded-lg overflow-hidden mb-1 bg-slate-100">
                    <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                  </div>
                  <span className="truncate block">{preset.label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                placeholder="Or paste custom image URL (https://... or /images/...)"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                className="flex-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none bg-white"
              />
              {activeImagePreview && (
                <div className="w-24 h-14 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                  <img
                    src={activeImagePreview}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Full Content */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Full Article Content <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Supports Markdown headings (##, ###) and bullet lists (-)
              </span>
            </div>
            <textarea
              rows={9}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write or update full guide sections here..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono leading-relaxed focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
            />
          </div>

          {/* Author & Attribution */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#B4232C]" />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Author Attribution & Credentials
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Author Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Author Role / Title
                </label>
                <input
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Author Email
                </label>
                <input
                  type="email"
                  value={authorEmail}
                  onChange={(e) => setAuthorEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Affiliation / Campus
                </label>
                <input
                  type="text"
                  value={authorAffiliation}
                  onChange={(e) => setAuthorAffiliation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Phone / Contact
                </label>
                <input
                  type="text"
                  value={authorPhone}
                  onChange={(e) => setAuthorPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Verification ID (Roll / PMDC)
                </label>
                <input
                  type="text"
                  value={authorCnicOrRoll}
                  onChange={(e) => setAuthorCnicOrRoll(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#B4232C] focus:outline-none"
                />
              </div>
            </div>

            {mode === 'edit' && authorEmail.trim().includes('@') && (
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyAuthor}
                  onChange={(e) => setNotifyAuthor(e.target.checked)}
                  className="w-4 h-4 accent-[#B4232C] rounded"
                />
                <Mail className="w-4 h-4 text-[#B4232C] shrink-0" />
                <span>
                  Send email notification to <strong className="font-mono">{authorEmail.trim()}</strong> about these editorial edits
                </span>
              </label>
            )}
          </div>

          {/* Footer Status & Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {approvalStatus === 'approved' && (
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Will be published live immediately</span>
                </span>
              )}
              {approvalStatus === 'pending' && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Placed in Pending Verification queue</span>
                </span>
              )}
              {approvalStatus === 'rejected' && (
                <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Hidden from public Educational Library</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="bg-[#B4232C] hover:bg-[#8F1D25] disabled:opacity-50 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5"
              >
                {mode === 'edit' ? (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isSaving ? 'Saving...' : 'Save Article Changes'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isSaving
                        ? 'Publishing...'
                        : approvalStatus === 'approved'
                        ? 'Publish Guide Now'
                        : 'Save Guide'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
