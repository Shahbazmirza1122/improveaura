import React, { useState, useEffect } from 'react';
import {
  fetchPrayCommunityPosts,
  savePrayCommunityPost,
  deletePrayCommunityPost,
  PrayCommunityPost
} from '../../services/prayCommunityService';
import {
  HandHeart, Plus, Pencil, Trash2, X
} from 'lucide-react';

export const PrayCommunityManager: React.FC = () => {
  const [posts, setPosts] = useState<PrayCommunityPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PrayCommunityPost | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [patientName, setPatientName] = useState('');
  const [cityOrCountry, setCityOrCountry] = useState('');
  const [category, setCategory] = useState<'shifa' | 'icu_urgent' | 'nazar_jadu' | 'family_peace' | 'general'>('shifa');
  const [description, setDescription] = useState('');
  const [mediaType, setMediaType] = useState<'video' | 'image'>('video');
  const [mediaUrl, setMediaUrl] = useState('');
  const [wazifaName, setWazifaName] = useState('درودِ شفا');
  const [wazifaTarget, setWazifaTarget] = useState<number>(100000);
  const [wazifaCompleted, setWazifaCompleted] = useState<number>(0);
  const [whatsappNumbers, setWhatsappNumbers] = useState('923284000000');
  const [isUrgent, setIsUrgent] = useState(false);
  const [status, setStatus] = useState<'active' | 'shifa_attained' | 'completed'>('active');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const data = await fetchPrayCommunityPosts();
    setPosts(data);
    setIsLoading(false);
  };

  const handleOpenCreateModal = () => {
    setEditingPost(null);
    setTitle('');
    setPatientName('');
    setCityOrCountry('');
    setCategory('shifa');
    setDescription('');
    setMediaType('video');
    setMediaUrl('');
    setWazifaName('درودِ شفا');
    setWazifaTarget(100000);
    setWazifaCompleted(0);
    setWhatsappNumbers('923284000000');
    setIsUrgent(false);
    setStatus('active');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: PrayCommunityPost) => {
    setEditingPost(p);
    setTitle(p.title);
    setPatientName(p.patientName || '');
    setCityOrCountry(p.cityOrCountry || '');
    setCategory(p.category);
    setDescription(p.description);
    setMediaType(p.mediaType);
    setMediaUrl(p.mediaUrl || '');
    setWazifaName(p.wazifaName || 'درودِ شفا');
    setWazifaTarget(p.wazifaTarget || 100000);
    setWazifaCompleted(p.wazifaCompleted || 0);
    setWhatsappNumbers((p.whatsappNumbers || ['923284000000']).join(', '));
    setIsUrgent(p.isUrgent || false);
    setStatus(p.status || 'active');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert('Please fill in title and description');
      return;
    }

    const cleanedWhatsapps = whatsappNumbers
      .split(',')
      .map(s => s.trim().replace(/[^0-9]/g, ''))
      .filter(Boolean);

    const postToSave: PrayCommunityPost = {
      id: editingPost ? editingPost.id : `post-${Date.now()}`,
      title,
      patientName: patientName.trim() || undefined,
      cityOrCountry: cityOrCountry.trim() || undefined,
      category,
      description,
      mediaType,
      mediaUrl: mediaUrl.trim() || undefined,
      wazifaName: wazifaName.trim() || 'درودِ شفا',
      wazifaTarget: Number(wazifaTarget) || 100000,
      wazifaCompleted: Number(wazifaCompleted) || 0,
      ameenCount: editingPost ? editingPost.ameenCount : 0,
      duaDoneCount: editingPost ? editingPost.duaDoneCount : 0,
      whatsappNumbers: cleanedWhatsapps.length > 0 ? cleanedWhatsapps : ['923284000000'],
      isUrgent,
      status,
      createdAt: editingPost ? editingPost.createdAt : new Date().toISOString(),
    };

    await savePrayCommunityPost(postToSave);
    setIsModalOpen(false);
    await loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Dua post?')) return;
    await deletePrayCommunityPost(id);
    await loadData();
  };

  /* ─── label helper ─── */
  const inputCls = "w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-sans text-slate-800 focus:ring-2 focus:ring-[#9e164a] focus:outline-none bg-white placeholder:text-slate-300";
  const labelCls = "block text-xs font-bold font-sans text-slate-600 mb-1 uppercase tracking-wide";

  return (
    <div className="space-y-6">
      {/* ── Top Header Card ── */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <HandHeart size={22} className="text-[#9e164a]" />
            <h2 className="text-xl font-serif font-bold text-slate-800">
              Pray Community Manager
            </h2>
            <span className="text-sm font-urdu text-slate-500">(دعائیہ کمیونٹی پورٹل)</span>
          </div>
          <p className="text-xs font-sans text-slate-400 mt-0.5">
            Create Dua appeals for patients. Users engage via pre-made action buttons — Ameen, Dua Done, Wazifa, WhatsApp.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="bg-[#9e164a] hover:bg-[#7d1139] text-white px-5 py-2.5 rounded-xl font-sans font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>New Dua Post</span>
        </button>
      </div>

      {/* ── Posts List ── */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 font-sans">Loading community posts...</div>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-slate-400 font-sans text-sm">No community Dua posts yet. Click 'New Dua Post' to create one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-[#9e164a]/40 transition"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  {post.status === 'shifa_attained' ? (
                    <span className="bg-emerald-100 text-emerald-700 text-[10px] font-sans font-extrabold px-2.5 py-0.5 rounded-full">
                      ✓ Shifa Attained (شفایاب)
                    </span>
                  ) : post.isUrgent ? (
                    <span className="bg-red-100 text-red-600 text-[10px] font-sans font-extrabold px-2.5 py-0.5 rounded-full">
                      ⚠️ Urgent Case
                    </span>
                  ) : (
                    <span className="bg-accent-100 text-[#9e164a] text-[10px] font-sans font-extrabold px-2.5 py-0.5 rounded-full">
                      Active Dua
                    </span>
                  )}

                  {post.patientName && (
                    <span className="text-xs font-sans font-bold text-slate-700">
                      Patient: {post.patientName}
                    </span>
                  )}
                  {post.cityOrCountry && (
                    <span className="text-xs font-sans text-slate-400">({post.cityOrCountry})</span>
                  )}
                </div>

                <h3 className="font-sans font-bold text-sm text-slate-900 mb-2 truncate">
                  {post.title}
                </h3>

                <div className="flex flex-wrap items-center gap-4 text-xs font-sans text-slate-500">
                  <span>🤲 Ameen: <strong>{(post.ameenCount || 0).toLocaleString()}</strong></span>
                  <span>❤️ Dua Done: <strong>{(post.duaDoneCount || 0).toLocaleString()}</strong></span>
                  <span>📿 {post.wazifaName}: <strong>{(post.wazifaCompleted || 0).toLocaleString()} / {(post.wazifaTarget || 0).toLocaleString()}</strong></span>
                  <span>{post.mediaType === 'video' ? '🎥 Video' : '🖼️ Image'}</span>
                </div>
              </div>

              {/* Row Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(post)}
                  className="p-2 text-slate-400 hover:text-[#9e164a] hover:bg-accent-50 rounded-lg transition"
                  title="Edit post"
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Delete post"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Create / Edit Modal ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">

            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-2">
                <HandHeart size={20} className="text-[#9e164a]" />
                <h3 className="font-serif font-bold text-lg text-slate-800">
                  {editingPost ? 'Edit Dua Post' : 'Create New Dua Post'}
                </h3>
              </div>
              {/* ✅ Proper Close Button */}
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-600 transition cursor-pointer"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Post Title */}
              <div>
                <label className={labelCls}>Post Title (عنوان) *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. مریضہ عائشہ بی بی کے کینسر کے آپریشن کی کامیابی کے لیے خصوصی دعا"
                  className={inputCls}
                />
              </div>

              {/* Patient Name + City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Patient Name (مریض کا نام)</label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. عائشہ بی بی"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>City / Country (شہر / ملک)</label>
                  <input
                    type="text"
                    value={cityOrCountry}
                    onChange={(e) => setCityOrCountry(e.target.value)}
                    placeholder="e.g. لاہور، پاکستان"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Category + Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Category (قسم)</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className={inputCls}
                  >
                    <option value="shifa">شفائے امراض (Shifa)</option>
                    <option value="icu_urgent">ہنگامی و ICU (Urgent)</option>
                    <option value="nazar_jadu">نظرِ بد و جادو کاٹ (Nazar / Jadu)</option>
                    <option value="family_peace">گھریلو سکون و رشتے (Family Peace)</option>
                    <option value="general">عام دعائیہ التماس (General)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status (حیثیت)</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className={inputCls}
                  >
                    <option value="active">Active (جاری دعا)</option>
                    <option value="shifa_attained">Shifa Attained (الحمدللہ شفاء یاب)</option>
                    <option value="completed">Completed (مکمل)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={labelCls}>Description / Story (تفصیل و التماسِ دعا) *</label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مریض کی بیماری اور دعا کی تفصیلات لکھیں..."
                  className={inputCls}
                />
              </div>

              {/* Media */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Media Type</label>
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as any)}
                    className={inputCls}
                  >
                    <option value="video">YouTube Video</option>
                    <option value="image">Image URL</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Media URL (YouTube Embed or Image URL)</label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder={mediaType === 'video' ? 'https://www.youtube.com/embed/...' : 'https://.../image.jpg'}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Wazifa */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Wazifa Name (وظیفہ کا نام)</label>
                  <input
                    type="text"
                    value={wazifaName}
                    onChange={(e) => setWazifaName(e.target.value)}
                    placeholder="e.g. درودِ شفا / آیتِ کریمہ"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Target Count (ہدف)</label>
                  <input
                    type="number"
                    value={wazifaTarget}
                    onChange={(e) => setWazifaTarget(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Initial Completed (اب تک شدہ)</label>
                  <input
                    type="number"
                    value={wazifaCompleted}
                    onChange={(e) => setWazifaCompleted(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* WhatsApp */}
              <div>
                <label className={labelCls}>Support WhatsApp Numbers (comma separated)</label>
                <input
                  type="text"
                  value={whatsappNumbers}
                  onChange={(e) => setWhatsappNumbers(e.target.value)}
                  placeholder="e.g. 923284000000, 923001234567"
                  className={inputCls}
                />
              </div>

              {/* Urgent Checkbox */}
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="urgentCheck"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="w-4 h-4 rounded text-[#9e164a] focus:ring-[#9e164a] cursor-pointer"
                />
                <label htmlFor="urgentCheck" className="text-sm font-sans font-bold text-red-600 cursor-pointer">
                  Mark as Urgent Case (ہنگامی مریض — Show Pulsing Red Badge)
                </label>
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-sans font-bold hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#9e164a] hover:bg-[#7d1139] text-white rounded-xl text-sm font-sans font-bold shadow-md transition"
                >
                  {editingPost ? '💾 Save Changes' : '🤲 Publish Dua Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
