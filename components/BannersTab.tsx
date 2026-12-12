import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  ArrowLeft, 
  Loader2, 
  Image as ImageIcon, 
  Crop, 
  UploadCloud, 
  Star, 
  Layers, 
  Check, 
  Sparkles,
  Images
} from 'lucide-react';
import { ImageCropper } from './ImageCropper';
import { BannerItem, defaultBannerConfig, getStoredBanners, saveStoredBanners } from '../data/bannersData';

export const BannersTab: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [view, setView] = useState<'list' | 'form'>('list');
  const [isLoading, setIsLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [form, setForm] = useState<{
    title: string;
    subtitle: string;
    imageUrl: string;
    images: string[];
    linkText: string;
    linkTarget: string;
    config: any;
  }>({
    title: '',
    subtitle: '',
    imageUrl: '',
    images: [],
    linkText: 'Explore',
    linkTarget: '#services',
    config: { ...defaultBannerConfig }
  });

  const [urlInput, setUrlInput] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [cropperTargetIdx, setCropperTargetIdx] = useState<number | null>(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('category', '_banner_')
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped: BannerItem[] = data.map((post: any) => {
          let config = { ...defaultBannerConfig };
          try {
            if (post.content) config = { ...defaultBannerConfig, ...JSON.parse(post.content) };
          } catch(e) {}

          const imgs: string[] = config.images && Array.isArray(config.images) && config.images.length > 0
            ? config.images
            : (post.image_url ? [post.image_url] : []);

          return {
            id: post.id,
            title: post.title,
            subtitle: post.excerpt,
            imageUrl: post.image_url || imgs[0] || '',
            images: imgs,
            linkText: post.author,
            linkTarget: post.date,
            config,
            createdAt: post.created_at,
          };
        });
        setBanners(mapped);
        saveStoredBanners(mapped);
      } else {
        setBanners(getStoredBanners());
      }
    } catch (e) {
      console.warn("Failed to fetch banners, using local copy", e);
      setBanners(getStoredBanners());
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const resetForm = () => {
    setEditId(null);
    setUrlInput('');
    setForm({
      title: '',
      subtitle: '',
      imageUrl: '',
      images: [],
      linkText: 'Explore',
      linkTarget: '#services',
      config: { ...defaultBannerConfig }
    });
  };

  const handleEdit = (banner: BannerItem) => {
    setEditId(banner.id);
    const imgs = (banner.images && banner.images.length > 0)
      ? banner.images
      : (banner.imageUrl ? [banner.imageUrl] : []);

    setForm({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      imageUrl: banner.imageUrl || imgs[0] || '',
      images: imgs,
      linkText: banner.linkText || 'Explore',
      linkTarget: banner.linkTarget || '#services',
      config: banner.config || { ...defaultBannerConfig }
    });
    setView('form');
  };

  // Upload multiple images from device into the current banner
  const handleMultipleFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    let loadedCount = 0;
    const newImgs: string[] = [];

    fileList.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          newImgs.push(reader.result);
        }
        loadedCount++;
        if (loadedCount === fileList.length) {
          setForm((prev) => {
            const combined = [...prev.images, ...newImgs];
            return {
              ...prev,
              imageUrl: prev.imageUrl || combined[0] || '',
              images: combined,
            };
          });
          showToast(`${newImgs.length} picture(s) added successfully!`);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // Bulk Upload Multiple Banners at once from List View
  const handleBulkUploadBanners = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsLoading(true);
    const fileList = Array.from(files);
    let loadedCount = 0;
    const createdBanners: BannerItem[] = [];

    fileList.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const bannerId = `banner-bulk-${Date.now()}-${index}`;
          const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || `Sacred Banner ${banners.length + index + 1}`;
          
          const newBanner: BannerItem = {
            id: bannerId,
            title: title.charAt(0).toUpperCase() + title.slice(1),
            subtitle: 'Experience divine peace, blessings, and sacred remedies tailored for your spiritual well-being.',
            imageUrl: reader.result,
            images: [reader.result],
            linkText: 'Explore',
            linkTarget: '#services',
            config: { ...defaultBannerConfig, images: [reader.result] },
            createdAt: new Date().toISOString(),
          };
          createdBanners.push(newBanner);
        }

        loadedCount++;
        if (loadedCount === fileList.length) {
          const updated = [...banners, ...createdBanners];
          setBanners(updated);
          saveStoredBanners(updated);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('banners-updated', { detail: updated }));
          }

          // Best-effort Supabase sync
          for (const b of createdBanners) {
            try {
              await supabase.from('posts').insert([{
                title: b.title,
                excerpt: b.subtitle,
                image_url: b.imageUrl,
                category: '_banner_',
                author: b.linkText,
                date: b.linkTarget,
                content: JSON.stringify(b.config),
                status: 'published'
              }]);
            } catch (err) {
              console.warn('Could not sync bulk banner to Supabase:', err);
            }
          }

          setIsLoading(false);
          showToast(`Successfully added ${createdBanners.length} new banners!`);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleAddUrlImage = () => {
    if (!urlInput.trim()) return;
    const url = urlInput.trim();
    setForm((prev) => {
      const updated = [...prev.images, url];
      return {
        ...prev,
        imageUrl: prev.imageUrl || url,
        images: updated,
      };
    });
    setUrlInput('');
    showToast('Image URL added to gallery!');
  };

  const handleSetPrimaryImage = (img: string) => {
    setForm((prev) => ({
      ...prev,
      imageUrl: img,
    }));
    showToast('Cover photo updated!');
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setForm((prev) => {
      const updated = prev.images.filter((_, idx) => idx !== indexToRemove);
      let newPrimary = prev.imageUrl;
      if (prev.imageUrl === prev.images[indexToRemove]) {
        newPrimary = updated[0] || '';
      }
      return {
        ...prev,
        imageUrl: newPrimary,
        images: updated,
      };
    });
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this banner?')) {
      setIsLoading(true);
      const updated = banners.filter(b => b.id !== id);
      setBanners(updated);
      saveStoredBanners(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('banners-updated', { detail: updated }));
      }

      try {
        await supabase.from('posts').delete().eq('id', id);
      } catch (e) {
        console.warn('Could not delete banner from Supabase:', e);
      }
      setIsLoading(false);
      showToast('Banner deleted successfully.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const allImages = form.images.length > 0
      ? form.images
      : (form.imageUrl ? [form.imageUrl] : []);

    const primaryImg = form.imageUrl || allImages[0] || '/hero-banner.jpg';

    const updatedConfig = {
      ...form.config,
      images: allImages,
    };

    const bannerPayload: BannerItem = {
      id: editId || `banner-${Date.now()}`,
      title: form.title,
      subtitle: form.subtitle,
      imageUrl: primaryImg,
      images: allImages,
      linkText: form.linkText,
      linkTarget: form.linkTarget,
      config: updatedConfig,
      createdAt: new Date().toISOString(),
    };

    let updatedList: BannerItem[];
    if (editId) {
      updatedList = banners.map(b => b.id === editId ? bannerPayload : b);
    } else {
      updatedList = [...banners, bannerPayload];
    }

    setBanners(updatedList);
    saveStoredBanners(updatedList);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('banners-updated', { detail: updatedList }));
    }

    const payload = {
      title: form.title,
      excerpt: form.subtitle,
      image_url: primaryImg,
      category: '_banner_',
      author: form.linkText,
      date: form.linkTarget,
      content: JSON.stringify(updatedConfig),
      status: 'published'
    };

    try {
      if (editId) {
        await supabase.from('posts').update(payload).eq('id', editId);
      } else {
        await supabase.from('posts').insert([payload]);
      }
    } catch (e) {
      console.warn('Could not sync banner to Supabase (saved locally):', e);
    }

    resetForm();
    setView('list');
    setIsLoading(false);
    showToast('Banner saved successfully!');
  };

  if (view === 'list') {
    return (
      <div className="max-w-6xl mx-auto animate-fade-in">
        {/* Status Toast */}
        {statusNotice && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm animate-fade-in">
            <Check size={18} className="text-emerald-600" />
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-gray-800">Home Page Banners</h1>
            <p className="text-gray-500 mt-1">Manage single and multi-image hero banners for the home page slider.</p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Bulk Upload Button */}
            <label className="bg-white border-2 border-spirit-700 text-spirit-800 hover:bg-spirit-50 px-4 py-2.5 rounded-xl flex items-center font-bold text-sm shadow-xs transition cursor-pointer">
              <Images className="w-4 h-4 mr-2 text-spirit-700" />
              <span>Bulk Upload Pictures</span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleBulkUploadBanners}
              />
            </label>

            {/* Add Banner Single Button */}
            <button 
              onClick={() => { resetForm(); setView('form'); }} 
              className="bg-spirit-800 text-white px-5 py-2.5 rounded-xl flex items-center font-bold text-sm hover:bg-spirit-700 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add Banner
            </button>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-spirit-500"/></div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                   <tr>
                      <th className="p-4 w-28">Preview</th>
                      <th className="p-4">Title &amp; Details</th>
                      <th className="p-4 hidden md:table-cell">Pictures</th>
                      <th className="p-4 hidden lg:table-cell">Target</th>
                      <th className="p-4 text-right">Actions</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                   {banners.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-gray-500">No banners configured. Click "Bulk Upload Pictures" or "Add Banner" to start.</td></tr>
                   ) : (
                      banners.map(banner => {
                        const count = banner.images?.length || (banner.imageUrl ? 1 : 0);
                        return (
                          <tr key={banner.id} className="hover:bg-slate-50 transition">
                             <td className="p-4">
                               {banner.imageUrl ? (
                                 <div className="relative w-20 h-13 rounded-lg overflow-hidden shadow-xs border border-slate-200">
                                   <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                                   {count > 1 && (
                                     <span className="absolute bottom-1 right-1 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                       +{count - 1}
                                     </span>
                                   )}
                                 </div>
                               ) : (
                                 <div className="w-20 h-13 bg-gray-100 flex items-center justify-center rounded-lg"><ImageIcon className="text-gray-400 w-5 h-5"/></div>
                               )}
                             </td>
                             <td className="p-4">
                               <p className="font-bold text-spirit-900 leading-tight">{banner.title || 'Untitled Banner'}</p>
                               {banner.subtitle && (
                                 <p className="text-xs text-slate-500 line-clamp-1 mt-0.5 max-w-sm">{banner.subtitle}</p>
                               )}
                             </td>
                             <td className="p-4 hidden md:table-cell">
                               <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                                 count > 1 
                                   ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                                   : 'bg-slate-100 text-slate-700'
                               }`}>
                                 <Layers size={12} />
                                 <span>{count} {count === 1 ? 'Pic' : 'Pics'}</span>
                               </span>
                             </td>
                             <td className="p-4 text-xs text-gray-500 hidden lg:table-cell">
                                <span className="bg-slate-100 px-2 py-1 rounded font-mono">{banner.linkTarget || '#services'}</span>
                             </td>
                             <td className="p-4 text-right">
                                <button onClick={() => handleEdit(banner)} className="p-2 text-gray-500 hover:text-spirit-600 rounded transition cursor-pointer" title="Edit">
                                  <Pencil className="w-4 h-4"/>
                                </button>
                                <button onClick={() => handleDelete(banner.id)} className="p-2 text-gray-500 hover:text-red-600 rounded transition cursor-pointer" title="Delete">
                                  <Trash2 className="w-4 h-4"/>
                                </button>
                             </td>
                          </tr>
                        );
                      })
                   )}
                </tbody>
             </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-20">
      {statusNotice && (
        <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm animate-fade-in">
          <Check size={18} className="text-emerald-600" />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-800">{editId ? 'Edit Banner' : 'New Banner'}</h1>
          <p className="text-sm text-slate-500 mt-1">Add single or multiple pictures with custom headings and actions.</p>
        </div>
        <button onClick={() => { resetForm(); setView('list'); }} className="bg-white border border-gray-200 px-5 py-2.5 rounded-xl flex items-center font-bold text-gray-600 hover:bg-gray-50 transition cursor-pointer">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to List
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Content Section */}
        <div className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Text Content &amp; Buttons</h2>
            <p className="text-sm text-gray-500">Define the titles and call-to-action button for this banner.</p>
          </div>
          <div className="p-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Heading Text</label>
              <input required type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition" placeholder="e.g. Divine Clarity & Collective Dua" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sub-Text (Paragraph)</label>
              <textarea rows={3} value={form.subtitle} onChange={e => setForm({...form, subtitle: e.target.value})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition" placeholder="e.g. Experience profound inner peace and divine spiritual supplication..." />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Button Text</label>
                <input required type="text" value={form.linkText} onChange={e => setForm({...form, linkText: e.target.value})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition" placeholder="e.g. Explore Our Path" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Button Link / Target</label>
                <input required type="text" value={form.linkTarget} onChange={e => setForm({...form, linkTarget: e.target.value})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition" placeholder="e.g. #services or /store" />
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Picture Upload & Gallery Section */}
        <div className="bg-white border-2 border-spirit-200/80 shadow-sm rounded-xl overflow-hidden">
          <div className="bg-spirit-50/70 px-6 py-4 border-b border-spirit-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-spirit-900">Banner Pictures Gallery</h2>
                <span className="bg-accent-100 text-accent-800 text-xs font-bold px-2 py-0.5 rounded-full">
                  {form.images.length} {form.images.length === 1 ? 'Picture' : 'Pictures'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload 1 or multiple pictures. Multiple pictures will automatically rotate in this banner.
              </p>
            </div>

            {/* Direct Device Multi-Image Upload Button */}
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-spirit-900 hover:bg-spirit-800 text-white text-xs font-bold cursor-pointer transition shadow-sm shrink-0">
              <UploadCloud size={16} />
              <span>+ Add Multiple Pictures</span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleMultipleFilesUpload}
              />
            </label>
          </div>

          <div className="p-6 space-y-6">
            {/* Add by URL input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Or paste an image URL here..."
                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
              />
              <button
                type="button"
                onClick={handleAddUrlImage}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                Add URL
              </button>
            </div>

            {/* Pictures Grid */}
            {form.images.length > 0 ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {form.images.map((img, idx) => {
                    const isCover = (form.imageUrl === img) || (!form.imageUrl && idx === 0);
                    return (
                      <div
                        key={idx}
                        className={`relative group rounded-xl overflow-hidden border-2 transition-all bg-slate-100 ${
                          isCover ? 'border-accent-500 shadow-md ring-2 ring-accent-400/20' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          <img src={img} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>

                        {/* Top Badges */}
                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          {isCover ? (
                            <span className="bg-accent-500 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-md shadow-sm flex items-center gap-1">
                              <Star size={10} className="fill-white" /> Cover
                            </span>
                          ) : (
                            <span className="bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                              #{idx + 1}
                            </span>
                          )}
                        </div>

                        {/* Actions Overlay */}
                        <div className="p-2 bg-white flex items-center justify-between gap-1 border-t border-slate-100">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(img)}
                              className="text-[11px] font-bold text-spirit-700 hover:text-accent-600 transition cursor-pointer"
                              title="Set as Main Cover"
                            >
                              Make Cover
                            </button>
                          )}
                          {isCover && (
                            <span className="text-[11px] font-bold text-accent-600">Main Cover</span>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setCropperTargetIdx(idx);
                                setShowCropper(true);
                              }}
                              className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                              title="Crop Picture"
                            >
                              <Crop size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="p-1 rounded text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                              title="Remove Picture"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-200/70 rounded-xl flex items-center gap-2 text-xs text-blue-800">
                  <Sparkles size={16} className="text-blue-600 shrink-0" />
                  <span>
                    <strong>{form.images.length} pictures</strong> will smoothly transition every 6 seconds on the home page with dot navigation.
                  </span>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center bg-slate-50/50">
                <ImageIcon className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No Pictures Uploaded Yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Click the <strong>"+ Add Multiple Pictures"</strong> button above to upload 1 or more images directly from your computer or phone.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Styling & Transition settings */}
        <div className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Styling &amp; Animations</h2>
            <p className="text-sm text-gray-500">Configure text effects and transitions.</p>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Image Transition</label>
                <select value={form.config.imageTransition || 'none'} onChange={e => setForm({...form, config: {...form.config, imageTransition: e.target.value}})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition text-sm">
                   <option value="none">Smooth Zoom / Ken Burns</option>
                   <option value="fade">Cross Fade</option>
                   <option value="slide-left">Slide Left</option>
                   <option value="slide-right">Slide Right</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Heading Animation</label>
                <select value={form.config.headingAnimation || 'fade-in-up'} onChange={e => setForm({...form, config: {...form.config, headingAnimation: e.target.value}})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition text-sm">
                   <option value="fade-in-up">Fade In Up</option>
                   <option value="zoom-in">Zoom In</option>
                   <option value="typewriter">Typewriter Reveal</option>
                   <option value="none">None</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sub-Text Animation</label>
                <select value={form.config.textAnimation || 'fade-in-up'} onChange={e => setForm({...form, config: {...form.config, textAnimation: e.target.value}})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition text-sm">
                   <option value="fade-in-up">Fade In Up</option>
                   <option value="zoom-in">Zoom In</option>
                   <option value="typewriter">Typewriter Reveal</option>
                   <option value="none">None</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Heading Size</label>
              <select value={form.config.headingSize || 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl'} onChange={e => setForm({...form, config: {...form.config, headingSize: e.target.value}})} className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 focus:border-spirit-500 outline-none transition text-sm">
                 <option value="text-2xl sm:text-3xl md:text-4xl">Medium</option>
                 <option value="text-3xl sm:text-4xl md:text-5xl lg:text-6xl">Large (Default)</option>
                 <option value="text-4xl sm:text-5xl md:text-6xl lg:text-7xl">Extra Large</option>
              </select>
            </div>
          </div>
        </div>

        {/* Overlay, Blur & Opacity Interface Config */}
        <div className="bg-white border border-gray-200 shadow-sm rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Overlay, Blur &amp; Opacity</h2>
            <p className="text-sm text-gray-500">Control banner image blur, background darkness, and overlay transparency.</p>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Blur Control */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-semibold text-gray-700">Image Blur</label>
                  <span className="text-xs font-bold text-spirit-700">{form.config.blur || '0px'}</span>
                </div>
                <select
                  value={form.config.blur || '0px'}
                  onChange={e => setForm({...form, config: {...form.config, blur: e.target.value}})}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none transition text-sm"
                >
                  <option value="0px">None (Sharp / 0px)</option>
                  <option value="2px">Subtle (2px)</option>
                  <option value="4px">Light Blur (4px)</option>
                  <option value="8px">Medium Blur (8px)</option>
                  <option value="12px">Heavy Blur (12px)</option>
                  <option value="16px">Intense Blur (16px)</option>
                </select>
              </div>

              {/* Overlay Position */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Overlay Style / Position</label>
                <select
                  value={form.config.overlayPosition || 'left'}
                  onChange={e => setForm({...form, config: {...form.config, overlayPosition: e.target.value}})}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none transition text-sm"
                >
                  <option value="left">Left Gradient (Cinematic)</option>
                  <option value="full">Full Screen Overlay</option>
                  <option value="bottom">Bottom Gradient</option>
                  <option value="center">Radial Center</option>
                </select>
              </div>

              {/* Overlay Color */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Overlay Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={form.config.overlayColor || '#040f28'}
                    onChange={e => setForm({...form, config: {...form.config, overlayColor: e.target.value}})}
                    className="w-12 h-[42px] px-1 py-1 rounded-lg border border-gray-300 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={form.config.overlayColor || '#040f28'}
                    onChange={e => setForm({...form, config: {...form.config, overlayColor: e.target.value}})}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 font-mono text-sm uppercase focus:ring-2 focus:ring-spirit-500 outline-none transition"
                  />
                </div>
              </div>
            </div>

            {/* Opacity Range Slider */}
            <div className="bg-slate-50 p-4 rounded-xl border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-800">Overlay Opacity / Darkness</label>
                  <p className="text-xs text-gray-500">Slide to adjust banner brightness and text readability.</p>
                </div>
                <span className="font-bold text-spirit-800 text-sm bg-white px-2.5 py-1 rounded-lg border border-gray-200 shadow-xs">
                  {Math.round(parseFloat(form.config.overlayOpacity ?? '0.55') * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={form.config.overlayOpacity ?? '0.55'}
                onChange={e => setForm({...form, config: {...form.config, overlayOpacity: e.target.value}})}
                className="w-full accent-spirit-600 cursor-pointer h-2 bg-gray-200 rounded-lg appearance-none"
              />
              <div className="flex justify-between text-[11px] text-gray-400 mt-1 font-medium">
                <span>0% (Clear / Bright Image)</span>
                <span>55% (Recommended Balanced)</span>
                <span>100% (Solid Dark)</span>
              </div>
            </div>

            {/* Live Mini Preview */}
            {form.imageUrl && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Live Preview of Opacity &amp; Blur:</span>
                <div className="relative h-32 rounded-xl overflow-hidden border border-gray-200 bg-black">
                  <img
                    src={form.imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    style={{
                      filter: form.config.blur && form.config.blur !== '0px' ? `blur(${form.config.blur})` : undefined
                    }}
                  />
                  <div
                    className="absolute inset-0 transition-opacity"
                    style={{
                      backgroundColor: form.config.overlayColor || '#040f28',
                      opacity: parseFloat(form.config.overlayOpacity ?? '0.55')
                    }}
                  />
                  <div className="absolute inset-0 p-4 flex flex-col justify-center">
                    <span className="text-white font-serif font-bold text-lg drop-shadow">{form.title || 'Banner Title Preview'}</span>
                    <span className="text-slate-200 text-xs drop-shadow mt-0.5 line-clamp-1">{form.subtitle || 'Banner subtitle text preview'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button type="submit" disabled={isLoading} className="bg-spirit-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-spirit-800 flex items-center min-w-[150px] shadow-lg transition cursor-pointer disabled:opacity-60">
             {isLoading ? <Loader2 className="w-5 h-5 animate-spin mr-2"/> : <Plus className="w-5 h-5 mr-2" />}
             {isLoading ? 'Saving...' : 'Save Banner'}
          </button>
        </div>
      </form>

      {showCropper && cropperTargetIdx !== null && form.images[cropperTargetIdx] && (
        <ImageCropper 
          imageSrc={form.images[cropperTargetIdx]} 
          onCancel={() => {
            setShowCropper(false);
            setCropperTargetIdx(null);
          }}
          onCropComplete={(base64Img) => {
            setForm((prev) => {
              const updated = [...prev.images];
              updated[cropperTargetIdx] = base64Img;
              let updatedPrimary = prev.imageUrl;
              if (prev.imageUrl === prev.images[cropperTargetIdx]) {
                updatedPrimary = base64Img;
              }
              return {
                ...prev,
                imageUrl: updatedPrimary,
                images: updated,
              };
            });
            setShowCropper(false);
            setCropperTargetIdx(null);
            showToast('Picture cropped successfully!');
          }}
        />
      )}
    </div>
  );
};

export default BannersTab;
