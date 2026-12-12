
import React, { useState, useEffect } from 'react';
import { useCart, cartItemKey } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, Lock, CircleCheck, Loader2, LogIn, CreditCard, ShieldCheck, Ticket, X, Smartphone, Mail, ShieldAlert, UploadCloud, Image as ImageIcon, Check, Coins } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { submitToGoogleSheet, sendOrderEmail } from '../services/sheetService';
import { supabase } from '../lib/supabase';
import { formatPrice } from '../lib/pricing';
import {
  COIN_NAME,
  CoinSettings,
  fetchCoinSettings,
  coinsToAmount,
  maxRedeemableCoins,
  computeCoinsEarned,
  creditCoinsForOrder,
} from '../lib/coins';

const CartPage: React.FC = () => {
  const { cart, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
  const cartCurrency = cart[0]?.currency || 'USD';
  const { user, isAuthenticated, refreshPurchasedProducts, coinBalance, refreshCoinBalance } = useAuth();
  const [isCheckout, setIsCheckout] = useState(false);
  const location = useLocation();
  
  // Checkout Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  
  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal' | 'jazzcash' | 'safepay'>('card');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [cardBrand, setCardBrand] = useState<string>('unknown');

  // Coupon State
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

  // Noor Coins redemption state
  const [coinSettings, setCoinSettings] = useState<CoinSettings>({});
  const [coinsToRedeem, setCoinsToRedeem] = useState(0);

  useEffect(() => {
    fetchCoinSettings().then(setCoinSettings);
  }, []);

  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [safepayCheckoutUrl, setSafepayCheckoutUrl] = useState<string | null>(null);

  // JazzCash Terms & Payment-Proof Modal State
  const [showJazzcashModal, setShowJazzcashModal] = useState(false);
  const [jazzcashAgreed, setJazzcashAgreed] = useState(false);
  const [jazzcashScreenshot, setJazzcashScreenshot] = useState<string | null>(null);
  const [jazzcashScreenshotName, setJazzcashScreenshotName] = useState('');
  const [jazzcashError, setJazzcashError] = useState('');

  // Info Popup State
  const [showInfoPopup, setShowInfoPopup] = useState(false);

  // Check for direct checkout navigation
  useEffect(() => {
    if (location.state && location.state.openCheckout) {
        setIsCheckout(true);
    }
  }, [location.state]);

  // Auto-fill user details if logged in
  useEffect(() => {
    if (isAuthenticated && user) {
        setFullName(user.name || '');
        setEmail(user.email || '');
    }
  }, [isAuthenticated, user]);

  // Show Info Popup after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
        // Only show if not already completed order
        if (!orderComplete) {
            setShowInfoPopup(true);
        }
    }, 5000);
    return () => clearTimeout(timer);
  }, [orderComplete]);

  // Recalculate discount if cart changes
  useEffect(() => {
    if (appliedCoupon) {
        calculateDiscount(appliedCoupon);
    } else {
        setDiscountAmount(0);
    }
  }, [cart, cartTotal, appliedCoupon]);

  const calculateDiscount = (coupon: any) => {
      let discount = 0;
      if (coupon.product_id) {
          // Specific product discount
          const item = cart.find(i => i.id === coupon.product_id);
          if (item) {
              const priceVal = parseFloat(item.price.replace(/[^0-9.]/g, ''));
              const itemTotal = priceVal * item.quantity;
              discount = itemTotal * (coupon.discount_percent / 100);
          } else {
              // Item removed from cart, invalidate discount but keep coupon state valid? 
              // Better to show 0 discount or auto-remove. Let's show 0.
              discount = 0;
          }
      } else {
          // Global discount
          discount = cartTotal * (coupon.discount_percent / 100);
      }
      setDiscountAmount(discount);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponCode.trim().toUpperCase();
    
    if (!code) return;

    setIsVerifyingCoupon(true);

    try {
        const { data, error } = await supabase
            .from('coupons')
            .select('*')
            .eq('code', code)
            .single();

        if (error || !data) {
            setCouponError('Invalid coupon code');
            setAppliedCoupon(null);
        } else {
            // Check if applicable
            if (data.product_id) {
                const hasItem = cart.some(i => i.id === data.product_id);
                if (!hasItem) {
                    setCouponError('This code applies to items not in your cart');
                    setIsVerifyingCoupon(false);
                    return;
                }
            }
            setAppliedCoupon(data);
            calculateDiscount(data);
            setCouponCode('');
        }
    } catch (err) {
        setCouponError('Error verifying coupon');
        console.warn(err);
    } finally {
        setIsVerifyingCoupon(false);
    }
  };

  const removeCoupon = () => {
      setAppliedCoupon(null);
      setDiscountAmount(0);
  };

  // The most coins that can be applied: capped by the user's balance and by
  // what's left of the order total after the coupon discount (never past $0).
  const maxRedeemable = isAuthenticated
    ? Math.min(coinBalance, maxRedeemableCoins(Math.max(0, cartTotal - discountAmount), coinSettings, cartCurrency))
    : 0;
  const coinDiscount = coinsToAmount(coinsToRedeem, coinSettings, cartCurrency);
  const finalTotal = Math.max(0, cartTotal - discountAmount - coinDiscount);

  // Keep the applied coin amount in range if the cart, coupon, or balance changes under it.
  useEffect(() => {
    if (coinsToRedeem > maxRedeemable) setCoinsToRedeem(maxRedeemable);
  }, [maxRedeemable]);

  // Card Detection Logic
  const detectCardType = (number: string) => {
    const clean = number.replace(/\D/g, '');
    if (clean.match(/^4/)) return 'visa';
    if (clean.match(/^5[1-5]/)) return 'mastercard';
    if (clean.match(/^3[47]/)) return 'amex';
    if (clean.match(/^62/)) return 'unionpay';
    if (clean.match(/^6(?:011|5)/)) return 'discover';
    return 'unknown';
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\D/g, '');
    if (v.length >= 2) {
        return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
    }
    return v;
  };

  const handleCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      // Only allow numbers and spaces
      if (!/^[0-9\s]*$/.test(raw)) return;
      
      const formatted = formatCardNumber(raw);
      setCardNumber(formatted);
      setCardBrand(detectCardType(formatted));
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      if (val.length < expiry.length) {
          // Allow backspace
          setExpiry(val);
          return;
      }
      if (val.length > 5) return;
      setExpiry(formatExpiry(val));
  };

  const getCardLogo = () => {
    const baseClass = "h-6 object-contain transition-all duration-300";
    switch (cardBrand) {
        case 'visa':
            return <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" alt="Visa" className={baseClass} />;
        case 'mastercard':
            return <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className={baseClass} />;
        case 'amex':
            return <img src="https://upload.wikimedia.org/wikipedia/commons/3/30/American_Express_logo.svg" alt="Amex" className={baseClass} />;
        case 'discover':
            return <img src="https://upload.wikimedia.org/wikipedia/commons/5/57/Discover_Card_logo.svg" alt="Discover" className={baseClass} />;
        case 'unionpay':
            return <img src="https://upload.wikimedia.org/wikipedia/commons/1/1b/UnionPay_logo.svg" alt="UnionPay" className={baseClass} />;
        default:
            return <CreditCard className="text-slate-400" />;
    }
  };

  // Reset the JazzCash proof state whenever the method changes away from JazzCash
  useEffect(() => {
    if (paymentMethod !== 'jazzcash') {
      setJazzcashAgreed(false);
      setJazzcashScreenshot(null);
      setJazzcashScreenshotName('');
      setJazzcashError('');
    }
  }, [paymentMethod]);

  const handleJazzcashScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setJazzcashError('Please upload a valid image file (screenshot).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setJazzcashError('Screenshot is too large. Please upload an image under 5MB.');
      return;
    }

    setJazzcashError('');
    setJazzcashScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = () => setJazzcashScreenshot(reader.result as string);
    reader.onerror = () => setJazzcashError('Failed to read the image. Please try another file.');
    reader.readAsDataURL(file);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    // For JazzCash, require the user to accept the fair-purchase terms and
    // attach a payment screenshot before the order is actually placed.
    if (paymentMethod === 'jazzcash') {
      setJazzcashError('');
      setShowJazzcashModal(true);
      return;
    }

    await processOrder();
  };

  const handleConfirmJazzcashOrder = async () => {
    if (!jazzcashAgreed) {
      setJazzcashError('Please confirm you understand and agree to the terms above.');
      return;
    }
    if (!jazzcashScreenshot) {
      setJazzcashError('Please attach a screenshot of your JazzCash payment.');
      return;
    }
    setJazzcashError('');
    setShowJazzcashModal(false);
    await processOrder(jazzcashScreenshot);
  };

  const processOrder = async (paymentScreenshot?: string) => {
    setIsProcessing(true);

    const orderId = `ORD-${Date.now().toString().slice(-6)}`;
    const orderDetails = cart.map(item => `${item.name} (x${item.quantity})`).join(', ');
    
    const discountNote = appliedCoupon ? ` | Coupon: ${appliedCoupon.code} (-${formatPrice(discountAmount, cartCurrency)})` : '';

    let paymentLabel = '';
    if (paymentMethod === 'card') paymentLabel = `Credit Card (${cardBrand.toUpperCase()} ending ${cardNumber.slice(-4)})`;
    else if (paymentMethod === 'jazzcash') paymentLabel = 'JazzCash (Manual)';
    else if (paymentMethod === 'safepay') paymentLabel = 'Safepay';
    else paymentLabel = 'PayPal';

    // 1. Submit to Sheet
    const orderData = {
        'Full Name': fullName,
        'Email Address': email,
        'Requesting Service': 'Order',
        'Message': `Order ID: ${orderId}. Address: ${address}, ${city}, ${zip}. 
                   Payment: ${paymentLabel}. 
                   Order: ${orderDetails}. 
                   Total: ${formatPrice(finalTotal, cartCurrency)}${discountNote}`
    };

    try {
      // Orders get their own tailored receipt via sendOrderEmail below, so skip
      // the generic "we've received your request" confirmation here.
      await submitToGoogleSheet('Services', orderData, { sendConfirmation: false });

      // 2. Send Email via Google Script (Acts as SMTP)
      await sendOrderEmail({
        fullName,
        email,
        details: orderDetails,
        total: formatPrice(finalTotal, cartCurrency),
        paymentMethod: paymentLabel,
        orderId
      });

      // 3. Save to Supabase (For Admin view and User History)
      const orderItemsWithMeta = [
        ...cart,
        { isMeta: true, email, fullName, paymentMethod: paymentLabel, paymentScreenshot: paymentScreenshot || null }
      ];

      const orderStatus = paymentMethod === 'card' || paymentMethod === 'paypal' ? 'Paid' : 'Pending Verification';
      // Instant-Paid methods earn Noor Coins right away; JazzCash/Safepay earn
      // once an admin confirms the payment and marks the order Paid (see OrdersTab.tsx).
      const coinsEarnedNow = orderStatus === 'Paid' ? computeCoinsEarned(cart) : 0;

      try {
        const { data: insertedOrder, error } = await supabase.from('orders').insert([{
            user_id: (isAuthenticated && user) ? user.id : null,
            items: orderItemsWithMeta,
            total: finalTotal,
            status: orderStatus,
            coins_redeemed: coinsToRedeem,
            coins_earned: coinsEarnedNow,
        }]).select().single();

        if (error) {
            console.warn("Failed to save order to history:", error);
        } else if (insertedOrder && isAuthenticated && user) {
            // Redemption is debited immediately regardless of payment-confirmation
            // status, matching how the coupon discount already applies to `total`
            // the same way for every payment method.
            if (coinsToRedeem > 0) {
              try {
                await supabase.from('noor_coin_ledger').insert([{
                  user_id: user.id,
                  order_id: insertedOrder.id,
                  type: 'redeem',
                  amount: -coinsToRedeem,
                  note: `Redeemed at checkout on order ${insertedOrder.id}`,
                }]);
              } catch (e) {
                console.warn("Failed to record Noor Coins redemption:", e);
              }
            }
            if (coinsEarnedNow > 0) {
              await creditCoinsForOrder(insertedOrder.id, user.id, cart);
            }
            refreshCoinBalance();
        }
      } catch(e) {
          console.warn("Failed to save order due to fetch error:", e);
      }
    } catch (e) {
      console.warn("Non-critical error during checkout tracking", e);
    }

    if (paymentMethod === 'safepay') {
      try {
        const response = await fetch('/api/safepay/create-tracker', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: finalTotal,
            currency: 'PKR',
            environment: (import.meta as any).env.VITE_SAFEPAY_ENVIRONMENT || 'sandbox'
          })
        });
        
        const data = await response.json();
        
          // handle different response shapes sometimes it's data.data.token or data.token
        if (response.ok && (data.token || (data.data && data.data.token))) {
          const token = data.token || (data.data ? data.data.token : null);
          let env = String((import.meta as any).env.VITE_SAFEPAY_ENVIRONMENT || 'sandbox').toLowerCase();
          if (env !== 'production') env = 'sandbox';
          const baseUrl = env === 'production' ? 'https://api.getsafepay.com' : 'https://sandbox.api.getsafepay.com';
          
          const checkoutUrl = `${baseUrl}/checkout/pay?env=${env}&beacon=${token}&source=custom&order_id=${orderId}&redirect_url=${encodeURIComponent(window.location.origin + '/orders')}&cancel_url=${encodeURIComponent(window.location.origin + '/cart')}`;
          
          setSafepayCheckoutUrl(checkoutUrl);
          setIsProcessing(false);
          return;
        } else {
          const errMsg = data.error || data.message || 'Unknown error from Safepay API';
          console.warn('Failed to initialize Safepay checkout: ' + JSON.stringify(errMsg));
          setIsProcessing(false);
          return;
        }
      } catch (err: any) {
        console.warn('Error connecting to Safepay: ' + err.message);
        setIsProcessing(false);
        return;
      }
    }

    setTimeout(() => {
        setIsProcessing(false);
        setOrderComplete(true);
        refreshPurchasedProducts();
        clearCart();
        setAppliedCoupon(null);
        setDiscountAmount(0);
        setCoinsToRedeem(0);
        setJazzcashAgreed(false);
        setJazzcashScreenshot(null);
        setJazzcashScreenshotName('');
    }, 2000);
  };

  if (safepayCheckoutUrl) {
    return (
        <div className="min-h-screen pt-10 pb-20 bg-spirit-50 flex items-center justify-center px-4">
            <div className="bg-white p-10 rounded-3xl shadow-xl text-center max-w-lg w-full animate-fade-in-up">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Lock className="w-12 h-12 text-blue-500" />
                </div>
                <h2 className="text-3xl font-serif font-bold text-spirit-900 mb-4">Complete Payment</h2>
                <p className="text-slate-600 mb-8 leading-relaxed">
                    Your secure checkout session goes through Safepay. Please click the button below to complete your payment in a new tab.
                </p>
                <div className="flex flex-col gap-3">
                    <a href={safepayCheckoutUrl} target="_blank" rel="noopener noreferrer" onClick={() => { setSafepayCheckoutUrl(null); setOrderComplete(true); refreshPurchasedProducts(); clearCart(); setAppliedCoupon(null); setDiscountAmount(0); setCoinsToRedeem(0); }} className="inline-flex items-center justify-center bg-[#1A73E8] text-white font-bold py-4 px-10 rounded-xl hover:bg-blue-700 transition shadow-lg w-full">
                        Open Safepay Checkout
                    </a>
                    <button onClick={() => setSafepayCheckoutUrl(null)} className="inline-flex items-center justify-center bg-white text-slate-500 font-bold py-4 px-10 rounded-xl border-2 border-slate-100 hover:bg-slate-50 transition w-full">
                        Cancel & Return
                    </button>
                </div>
            </div>
        </div>
    );
  }

  if (orderComplete) {
    return (
        <div className="min-h-screen pt-10 pb-20 bg-spirit-50 flex items-center justify-center px-4">
            <div className="bg-white p-10 rounded-3xl shadow-xl text-center max-w-lg w-full animate-fade-in-up">
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CircleCheck className="w-12 h-12 text-green-500" />
                </div>
                <h2 className="text-3xl font-serif font-bold text-spirit-900 mb-4">Order Placed!</h2>
                <p className="text-slate-600 mb-8 leading-relaxed">
                    Thank you, <span className="font-bold text-spirit-900">{fullName}</span>. 
                    {paymentMethod === 'jazzcash' 
                        ? ' Your order has been placed. Please complete your JazzCash transfer to confirm.' 
                        : ' Your payment was successful.'}
                    <br/><br/>
                    <span className="bg-green-50 text-green-800 text-sm font-bold px-3 py-1 rounded-full">
                       ✓ A confirmation email has been sent to {email}
                    </span>
                </p>
                <div className="flex flex-col gap-3">
                    {isAuthenticated && (
                        <Link to="/orders" className="inline-flex items-center justify-center bg-spirit-900 text-white font-bold py-4 px-10 rounded-xl hover:bg-accent-600 transition shadow-lg w-full">
                            View My Orders
                        </Link>
                    )}
                    <Link to="/" className="inline-flex items-center justify-center bg-white text-spirit-900 font-bold py-4 px-10 rounded-xl border-2 border-spirit-100 hover:bg-spirit-50 transition w-full">
                        Return Home
                    </Link>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen pt-10 pb-20 bg-spirit-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-serif font-bold text-spirit-900 mb-8 flex items-center">
            <ShoppingBag className="mr-4" /> {isCheckout ? 'Secure Checkout' : 'Your Cart'}
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShoppingBag className="w-10 h-10 text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Your cart is empty</h2>
            <p className="text-slate-500 mb-8">Looks like you haven't added any spiritual essentials yet.</p>
            <Link to="/" className="inline-flex items-center text-accent-600 font-bold hover:underline">
                Continue Shopping <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            
            {/* Left Column: Cart Items OR Shipping/Payment Form */}
            <div className="lg:col-span-2 space-y-6">
              
              {!isCheckout ? (
                  // Cart Item List (Standard View)
                  cart.map((item) => (
                    <div key={cartItemKey(item)} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-center gap-6 animate-fade-in">
                      <div className="w-24 h-24 bg-spirit-50 rounded-xl overflow-hidden shrink-0 relative">
                        <img
                            src={item.selectedColor?.image || item.image}
                            alt={item.name}
                            className={`w-full h-full object-cover ${item.isBlurBeforeBuy ? 'blur-[2px]' : ''}`}
                            style={item.isWrapBeforeBuy ? { clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' } : undefined}
                        />
                        {item.isWrapBeforeBuy && (
                            <div className="absolute inset-0 bg-amber-950/40 pointer-events-none" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' }} />
                        )}
                      </div>
                      <div className="flex-grow">
                        <h3 className="font-serif font-bold text-lg text-spirit-900 mb-1">{item.name}</h3>
                        <p className="text-slate-500 text-sm">{item.category}</p>
                        {(item.selectedColor || item.selectedSize || item.selectedMaterial) && (
                          <div className="flex items-center gap-3 mt-1 mb-3">
                            {item.selectedColor && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" style={{ backgroundColor: item.selectedColor.hex }} />
                                {item.selectedColor.name}
                              </span>
                            )}
                            {item.selectedSize && (
                              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                {item.selectedSize}
                              </span>
                            )}
                            {item.selectedMaterial && (
                              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                {item.selectedMaterial}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex items-center gap-4 mt-4">
                            <div className="flex items-center bg-slate-50 rounded-lg p-1">
                                <button onClick={() => updateQuantity(cartItemKey(item), item.quantity - 1)} className="p-1 hover:bg-white rounded-md transition"><Minus size={14}/></button>
                                <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                                <button onClick={() => updateQuantity(cartItemKey(item), item.quantity + 1)} className="p-1 hover:bg-white rounded-md transition"><Plus size={14}/></button>
                            </div>
                            <button onClick={() => removeFromCart(cartItemKey(item))} className="text-slate-400 hover:text-red-500 transition"><Trash2 size={18} /></button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-spirit-900">{formatPrice(item.price, item.currency)}</p>
                      </div>
                    </div>
                  ))
              ) : (
                  // Detailed Checkout Form
                  <form id="checkout-form" onSubmit={handleCheckout} className="space-y-8 animate-fade-in">
                      
                      {/* Section 1: Shipping Details */}
                      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                          <h3 className="text-xl font-serif font-bold text-spirit-900 mb-6 flex items-center">
                              <span className="bg-spirit-100 text-spirit-800 w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3">1</span>
                              Shipping Information
                          </h3>
                          <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Full Name</label>
                                    <input required type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="e.g. Samuel Jackson" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Email Address</label>
                                    <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="e.g. sam@gmail.com" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Street Address</label>
                                    <input required type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="123 Spiritual Lane" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">City</label>
                                        <input required type="text" value={city} onChange={e => setCity(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="New York" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Zip Code</label>
                                        <input required type="text" value={zip} onChange={e => setZip(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="10001" />
                                    </div>
                                </div>
                          </div>
                      </div>

                      {/* Section 2: Payment Details */}
                      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                          <h3 className="text-xl font-serif font-bold text-spirit-900 mb-6 flex items-center">
                              <span className="bg-spirit-100 text-spirit-800 w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3">2</span>
                              Payment Method
                          </h3>
                          
                          {/* Payment Selector */}
                          <div className="flex gap-4 mb-6">
                              <button 
                                type="button"
                                onClick={() => setPaymentMethod('card')}
                                className={`flex-1 py-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'card' ? 'border-accent-500 bg-accent-50 text-accent-700' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                              >
                                  <CreditCard size={24} />
                                  <span className="text-sm font-bold">Credit Card</span>
                              </button>
                              <button 
                                type="button"
                                onClick={() => setPaymentMethod('paypal')}
                                className={`flex-1 py-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'paypal' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                              >
                                  <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M7.076 21.337l.756-4.728 6.506-1.376c2.518-.62 5.035-2.915 5.035-6.19 0-3.35-1.745-6.315-5.322-6.315H4.825a.89.89 0 00-.889.775L2.001 21.05a.44.44 0 00.438.517h3.915a.73.73 0 00.722-.23z"/></svg>
                                  <span className="text-sm font-bold">PayPal</span>
                              </button>
                              <button 
                                type="button"
                                onClick={() => setPaymentMethod('jazzcash')}
                                className={`flex-1 py-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'jazzcash' ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                              >
                                  <Smartphone size={24} />
                                  <span className="text-sm font-bold">JazzCash</span>
                              </button>
                                <button 
                                type="button"
                                onClick={() => setPaymentMethod('safepay')}
                                className={`flex-1 py-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'safepay' ? 'border-spirit-700 bg-spirit-50 text-spirit-800' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                              >
                                  <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/></svg>
                                  <span className="text-sm font-bold">Safepay</span>
                              </button>
                          </div>

                          {paymentMethod === 'safepay' && (
                            <div className="space-y-4 animate-fade-in">
                                <div className="p-4 bg-spirit-50 border border-spirit-200 rounded-xl text-sm text-spirit-800 flex items-start gap-3">
                                    <div className="mt-0.5">ℹ️</div>
                                    <p>You will be redirected to Safepay's secure checkout page to complete your payment.</p>
                                </div>
                            </div>
                          )}

                          {paymentMethod === 'card' && (
                            <div className="space-y-4 animate-fade-in">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Cardholder Name</label>
                                    <input required type="text" value={cardName} onChange={e => setCardName(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="Name on Card" />
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Card Number</label>
                                    <div className="relative">
                                        <input 
                                            required 
                                            type="text" 
                                            value={cardNumber} 
                                            onChange={handleCardChange}
                                            maxLength={23}
                                            className="w-full pl-5 pr-14 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" 
                                            placeholder="0000 0000 0000 0000" 
                                        />
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                            {getCardLogo()}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Expiry Date</label>
                                        <input required type="text" value={expiry} onChange={handleExpiryChange} maxLength={5} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="MM/YY" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">CVC / CVV</label>
                                        <input required type="text" value={cvc} onChange={e => setCvc(e.target.value.replace(/\D/g, ''))} maxLength={4} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition" placeholder="123" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                                    <ShieldCheck size={14} className="text-green-500" />
                                    <span>Payments are SSL encrypted and secured.</span>
                                </div>
                            </div>
                          )}
                          
                          {paymentMethod === 'paypal' && (
                              <div className="bg-blue-50 text-blue-800 p-6 rounded-xl text-center animate-fade-in">
                                  <p className="font-bold mb-2">Redirect to PayPal</p>
                                  <p className="text-sm">You will be redirected to PayPal to securely complete your payment.</p>
                              </div>
                          )}

                          {paymentMethod === 'jazzcash' && (
                              <div className="bg-red-50 border border-red-100 text-red-900 p-6 rounded-xl text-center animate-fade-in">
                                  <div className="mb-4 flex justify-center"><Smartphone className="w-10 h-10 text-red-600" /></div>
                                  <p className="font-serif font-bold text-lg mb-4">JazzCash Payment Instructions</p>
                                  <p className="text-sm mb-6 leading-relaxed">
                                      You can pay through Jazzcash. Make advance payment in the following account and share the screenshot on same number.
                                  </p>
                                  <div className="bg-white p-5 rounded-xl border border-red-100 shadow-sm inline-block text-left w-full">
                                      <div className="flex justify-between items-center mb-2 border-b border-dashed border-red-200 pb-2">
                                          <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Our Account Till ID</span>
                                          <span className="font-mono font-bold text-lg text-red-700">982408323</span>
                                      </div>
                                      <div className="flex justify-between items-center pt-2">
                                          <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Account Title</span>
                                          <span className="font-bold text-slate-800">Improveaura</span>
                                      </div>
                                  </div>
                              </div>
                          )}
                      </div>
                  </form>
              )}
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-3xl p-6 shadow-lg border border-slate-100 sticky top-28">
                <h3 className="font-serif font-bold text-2xl text-spirit-900 mb-6">Order Summary</h3>
                
                {isCheckout && (
                    <div className="mb-4 space-y-3 max-h-[350px] overflow-y-auto custom-scrollbar border-b border-slate-100 pb-4 pt-2 px-1 animate-fade-in">
                        {cart.map(item => (
                            <div key={cartItemKey(item)} className="flex gap-4 items-center group">
                                <div className="relative w-14 h-14 bg-white border border-slate-200 rounded-xl p-1 shadow-sm shrink-0">
                                    <div className="w-full h-full relative rounded-lg overflow-hidden">
                                        <img
                                            src={item.selectedColor?.image || item.image}
                                            alt={item.name}
                                            className={`w-full h-full object-cover ${item.isBlurBeforeBuy ? 'blur-[2px]' : ''}`}
                                            style={item.isWrapBeforeBuy ? { clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' } : undefined}
                                        />
                                        {item.isWrapBeforeBuy && (
                                            <div className="absolute inset-0 bg-amber-950/40 pointer-events-none" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)' }} />
                                        )}
                                    </div>
                                    <div className="absolute -top-2 -right-2 bg-gray-600 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full shadow-md z-10 border-2 border-white">
                                        {item.quantity}
                                    </div>
                                </div>
                                <div className="flex-grow min-w-0">
                                    <h4 className="font-bold text-slate-800 text-base truncate">{item.name}</h4>
                                    <p className="text-sm text-slate-500 truncate mt-0.5">
                                        {item.category}
                                        {item.selectedColor && ` · ${item.selectedColor.name}`}
                                        {item.selectedSize && ` · ${item.selectedSize}`}
                                        {item.selectedMaterial && ` · ${item.selectedMaterial}`}
                                    </p>
                                </div>
                                <div className="text-base font-bold text-slate-800 whitespace-nowrap">
                                    {formatPrice(item.price, item.currency)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Coupon Code Section */}
                <div className="mb-4 pb-4 border-b border-slate-100">
                    {appliedCoupon ? (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-2 flex justify-between items-center animate-fade-in">
                            <div className="flex items-center gap-2">
                                <Ticket size={14} className="text-green-600" />
                                <div>
                                    <p className="text-xs font-bold text-green-800 uppercase tracking-wider">Coupon Applied</p>
                                    <p className="text-sm font-bold text-green-700">{appliedCoupon.code}</p>
                                </div>
                            </div>
                            <button onClick={removeCoupon} className="text-green-500 hover:text-red-500 transition">
                                <X size={16} />
                            </button>
                        </div>
                    ) : (
                        <div>
                            <form onSubmit={handleApplyCoupon} className="flex gap-2">
                                <div className="relative flex-grow">
                                    <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                    <input 
                                        type="text" 
                                        placeholder="Discount code" 
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value)}
                                        className="w-full pl-9 pr-2 py-2.5 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none uppercase font-bold placeholder-slate-400 transition"
                                    />
                                </div>
                                <button 
                                    type="submit" 
                                    disabled={!couponCode || isVerifyingCoupon}
                                    className="bg-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-300 transition disabled:opacity-50"
                                >
                                    {isVerifyingCoupon ? <Loader2 className="animate-spin w-3 h-3" /> : 'Apply'}
                                </button>
                            </form>
                            {couponError && <p className="text-xs text-red-500 mt-1 ml-1 font-bold">{couponError}</p>}
                        </div>
                    )}
                </div>

                {/* Noor Coins Redemption */}
                {isAuthenticated && coinBalance > 0 && (
                    <div className="mb-4 pb-4 border-b border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                                <Coins size={14} /> Redeem {COIN_NAME}
                            </p>
                            <p className="text-xs text-slate-500">
                                Balance: <span className="font-bold text-slate-700">{coinBalance.toLocaleString()}</span>
                            </p>
                        </div>
                        {maxRedeemable > 0 ? (
                            <div className="flex items-center gap-2">
                                <div className="flex items-center bg-slate-50 rounded-lg p-1 border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setCoinsToRedeem(Math.max(0, coinsToRedeem - 1))}
                                        className="p-1.5 hover:bg-white rounded-md transition"
                                    >
                                        <Minus size={14} />
                                    </button>
                                    <input
                                        type="number"
                                        min={0}
                                        max={maxRedeemable}
                                        value={coinsToRedeem}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value, 10);
                                            setCoinsToRedeem(isNaN(val) ? 0 : Math.max(0, Math.min(maxRedeemable, val)));
                                        }}
                                        className="w-16 text-center font-bold text-sm bg-transparent outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setCoinsToRedeem(Math.min(maxRedeemable, coinsToRedeem + 1))}
                                        className="p-1.5 hover:bg-white rounded-md transition"
                                    >
                                        <Plus size={14} />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCoinsToRedeem(maxRedeemable)}
                                    className="text-xs font-bold text-amber-700 hover:underline"
                                >
                                    Use Max
                                </button>
                                {coinsToRedeem > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setCoinsToRedeem(0)}
                                        className="text-slate-400 hover:text-red-500 transition ml-auto"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400">Your order total is already fully covered, or there's nothing left to redeem against.</p>
                        )}
                    </div>
                )}

                <div className="space-y-2 mb-4 pb-4 border-b border-slate-100">
                    <div className="flex justify-between text-slate-600 text-base">
                        <span>Subtotal</span>
                        <span className="font-bold text-slate-800">{formatPrice(cartTotal, cartCurrency)}</span>
                    </div>
                    {discountAmount > 0 && (
                        <div className="flex justify-between text-green-600 animate-fade-in text-base">
                            <span className="flex items-center gap-1"><Ticket size={16}/> Discount</span>
                            <span className="font-bold">-{formatPrice(discountAmount, cartCurrency)}</span>
                        </div>
                    )}
                    {coinDiscount > 0 && (
                        <div className="flex justify-between text-amber-700 animate-fade-in text-base">
                            <span className="flex items-center gap-1"><Coins size={16}/> {coinsToRedeem.toLocaleString()} {COIN_NAME}</span>
                            <span className="font-bold">-{formatPrice(coinDiscount, cartCurrency)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-slate-600 text-base">
                        <span>Shipping</span>
                        <span className="font-bold text-green-600">Free</span>
                    </div>
                </div>
                
                <div className="flex justify-between text-3xl font-bold text-spirit-900 mb-6">
                    <span>Total</span>
                    <span>{formatPrice(finalTotal, cartCurrency)}</span>
                </div>

                {!isCheckout ? (
                    <button 
                        onClick={() => setIsCheckout(true)}
                        className="w-full bg-accent-500 text-white font-bold py-4 rounded-xl hover:bg-accent-600 transition shadow-lg flex items-center justify-center gap-2"
                    >
                        Proceed to Checkout <ArrowRight size={20} />
                    </button>
                ) : (
                    <>
                        <button 
                            type="submit" 
                            form="checkout-form"
                            disabled={isProcessing} 
                            className="w-full bg-spirit-900 text-white font-bold py-4 rounded-xl hover:bg-spirit-800 transition shadow-lg flex items-center justify-center gap-2"
                        >
                            {isProcessing ? <Loader2 className="animate-spin" /> : <Lock size={18} />}
                            {isProcessing ? 'Processing...' : paymentMethod === 'jazzcash' ? 'Confirm Payment' : `Pay ${formatPrice(finalTotal, cartCurrency)}`}
                        </button>
                        <button 
                            type="button" 
                            onClick={() => setIsCheckout(false)} 
                            disabled={isProcessing}
                            className="w-full text-slate-500 text-sm font-bold hover:text-spirit-900 py-3 mt-2"
                        >
                            Back to Cart
                        </button>
                    </>
                )}

                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400 font-bold uppercase tracking-widest">
                    <Lock size={14} />
                    <span>Secure Encrypted Checkout</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Info Popup - Appears after 5 seconds */}
      {showInfoPopup && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center px-4 animate-fade-in">
           <div className="absolute inset-0 bg-spirit-900/60 backdrop-blur-sm" onClick={() => setShowInfoPopup(false)}></div>
           <div className="bg-white rounded-2xl p-8 max-w-md w-full relative z-10 shadow-2xl border border-slate-100 animate-fade-in-up text-center">
                <button 
                    onClick={() => setShowInfoPopup(false)} 
                    className="absolute top-4 right-4 text-slate-400 hover:text-spirit-900 transition-colors"
                >
                    <X size={20} />
                </button>
                <div className="w-16 h-16 bg-accent-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mail className="w-8 h-8 text-accent-600" />
                </div>
                <h3 className="text-xl font-serif font-bold text-spirit-900 mb-3">Delivery Information</h3>
                <p className="text-slate-600 mb-6 leading-relaxed text-sm">
                    Your order will be delivered through <strong>WhatsApp</strong> or <strong>Email</strong>. 
                    Our spiritual team will reach out to you within a single working day to confirm details and provide guidance.
                </p>
                <button
                    onClick={() => setShowInfoPopup(false)}
                    className="bg-spirit-900 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-spirit-800 transition w-full"
                >
                    Understood
                </button>
           </div>
        </div>
      )}

      {/* JazzCash Fair-Purchase Terms + Payment Screenshot Modal */}
      {showJazzcashModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-8 animate-fade-in overflow-y-auto">
          <div
            className="absolute inset-0 bg-spirit-900/60 backdrop-blur-sm"
            onClick={() => !isProcessing && setShowJazzcashModal(false)}
          />
          <div className="bg-white rounded-2xl max-w-lg w-full relative z-10 shadow-2xl border border-slate-100 animate-fade-in-up my-auto max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="sticky top-0 bg-white p-6 pb-4 border-b border-slate-100 flex items-start justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-red-50 rounded-full flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-spirit-900">Fair Purchase Agreement</h3>
                  <p className="text-xs text-slate-500">Required before confirming a JazzCash order</p>
                </div>
              </div>
              <button
                onClick={() => setShowJazzcashModal(false)}
                className="text-slate-400 hover:text-spirit-900 transition-colors shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Terms & Conditions */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 text-sm text-slate-600 leading-relaxed">
                <p>By confirming this order, you acknowledge and agree to the following:</p>
                <ul className="space-y-2 list-none">
                  <li className="flex gap-2">
                    <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>We are not cheating or misleading you in any way — this transaction is made in good faith on both sides.</span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>You understand exactly what you are purchasing, and you knowingly and willingly agree to this purchase.</span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>No force, pressure, or coercion of any kind is involved in this purchase — it is made entirely of your own free will.</span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>Your JazzCash transfer and the screenshot you provide below will be used solely to verify and process this specific order.</span>
                  </li>
                </ul>
              </div>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={jazzcashAgreed}
                  onChange={(e) => setJazzcashAgreed(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 shrink-0"
                />
                <span className="text-sm text-slate-700 font-medium">
                  I have read, understood, and agree to the terms above.
                </span>
              </label>

              {/* Payment Screenshot Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Attach JazzCash Payment Screenshot
                </label>
                <label
                  htmlFor="jazzcash-screenshot-input"
                  className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 hover:border-accent-400 rounded-xl p-6 cursor-pointer transition-colors bg-slate-50 hover:bg-accent-50/40 text-center"
                >
                  {jazzcashScreenshot ? (
                    <>
                      <img
                        src={jazzcashScreenshot}
                        alt="Payment screenshot preview"
                        className="max-h-40 rounded-lg shadow-sm border border-slate-200 object-contain"
                      />
                      <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <ImageIcon size={12} /> {jazzcashScreenshotName} &middot; tap to replace
                      </span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-8 h-8 text-slate-400" />
                      <span className="text-sm font-bold text-slate-600">Click to upload screenshot</span>
                      <span className="text-xs text-slate-400">PNG or JPG, up to 5MB</span>
                    </>
                  )}
                </label>
                <input
                  id="jazzcash-screenshot-input"
                  type="file"
                  accept="image/*"
                  onChange={handleJazzcashScreenshotChange}
                  className="hidden"
                />
              </div>

              {jazzcashError && (
                <p className="text-sm text-red-600 font-medium bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {jazzcashError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJazzcashModal(false)}
                  disabled={isProcessing}
                  className="flex-1 py-3.5 rounded-xl border-2 border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmJazzcashOrder}
                  disabled={isProcessing || !jazzcashAgreed || !jazzcashScreenshot}
                  className="flex-1 py-3.5 rounded-xl bg-spirit-900 text-white font-bold hover:bg-spirit-800 transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? <Loader2 className="animate-spin w-5 h-5" /> : <Lock size={18} />}
                  {isProcessing ? 'Placing Order...' : 'Confirm & Place Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
