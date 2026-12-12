import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { getSignedDownloadUrl, DASHBOARD_LINK_EXPIRY_SECONDS } from '../../lib/downloads';
import { formatPrice } from '../../lib/pricing';
import { Package, Calendar, Loader2, ArrowRight, X, Star, Check, ShieldCheck, Tag, Download } from 'lucide-react';
import { Link } from 'react-router-dom';

const isPaymentConfirmed = (status: string) => {
  const s = (status || '').toLowerCase();
  return s === 'paid' || s === 'shipped' || s === 'delivered';
};

/** Order history + per-item detail modal, lived at /orders previously — now a tab inside the user dashboard. */
export const OrdersSection: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const handleDownload = async (orderId: string, idx: number, filePath: string) => {
    const key = `${orderId}-${idx}`;
    setDownloadingKey(key);
    try {
      const url = await getSignedDownloadUrl(filePath, DASHBOARD_LINK_EXPIRY_SECONDS);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert('Could not generate your download link right now. Please try again or contact support.');
      }
    } finally {
      setDownloadingKey(null);
    }
  };

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) return;
      setIsLoadingOrders(true);
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Error fetching orders:', error);
        } else {
          setOrders(data || []);
        }
      } catch (e) {
        console.warn('Failed to fetch orders (network/offline)', e);
      } finally {
        setIsLoadingOrders(false);
      }
    };

    fetchOrders();
  }, [user]);

  if (isLoadingOrders) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="animate-spin text-accent-500 w-10 h-10" />
      </div>
    );
  }

  return (
    <div>
      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="w-10 h-10 text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">No orders yet</h2>
          <p className="text-slate-500 mb-8">You haven't purchased any spiritual essentials yet.</p>
          <Link to="/store" className="inline-flex items-center text-accent-600 font-bold hover:underline">
            Browse Store <ArrowRight className="ml-2 w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 animate-fade-in hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-6 border-b border-slate-100 gap-4">
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Order Placed</p>
                  <div className="flex items-center text-spirit-900 font-bold">
                    <Calendar size={16} className="mr-2 text-accent-500" />
                    {new Date(order.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Total</p>
                  <p className="text-spirit-900 font-bold">
                    {formatPrice(order.total, order.items?.find((i: any) => !i?.isMeta)?.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">Order ID</p>
                  <p className="text-slate-600 font-mono text-sm">{order.id.slice(0, 8)}</p>
                </div>
                <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center">
                  <Check size={12} className="mr-1" />
                  {order.status || 'Paid'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {order.items &&
                  Array.isArray(order.items) &&
                  order.items
                    .filter((item: any) => !item?.isMeta)
                    .map((item: any, idx: number) => {
                      const isVirtualItem = !!(item.isVirtual && item.downloadFilePath);
                      const paymentConfirmed = isPaymentConfirmed(order.status);
                      const key = `${order.id}-${idx}`;

                      return (
                        <div
                          key={idx}
                          onClick={() => setSelectedProduct(item)}
                          className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl cursor-pointer group hover:bg-spirit-50 transition-colors border border-transparent hover:border-spirit-200"
                        >
                          <div className="w-20 h-20 bg-white rounded-lg overflow-hidden shrink-0 shadow-sm relative">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-spirit-900 text-sm mb-1 group-hover:text-accent-600 transition-colors">
                              {item.name}
                            </h4>
                            <p className="text-xs text-slate-500 mb-2">
                              {item.category}
                              {item.selectedColor && ` · ${item.selectedColor.name}`}
                              {item.selectedSize && ` · Size: ${item.selectedSize}`}
                              {item.selectedMaterial && ` · ${item.selectedMaterial}`}
                            </p>
                            <div className="flex justify-between items-center w-full">
                              <span className="text-xs font-bold bg-white px-2 py-1 rounded border border-slate-200 text-slate-600">
                                Qty: {item.quantity}
                              </span>
                              <span className="font-bold text-accent-600 text-sm">{formatPrice(item.price, item.currency)}</span>
                            </div>
                            {isVirtualItem &&
                              (paymentConfirmed ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownload(order.id, idx, item.downloadFilePath);
                                  }}
                                  disabled={downloadingKey === key}
                                  className="mt-3 w-full inline-flex items-center justify-center gap-1.5 bg-accent-600 hover:bg-accent-500 text-white text-xs font-bold py-2 rounded-lg transition disabled:opacity-60"
                                >
                                  {downloadingKey === key ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                  {downloadingKey === key ? 'Preparing...' : 'Download'}
                                </button>
                              ) : (
                                <p className="mt-3 text-[11px] font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-lg py-1.5 text-center">
                                  Download available once payment is confirmed
                                </p>
                              ))}
                          </div>
                        </div>
                      );
                    })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm transition-opacity"
            onClick={() => setSelectedProduct(null)}
          ></div>

          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar relative z-10 shadow-2xl animate-fade-in-up flex flex-col md:flex-row overflow-hidden">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-20 bg-white/20 hover:bg-white/40 backdrop-blur-md p-2 rounded-full text-white md:text-slate-500 md:bg-white md:hover:bg-slate-100 md:shadow-md transition-all"
            >
              <X size={24} />
            </button>

            <div className="w-full md:w-1/2 bg-spirit-50 relative h-72 md:h-auto">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover" />
              <div className="absolute bottom-4 left-4">
                <span className="bg-white/90 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-spirit-900 shadow-lg flex items-center gap-2">
                  <ShieldCheck size={14} className="text-green-500" /> Verified Purchase
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 p-8 md:p-10 flex flex-col">
              <div className="mb-2">
                <span className="text-accent-600 text-xs font-bold uppercase tracking-widest bg-accent-50 px-3 py-1 rounded-full">
                  {selectedProduct.category}
                </span>
              </div>

              <h2 className="text-3xl font-serif font-bold text-spirit-900 mb-4 leading-tight">{selectedProduct.name}</h2>

              <div className="flex items-center space-x-4 mb-6 border-b border-slate-100 pb-6">
                <span className="text-2xl font-bold text-spirit-900">{formatPrice(selectedProduct.price, selectedProduct.currency)}</span>
                <div className="flex items-center text-yellow-400 text-sm">
                  <Star className="fill-current w-4 h-4" />
                  <Star className="fill-current w-4 h-4" />
                  <Star className="fill-current w-4 h-4" />
                  <Star className="fill-current w-4 h-4" />
                  <Star className="fill-current w-4 h-4" />
                  <span className="text-slate-400 ml-2 font-bold text-xs uppercase tracking-wide">(Your Rating)</span>
                </div>
              </div>

              <div className="prose prose-sm text-slate-600 leading-relaxed font-light mb-8 overflow-y-auto max-h-60 pr-2 custom-scrollbar">
                <h4 className="text-spirit-900 font-bold text-sm uppercase tracking-wide mb-2">Item Description</h4>
                <p>
                  {selectedProduct.description ||
                    'This sacred item was carefully selected to aid in your spiritual journey. It has been cleansed and prepared specifically for your order.'}
                </p>
                <p className="mt-4">
                  <strong>Usage Note:</strong> Use this item with pure intention. Keep it in a clean, respectful place.
                </p>
              </div>

              <div className="mt-auto bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex items-start gap-3">
                  <Tag size={18} className="text-spirit-400 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-spirit-900 uppercase tracking-wide mb-1">SKU: {selectedProduct.sku || 'N/A'}</p>
                    <p className="text-xs text-slate-500">
                      If you need support regarding this specific item, please quote the Order ID from your dashboard.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersSection;
