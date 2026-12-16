import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Flame,
  Sparkles,
  Star,
  Tag,
  ArrowRight,
  Truck,
  ShieldCheck,
  Award,
  Headset,
} from "lucide-react";
import { Product } from "../data/products";
import { isSaleActive } from "../lib/pricing";
import ProductCard from "./ProductCard";

type TabKey = "best_sellers" | "new_arrivals" | "top_rated" | "on_sale";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "best_sellers", label: "Best Sellers", icon: Flame },
  { key: "new_arrivals", label: "New Arrivals", icon: Sparkles },
  { key: "top_rated", label: "Top Rated", icon: Star },
  { key: "on_sale", label: "On Sale", icon: Tag },
];

const trustBadges = [
  { icon: Truck, title: "Free Worldwide Shipping", desc: "On all orders over $50" },
  { icon: ShieldCheck, title: "Secure Checkout", desc: "100% protected payments" },
  { icon: Award, title: "Authentic & Blessed", desc: "Sourced & verified items" },
  { icon: Headset, title: "24/7 Support", desc: "We are here to help" },
];

interface ShopByCategorySectionProps {
  products: Product[];
  loading: boolean;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
}

export const ShopByCategorySection: React.FC<ShopByCategorySectionProps> = ({
  products,
  loading,
  wishlist,
  onToggleWishlist,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>("best_sellers");

  const filteredProducts = useMemo(() => {
    switch (activeTab) {
      case "best_sellers": {
        const curated = products.filter((p) => p.displayArea === "best_sellers");
        return (curated.length > 0 ? curated : products).slice(0, 8);
      }
      case "new_arrivals":
        // productsList is already fetched newest-first
        return products.slice(0, 8);
      case "top_rated":
        return products.filter((p) => !p.isOutOfStock).slice(0, 8);
      case "on_sale":
        return products.filter((p) => isSaleActive(p));
      default:
        return products.slice(0, 8);
    }
  }, [activeTab, products, isSaleActive]);

  return (
    <section className="pt-10 pb-12 bg-gradient-to-b from-white via-accent-50/30 to-white relative overflow-hidden border-b border-spirit-100 w-full">
      <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-6">
          <div>
            <span className="text-accent-600 font-bold tracking-[0.3em] uppercase text-xs mb-3 block">
              Shop By Category
            </span>
            <h2 className="text-4xl font-serif font-bold text-spirit-900">
              Find What You Seek
            </h2>
            <p className="text-slate-500 mt-2 font-light">
              Explore our most loved, newest, and best-value spiritual essentials.
            </p>
          </div>
          <Link
            to="/store"
            className="text-spirit-600 font-bold hover:text-accent-500 flex items-center transition-colors flex-shrink-0"
          >
            View Full Store <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`group inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border transition-all duration-300 ${
                  active
                    ? "bg-white text-[#7d1139] border-[#9e164a] shadow-lg scale-105"
                    : "bg-[#9e164a] text-white border-[#9e164a] hover:bg-white hover:text-[#7d1139] opacity-85 hover:opacity-100"
                }`}
              >
                <Icon
                  size={16}
                  className={`transition-all duration-300 group-hover:scale-125 ${active ? "text-[#7d1139]" : "text-white group-hover:text-[#7d1139]"}`}
                />
                <span className={`transition-colors duration-300 ${active ? "text-[#7d1139]" : "group-hover:text-[#7d1139]"}`}>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6">
            {Array(8)
              .fill(0)
              .map((_, i) => (
                <div
                  key={`cat-skeleton-${i}`}
                  className="bg-white rounded-2xl border border-spirit-100 overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/5] bg-spirit-100" />
                  <div className="p-4 space-y-2">
                    <div className="h-2 w-1/3 bg-spirit-100 rounded" />
                    <div className="h-3 w-4/5 bg-spirit-100 rounded" />
                    <div className="h-3 w-1/2 bg-spirit-100 rounded" />
                  </div>
                </div>
              ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white border border-spirit-100 flex items-center justify-center">
              <Tag className="w-7 h-7 text-spirit-300" />
            </div>
            <p className="text-slate-500 font-light">
              Nothing here right now — check back soon or explore the full store.
            </p>
            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 mt-4 text-accent-600 font-bold hover:text-accent-700"
            >
              Visit Store <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={`${activeTab}-${product.id}`}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        )}

        {/* Trust Badges */}
        <div className="mt-16 pt-10 border-t border-spirit-100 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {trustBadges.map((b, i) => (
            <div
              key={i}
              className="group flex items-center gap-4 p-5 rounded-xl bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] shadow-lg transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-full bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                <b.icon className="w-6 h-6 text-white group-hover:text-[#7d1139] transition-colors duration-300" strokeWidth={1.75} />
              </div>
              <div>
                <h4 className="font-bold text-white group-hover:text-[#7d1139] text-sm drop-shadow-[0_0_6px_rgba(255,255,255,0.4)] group-hover:drop-shadow-none transition-all duration-300">
                  {b.title}
                </h4>
                <p className="text-white/70 group-hover:text-[#7d1139]/70 text-xs mt-0.5 transition-colors duration-300">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
