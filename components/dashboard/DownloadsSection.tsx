import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { getSignedDownloadUrl, DASHBOARD_LINK_EXPIRY_SECONDS } from '../../lib/downloads';
import { ShieldCheck, Loader2, Download, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const isPaymentConfirmed = (status: string) => {
  const s = (status || '').toLowerCase();
  return s === 'paid' || s === 'shipped' || s === 'delivered';
};

interface DownloadItem {
  orderId: string;
  idx: number;
  name: string;
  image: string;
  category?: string;
  downloadFilePath: string;
  paymentConfirmed: boolean;
  orderDate: string;
}

/** Every virtual/downloadable item the customer has purchased across all their orders, in one list — their "digital vault". */
export const DownloadsSection: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  useEffect(() => {
    const fetchDownloads = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          const flattened: DownloadItem[] = [];
          data.forEach((order: any) => {
            (order.items || []).forEach((item: any, idx: number) => {
              if (item?.isVirtual && item?.downloadFilePath) {
                flattened.push({
                  orderId: order.id,
                  idx,
                  name: item.name,
                  image: item.image,
                  category: item.category,
                  downloadFilePath: item.downloadFilePath,
                  paymentConfirmed: isPaymentConfirmed(order.status),
                  orderDate: order.created_at,
                });
              }
            });
          });
          setItems(flattened);
        }
      } catch (e) {
        console.warn('Failed to load downloads:', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDownloads();
  }, [user]);

  const handleDownload = async (item: DownloadItem) => {
    const key = `${item.orderId}-${item.idx}`;
    setDownloadingKey(key);
    try {
      const url = await getSignedDownloadUrl(item.downloadFilePath, DASHBOARD_LINK_EXPIRY_SECONDS);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert('Could not generate your download link right now. Please try again or contact support.');
      }
    } finally {
      setDownloadingKey(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="animate-spin text-accent-500 w-10 h-10" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">No downloads yet</h2>
        <p className="text-slate-500 mb-8">Digital items you purchase will appear here, ready to download anytime.</p>
        <Link to="/store" className="inline-flex items-center text-accent-600 font-bold hover:underline">
          Browse Store <ArrowRight className="ml-2 w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
      {items.map((item) => {
        const key = `${item.orderId}-${item.idx}`;
        return (
          <div key={key} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-col">
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-50 mb-3">
              <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
            </div>
            <h4 className="font-bold text-spirit-900 text-sm mb-1 line-clamp-1">{item.name}</h4>
            <p className="text-xs text-slate-400 mb-3">
              {item.category} · Purchased {new Date(item.orderDate).toLocaleDateString()}
            </p>
            {item.paymentConfirmed ? (
              <button
                type="button"
                onClick={() => handleDownload(item)}
                disabled={downloadingKey === key}
                className="mt-auto w-full inline-flex items-center justify-center gap-1.5 bg-accent-600 hover:bg-accent-500 text-white text-xs font-bold py-2.5 rounded-lg transition disabled:opacity-60"
              >
                {downloadingKey === key ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                {downloadingKey === key ? 'Preparing...' : 'Download'}
              </button>
            ) : (
              <p className="mt-auto text-[11px] font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-lg py-1.5 text-center">
                Available once payment is confirmed
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default DownloadsSection;
