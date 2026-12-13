import React, { useState, useEffect, useMemo } from 'react';
import {
  Camera,
  MapPin,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  Share2,
  Search,
  Plus,
  LayoutGrid,
  Layers,
  Sparkles,
  Maximize2,
  Edit3,
  Trash2,
  Upload,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  FolderPlus,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GalleryAlbum, GalleryItem } from '../../data/galleryData';
import { readImageFileAsDataUrl } from '../../utils/imageUpload';

type GalleryCategory = GalleryItem['category'];

const CATEGORY_LABELS: Record<GalleryCategory, string> = {
  camps: 'Blood Camp',
  volunteers: 'Volunteers & Awards',
  rallies: 'Awareness Walk',
  emergency: 'Emergency Response',
  campus: 'Campus Life',
};

type PhotoModalState =
  | { mode: 'grid-add' }
  | { mode: 'grid-edit'; item: GalleryItem }
  | { mode: 'album-add'; albumId: string; albumTitle: string }
  | {
      mode: 'album-edit';
      albumId: string;
      albumTitle: string;
      photoIndex: number;
      photo: { url: string; title: string; caption: string };
    }
  | null;

type DeleteConfirmState =
  | { type: 'grid'; id: string; title: string }
  | { type: 'album'; id: string; title: string }
  | { type: 'album-photo'; albumId: string; photoIndex: number; title: string }
  | null;

export const GalleryPage: React.FC = () => {
  const {
    showToast,
    navigate,
    currentRole,
    currentUser,
    galleryItems,
    galleryAlbums,
    submitGalleryMoment,
    addGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    moveGalleryItem,
    addGalleryAlbum,
    updateGalleryAlbum,
    deleteGalleryAlbum,
    moveGalleryAlbum,
    addPhotoToAlbum,
    replaceAlbumPhoto,
    moveAlbumPhoto,
    deleteAlbumPhoto,
  } = useApp();

  const canManageGallery = currentRole === 'admin' || currentRole === 'coordinator';

  // View mode: 'stack' | 'grid'
  const [viewMode, setViewMode] = useState<'stack' | 'grid'>('stack');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected album ID for live full story/collection viewer
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);

  // Classic grid lightbox index
  const [selectedGridIndex, setSelectedGridIndex] = useState<number | null>(null);

  // Contribute Moment modal state (with real file upload)
  const [contributeModalOpen, setContributeModalOpen] = useState<boolean>(false);
  const [contributeTitle, setContributeTitle] = useState<string>('');
  const [contributeCategory, setContributeCategory] = useState<GalleryCategory>('camps');
  const [contributeLocation, setContributeLocation] = useState<string>('Main Auditorium, UET Narowal');
  const [contributeStory, setContributeStory] = useState<string>('');
  const [contributeImageUrl, setContributeImageUrl] = useState<string>('');
  const [contributeSubmitterName, setContributeSubmitterName] = useState<string>('');
  const [contributeSubmitterEmail, setContributeSubmitterEmail] = useState<string>('');
  const [isReadingContributeImg, setIsReadingContributeImg] = useState<boolean>(false);
  const [isSubmittingMoment, setIsSubmittingMoment] = useState<boolean>(false);

  // Photo Add / Edit / Replace modal state
  const [photoModal, setPhotoModal] = useState<PhotoModalState>(null);
  const [formPhotoUrl, setFormPhotoUrl] = useState<string>('');
  const [formPhotoTitle, setFormPhotoTitle] = useState<string>('');
  const [formPhotoCategory, setFormPhotoCategory] = useState<GalleryCategory>('camps');
  const [formPhotoCategoryLabel, setFormPhotoCategoryLabel] = useState<string>('Blood Camp');
  const [formPhotoLocation, setFormPhotoLocation] = useState<string>('UET Narowal Campus');
  const [formPhotoDate, setFormPhotoDate] = useState<string>('March 2026');
  const [formPhotoStats, setFormPhotoStats] = useState<string>('Student Led');
  const [formPhotoDesc, setFormPhotoDesc] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);

  // Album Create / Edit modal state
  const [albumModalOpen, setAlbumModalOpen] = useState<boolean>(false);
  const [editingAlbum, setEditingAlbum] = useState<GalleryAlbum | null>(null);
  const [formAlbumTitle, setFormAlbumTitle] = useState<string>('');
  const [formAlbumCategory, setFormAlbumCategory] = useState<GalleryCategory>('camps');
  const [formAlbumDate, setFormAlbumDate] = useState<string>('');
  const [formAlbumLocation, setFormAlbumLocation] = useState<string>('Main Auditorium, UET Narowal');
  const [formAlbumStats, setFormAlbumStats] = useState<string>('BDS Campus Drive');
  const [formAlbumCuratorName, setFormAlbumCuratorName] = useState<string>('');
  const [formAlbumCuratorRole, setFormAlbumCuratorRole] = useState<string>('Media Coordinator');
  const [formAlbumNote, setFormAlbumNote] = useState<string>('');
  const [formAlbumCoverUrl, setFormAlbumCoverUrl] = useState<string>('');
  const [formAlbumFirstPhotoTitle, setFormAlbumFirstPhotoTitle] = useState<string>('');
  const [formAlbumExtraPhotos, setFormAlbumExtraPhotos] = useState<
    Array<{ url: string; title: string; caption: string }>
  >([]);
  const [formPhotoPriority, setFormPhotoPriority] = useState<number>(1);
  const [formAlbumPriority, setFormAlbumPriority] = useState<number>(1);
  const [isUploadingAlbumCover, setIsUploadingAlbumCover] = useState<boolean>(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<DeleteConfirmState>(null);

  const categories = [
    { id: 'all', label: 'All Moments' },
    { id: 'camps', label: 'Blood Camps' },
    { id: 'volunteers', label: 'Volunteers & Honors' },
    { id: 'rallies', label: 'Awareness Walks' },
    { id: 'emergency', label: 'Emergency Transit' },
    { id: 'campus', label: 'Campus Life' },
  ];

  // Live selected album
  const selectedAlbum = useMemo(
    () => (selectedAlbumId ? galleryAlbums.find((a) => a.id === selectedAlbumId) || null : null),
    [galleryAlbums, selectedAlbumId]
  );

  // Keep photo index within bounds when photos are added/removed
  useEffect(() => {
    if (selectedAlbum && selectedAlbum.allImages.length > 0) {
      if (activePhotoIndex >= selectedAlbum.allImages.length) {
        setActivePhotoIndex(selectedAlbum.allImages.length - 1);
      }
    }
  }, [selectedAlbum, activePhotoIndex]);

  // Filtered albums for stack view
  const filteredAlbums = useMemo(() => {
    return galleryAlbums.filter((album) => {
      const matchesFilter = activeFilter === 'all' || album.category === activeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        album.title.toLowerCase().includes(q) ||
        album.journalNote.toLowerCase().includes(q) ||
        album.location.toLowerCase().includes(q) ||
        album.curator.name.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [galleryAlbums, activeFilter, searchQuery]);

  // Filtered items for classic grid view
  const filteredGridItems = useMemo(() => {
    return galleryItems.filter((item) => {
      const matchesFilter = activeFilter === 'all' || item.category === activeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [galleryItems, activeFilter, searchQuery]);

  // Keep grid lightbox index safe
  useEffect(() => {
    if (selectedGridIndex !== null) {
      if (filteredGridItems.length === 0) {
        setSelectedGridIndex(null);
      } else if (selectedGridIndex >= filteredGridItems.length) {
        setSelectedGridIndex(filteredGridItems.length - 1);
      }
    }
  }, [filteredGridItems.length, selectedGridIndex]);

  // Keyboard navigation for viewer modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (photoModal || albumModalOpen || deleteTarget || contributeModalOpen) return;

      if (selectedAlbum && selectedAlbum.allImages.length > 0) {
        if (e.key === 'Escape') {
          setSelectedAlbumId(null);
        } else if (e.key === 'ArrowRight') {
          setActivePhotoIndex((prev) => (prev + 1) % selectedAlbum.allImages.length);
        } else if (e.key === 'ArrowLeft') {
          setActivePhotoIndex(
            (prev) => (prev - 1 + selectedAlbum.allImages.length) % selectedAlbum.allImages.length
          );
        }
      } else if (selectedGridIndex !== null && filteredGridItems.length > 0) {
        if (e.key === 'Escape') {
          setSelectedGridIndex(null);
        } else if (e.key === 'ArrowRight') {
          setSelectedGridIndex((prev) => (prev !== null ? (prev + 1) % filteredGridItems.length : 0));
        } else if (e.key === 'ArrowLeft') {
          setSelectedGridIndex((prev) =>
            prev !== null ? (prev - 1 + filteredGridItems.length) % filteredGridItems.length : 0
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedAlbum,
    selectedGridIndex,
    filteredGridItems.length,
    photoModal,
    albumModalOpen,
    deleteTarget,
    contributeModalOpen,
  ]);

  const handleOpenAlbum = (album: GalleryAlbum, photoIndex = 0) => {
    setSelectedAlbumId(album.id);
    setActivePhotoIndex(photoIndex);
  };

  // File upload helper
  const handleFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void,
    setBusy: (busy: boolean) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onLoaded(dataUrl);
      showToast('Photo Ready', 'Image loaded and optimized for preview.', 'info');
    } catch (err) {
      showToast(
        'Upload Error',
        err instanceof Error ? err.message : 'Unable to read selected image file.',
        'error'
      );
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleAlbumMultiPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsUploadingAlbumCover(true);
    try {
      const loaded: Array<{ url: string; title: string; caption: string }> = [];
      for (const file of files) {
        const dataUrl = await readImageFileAsDataUrl(file);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        loaded.push({
          url: dataUrl,
          title: cleanName || 'Album Photo',
          caption: formAlbumNote.trim() || cleanName || 'Campus Moment',
        });
      }
      if (!formAlbumCoverUrl.trim() && loaded.length > 0) {
        setFormAlbumCoverUrl(loaded[0].url);
        if (!formAlbumFirstPhotoTitle.trim()) {
          setFormAlbumFirstPhotoTitle(loaded[0].title);
        }
        if (loaded.length > 1) {
          setFormAlbumExtraPhotos((prev) => [...prev, ...loaded.slice(1)]);
        }
      } else {
        setFormAlbumExtraPhotos((prev) => [...prev, ...loaded]);
      }
      showToast(
        'Album Photos Ready',
        `${loaded.length} photo${loaded.length === 1 ? '' : 's'} attached to this album.`,
        'info'
      );
    } catch (err) {
      showToast(
        'Upload Error',
        err instanceof Error ? err.message : 'Unable to read selected image files.',
        'error'
      );
    } finally {
      setIsUploadingAlbumCover(false);
      e.target.value = '';
    }
  };

  // Open Photo Modal helpers
  const openAddGridPhotoModal = () => {
    setFormPhotoUrl('');
    setFormPhotoTitle('');
    setFormPhotoCategory('camps');
    setFormPhotoCategoryLabel('Blood Camp');
    setFormPhotoLocation('Main Auditorium, UET Narowal');
    setFormPhotoDate(
      new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    );
    setFormPhotoStats('Student Led');
    setFormPhotoDesc('');
    setFormPhotoPriority(1);
    setPhotoModal({ mode: 'grid-add' });
  };

  const openEditGridPhotoModal = (item: GalleryItem) => {
    setFormPhotoUrl(item.image);
    setFormPhotoTitle(item.title);
    setFormPhotoCategory(item.category);
    setFormPhotoCategoryLabel(item.categoryLabel);
    setFormPhotoLocation(item.location);
    setFormPhotoDate(item.date);
    setFormPhotoStats(item.stats || '');
    setFormPhotoDesc(item.description);
    setPhotoModal({ mode: 'grid-edit', item });
  };

  const openAddAlbumPhotoModal = (album: GalleryAlbum) => {
    setFormPhotoUrl('');
    setFormPhotoTitle('');
    setFormPhotoDesc('');
    setPhotoModal({ mode: 'album-add', albumId: album.id, albumTitle: album.title });
  };

  const openEditAlbumPhotoModal = (album: GalleryAlbum, photoIndex: number) => {
    const photo = album.allImages[photoIndex];
    if (!photo) return;
    setFormPhotoUrl(photo.url);
    setFormPhotoTitle(photo.title);
    setFormPhotoDesc(photo.caption);
    setPhotoModal({
      mode: 'album-edit',
      albumId: album.id,
      albumTitle: album.title,
      photoIndex,
      photo,
    });
  };

  const handleSavePhotoModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoModal) return;
    const trimmedUrl = formPhotoUrl.trim();
    const trimmedTitle = formPhotoTitle.trim();
    if (!trimmedUrl) {
      showToast('Image Required', 'Please upload an image file or provide an image path/URL.', 'warning');
      return;
    }
    if (!trimmedTitle) {
      showToast('Title Required', 'Please provide a descriptive title for the photo.', 'warning');
      return;
    }

    if (photoModal.mode === 'grid-add') {
      addGalleryItem(
        {
          title: trimmedTitle,
          category: formPhotoCategory,
          categoryLabel: formPhotoCategoryLabel.trim() || CATEGORY_LABELS[formPhotoCategory],
          image: trimmedUrl,
          location: formPhotoLocation.trim() || 'UET Narowal Campus',
          date: formPhotoDate.trim() || '2026',
          description: formPhotoDesc.trim() || trimmedTitle,
          stats: formPhotoStats.trim() || undefined,
          aspect: 'wide',
        },
        currentRole === 'admin' ? { priorityPosition: formPhotoPriority } : undefined
      );
    } else if (photoModal.mode === 'grid-edit') {
      updateGalleryItem(photoModal.item.id, {
        title: trimmedTitle,
        category: formPhotoCategory,
        categoryLabel: formPhotoCategoryLabel.trim() || CATEGORY_LABELS[formPhotoCategory],
        image: trimmedUrl,
        location: formPhotoLocation.trim() || 'UET Narowal Campus',
        date: formPhotoDate.trim() || '2026',
        description: formPhotoDesc.trim() || trimmedTitle,
        stats: formPhotoStats.trim() || undefined,
      });
    } else if (photoModal.mode === 'album-add') {
      addPhotoToAlbum(photoModal.albumId, {
        url: trimmedUrl,
        title: trimmedTitle,
        caption: formPhotoDesc.trim() || trimmedTitle,
      });
    } else if (photoModal.mode === 'album-edit') {
      replaceAlbumPhoto(photoModal.albumId, photoModal.photoIndex, {
        url: trimmedUrl,
        title: trimmedTitle,
        caption: formPhotoDesc.trim() || trimmedTitle,
      });
    }

    setPhotoModal(null);
  };

  // Open Album Create/Edit helpers
  const openCreateAlbumModal = () => {
    setEditingAlbum(null);
    setFormAlbumTitle('');
    setFormAlbumCategory('camps');
    setFormAlbumDate(
      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    );
    setFormAlbumLocation('Main Auditorium, UET Narowal');
    setFormAlbumStats('Campus Highlight');
    setFormAlbumCuratorName(currentUser?.name || 'BDS Media Coordinator');
    setFormAlbumCuratorRole(currentUser?.designation || 'Executive Coordinator');
    setFormAlbumNote('');
    setFormAlbumCoverUrl('');
    setFormAlbumFirstPhotoTitle('');
    setFormAlbumExtraPhotos([]);
    setFormAlbumPriority(1);
    setAlbumModalOpen(true);
  };

  const openEditAlbumModal = (album: GalleryAlbum) => {
    setEditingAlbum(album);
    setFormAlbumTitle(album.title);
    setFormAlbumCategory(album.category);
    setFormAlbumDate(album.date);
    setFormAlbumLocation(album.location);
    setFormAlbumStats(album.stats);
    setFormAlbumCuratorName(album.curator.name);
    setFormAlbumCuratorRole(album.curator.role);
    setFormAlbumNote(album.journalNote);
    setFormAlbumCoverUrl(album.coverImage);
    setFormAlbumFirstPhotoTitle(album.allImages[0]?.title || album.title);
    setFormAlbumExtraPhotos([]);
    const idx = galleryAlbums.findIndex((a) => a.id === album.id);
    setFormAlbumPriority(idx >= 0 ? idx + 1 : 1);
    setAlbumModalOpen(true);
  };

  const handleSaveAlbumModal = (e: React.FormEvent) => {
    e.preventDefault();
    const title = formAlbumTitle.trim();
    if (!title) {
      showToast('Album Title Required', 'Please enter a title for this story album.', 'warning');
      return;
    }

    if (editingAlbum) {
      updateGalleryAlbum(editingAlbum.id, {
        title,
        category: formAlbumCategory,
        categoryLabel: CATEGORY_LABELS[formAlbumCategory],
        date: formAlbumDate.trim() || editingAlbum.date,
        location: formAlbumLocation.trim() || editingAlbum.location,
        stats: formAlbumStats.trim() || editingAlbum.stats,
        journalNote: formAlbumNote.trim() || editingAlbum.journalNote,
        description: formAlbumNote.trim() || editingAlbum.description,
        curator: {
          name: formAlbumCuratorName.trim() || editingAlbum.curator.name,
          role: formAlbumCuratorRole.trim() || editingAlbum.curator.role,
          avatar: editingAlbum.curator.avatar,
        },
      });
      if (currentRole === 'admin' && formAlbumPriority >= 1) {
        const currentIdx = galleryAlbums.findIndex((a) => a.id === editingAlbum.id);
        if (currentIdx !== -1 && currentIdx !== formAlbumPriority - 1) {
          moveGalleryAlbum(editingAlbum.id, formAlbumPriority - 1);
        }
      }
    } else {
      if (!formAlbumCoverUrl.trim()) {
        showToast('Cover Photo Required', 'Please upload a cover image or enter an image URL.', 'warning');
        return;
      }
      const coverUrl = formAlbumCoverUrl.trim();
      const firstPhotoTitle = formAlbumFirstPhotoTitle.trim() || title;
      addGalleryAlbum(
        {
          title,
          date: formAlbumDate.trim() || '2026',
          category: formAlbumCategory,
          categoryLabel: CATEGORY_LABELS[formAlbumCategory],
          curator: {
            name: formAlbumCuratorName.trim() || currentUser?.name || 'BDS Media Team',
            role: formAlbumCuratorRole.trim() || 'Executive Coordinator',
            avatar: '',
          },
          journalNote: formAlbumNote.trim() || title,
          coverImage: coverUrl,
          middleImage: coverUrl,
          secondaryImage: coverUrl,
          extraCount: 0,
          location: formAlbumLocation.trim() || 'UET Narowal Campus',
          stats: formAlbumStats.trim() || 'BDS Impact',
          description: formAlbumNote.trim() || title,
          allImages: [
            {
              url: coverUrl,
              title: firstPhotoTitle,
              caption: formAlbumNote.trim() || firstPhotoTitle,
            },
            ...formAlbumExtraPhotos,
          ],
        },
        currentRole === 'admin' ? { priorityPosition: formAlbumPriority } : undefined
      );
    }

    setAlbumModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'grid') {
      deleteGalleryItem(deleteTarget.id);
      if (selectedGridIndex !== null) setSelectedGridIndex(null);
    } else if (deleteTarget.type === 'album') {
      deleteGalleryAlbum(deleteTarget.id);
      if (selectedAlbumId === deleteTarget.id) setSelectedAlbumId(null);
    } else if (deleteTarget.type === 'album-photo') {
      deleteAlbumPhoto(deleteTarget.albumId, deleteTarget.photoIndex);
    }
    setDeleteTarget(null);
  };

  const handleContributeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributeTitle.trim()) {
      showToast('Title Required', 'Please enter a title for your campus moment.', 'warning');
      return;
    }
    if (!contributeImageUrl.trim()) {
      showToast(
        'Photo Required',
        'Please upload a photo before submitting this moment for verification.',
        'warning'
      );
      return;
    }

    setIsSubmittingMoment(true);
    try {
      if (currentRole === 'admin') {
        addGalleryItem({
          title: contributeTitle.trim(),
          category: contributeCategory,
          categoryLabel: CATEGORY_LABELS[contributeCategory],
          image: contributeImageUrl.trim(),
          location: contributeLocation.trim() || 'UET Narowal Campus',
          date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          description: contributeStory.trim() || contributeTitle.trim(),
          stats: 'Live Moment',
          aspect: 'wide',
        });
      } else {
        const finalEmail = (contributeSubmitterEmail.trim() || currentUser?.email || '').trim();
        if (!finalEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
          showToast(
            'Valid Email Required',
            'Please provide a valid email address so we can notify you when your moment is approved or rejected.',
            'warning'
          );
          setIsSubmittingMoment(false);
          return;
        }
        await submitGalleryMoment({
          title: contributeTitle.trim(),
          category: contributeCategory,
          categoryLabel: CATEGORY_LABELS[contributeCategory],
          image: contributeImageUrl.trim(),
          location: contributeLocation.trim() || 'UET Narowal Campus',
          description: contributeStory.trim() || contributeTitle.trim(),
          submittedBy: contributeSubmitterName.trim() || currentUser?.name || 'Campus Visitor',
          submitterEmail: finalEmail,
        });
      }

      setContributeModalOpen(false);
      setContributeTitle('');
      setContributeStory('');
      setContributeImageUrl('');
      setContributeSubmitterName('');
      setContributeSubmitterEmail('');
    } finally {
      setIsSubmittingMoment(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-slate-900 selection:bg-red-100 selection:text-red-950 pb-28 pt-4 sm:pt-6" id="our-gallery-page">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Top Controls: Manager Authority Controls + Search Bar + Category Filters */}
        <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
          {/* Row 1: Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {canManageGallery ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Gallery Editor Active ({currentRole === 'admin' ? 'Admin' : 'Coordinator'})</span>
              </div>
            ) : (
              <div />
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              {canManageGallery && (
                <>
                  <button
                    type="button"
                    onClick={openAddGridPhotoModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap"
                    id="gallery-manager-add-photo-btn"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateAlbumModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap"
                    id="gallery-manager-new-album-btn"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-[#B4232C]" />
                    <span>New Album</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(currentRole === 'admin' ? 'admin' : 'team')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                    title="Open full Gallery Manager inside Dashboard"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#B4232C]" />
                    <span>Manage in Dashboard</span>
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  setContributeSubmitterName(currentUser?.name || '');
                  setContributeSubmitterEmail(currentUser?.email || '');
                  setContributeModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-[#B4232C] hover:bg-[#8F1D25] text-white text-xs sm:text-sm font-bold shadow-xs shadow-red-900/20 transition-all cursor-pointer whitespace-nowrap shrink-0"
                id="gallery-add-moment-top-btn"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add Moment</span>
              </button>
            </div>
          </div>

          {/* Row 2: Search Bar */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search moments..."
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-slate-200/90 rounded-full text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#B4232C]/10 focus:border-[#B4232C]/60 transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Row 3: Category Filter Pills */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 no-scrollbar text-xs sm:text-sm">
              {categories.map((cat) => {
                const isActive = activeFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveFilter(cat.id)}
                    className={`px-3.5 sm:px-4 py-1.5 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#B4232C] text-white shadow-xs shadow-red-900/20'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-semibold text-slate-500">
              {viewMode === 'stack'
                ? `${filteredAlbums.length} Story Album${filteredAlbums.length === 1 ? '' : 's'}`
                : `${filteredGridItems.length} Photo${filteredGridItems.length === 1 ? '' : 's'}`}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STACK VIEW                                                                */}
        {/* ========================================================================= */}
        {viewMode === 'stack' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-10 sm:gap-y-12 md:gap-x-8 md:gap-y-14 lg:gap-x-12 lg:gap-y-16" id="gallery-story-stacks-container">
            {filteredAlbums.length === 0 ? (
              <div className="col-span-full bg-white rounded-3xl border border-slate-200 p-10 text-center my-6 shadow-xs max-w-sm mx-auto">
                <Camera className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
                <h3 className="text-sm sm:text-base font-bold text-slate-800">No moments found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try selecting another category or clearing your search.
                </p>
                <button
                  onClick={() => {
                    setActiveFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-full cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              filteredAlbums.map((album) => (
                <div
                  key={album.id}
                  className="w-full flex flex-col items-center justify-center group select-none"
                  id={`gallery-album-${album.id}`}
                >
                  {/* Transparent Deck Container holding 4 cards (3 images + 1 white +photos card) */}
                  <div
                    onClick={() => handleOpenAlbum(album, 0)}
                    className="flex items-center justify-center cursor-pointer bg-transparent pt-3 pb-2 px-2 select-none"
                  >
                    <div className="flex items-center">
                      {/* CARD 1 */}
                      <div className="relative w-24 h-38 sm:w-28 sm:h-44 md:w-32 md:h-50 rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-md shrink-0 z-10 transform -rotate-3 group-hover:-rotate-4 group-hover:-translate-x-1.5 transition-transform duration-300">
                        <img
                          src={album.coverImage}
                          alt={album.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                      </div>

                      {/* CARD 2 */}
                      <div className="relative w-24 h-38 sm:w-28 sm:h-44 md:w-32 md:h-50 rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-md shrink-0 -ml-8 sm:-ml-9 md:-ml-10 z-20 transform rotate-1 group-hover:rotate-0 transition-transform duration-300">
                        <img
                          src={album.middleImage || album.allImages[1]?.url || album.coverImage}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                      </div>

                      {/* CARD 3 */}
                      <div className="relative w-24 h-38 sm:w-28 sm:h-44 md:w-32 md:h-50 rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-md shrink-0 -ml-8 sm:-ml-9 md:-ml-10 z-30 transform -rotate-2 group-hover:-rotate-1 transition-transform duration-300">
                        <img
                          src={album.secondaryImage || album.allImages[2]?.url || album.coverImage}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                      </div>

                      {/* CARD 4 */}
                      <div className="relative w-24 h-38 sm:w-28 sm:h-44 md:w-32 md:h-50 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-lg shrink-0 -ml-8 sm:-ml-9 md:-ml-10 z-40 flex flex-col items-center justify-center p-3 transform rotate-3 group-hover:rotate-4 group-hover:translate-x-1.5 transition-transform duration-300 select-none">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (canManageGallery) {
                              openAddAlbumPhotoModal(album);
                            } else {
                              handleOpenAlbum(album, 0);
                            }
                          }}
                          className="absolute -top-2.5 -right-2.5 sm:-top-3 sm:-right-3 z-50 w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-white shadow-md border border-slate-200/90 flex items-center justify-center text-slate-700 hover:text-black hover:scale-105 active:scale-95 transition-all cursor-pointer"
                          title={canManageGallery ? 'Add photo to this album' : 'View Collection'}
                        >
                          <Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.3]" />
                        </button>

                        <span className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight leading-none">
                          +{album.extraCount}
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 tracking-widest uppercase mt-1 sm:mt-1.5">
                          PHOTOS
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Below Card: Album Title & Date + Manager Actions */}
                  <div
                    className="text-center mt-3 sm:mt-3.5 cursor-pointer"
                    onClick={() => handleOpenAlbum(album, 0)}
                  >
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#B4232C] transition-colors tracking-tight">
                      {album.title}
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      {album.date} &bull; {album.allImages.length} photo{album.allImages.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  {canManageGallery && (
                    <div
                      className="mt-2.5 flex flex-col items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAddAlbumPhotoModal(album)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                          title="Add new photo to this album"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditAlbumModal(album)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                          title="Edit album details"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'album', id: album.id, title: album.title })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-red-200 hover:bg-red-50 text-red-600 text-[11px] font-bold transition-colors cursor-pointer"
                          title="Delete album"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {currentRole === 'admin' && (() => {
                        const globalIdx = galleryAlbums.findIndex((a) => a.id === album.id);
                        if (globalIdx === -1) return null;
                        return (
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 shadow-2xs text-[11px]">
                            <span className="font-extrabold text-slate-700 mr-0.5">
                              Priority #{globalIdx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveGalleryAlbum(album.id, 0)}
                              className="px-1.5 py-0.5 rounded-full hover:bg-red-50 hover:text-[#B4232C] disabled:opacity-35 text-slate-700 font-bold cursor-pointer disabled:cursor-not-allowed flex items-center gap-0.5"
                              title="Move album to top priority (#1)"
                            >
                              <ArrowUpToLine className="w-3 h-3" />
                              <span>Top</span>
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveGalleryAlbum(album.id, 'up')}
                              className="p-0.5 rounded-full hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                              title="Move album earlier"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx >= galleryAlbums.length - 1}
                              onClick={() => moveGalleryAlbum(album.id, 'down')}
                              className="p-0.5 rounded-full hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                              title="Move album later"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <select
                              aria-label={`Priority for ${album.title}`}
                              value={globalIdx + 1}
                              onChange={(e) => moveGalleryAlbum(album.id, Number(e.target.value) - 1)}
                              className="pl-1 pr-0.5 py-0.5 rounded-md bg-slate-50 border border-slate-200 font-bold text-slate-800 outline-none cursor-pointer"
                            >
                              {galleryAlbums.map((_, idx) => (
                                <option key={idx} value={idx + 1}>
                                  #{idx + 1}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          /* ========================================================================= */
          /* CLASSIC GRID VIEW                                                         */
          /* ========================================================================= */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 md:gap-6 animate-in fade-in duration-200">
            {filteredGridItems.length === 0 ? (
              <div className="col-span-full bg-white rounded-3xl border border-slate-200 p-10 text-center my-6 shadow-xs max-w-sm mx-auto">
                <Camera className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
                <h3 className="text-sm sm:text-base font-bold text-slate-800">No photos found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try clearing your search or adding a new photo.
                </p>
              </div>
            ) : (
              filteredGridItems.map((item, index) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedGridIndex(index)}
                  className="group relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-end aspect-[4/3]"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 group-hover:from-black/90 group-hover:via-black/45 transition-colors duration-300" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                    <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase bg-white/95 backdrop-blur-md text-[#B4232C] px-2.5 py-1 rounded-lg shadow-xs truncate max-w-[140px]">
                      {item.categoryLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {canManageGallery && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditGridPhotoModal(item);
                            }}
                            className="w-7 h-7 rounded-full bg-white/95 hover:bg-white text-slate-800 flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer"
                            title="Edit or replace photo"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget({ type: 'grid', id: item.id, title: item.title });
                            }}
                            className="w-7 h-7 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer"
                            title="Delete photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <div className="w-7 h-7 rounded-full bg-black/40 backdrop-blur-md text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 p-4 text-white space-y-1">
                    {item.stats && (
                      <div className="text-[10px] font-bold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
                        <Heart className="w-3 h-3 fill-current text-red-400" />
                        <span>{item.stats}</span>
                      </div>
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-red-100 transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2.5 text-xs text-slate-300 pt-0.5">
                      <span className="flex items-center gap-1 truncate max-w-[160px]">
                        <MapPin className="w-3 h-3 text-red-400 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{item.date}</span>
                      </span>
                    </div>

                    {currentRole === 'admin' && (() => {
                      const globalIdx = galleryItems.findIndex((g) => g.id === item.id);
                      if (globalIdx === -1) return null;
                      return (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between gap-1 text-[10px]"
                        >
                          <span className="font-extrabold text-white/90">
                            Priority #{globalIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveGalleryItem(item.id, 0)}
                              className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/30 disabled:opacity-35 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
                              title="Move photo to top priority (#1)"
                            >
                              Top
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx === 0}
                              onClick={() => moveGalleryItem(item.id, 'up')}
                              className="p-0.5 rounded bg-white/15 hover:bg-white/30 disabled:opacity-35 text-white cursor-pointer disabled:cursor-not-allowed"
                              title="Move photo higher"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx >= galleryItems.length - 1}
                              onClick={() => moveGalleryItem(item.id, 'down')}
                              className="p-0.5 rounded bg-white/15 hover:bg-white/30 disabled:opacity-35 text-white cursor-pointer disabled:cursor-not-allowed"
                              title="Move photo lower"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <select
                              aria-label={`Priority for ${item.title}`}
                              value={globalIdx + 1}
                              onChange={(e) => moveGalleryItem(item.id, Number(e.target.value) - 1)}
                              className="px-1 py-0.5 rounded bg-black/60 border border-white/25 text-white font-bold outline-none cursor-pointer"
                            >
                              {galleryItems.map((_, idx) => (
                                <option key={idx} value={idx + 1} className="bg-slate-900 text-white">
                                  #{idx + 1}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* FLOATING VIEW SWITCHER DOCK                                               */}
      {/* ========================================================================= */}
      <div className="fixed bottom-22 right-5 sm:bottom-24 sm:right-6 z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="p-1 bg-white/95 backdrop-blur-md shadow-xl border border-slate-200/90 rounded-full flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('stack')}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              viewMode === 'stack'
                ? 'bg-[#B4232C] text-white shadow-xs shadow-red-900/20'
                : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100/70'
            }`}
            title="Stories / Stack View"
          >
            <Layers className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#B4232C] text-white shadow-xs shadow-red-900/20'
                : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100/70'
            }`}
            title="Classic Grid View"
          >
            <LayoutGrid className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FULL ALBUM STORY LIGHTBOX MODAL                                           */}
      {/* ========================================================================= */}
      {selectedAlbum && selectedAlbum.allImages.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 select-none animate-in fade-in duration-200"
          onClick={() => setSelectedAlbumId(null)}
        >
          {/* Top Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-white z-10 max-w-4xl mx-auto w-full pt-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xs sm:text-sm font-bold text-slate-300">
                {activePhotoIndex + 1} / {selectedAlbum.allImages.length}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-red-600/80 text-white">
                {selectedAlbum.categoryLabel}
              </span>
              <span className="hidden sm:inline-block text-xs font-bold text-amber-300 bg-amber-950/60 border border-amber-700/60 px-2 py-0.5 rounded-md">
                {selectedAlbum.stats}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {canManageGallery && (
                <>
                  <button
                    type="button"
                    onClick={() => openAddAlbumPhotoModal(selectedAlbum)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
                    title="Add a new photo to this album"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Add Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditAlbumPhotoModal(selectedAlbum, activePhotoIndex)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                    title="Replace image or edit caption"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace / Edit</span>
                  </button>
                  {currentRole === 'admin' && activePhotoIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        moveAlbumPhoto(selectedAlbum.id, activePhotoIndex, 0);
                        setActivePhotoIndex(0);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
                      title="Set this photo as the album cover (#1)"
                    >
                      <ArrowUpToLine className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Set Cover (#1)</span>
                    </button>
                  )}
                  {selectedAlbum.allImages.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          type: 'album-photo',
                          albumId: selectedAlbum.id,
                          photoIndex: activePhotoIndex,
                          title:
                            selectedAlbum.allImages[activePhotoIndex]?.title ||
                            `Photo #${activePhotoIndex + 1}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600/85 hover:bg-red-600 text-white text-xs font-bold transition-colors cursor-pointer"
                      title="Delete this photo from album"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Link Copied', 'Collection link copied to clipboard!', 'info');
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Share link"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSelectedAlbumId(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Main Photo Carousel */}
          <div
            className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() =>
                setActivePhotoIndex(
                  (prev) =>
                    (prev - 1 + selectedAlbum.allImages.length) % selectedAlbum.allImages.length
                )
              }
              className="absolute left-2 sm:left-4 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
              title="Previous photo (Left Arrow)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="max-w-4xl max-h-[66vh] flex flex-col items-center justify-center px-4">
              <img
                src={selectedAlbum.allImages[activePhotoIndex]?.url}
                alt={selectedAlbum.allImages[activePhotoIndex]?.title}
                className="max-h-[58vh] max-w-full object-contain rounded-2xl shadow-2xl"
              />
              <p className="text-xs sm:text-sm text-white mt-2 font-bold text-center">
                {selectedAlbum.allImages[activePhotoIndex]?.title}
              </p>
              {selectedAlbum.allImages[activePhotoIndex]?.caption && (
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 text-center max-w-2xl">
                  {selectedAlbum.allImages[activePhotoIndex]?.caption}
                </p>
              )}
            </div>

            <button
              onClick={() =>
                setActivePhotoIndex((prev) => (prev + 1) % selectedAlbum.allImages.length)
              }
              className="absolute right-2 sm:right-4 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
              title="Next photo (Right Arrow)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Bottom Album Meta Bar */}
          <div
            className="max-w-4xl mx-auto w-full text-white bg-slate-900/85 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5 mb-2.5">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {selectedAlbum.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Curated by {selectedAlbum.curator.name} ({selectedAlbum.curator.role})
                </p>
              </div>

              {/* Thumbnails Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {selectedAlbum.allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePhotoIndex(i)}
                    className={`w-9 h-9 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                      activePhotoIndex === i
                        ? 'border-red-500 scale-105'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-serif italic">
              "{selectedAlbum.journalNote}"
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2.5 pt-2 border-t border-white/5">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-red-400" />
                <span>{selectedAlbum.location}</span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{selectedAlbum.date}</span>
              </span>
              <span>·</span>
              <span className="text-amber-400 font-semibold">{selectedAlbum.stats}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* GRID ITEM LIGHTBOX MODAL                                                  */}
      {/* ========================================================================= */}
      {selectedGridIndex !== null && filteredGridItems[selectedGridIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 select-none animate-in fade-in duration-200"
          onClick={() => setSelectedGridIndex(null)}
        >
          <div
            className="flex items-center justify-between text-white z-10 max-w-4xl mx-auto w-full pt-1"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs sm:text-sm font-bold text-slate-300">
              {selectedGridIndex + 1} / {filteredGridItems.length}
            </span>
            <div className="flex items-center gap-2">
              {canManageGallery && (
                <>
                  <button
                    type="button"
                    onClick={() => openEditGridPhotoModal(filteredGridItems[selectedGridIndex])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace / Edit Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        type: 'grid',
                        id: filteredGridItems[selectedGridIndex].id,
                        title: filteredGridItems[selectedGridIndex].title,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedGridIndex(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() =>
                setSelectedGridIndex(
                  (selectedGridIndex - 1 + filteredGridItems.length) % filteredGridItems.length
                )
              }
              className="absolute left-2 sm:left-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={filteredGridItems[selectedGridIndex].image}
              alt={filteredGridItems[selectedGridIndex].title}
              className="max-h-[66vh] max-w-full object-contain rounded-2xl shadow-2xl"
            />

            <button
              onClick={() =>
                setSelectedGridIndex((selectedGridIndex + 1) % filteredGridItems.length)
              }
              className="absolute right-2 sm:right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          <div
            className="max-w-4xl mx-auto w-full text-white bg-slate-900/85 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base sm:text-lg font-bold text-white">
              {filteredGridItems[selectedGridIndex].title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
              {filteredGridItems[selectedGridIndex].description}
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT / REPLACE PHOTO MODAL (AUTHORIZED)                             */}
      {/* ========================================================================= */}
      {photoModal && canManageGallery && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPhotoModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {photoModal.mode === 'grid-add' && 'Add New Gallery Photo'}
                  {photoModal.mode === 'grid-edit' && 'Replace or Edit Gallery Photo'}
                  {photoModal.mode === 'album-add' && `Add Photo to "${photoModal.albumTitle}"`}
                  {photoModal.mode === 'album-edit' && `Replace / Edit Photo in "${photoModal.albumTitle}"`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload a new image file from your device or paste an image URL/path
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModal(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePhotoModal} className="mt-4 space-y-4 text-xs">
              {/* Preview + Upload */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                {formPhotoUrl ? (
                  <div className="relative h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img
                      src={formPhotoUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-32 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                    <Camera className="w-6 h-6 mb-1" />
                    <span>No image selected yet</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingPhoto
                        ? 'Processing...'
                        : formPhotoUrl
                        ? 'Replace With Device Photo'
                        : 'Upload Photo From Device'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFilePicked(e, setFormPhotoUrl, setIsUploadingPhoto)}
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">PNG, JPG, WEBP up to 10MB</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Or Image URL / Path</label>
                  <input
                    type="text"
                    value={formPhotoUrl}
                    onChange={(e) => setFormPhotoUrl(e.target.value)}
                    placeholder="/images/gallery/... or https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#B4232C]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Photo Title *</label>
                <input
                  type="text"
                  required
                  value={formPhotoTitle}
                  onChange={(e) => setFormPhotoTitle(e.target.value)}
                  placeholder="e.g. Spring Blood Camp Phlebotomy Desk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#B4232C]/20"
                />
              </div>

              {(photoModal.mode === 'grid-add' || photoModal.mode === 'grid-edit') && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={formPhotoCategory}
                        onChange={(e) => {
                          const cat = e.target.value as GalleryCategory;
                          setFormPhotoCategory(cat);
                          setFormPhotoCategoryLabel(CATEGORY_LABELS[cat]);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                      >
                        <option value="camps">Blood Camps</option>
                        <option value="volunteers">Volunteers & Honors</option>
                        <option value="rallies">Awareness Walks</option>
                        <option value="emergency">Emergency Transit</option>
                        <option value="campus">Campus Life</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Display Label</label>
                      <input
                        type="text"
                        value={formPhotoCategoryLabel}
                        onChange={(e) => setFormPhotoCategoryLabel(e.target.value)}
                        placeholder="e.g. Blood Donation"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={formPhotoLocation}
                        onChange={(e) => setFormPhotoLocation(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Date</label>
                      <input
                        type="text"
                        value={formPhotoDate}
                        onChange={(e) => setFormPhotoDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Impact Stat</label>
                      <input
                        type="text"
                        value={formPhotoStats}
                        onChange={(e) => setFormPhotoStats(e.target.value)}
                        placeholder="e.g. 280+ Bags"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Caption / Description</label>
                <textarea
                  rows={3}
                  value={formPhotoDesc}
                  onChange={(e) => setFormPhotoDesc(e.target.value)}
                  placeholder="Describe what happened in this moment..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none resize-none"
                />
              </div>

              {currentRole === 'admin' && photoModal.mode === 'grid-add' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Admin Display Priority (Position)
                  </label>
                  <select
                    value={formPhotoPriority}
                    onChange={(e) => setFormPhotoPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none font-bold"
                  >
                    {Array.from({ length: galleryItems.length + 1 }, (_, idx) => (
                      <option key={idx} value={idx + 1}>
                        #{idx + 1}{idx === 0 ? ' (Top Priority / First)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPhotoModal(null)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-[#B4232C] hover:bg-[#8F1D25] rounded-xl shadow-xs cursor-pointer"
                >
                  {photoModal.mode === 'grid-edit' || photoModal.mode === 'album-edit'
                    ? 'Save Changes'
                    : 'Add Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CREATE / EDIT ALBUM MODAL (AUTHORIZED)                                    */}
      {/* ========================================================================= */}
      {albumModalOpen && canManageGallery && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setAlbumModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {editingAlbum ? `Edit Album: ${editingAlbum.title}` : 'Create New Story Album'}
              </h3>
              <button
                type="button"
                onClick={() => setAlbumModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAlbumModal} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Album Title *</label>
                <input
                  type="text"
                  required
                  value={formAlbumTitle}
                  onChange={(e) => setFormAlbumTitle(e.target.value)}
                  placeholder="e.g. Autumn Campus Blood Camp 2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formAlbumCategory}
                    onChange={(e) => setFormAlbumCategory(e.target.value as GalleryCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                  >
                    <option value="camps">Blood Camps</option>
                    <option value="volunteers">Volunteers & Honors</option>
                    <option value="rallies">Awareness Walks</option>
                    <option value="emergency">Emergency Transit</option>
                    <option value="campus">Campus Life</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="text"
                    value={formAlbumDate}
                    onChange={(e) => setFormAlbumDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Impact Stat</label>
                  <input
                    type="text"
                    value={formAlbumStats}
                    onChange={(e) => setFormAlbumStats(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={formAlbumLocation}
                    onChange={(e) => setFormAlbumLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Curator Name</label>
                  <input
                    type="text"
                    value={formAlbumCuratorName}
                    onChange={(e) => setFormAlbumCuratorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              {!editingAlbum && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <label className="block font-bold text-slate-700">Cover & Album Photos *</label>
                  {formAlbumCoverUrl && (
                    <div className="h-32 rounded-xl overflow-hidden bg-slate-900">
                      <img src={formAlbumCoverUrl} alt="Cover preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingAlbumCover ? 'Processing...' : 'Upload Cover Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFilePicked(e, setFormAlbumCoverUrl, setIsUploadingAlbumCover)
                        }
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold cursor-pointer hover:bg-slate-100">
                      <Plus className="w-3.5 h-3.5 text-[#B4232C]" />
                      <span>Add Multiple Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleAlbumMultiPicked}
                      />
                    </label>
                    <input
                      type="text"
                      value={formAlbumCoverUrl}
                      onChange={(e) => setFormAlbumCoverUrl(e.target.value)}
                      placeholder="Or paste image URL/path"
                      className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={formAlbumFirstPhotoTitle}
                    onChange={(e) => setFormAlbumFirstPhotoTitle(e.target.value)}
                    placeholder="First photo caption/title (optional)"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none"
                  />
                  {formAlbumExtraPhotos.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>{formAlbumExtraPhotos.length} extra photo(s) queued</span>
                        <button
                          type="button"
                          onClick={() => setFormAlbumExtraPhotos([])}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Clear extras
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {formAlbumExtraPhotos.map((extra, idx) => (
                          <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                            <img src={extra.url} alt={extra.title} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setFormAlbumExtraPhotos((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                              title="Remove queued photo"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentRole === 'admin' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Admin Album Priority (Display Position)
                  </label>
                  <select
                    value={formAlbumPriority}
                    onChange={(e) => setFormAlbumPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none font-bold"
                  >
                    {Array.from(
                      { length: editingAlbum ? galleryAlbums.length : galleryAlbums.length + 1 },
                      (_, idx) => (
                        <option key={idx} value={idx + 1}>
                          #{idx + 1}{idx === 0 ? ' (Top Priority / First)' : ''}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Journal Story / Note</label>
                <textarea
                  rows={3}
                  value={formAlbumNote}
                  onChange={(e) => setFormAlbumNote(e.target.value)}
                  placeholder="Share highlights from this event..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAlbumModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-[#B4232C] hover:bg-[#8F1D25] rounded-xl shadow-xs cursor-pointer"
                >
                  {editingAlbum ? 'Save Album Details' : 'Create Story Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Confirm Removal</h4>
                <p className="text-xs text-slate-500">This updates the live gallery immediately.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to remove <strong>"{deleteTarget.title}"</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CONTRIBUTE MEMORY MODAL (WITH REAL FILE UPLOAD)                           */}
      {/* ========================================================================= */}
      {contributeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setContributeModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-red-100 text-[#B4232C] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Share Campus Moment</h3>
              </div>
              <button
                onClick={() => setContributeModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleContributeSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Moment or Drive Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Electrical Dept Blood Drive 2026"
                  value={contributeTitle}
                  onChange={(e) => setContributeTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={contributeCategory}
                    onChange={(e) => setContributeCategory(e.target.value as GalleryCategory)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none bg-white"
                  >
                    <option value="camps">Blood Camp</option>
                    <option value="rallies">Awareness Rally</option>
                    <option value="volunteers">Volunteers & Awards</option>
                    <option value="emergency">Emergency Response</option>
                    <option value="campus">Campus Life</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={contributeLocation}
                    onChange={(e) => setContributeLocation(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Journal Story / Note
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Share a short reflection, statistics, or donor experience..."
                  value={contributeStory}
                  onChange={(e) => setContributeStory(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none resize-none"
                />
              </div>

              {currentRole !== 'admin' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={currentUser?.name || 'e.g. Ayesha Khan'}
                      value={contributeSubmitterName}
                      onChange={(e) => setContributeSubmitterName(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email (For Acceptance/Rejection Notice) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder={currentUser?.email || 'you@example.com'}
                      value={contributeSubmitterEmail}
                      onChange={(e) => setContributeSubmitterEmail(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-none"
                    />
                  </div>
                </div>
              )}

              <label className="block border border-dashed border-slate-300 hover:border-[#B4232C] rounded-2xl p-4 text-center bg-slate-50 cursor-pointer transition-colors">
                {contributeImageUrl ? (
                  <div className="space-y-2">
                    <img
                      src={contributeImageUrl}
                      alt="Uploaded moment preview"
                      className="h-32 w-full object-cover rounded-xl"
                    />
                    <span className="text-[11px] font-bold text-[#B4232C] block">
                      Click to replace selected photo
                    </span>
                  </div>
                ) : (
                  <>
                    <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                    <span className="text-xs font-bold text-slate-700 block">
                      {isReadingContributeImg ? 'Loading image...' : 'Upload Event Photo *'}
                    </span>
                    <span className="text-[10px] text-slate-500">PNG, JPG, WEBP up to 10MB</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFilePicked(e, setContributeImageUrl, setIsReadingContributeImg)
                  }
                />
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContributeModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReadingContributeImg || isSubmittingMoment}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#B4232C] hover:bg-[#8F1D25] disabled:opacity-60 rounded-xl shadow-xs shadow-red-900/20 cursor-pointer"
                >
                  {isSubmittingMoment
                    ? 'Submitting...'
                    : currentRole === 'admin'
                    ? 'Publish to Gallery'
                    : 'Submit for Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
