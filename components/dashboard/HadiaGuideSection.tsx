import React, { useEffect, useState } from 'react';
import { Coins, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/pricing';

/** "Hadia" (spiritual service offering) guide — explains why it matters and totals what
 *  this customer has paid across their orders, since that figure already exists as order totals. */
export const HadiaGuideSection: React.FC = () => {
  const { user } = useAuth();
  const [totalPaid, setTotalPaid] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTotal = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        const { data, error } = await supabase.from('orders').select('total').eq('user_id', user.id);
        if (!error && data) {
          setTotalPaid(data.reduce((sum: number, o: any) => sum + (Number(o.total) || 0), 0));
        }
      } catch (e) {
        console.warn('Failed to load hadia total:', e);
      } finally {
        setIsLoading(false);
      }
    };
    loadTotal();
  }, [user]);

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-br from-spirit-900 to-accent-700 rounded-2xl p-6 text-white flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
          <Coins size={26} />
        </div>
        <div>
          <p className="text-accent-200 font-sans font-extrabold text-xs uppercase tracking-[0.2em] mb-1">Total Hadia Paid</p>
          {isLoading ? (
            <Loader2 className="animate-spin w-5 h-5" />
          ) : (
            <p className="text-2xl font-serif font-bold">{formatPrice(totalPaid ?? 0, 'USD')}</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-3">Why Hadia Is Important</h3>
        <p className="text-slate-600 leading-relaxed mb-4">
          Hadia is a token of appreciation offered for spiritual services — Taweez preparation, guided dua, and consultation time.
          It is not a fixed fee but a gift, reflecting the sincerity and gratitude behind the request. Paying Hadia with a
          good heart is considered part of honoring the effort and dua made on your behalf.
        </p>
        <h4 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-2 mt-5">Usage Guide</h4>
        <ul className="list-disc list-inside text-slate-600 space-y-1.5 leading-relaxed">
          <li>Keep any received Taweez or Naqsh in a clean, respectful place.</li>
          <li>Follow the specific usage instructions provided with your item or order.</li>
          <li>Recite any assigned dua or wazifa with sincerity and consistency.</li>
          <li>Reach out via Contact Us if you have questions about usage.</li>
        </ul>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-2">Refund &amp; Return Policy</h3>
        <p className="text-slate-600 leading-relaxed">
          Physical products may be returned within 7 days of delivery if unopened and in original condition. Digital items
          (downloadable Taweez/Naqsh) and personalized spiritual services are non-refundable once delivered, as they are
          prepared specifically for your request. For order-specific concerns, please contact us with your Order ID.
        </p>
      </div>
    </div>
  );
};

export default HadiaGuideSection;
