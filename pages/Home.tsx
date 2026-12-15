import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Heart,
  Moon,
  BookOpen,
  Compass,
  Star,
  HandHeart,
  CircleArrowRight,
  Send,
  Lock,
  CreditCard,
  X,
  Loader2,
  Briefcase,
  FileText,
  CircleCheck,
  CheckCircle2,
  Users,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Tag,
  Book,
  Brain,
  ShieldAlert,
  Activity,
  Zap,
  HeartCrack,
  Wind,
  Mountain,
  Cloud,
  CircleX,
  FileSignature,
  Image,
  TriangleAlert,
  Frown,
  Award,
  Globe,
  MessageCircle,
} from "lucide-react";
import { BlogPost } from "../types";
import { products as staticProducts, Product } from "../data/products";
import { submitToGoogleSheet } from "../services/sheetService";
import { submitPrayerRequest } from "../services/prayerRequestService";
import { supabase } from "../lib/supabase";
import { getStoredBanners, defaultBannerConfig } from "../data/bannersData";
import DynamicSection from "../components/DynamicSection";
import { fetchLiveDuaCounter, incrementLiveDuaCounter } from "../services/prayCommunityService";
import { PageSection } from "../types";
import { usePageSections } from "../hooks/usePageSections";
import { TypewriterText } from "../components/TypewriterText";
import { CountUpNumber } from "../components/CountUpNumber";
import { BlogSectionsRenderer } from "../components/BlogSectionsRenderer";
import { IslamicQuickActionBar } from "../components/IslamicQuickActionBar";
import { HomeBannerSection } from "../components/HomeBannerSection";
import { PhoneInput, isPhoneNumberValid } from "../components/PhoneInput";
import { CountrySelect } from "../components/CountrySelect";
import { CitySelect } from "../components/CitySelect";
import { DEFAULT_COUNTRY, CountryCode } from "../data/countryCodes";
import { SiteLogo } from "../components/SiteLogo";
import SpiritualServicesCards from "../components/SpiritualServicesCards";
import { OurHappyClients } from "../components/OurHappyClients";
import { ShopByCategorySection } from "../components/ShopByCategorySection";
import ProductCard from "../components/ProductCard";
import { getProductUrl, getBlogPostUrl } from "../lib/slug";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { getStoreSettings } from "../data/storeSettings";
import { isHomepageSectionVisible, isHomepageSectionRemoved, getHomepageSectionCssOrder, HOMEPAGE_SECTIONS } from "../data/homepageSections";

// Dummy Data for Fallback
const dummyBlogPosts: BlogPost[] = [
  {
    id: "d1",
    title: "Finding Stillness: The Power of a Silent Heart",
    excerpt:
      "In an age of constant distraction, the ancient practice of cultivating inner silence offers a profound sanctuary. Discover how to quiet the mind.",
    content: "",
    author: "Imam Al-Ghazali",
    date: "July 28, 2024",
    imageUrl:
      "https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?q=80&w=800&auto=format&fit=crop",
    category: "Mindfulness",
    isLatest: true,
  },
  {
    id: "d2",
    title: "The Alchemy of Dua: Turning Desires into Connection",
    excerpt:
      "Dua is not merely a list of requests; it is the soul's conversation with its Creator. Learn how to transform your supplications.",
    content: "",
    author: "Rumi",
    date: "July 22, 2024",
    imageUrl:
      "https://images.unsplash.com/photo-1593225232335-3738b6f35334?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality",
  },
  {
    id: "d3",
    title: "Decoding Dreams: A Spiritual Guide",
    excerpt:
      "Our dreams are a sacred bridge to the subconscious. This guide provides an introduction to interpreting dream symbols.",
    content: "",
    author: "Ibn Sirin",
    date: "July 15, 2024",
    imageUrl:
      "https://images.unsplash.com/photo-1532325329166-d9b9333a469a?q=80&w=800&auto=format&fit=crop",
    category: "Wisdom",
  },
  {
    id: "d4",
    title: "The Evil Eye: Protection in the Modern Age",
    excerpt:
      "Explore the ancient concept of the 'evil eye' (Nazar) and discover practical spiritual remedies and daily practices.",
    content: "",
    author: "Improveaura",
    date: "July 08, 2024",
    imageUrl:
      "https://images.unsplash.com/photo-1559819225-3b2a578358ab?q=80&w=800&auto=format&fit=crop",
    category: "Protection",
  },
  {
    id: "d5",
    title: "Gratitude as a Gateway to Abundance",
    excerpt:
      "Shifting your focus from what's lacking to what you have is the first step towards attracting more blessings.",
    content: "",
    author: "Yasmin Mogahed",
    date: "July 01, 2024",
    imageUrl:
      "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=800&auto=format&fit=crop",
    category: "Spirituality",
  },
];

const Home: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [blogSections, setBlogSections] = useState<any[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedWrapProduct, setSelectedWrapProduct] = useState<Product | null>(null);
  const [bannerSlides, setBannerSlides] = useState<any[]>([]);
  const { sections: pageSections } = usePageSections("/");
  const location = useLocation();
  const navigate = useNavigate();
  const productScrollRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useAuth();
  const { wishlistIds: wishlist, toggleWishlist: toggleWishlistContext } = useWishlist();

  // Show/hide + display order for the page's built-in sections (Admin > Homepage Layout).
  const [sectionVisibility, setSectionVisibility] = useState<Record<string, boolean>>(
    () => getStoreSettings().homepageSections || {}
  );
  const [sectionOrder, setSectionOrder] = useState<string[]>(() => getStoreSettings().homepageSectionOrder || []);
  const [sectionRemoved, setSectionRemoved] = useState<string[]>(() => getStoreSettings().homepageSectionsRemoved || []);
  useEffect(() => {
    const handleSettingsUpdate = () => {
      const settings = getStoreSettings();
      setSectionVisibility(settings.homepageSections || {});
      setSectionOrder(settings.homepageSectionOrder || []);
      setSectionRemoved(settings.homepageSectionsRemoved || []);
    };
    window.addEventListener("store_settings_updated", handleSettingsUpdate);
    window.addEventListener("storage", handleSettingsUpdate);
    return () => {
      window.removeEventListener("store_settings_updated", handleSettingsUpdate);
      window.removeEventListener("storage", handleSettingsUpdate);
    };
  }, []);
  const isSectionVisible = (key: string) =>
    isHomepageSectionVisible(sectionVisibility, key) && !isHomepageSectionRemoved(sectionRemoved, key);
  // Reordering is done purely via CSS `order` on a wrapping div (the flex
  // column set on this page's root element below) rather than moving any
  // JSX — a section's own internal markup/positioning never has to change
  // just because its position relative to its siblings did.
  const sectionStyle = (key: string): React.CSSProperties => ({ order: getHomepageSectionCssOrder(sectionOrder, key) });

  // Handle scroll to hash on mount or hash change
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.substring(1);
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  // Fetch Data
  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const [postsRes, sectionsRes] = await Promise.all([
          supabase
            .from("posts")
            .select("*")
            .eq("status", "published")
            .neq("category", "_page_section_")
            .neq("category", "_form_lead_")
            .neq("category", "_banner_")
            .neq("category", "_blog_section_")
            .order("created_at", { ascending: false }),
          supabase.from('posts').select('*').eq('category', '_blog_section_').order('created_at', { ascending: true })
        ]);

        if (postsRes.error || !postsRes.data || postsRes.data.length === 0) {
          // Use dummy data if DB is empty or error occurs
          console.log("Using fallback blog data");
          setBlogPosts(dummyBlogPosts);
        } else {
          const allFormattedPosts = postsRes.data.map((p: any) => ({
            ...p,
            imageUrl: p.image_url || p.imageUrl,
            relatedIds: p.related_ids || p.relatedIds,
          }));

          setAllPosts(allFormattedPosts);

          const filteredForHome = allFormattedPosts.filter((p: any) => {
            try {
              if (p.relatedIds) {
                const idData = Array.isArray(p.relatedIds) ? p.relatedIds[0] : p.relatedIds;
                if (idData && typeof idData === 'string') {
                  const config = JSON.parse(idData);
                  if (config.displayPage && config.displayPage !== 'all' && config.displayPage !== 'home') {
                    return false; // it belongs to another page specifically
                  }
                }
              }
            } catch (e) { }
            return true;
          });

          setBlogPosts(filteredForHome);
        }

        if (sectionsRes.data) {
          const allSections = sectionsRes.data.map(s => {
            let config: any = {};
            try { config = JSON.parse(s.content) } catch (e) { }
            return { id: s.id, title: s.title, subtitle: s.excerpt, config };
          });
          setBlogSections(allSections.filter(s => {
            const pages = s.config.displayPages || (s.config.displayPage ? [s.config.displayPage] : ['all']);
            return pages.includes('home') || pages.includes('all');
          }));
        }

      } catch (err) {
        console.warn(
          "Failed to fetch blogs (network/offline), using fallback:",
          err,
        );
        setBlogPosts(dummyBlogPosts);
      }
    };

    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });

        if (error || !data || data.length === 0) {
          setProductsList(staticProducts);
        } else {
          const mapped = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            currency: p.currency,
            image: p.image,
            category: p.category,
            description: p.description,
            gallery: Array.isArray(p.gallery) ? p.gallery : [],
            colors: Array.isArray(p.colors) ? p.colors : [],
            sizes: Array.isArray(p.sizes) ? p.sizes : [],
            sku: p.sku,
            salePrice: p.sale_price,
            saleStart: p.sale_start,
            saleEnd: p.sale_end,
            saleTag: p.sale_tag,
            isOutOfStock: p.is_out_of_stock,
            isBlurBeforeBuy: p.is_blur_before_buy,
            isWrapBeforeBuy: p.is_wrap_before_buy,
            isVirtual: p.is_virtual,
            downloadFilePath: p.download_file_path,
            slug: p.slug,
            content: p.content,
            metaTitle: p.meta_title,
            metaDescription: p.meta_description,
            seoKeywords: p.seo_keywords,
            searchTags: p.search_tags,
            brand: p.brand,
            isChoice: p.is_choice,
            isSuperDeal: p.is_super_deal,
            couponText: p.coupon_text,
            rating: p.rating,
            reviewCount: p.review_count,
            soldCount: p.sold_count,
            stockCount: p.stock_count,
            tagColors: p.tag_colors || {},
            coinsReward: p.coins_reward,
            coinsPromoBonus: p.coins_promo_bonus,
            coinsPromoEnd: p.coins_promo_end,
          }));
          setProductsList(mapped);
        }
      } catch (err) {
        console.warn("Failed to fetch products (network/offline):", err);
        setProductsList(staticProducts);
      } finally {
        setProductsLoading(false);
      }
    };

    const fetchBanners = async () => {
      try {
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .eq("category", "_banner_")
          .order("created_at", { ascending: true });

        if (!error && data && data.length > 0) {
          const mappedBanners = data.map((p: any) => {
            let config = { ...defaultBannerConfig };
            try {
              if (p.content) config = { ...config, ...JSON.parse(p.content) };
            } catch (e) { }
            return {
              id: p.id,
              title: p.title,
              subtitle: p.excerpt || "",
              image: p.image_url || p.imageUrl,
              cta: p.author || "Explore",
              linkTarget: p.date || "#services",
              config
            }
          });
          setBannerSlides(mappedBanners);
        } else {
          const local = getStoredBanners();
          setBannerSlides(local.map((b) => ({
            id: b.id,
            title: b.title,
            subtitle: b.subtitle || "",
            image: b.imageUrl,
            cta: b.linkText || "Explore",
            linkTarget: b.linkTarget || "#services",
            config: { ...defaultBannerConfig, ...b.config },
          })));
        }
      } catch (err) {
        console.warn("Failed to fetch banners, using local copy");
        const local = getStoredBanners();
        setBannerSlides(local.map((b) => ({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle || "",
          image: b.imageUrl,
          cta: b.linkText || "Explore",
          linkTarget: b.linkTarget || "#services",
          config: { ...defaultBannerConfig, ...b.config },
        })));
      }
    };

    fetchBlogs();
    fetchProducts();
    fetchBanners();

    const handleBannersUpdate = () => {
      fetchBanners();
    };
    window.addEventListener('banners-updated', handleBannersUpdate);
    window.addEventListener('storage', handleBannersUpdate);

    return () => {
      window.removeEventListener('banners-updated', handleBannersUpdate);
      window.removeEventListener('storage', handleBannersUpdate);
    };
  }, []);

  // Live Dua Counter State
  const [liveDuaCount, setLiveDuaCount] = useState<number>(0);

  useEffect(() => {
    fetchLiveDuaCounter().then((c) => setLiveDuaCount(c));
  }, []);

  // Consultation Form State
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [consultService, setConsultService] = useState("");

  // Updated Consult Form Fields
  const [consultName, setConsultName] = useState("");
  const [consultMotherName, setConsultMotherName] = useState("");
  const [consultDob, setConsultDob] = useState("");
  const [consultPhone, setConsultPhone] = useState("");
  const [consultPhoneCountry, setConsultPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [consultPhoneError, setConsultPhoneError] = useState("");
  const [consultPhoneConfirm, setConsultPhoneConfirm] = useState("");
  const [consultPhoneConfirmError, setConsultPhoneConfirmError] = useState("");
  const [consultEmail, setConsultEmail] = useState("");
  const [consultEmailConfirm, setConsultEmailConfirm] = useState("");
  const [consultEmailConfirmError, setConsultEmailConfirmError] = useState("");
  const [consultCity, setConsultCity] = useState("");
  const [consultCountryObj, setConsultCountryObj] = useState<CountryCode | null>(null);
  const [consultPurpose, setConsultPurpose] = useState("");
  const [consultMessage, setConsultMessage] = useState("");
  const [isConsultSubmitting, setIsConsultSubmitting] = useState(false);

  // Istikhara Form State
  const [isIstikharaModalOpen, setIsIstikharaModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [istikharaName, setIstikharaName] = useState("");
  const [istikharaMotherName, setIstikharaMotherName] = useState("");
  const [istikharaDob, setIstikharaDob] = useState("");
  const [istikharaEmail, setIstikharaEmail] = useState("");
  const [istikharaEmailConfirm, setIstikharaEmailConfirm] = useState("");
  const [istikharaEmailConfirmError, setIstikharaEmailConfirmError] = useState("");
  const [istikharaPhone, setIstikharaPhone] = useState("");
  const [istikharaPhoneCountry, setIstikharaPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [istikharaPhoneError, setIstikharaPhoneError] = useState("");
  const [istikharaPhoneConfirm, setIstikharaPhoneConfirm] = useState("");
  const [istikharaPhoneConfirmError, setIstikharaPhoneConfirmError] = useState("");
  const [istikharaCity, setIstikharaCity] = useState("");
  const [istikharaCountryObj, setIstikharaCountryObj] = useState<CountryCode | null>(null);
  const [istikharaPurpose, setIstikharaPurpose] = useState("");
  const [istikharaMessage, setIstikharaMessage] = useState("");

  // Ism-e-Azam Form State
  const [isIsmeAzamModalOpen, setIsIsmeAzamModalOpen] = useState(false);
  const [ismeAzamName, setIsmeAzamName] = useState("");
  const [ismeAzamMotherName, setIsmeAzamMotherName] = useState("");
  const [ismeAzamDob, setIsmeAzamDob] = useState("");
  const [ismeAzamEmail, setIsmeAzamEmail] = useState("");
  const [ismeAzamEmailConfirm, setIsmeAzamEmailConfirm] = useState("");
  const [ismeAzamEmailConfirmError, setIsmeAzamEmailConfirmError] = useState("");
  const [ismeAzamPhone, setIsmeAzamPhone] = useState("");
  const [ismeAzamPhoneCountry, setIsmeAzamPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [ismeAzamPhoneError, setIsmeAzamPhoneError] = useState("");
  const [ismeAzamPhoneConfirm, setIsmeAzamPhoneConfirm] = useState("");
  const [ismeAzamPhoneConfirmError, setIsmeAzamPhoneConfirmError] = useState("");
  const [ismeAzamCity, setIsmeAzamCity] = useState("");
  const [ismeAzamCountryObj, setIsmeAzamCountryObj] = useState<CountryCode | null>(null);
  const [ismeAzamPurpose, setIsmeAzamPurpose] = useState("");
  const [ismeAzamMessage, setIsmeAzamMessage] = useState("");

  // Prayer Request Form State
  const [isPrayerRequestModalOpen, setIsPrayerRequestModalOpen] =
    useState(false);
  // 'self' = "Pray For Me", 'deceased' = "Pray For My Deceased" — the two
  // radio choices that drive which fields below are required/shown.
  const [prayerRequestType, setPrayerRequestType] = useState<
    "self" | "deceased"
  >("self");
  const [prayerRequestName, setPrayerRequestName] = useState("");
  const [prayerRequestMotherName, setPrayerRequestMotherName] = useState("");
  const [prayerRequestDob, setPrayerRequestDob] = useState("");
  const [prayerRequestEmail, setPrayerRequestEmail] = useState("");
  const [prayerRequestEmailConfirm, setPrayerRequestEmailConfirm] = useState("");
  const [prayerRequestEmailConfirmError, setPrayerRequestEmailConfirmError] = useState("");
  const [prayerRequestPhone, setPrayerRequestPhone] = useState("");
  const [prayerRequestPhoneCountry, setPrayerRequestPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [prayerRequestPhoneError, setPrayerRequestPhoneError] = useState("");
  const [prayerRequestPhoneConfirm, setPrayerRequestPhoneConfirm] = useState("");
  const [prayerRequestPhoneConfirmError, setPrayerRequestPhoneConfirmError] = useState("");
  const [prayerRequestCity, setPrayerRequestCity] = useState("");
  const [prayerRequestCountryObj, setPrayerRequestCountryObj] = useState<CountryCode | null>(null);
  const [prayerRequestPurpose, setPrayerRequestPurpose] = useState("");
  const [prayerRequestDeceasedName, setPrayerRequestDeceasedName] =
    useState("");
  const [prayerRequestDeceasedParentName, setPrayerRequestDeceasedParentName] =
    useState("");

  // General Contact Form State
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactPhoneCountry, setContactPhoneCountry] = useState<CountryCode>(DEFAULT_COUNTRY);
  const [contactPhoneError, setContactPhoneError] = useState("");
  const [contactMessage, setContactMessage] = useState("");

  const slides: any[] = [
    {
      id: "default-hero",
      title: "Join our Friday Collective Prayer",
      subtitle: "We are joining with all of you in our collective prayer session on Friday.",
      image: "/hero-banner.jpg",
      cta: "Explore Services",
      linkTarget: "#services",
      config: defaultBannerConfig,
    },
  ];

  const servicesList = [
    { title: "Dua", icon: Moon, description: "Personalized supplications to connect with the Divine and seek fulfillment of your deepest needs." },
    { title: "Wazaif", icon: BookOpen, description: "Powerful spiritual recitations and litanies aimed at resolving specific life challenges." },
    { title: "Istikhara", icon: Compass, description: "Divine guidance for crucial life decisions, providing clarity on marriage, business, and future paths." },
    { title: "Rohani Ilaaj", icon: Sparkles, description: "Holistic spiritual healing for ailments of the heart, mind, and soul using ancient Quranic wisdom." },
    { title: "Jadu Ki Kaat", icon: ShieldCheck, description: "Complete removal of black magic, evil eye, and spiritual blockages affecting your progress and peace." },
    { title: "Job Success", icon: Briefcase, description: "Spiritual remedies to open doors of opportunity, career growth, and financial stability." },
    { title: "Relief from Whispers", description: "Removing intrusive whispers and doubts from the mind to restore mental peace.", icon: Brain },
    { title: "Protection from Fear", description: "Spiritual protection against irrational fear, nightmares, and phobias.", icon: ShieldAlert },
    { title: "Healing Sickness", description: "Healing from spiritual sickness and unexplained physical ailments.", icon: Activity },
    { title: "Mind Protection", description: "Breaking spells designed to control the mind or manipulate thoughts.", icon: Zap },
    { title: "Resolving Hatred", description: "Removing supernatural causes of hatred and restoring harmony between people.", icon: HeartCrack },
    { title: "Curing Restlessness", description: "Curing chronic restlessness, anxiety, and lack of sleep caused by spiritual factors.", icon: Wind },
    { title: "Earth Magic Removal", description: "Neutralizing magic buried in earth or graves designed to ground your progress.", icon: Mountain },
    { title: "Air Magic Clearing", description: "Clearing airborne spiritual afflictions that affect your environment.", icon: Cloud },
    { title: "Restoring Love", description: "Restoring lost love and fixing relationship bonds broken by negative energy.", icon: Heart },
    { title: "Removing Blockages", description: "Opening blocked paths (Bandish) in career, marriage, or financial life.", icon: Lock },
    { title: "Overcoming Failure", description: "Reversing spells designed to cause persistent failure and bad luck.", icon: CircleX },
    { title: "Name Spell Breaking", description: "Breaking specific spells that were cast using your name or personal details.", icon: FileSignature },
    { title: "Photo Magic Removal", description: "Neutralizing the effects of black magic performed on your photographs.", icon: Image },
    { title: "Mental Healing", description: "Healing spiritual causes of mental instability or unexplained insanity.", icon: TriangleAlert },
    { title: "Pain Relief", description: "Spiritual relief from chronic, unexplained physical pain that doctors cannot cure.", icon: Frown },
  ];

  useEffect(() => {
    const slideCount = bannerSlides.length > 0 ? bannerSlides.length : slides.length;
    if (slideCount === 0) return;
    const timer = setInterval(
      () => setCurrentSlide((prev) => (prev + 1) % slideCount),
      6000,
    );
    return () => clearInterval(timer);
  }, [slides.length, bannerSlides.length]);

  const scrollProducts = (direction: "left" | "right") => {
    if (productScrollRef.current) {
      const { current } = productScrollRef;
      const scrollAmount = 340; // Card width + gap
      if (direction === "left") {
        current.scrollBy({ left: -scrollAmount, behavior: "smooth" });
      } else {
        current.scrollBy({ left: scrollAmount, behavior: "smooth" });
      }
    }
  };

  const toggleWishlist = (id: string) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/" } } });
      return;
    }
    toggleWishlistContext(id);
  };

  // Consultation Handlers
  const openConsultModal = (serviceName: string) => {
    setConsultService(serviceName);
    setIsConsultModalOpen(true);
  };

  // Blank-slate the form every time it's opened, so leftover text from a
  // previous visit (or one the user abandoned without submitting) never
  // shows up looking like it "auto-filled" itself.
  const resetConsultFields = () => {
    setConsultName("");
    setConsultMotherName("");
    setConsultDob("");
    setConsultPhone("");
    setConsultPhoneCountry(DEFAULT_COUNTRY);
    setConsultPhoneError("");
    setConsultPhoneConfirm("");
    setConsultPhoneConfirmError("");
    setConsultEmail("");
    setConsultEmailConfirm("");
    setConsultEmailConfirmError("");
    setConsultCity("");
    setConsultCountryObj(null);
    setConsultPurpose("");
    setConsultMessage("");
  };

  useEffect(() => {
    if (isConsultModalOpen) resetConsultFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConsultModalOpen]);

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(consultPhoneCountry, consultPhone)) {
      const expected = consultPhoneCountry.lengths.join(" or ");
      setConsultPhoneError(`Enter a valid ${expected}-digit number for ${consultPhoneCountry.name}.`);
      return;
    }
    setConsultPhoneError("");

    if (consultPhone !== consultPhoneConfirm) {
      setConsultPhoneConfirmError("Phone numbers do not match.");
      return;
    }
    setConsultPhoneConfirmError("");

    if (consultEmail.trim().toLowerCase() !== consultEmailConfirm.trim().toLowerCase()) {
      setConsultEmailConfirmError("Email addresses do not match.");
      return;
    }
    setConsultEmailConfirmError("");

    setIsConsultSubmitting(true);

    // Explicit mapping to Google Sheet columns
    const payload = {
      "Full Name": consultName,
      "Mother's Name": consultMotherName,
      "Date of Birth": consultDob,
      "Phone Number": `+${consultPhoneCountry.dialCode}${consultPhone}`,
      "Email Address": consultEmail,
      City: consultCity,
      Country: consultCountryObj?.name || "",
      Purpose: consultPurpose,
      "Requesting Service": consultService,
      Message: consultMessage,
    };

    // Use the Service Name as the Sheet Name (e.g. "Dua", "Wazaif", etc.)
    const targetSheet = consultService || "Consultations";

    console.log(`Sending to sheet: ${targetSheet}`, payload);

    await submitToGoogleSheet(targetSheet, payload);

    setIsConsultSubmitting(false);
    setIsConsultModalOpen(false);
    setIsSuccessModalOpen(true);

    resetConsultFields();
  };

  const resetIstikharaFields = () => {
    setIstikharaName("");
    setIstikharaMotherName("");
    setIstikharaDob("");
    setIstikharaEmail("");
    setIstikharaEmailConfirm("");
    setIstikharaEmailConfirmError("");
    setIstikharaPhone("");
    setIstikharaPhoneCountry(DEFAULT_COUNTRY);
    setIstikharaPhoneError("");
    setIstikharaPhoneConfirm("");
    setIstikharaPhoneConfirmError("");
    setIstikharaCity("");
    setIstikharaCountryObj(null);
    setIstikharaPurpose("");
    setIstikharaMessage("");
  };

  useEffect(() => {
    if (isIstikharaModalOpen) resetIstikharaFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIstikharaModalOpen]);

  // Istikhara Handler
  const handleIstikharaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(istikharaPhoneCountry, istikharaPhone)) {
      const expected = istikharaPhoneCountry.lengths.join(" or ");
      setIstikharaPhoneError(`Enter a valid ${expected}-digit number for ${istikharaPhoneCountry.name}.`);
      return;
    }
    setIstikharaPhoneError("");

    if (istikharaPhone !== istikharaPhoneConfirm) {
      setIstikharaPhoneConfirmError("Phone numbers do not match.");
      return;
    }
    setIstikharaPhoneConfirmError("");

    if (istikharaEmail.trim().toLowerCase() !== istikharaEmailConfirm.trim().toLowerCase()) {
      setIstikharaEmailConfirmError("Email addresses do not match.");
      return;
    }
    setIstikharaEmailConfirmError("");

    setIsConsultSubmitting(true);

    await submitToGoogleSheet("Istikhara", {
      "Full Name": istikharaName,
      "Mother's Name": istikharaMotherName,
      "Date of Birth": istikharaDob,
      "Phone Number": `+${istikharaPhoneCountry.dialCode}${istikharaPhone}`,
      "Email Address": istikharaEmail,
      City: istikharaCity,
      Country: istikharaCountryObj?.name || "",
      Purpose: istikharaPurpose,
      Message: istikharaMessage,
    });

    setIsConsultSubmitting(false);
    setIsIstikharaModalOpen(false);
    setIsSuccessModalOpen(true);

    resetIstikharaFields();
  };

  const resetIsmeAzamFields = () => {
    setIsmeAzamName("");
    setIsmeAzamMotherName("");
    setIsmeAzamDob("");
    setIsmeAzamEmail("");
    setIsmeAzamEmailConfirm("");
    setIsmeAzamEmailConfirmError("");
    setIsmeAzamPhone("");
    setIsmeAzamPhoneCountry(DEFAULT_COUNTRY);
    setIsmeAzamPhoneError("");
    setIsmeAzamPhoneConfirm("");
    setIsmeAzamPhoneConfirmError("");
    setIsmeAzamCity("");
    setIsmeAzamCountryObj(null);
    setIsmeAzamPurpose("");
    setIsmeAzamMessage("");
  };

  useEffect(() => {
    if (isIsmeAzamModalOpen) resetIsmeAzamFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIsmeAzamModalOpen]);

  // Ism-e-Azam Handler
  const handleIsmeAzamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(ismeAzamPhoneCountry, ismeAzamPhone)) {
      const expected = ismeAzamPhoneCountry.lengths.join(" or ");
      setIsmeAzamPhoneError(`Enter a valid ${expected}-digit number for ${ismeAzamPhoneCountry.name}.`);
      return;
    }
    setIsmeAzamPhoneError("");

    if (ismeAzamPhone !== ismeAzamPhoneConfirm) {
      setIsmeAzamPhoneConfirmError("Phone numbers do not match.");
      return;
    }
    setIsmeAzamPhoneConfirmError("");

    if (ismeAzamEmail.trim().toLowerCase() !== ismeAzamEmailConfirm.trim().toLowerCase()) {
      setIsmeAzamEmailConfirmError("Email addresses do not match.");
      return;
    }
    setIsmeAzamEmailConfirmError("");

    setIsConsultSubmitting(true);

    await submitToGoogleSheet("IsmeAzam", {
      "Full Name": ismeAzamName,
      "Mother's Name": ismeAzamMotherName,
      "Date of Birth": ismeAzamDob,
      "Phone Number": `+${ismeAzamPhoneCountry.dialCode}${ismeAzamPhone}`,
      "Email Address": ismeAzamEmail,
      City: ismeAzamCity,
      Country: ismeAzamCountryObj?.name || "",
      Purpose: ismeAzamPurpose,
      Message: ismeAzamMessage,
    });

    setIsConsultSubmitting(false);
    setIsIsmeAzamModalOpen(false);
    setIsSuccessModalOpen(true);

    resetIsmeAzamFields();
  };

  // Opens the Prayer Request modal with the given radio choice pre-selected
  const openPrayerRequestModal = (type: "self" | "deceased") => {
    setPrayerRequestType(type);
    setIsPrayerRequestModalOpen(true);
  };

  // Doesn't touch prayerRequestType — openPrayerRequestModal already set it
  // for this open, and the reset-on-open effect below must not clobber it.
  const resetPrayerRequestFields = () => {
    setPrayerRequestName("");
    setPrayerRequestMotherName("");
    setPrayerRequestDob("");
    setPrayerRequestEmail("");
    setPrayerRequestEmailConfirm("");
    setPrayerRequestEmailConfirmError("");
    setPrayerRequestPhone("");
    setPrayerRequestPhoneCountry(DEFAULT_COUNTRY);
    setPrayerRequestPhoneError("");
    setPrayerRequestPhoneConfirm("");
    setPrayerRequestPhoneConfirmError("");
    setPrayerRequestCity("");
    setPrayerRequestCountryObj(null);
    setPrayerRequestPurpose("");
    setPrayerRequestDeceasedName("");
    setPrayerRequestDeceasedParentName("");
  };

  useEffect(() => {
    if (isPrayerRequestModalOpen) resetPrayerRequestFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPrayerRequestModalOpen]);

  // Prayer Request Handler
  const handlePrayerRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(prayerRequestPhoneCountry, prayerRequestPhone)) {
      const expected = prayerRequestPhoneCountry.lengths.join(" or ");
      setPrayerRequestPhoneError(`Enter a valid ${expected}-digit number for ${prayerRequestPhoneCountry.name}.`);
      return;
    }
    setPrayerRequestPhoneError("");

    if (prayerRequestPhone !== prayerRequestPhoneConfirm) {
      setPrayerRequestPhoneConfirmError("WhatsApp numbers do not match.");
      return;
    }
    setPrayerRequestPhoneConfirmError("");

    if (prayerRequestEmail.trim().toLowerCase() !== prayerRequestEmailConfirm.trim().toLowerCase()) {
      setPrayerRequestEmailConfirmError("Email addresses do not match.");
      return;
    }
    setPrayerRequestEmailConfirmError("");

    setIsConsultSubmitting(true);

    const isDeceased = prayerRequestType === "deceased";
    const formattedPhone = `+${prayerRequestPhoneCountry.dialCode}${prayerRequestPhone}`;
    const countryName = prayerRequestCountryObj?.name || "";

    const payload = isDeceased
      ? {
          "Request Type": "Pray For My Deceased",
          "Full Name": prayerRequestName,
          "Mother's Name": prayerRequestMotherName,
          "WhatsApp Number": formattedPhone,
          "Email Address": prayerRequestEmail,
          City: prayerRequestCity,
          Country: countryName,
          "Marhoom/Marhooma Name": prayerRequestDeceasedName,
          "Their Mother/Father's Name": prayerRequestDeceasedParentName,
          "Requesting Service": "Prayer Request",
        }
      : {
          "Request Type": "Pray For Me",
          "Full Name": prayerRequestName,
          "Mother's Name": prayerRequestMotherName,
          "Date of Birth": prayerRequestDob,
          "WhatsApp Number": formattedPhone,
          "Email Address": prayerRequestEmail,
          City: prayerRequestCity,
          Country: countryName,
          Purpose: prayerRequestPurpose,
          "Requesting Service": "Prayer Request",
        };

    // Send to "Prayer Requests" sheet
    await submitToGoogleSheet("Prayer Requests", payload);

    // Save as a structured record so Admin > Prayer Requests can review it
    try {
      await submitPrayerRequest({
        type: prayerRequestType,
        fullName: prayerRequestName,
        motherName: prayerRequestMotherName,
        dob: isDeceased ? "" : prayerRequestDob,
        purpose: isDeceased ? "" : prayerRequestPurpose,
        deceasedName: isDeceased ? prayerRequestDeceasedName : "",
        deceasedParentName: isDeceased ? prayerRequestDeceasedParentName : "",
        whatsapp: formattedPhone,
        email: prayerRequestEmail,
        city: prayerRequestCity,
        country: countryName,
      });
    } catch (err) {
      console.warn("Prayer request admin-record notice:", err);
    }

    try {
      const newCount = await incrementLiveDuaCounter();
      setLiveDuaCount(newCount);
    } catch (err) {
      console.debug("Live counter increment notice:", err);
    }

    setIsConsultSubmitting(false);
    setIsPrayerRequestModalOpen(false);
    setIsSuccessModalOpen(true);

    setPrayerRequestType("self");
    resetPrayerRequestFields();
  };

  // General Contact Handler
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPhoneNumberValid(contactPhoneCountry, contactPhone)) {
      const expected = contactPhoneCountry.lengths.join(" or ");
      setContactPhoneError(`Enter a valid ${expected}-digit number for ${contactPhoneCountry.name}.`);
      return;
    }
    setContactPhoneError("");

    setIsConsultSubmitting(true);

    await submitToGoogleSheet("Contact", {
      "Full Name": contactName,
      "Email Address": contactEmail,
      "Phone Number": `+${contactPhoneCountry.dialCode}${contactPhone}`,
      "Requesting Service": "General Contact",
      Message: contactMessage,
    });

    setIsConsultSubmitting(false);
    setIsContactModalOpen(false);
    setIsSuccessModalOpen(true);

    setContactName("");
    setContactEmail("");
    setContactPhone("");
    setContactPhoneCountry(DEFAULT_COUNTRY);
    setContactPhoneError("");
    setContactMessage("");
  };

  const activeSlides = bannerSlides.length > 0 ? bannerSlides : slides;

  return (
    <div className="w-full overflow-x-hidden relative bg-white flex flex-col">
      {/* Hero Section */}
      <div style={sectionStyle("hero")}>
      {isSectionVisible("hero") && (
      <section
        id="top"
        style={{ backgroundColor: '#000000' }}
        className="relative bg-black overflow-hidden text-white pt-2 sm:pt-3 pb-10 sm:pb-14 md:pb-16 min-h-[330px]"
      >
        {activeSlides.map((slide, index) => {
          const config = slide.config || {
            imageTransition: 'zoom',
            overlayHeight: '100%',
            overlayWidth: '100%',
            overlayPosition: 'bottom',
            overlayColor: '#073630',
            overlayOpacity: '0.6',
            headingAnimation: 'fade-in-up',
            textAnimation: 'fade-in-up'
          };

          let imgAnimClass = "scale-100";
          if (index === currentSlide) {
            if (config.imageTransition === 'zoom') imgAnimClass = "scale-100";
            else if (config.imageTransition === 'fade') imgAnimClass = "scale-100 opacity-100";
            else if (config.imageTransition === 'slide-left') imgAnimClass = "scale-100";
            else if (config.imageTransition === 'slide-right') imgAnimClass = "scale-100";
            else if (config.imageTransition === 'pan-up') imgAnimClass = "scale-100";
            else if (config.imageTransition === 'pan-down') imgAnimClass = "scale-100";
            else imgAnimClass = "scale-100";
          }

          let headingAnimClass = "opacity-0";
          let isHeadingTypewriter = false;
          let isHeadingInfinite = false;
          if (index === currentSlide) {
            if (config.headingAnimation === 'none') {
              headingAnimClass = "opacity-100";
            } else if (config.headingAnimation === 'typewriter' || config.headingAnimation === 'typing-infinite') {
              isHeadingTypewriter = true;
              isHeadingInfinite = config.headingAnimation === 'typing-infinite';
              headingAnimClass = "opacity-100";
            } else {
              headingAnimClass = `animate-${config.headingAnimation}`;
            }
          }

          let textAnimClass = "opacity-0";
          let isTextTypewriter = false;
          let isTextInfinite = false;
          if (index === currentSlide) {
            if (config.textAnimation === 'none') {
              textAnimClass = "opacity-100";
            } else if (config.textAnimation === 'typewriter' || config.textAnimation === 'typing-infinite') {
              isTextTypewriter = true;
              isTextInfinite = config.textAnimation === 'typing-infinite';
              textAnimClass = "opacity-100";
            } else {
              textAnimClass = `animate-${config.textAnimation}`;
            }
          }

          // Overlay style
          let hex = config.overlayColor || '#000000';
          let r = 0; let g = 0; let b = 0;
          if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
            let c = hex.substring(1).split('');
            if (c.length == 3) {
              c = [c[0], c[0], c[1], c[1], c[2], c[2]];
            }
            c = '0x' + c.join('');
            r = (Number(c) >> 16) & 255;
            g = (Number(c) >> 8) & 255;
            b = Number(c) & 255;
          }
          const rgbaOverlay = `rgba(${r}, ${g}, ${b}, ${config.overlayOpacity})`;

          let gradientStyle = "";
          let overlayPositionClasses = "";

          const position = config.overlayPosition || 'bottom';
          if (position === 'bottom') {
            overlayPositionClasses = "bottom-0 left-0 h-full w-full"; // height will be set inline
            gradientStyle = `linear-gradient(to top, ${rgbaOverlay} 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`;
          } else if (position === 'top') {
            overlayPositionClasses = "top-0 left-0 h-full w-full";
            gradientStyle = `linear-gradient(to bottom, ${rgbaOverlay} 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`;
          } else if (position === 'left') {
            overlayPositionClasses = "top-0 left-0 h-full w-full";
            gradientStyle = `linear-gradient(to right, ${rgbaOverlay} 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`;
          } else if (position === 'right') {
            overlayPositionClasses = "top-0 right-0 h-full w-full";
            gradientStyle = `linear-gradient(to left, ${rgbaOverlay} 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`;
          } else {
            // center
            overlayPositionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-full w-full";
            gradientStyle = `radial-gradient(ellipse at center, ${rgbaOverlay} 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`;
          }

          return (
            <div
              key={index}
              className={`transition-opacity duration-1000 ease-in-out ${index === currentSlide ? "opacity-100" : "opacity-0 absolute inset-0 pointer-events-none"}`}
            >
              {/* Solid Pure Black Background Layer */}
              <div className="absolute inset-0 bg-black pointer-events-none select-none z-0" style={{ backgroundColor: '#000000' }} />
              {/* Contained Hero Content Wrapper */}
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                  {/* Left Column: Heading, Subtitle & Action Buttons */}
                  <div className="lg:col-span-7 pt-2 md:pt-4">
                    {/* Breadcrumb / Category Tag */}
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-slate-200 mb-2 sm:mb-3 shadow-sm">
                      <Sparkles size={14} className="text-amber-400 animate-pulse" />
                      <span>Rohani Ilaj & Collective Dua Portal</span>
                    </div>

                    {/* Main Sacred Heading */}
                    <div className={`text-xl sm:text-3xl md:text-4xl lg:text-[38px] font-serif font-bold text-white mb-2 md:mb-3 drop-shadow-2xl leading-[1.2] uppercase tracking-wide ${headingAnimClass}`}>
                      {isHeadingTypewriter ? (
                        <TypewriterText text={slide.title} infinite={isHeadingInfinite} speed={config.typewriterSpeed === 'fast' ? 20 : config.typewriterSpeed === 'slow' ? 80 : config.typewriterSpeed === 'very-slow' ? 150 : 50} className="w-full" />
                      ) : (
                        <h1 className="w-max max-w-full">{slide.title}</h1>
                      )}
                    </div>

                    {/* Subtitle */}
                    <div className={`text-xs sm:text-sm md:text-base text-slate-200 font-light leading-relaxed drop-shadow-lg max-w-xl mb-3 md:mb-4 ${textAnimClass}`}>
                      {isTextTypewriter ? (
                        <TypewriterText text={slide.subtitle} infinite={isTextInfinite} speed={config.typewriterSpeed === 'fast' ? 15 : config.typewriterSpeed === 'slow' ? 60 : config.typewriterSpeed === 'very-slow' ? 100 : 30} className="w-full" />
                      ) : (
                        <p>{slide.subtitle}</p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => openPrayerRequestModal("self")}
                        className="inline-flex items-center justify-center gap-2 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-2.5 px-5 sm:py-3 sm:px-7 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.4)] transition transform hover:scale-105 active:scale-95 text-xs sm:text-sm cursor-pointer"
                      >
                        <span>{slide.cta || "Pray For Me"}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openPrayerRequestModal("deceased")}
                        className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-bold py-2.5 px-5 sm:py-3 sm:px-7 rounded-full transition transform hover:scale-105 active:scale-95 text-xs sm:text-sm cursor-pointer"
                      >
                        Pray for my deceased
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Odometer Counter Card */}
                  <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-[400px]">
                    <div className="bg-[#2b0a16] border border-[#4a1026]/60 rounded-2xl p-3.5 sm:p-4 shadow-xl relative overflow-hidden">
                      {/* Header */}
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-white/10 text-xs">
                        <div className="flex items-center gap-2 text-white font-bold uppercase tracking-wider text-[11px]">
                          <span className="relative flex w-2.5 h-2.5">
                            <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping [animation-duration:1.5s]" />
                            <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping [animation-duration:1.5s] [animation-delay:0.75s]" />
                            <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]" />
                          </span>
                          <span>Live Prayer Counter</span>
                        </div>
                        <span className="text-[12px] text-white font-bold">
                          Real-Time
                        </span>
                      </div>

                      {/* Digit Boxes */}
                      <div className="flex items-center justify-center gap-1.5 my-2">
                        {(() => {
                          const str = String(liveDuaCount);
                          const padded = str.length < 5 ? str.padStart(5, "0") : str;
                          const digits = padded.length <= 5
                            ? [padded[0], padded[1], ",", padded[2], padded[3], padded[4]]
                            : liveDuaCount.toLocaleString("en-US").split("");
                          return digits.map((ch, idx) =>
                            ch === "," ? (
                              <span key={idx} className="text-base sm:text-lg font-black text-white/60 pb-1 px-0.5 select-none font-mono">
                                ,
                              </span>
                            ) : (
                              <div
                                key={idx}
                                className="w-7 h-9 sm:w-8 sm:h-10 bg-white text-slate-900 rounded-lg shadow-sm border border-slate-300 flex items-center justify-center font-mono font-black text-base sm:text-lg select-none"
                              >
                                {ch}
                              </div>
                            )
                          );
                        })()}
                      </div>

                      {/* Message */}
                      <p className="text-center text-xs text-slate-200 leading-relaxed my-2">
                        <strong className="text-white font-bold">{liveDuaCount.toLocaleString()}</strong> Souls united in prayer so far. Recite Astaghfar 5 times &amp; add your request.
                      </p>

                      {/* CTA Button */}
                      <button
                        type="button"
                        onClick={() => setIsPrayerRequestModalOpen(true)}
                        className="flex items-center justify-center gap-2 w-full bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold uppercase tracking-wider text-xs py-2.5 px-4 rounded-full shadow-md transition-all active:scale-95 cursor-pointer mt-1"
                      >
                        <span>Join Live Prayer</span>
                        <ArrowRight size={14} />
                      </button>

                      {/* Footer Note */}
                      <div className="flex items-center justify-center gap-3 mt-2.5 pt-2 border-t border-white/10 text-[11px] text-white font-bold">
                        <span>✓ 100% Free</span>
                        <span>•</span>
                        <span>✓ Confidential</span>
                        <span>•</span>
                        <span>✓ Sincere Prayers</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </section>
      )}
      </div>

      {/* Wrapper is the positioning anchor for the quick-action box below:
          its top edge is exactly the seam between the hero banner (above,
          ending with no bottom gap) and the slider (below, starting at this
          wrapper's top with no top gap). The box is absolutely positioned at
          that top edge and shifted up by -translate-y-1/2 — a transform
          percentage resolves against the box's OWN rendered height, so this
          centers it exactly on the seam (half over the banner, half over the
          slider) at every breakpoint, with no hand-tuned margin guesswork. */}
      <div style={sectionStyle("quickActionsAndBanner")}>
      {isSectionVisible("quickActionsAndBanner") && (
      <div className="relative">
        <IslamicQuickActionBar />

        {/* Dynamic Admin-Managed Home Banner Showcase — full-width slider,
            flush against the bottom of the hero banner above (no gap, no
            side padding), the same way the hero itself is full-bleed. */}
        <HomeBannerSection />
      </div>
      )}
      </div>

      {/* Spiritual Services Section: Istikhara, Dua, Ism-e-Azam */}
      <div style={sectionStyle("spiritualServicesCards")}>
      {isSectionVisible("spiritualServicesCards") && <SpiritualServicesCards />}
      </div>

      {/* Product Carousel Section */}
      <div style={sectionStyle("productCarousel")}>
      {isSectionVisible("productCarousel") && (
      <section className="pt-20 pb-10 bg-spirit-50 relative border-b border-spirit-100 w-full">
        <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
            <div>
              <span className="text-accent-600 font-bold tracking-[0.3em] uppercase text-xs mb-3 block">
                Sacred Store
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-spirit-900">
                Spiritual Essentials
              </h2>
              <p className="text-slate-500 mt-2 font-light text-sm sm:text-base">
                Curated items to enhance your spiritual journey and protection.
              </p>
            </div>
            <div className="flex gap-4">
              <Link
                to="/store"
                className="group inline-flex items-center justify-center bg-spirit-900 text-white font-bold py-3 px-7 rounded-full shadow-lg hover:bg-accent-600 hover:shadow-xl hover:scale-105 active:scale-95 transition-all text-sm sm:text-base"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Carousel Container */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 gap-6 sm:gap-8 pb-8">
            {productsLoading
              ? // Skeleton Loading State
              Array(4)
                .fill(0)
                .map((_, index) => (
                  <div
                    key={`skeleton-${index}`}
                    className="bg-white rounded-md border border-slate-200 flex flex-col relative animate-pulse overflow-hidden"
                  >
                    <div className="aspect-square w-full bg-slate-200"></div>
                    <div className="p-2.5 flex flex-col gap-2">
                      <div className="h-3 w-3/4 bg-slate-200 rounded"></div>
                      <div className="h-4 w-1/2 bg-slate-200 rounded"></div>
                    </div>
                  </div>
                ))
              : productsList.slice(0, 4).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onRevealWrap={setSelectedWrapProduct}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
          </div>

        </div>
      </section>
      )}
      </div>

      {/* Shop By Category: Best Sellers / New Arrivals / Top Rated / On Sale */}
      <div style={sectionStyle("shopByCategory")}>
      {isSectionVisible("shopByCategory") && (
      <ShopByCategorySection
        products={productsList}
        loading={productsLoading}
        wishlist={wishlist}
        onToggleWishlist={toggleWishlist}
      />
      )}
      </div>

      {/* Spiritual Solutions (Services) Section */}
      <div style={sectionStyle("servicesSection")}>
      {isSectionVisible("servicesSection") && (
      <section id="services" className="py-16 lg:py-24 bg-black relative overflow-hidden w-full">
        {/* Subtle decorative glow */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-72 h-96 bg-[#9e164a]/5 rounded-r-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-0 top-1/3 w-80 h-96 bg-indigo-900/10 rounded-l-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 relative z-10">
          <div className="relative text-center mb-12 sm:mb-16">
            <span className="text-[#9e164a] font-bold tracking-[0.3em] uppercase text-xs mb-3 block">
              Our Sacred Services
            </span>
            <div className="inline-block relative">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-white">
                Spiritual Solutions
              </h2>
              {/* Decorative underline */}
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-24 h-1 bg-[#9e164a] rounded-full shadow-[0_0_15px_rgba(158,22,74,0.6)]"></div>
            </div>

            {/* View All (top-right of section) */}
            <Link
              to="/services"
              className="mt-6 sm:mt-0 sm:absolute sm:right-0 sm:top-2 inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#2b0a16] border border-[#4a1026] text-white font-bold text-sm tracking-wide hover:bg-[#9e164a] hover:border-[#9e164a] transition-all shadow-md group"
            >
              <span>View All Solutions</span>
              <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 gap-6 md:gap-7">
            {servicesList.slice(0, 8).map((service, index) => {
              const themes = [
                {
                  category: "Divine Supplication",
                  badge: "100% Free Consultation ★",
                  accent: "text-sky-400",
                  iconBox: "border-sky-500/40 bg-sky-500/15 text-sky-400",
                  pillBg: "bg-sky-600",
                },
                {
                  category: "Sacred Recitations",
                  badge: "Authentic Quranic Wazaif ★",
                  accent: "text-blue-400",
                  iconBox: "border-blue-500/40 bg-blue-500/15 text-blue-400",
                  pillBg: "bg-blue-600",
                },
                {
                  category: "Divine Guidance",
                  badge: "Confidential Istikhara ★",
                  accent: "text-emerald-400",
                  iconBox: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400",
                  pillBg: "bg-emerald-600",
                },
                {
                  category: "Quranic Shifa",
                  badge: "Holistic Spiritual Healing ★",
                  accent: "text-amber-400",
                  iconBox: "border-amber-500/40 bg-amber-500/15 text-amber-400",
                  pillBg: "bg-amber-600",
                },
                {
                  category: "Black Magic Removal",
                  badge: "100% Guaranteed Kaat ★",
                  accent: "text-rose-400",
                  iconBox: "border-rose-500/40 bg-rose-500/15 text-rose-400",
                  pillBg: "bg-rose-600",
                },
                {
                  category: "Rizq & Prosperity",
                  badge: "Open Closed Doors ★",
                  accent: "text-purple-400",
                  iconBox: "border-purple-500/40 bg-purple-500/15 text-purple-400",
                  pillBg: "bg-purple-600",
                },
                {
                  category: "Mental Peace",
                  badge: "Relief from Waswas ★",
                  accent: "text-orange-400",
                  iconBox: "border-orange-500/40 bg-orange-500/15 text-orange-400",
                  pillBg: "bg-orange-600",
                },
                {
                  category: "Spiritual Protection",
                  badge: "Shield Against Fear & Evil ★",
                  accent: "text-teal-400",
                  iconBox: "border-teal-500/40 bg-teal-500/15 text-teal-400",
                  pillBg: "bg-teal-600",
                },
              ];
              const theme = themes[index % themes.length];
              const ServiceIcon = service.icon;

              return (
                <div
                  key={index}
                  onClick={() => openConsultModal(service.title)}
                  className="flex flex-col items-start text-left group cursor-pointer p-6 sm:p-7 rounded-2xl sm:rounded-3xl border border-[#4a1026] bg-[#2b0a16] hover:bg-[#35101c] hover:border-[#9e164a]/70 shadow-[0_12px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_18px_45px_rgba(158,22,74,0.22)] transition-all duration-300 relative overflow-hidden"
                >
                  {/* Subtle top-right ambient glow on hover */}
                  <div className="absolute -top-12 -right-12 w-28 h-28 bg-[#9e164a]/10 rounded-full blur-2xl group-hover:bg-[#9e164a]/20 transition-all pointer-events-none" />

                  {/* Top Icon Box */}
                  <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center border transition-transform duration-300 group-hover:scale-110 mb-4 ${theme.iconBox}`}>
                    <ServiceIcon size={22} strokeWidth={2} />
                  </div>

                  {/* Category Tag */}
                  <span className={`text-xs font-sans font-extrabold uppercase tracking-wider mb-1.5 ${theme.accent}`}>
                    {theme.category}
                  </span>

                  {/* Main Service Title */}
                  <h3 className="text-xl sm:text-[22px] font-sans font-bold text-white leading-snug tracking-tight mb-2.5 group-hover:text-white transition-colors">
                    {service.title}
                  </h3>

                  {/* Themed Pill Badge with Star */}
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold text-white shadow-sm mb-3.5 w-fit ${theme.pillBg}`}>
                    <span>{theme.badge}</span>
                  </div>

                  {/* Highly Readable Description */}
                  <p className="text-slate-300 text-sm leading-relaxed mb-6 flex-grow font-normal">
                    {service.description}
                  </p>

                  {/* Request Button / Bottom Action Row */}
                  <div className="mt-auto pt-4 border-t border-white/10 w-full flex items-center justify-between text-xs font-bold text-slate-200 group-hover:text-[#9e164a] transition-colors">
                    <span className="uppercase tracking-wider">Request For {service.title}</span>
                    <ArrowRight size={15} className="group-hover:translate-x-1.5 transition-transform text-[#9e164a]" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}
      </div>

      {/* Our Happy Clients Section (Design based on reference layout with sanctuary emerald color scheme) */}
      <div style={sectionStyle("happyClients")}>
      {isSectionVisible("happyClients") && <OurHappyClients onOpenConsult={openConsultModal} />}
      </div>

      {/* About Section */}
      <div style={sectionStyle("about")}>
      {isSectionVisible("about") && (
      <section id="about" className="py-24 lg:py-32 bg-white w-full">
        <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div className="relative group/aboutImg ml-4 md:ml-6 mb-12 md:mb-0 mr-4 md:mr-8">
            <div className="absolute -top-4 -left-4 md:-top-6 md:-left-6 w-24 h-24 md:w-32 md:h-32 bg-accent-50 rounded-full -z-10 animate-pulse"></div>
            <img
              src="https://res.cloudinary.com/dq0ccjs6y/image/upload/v1767284640/Rohaniyat_l4p17j.webp"
              alt="Meditation"
              className="rounded-[2rem] md:rounded-[3rem] shadow-2xl h-[350px] md:h-[550px] w-full object-cover transition-transform duration-700 group-hover/aboutImg:scale-[1.02]"
            />
            <div className="absolute -bottom-6 -right-4 md:-bottom-8 md:-right-8 bg-spirit-900 text-accent-400 p-6 md:p-10 rounded-[1.5rem] md:rounded-[2rem] shadow-2xl border border-white/10 z-10 w-[70%] sm:w-auto text-center md:text-left">
              <div className="text-4xl md:text-5xl font-serif font-bold mb-1 md:mb-2 text-center md:text-left font-mono">
                <CountUpNumber end={12} suffix="+" duration={1800} />
              </div>
              <div className="text-[10px] md:text-xs uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold text-slate-400 text-center md:text-left">
                Years Of Shifa
              </div>
            </div>
          </div>
          <div>
            <span className="text-accent-600 font-bold tracking-[0.3em] uppercase text-xs mb-4 block">
              Our Heritage
            </span>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-spirit-900 mb-8 leading-tight">
              Bridging Timeless Truths with Healing Hands
            </h2>
            <p className="text-xl text-slate-700 leading-relaxed mb-8">
              Improveaura is a spiritual sanctuary for those seeking clarity
              in a complex world. We provide a safe, compassionate space for
              seekers of all backgrounds to find genuine restoration.
            </p>
            <div className="grid grid-cols-2 gap-10 border-t border-slate-100 pt-10">
              <div className="group/stat">
                <p className="text-4xl font-bold text-spirit-900 font-mono">
                  <CountUpNumber end={1500} isKFormat={true} suffix="+" duration={2200} />
                </p>
                <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">
                  Solutions Found
                </p>
              </div>
              <div className="group/stat">
                <p className="text-4xl font-bold text-spirit-900 font-mono">
                  <CountUpNumber end={100} suffix="%" duration={2000} />
                </p>
                <p className="text-sm text-slate-500 font-bold uppercase tracking-widest">
                  Confidential
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}
      </div>

      {/* Collective Prayer Section — Compact, Cinematic & Professional */}
      <div style={sectionStyle("collectivePrayer")}>
      {isSectionVisible("collectivePrayer") && (
      <section className="py-12 sm:py-16 md:py-20 relative overflow-hidden bg-slate-950 w-full border-y border-spirit-800/40">
        {/* Background Image & Vignette */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1565552629477-ff14d8db1922?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80"
            alt="Holy Kaaba"
            className="w-full h-full object-cover object-center opacity-40 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-spirit-950 via-[#06183e]/85 to-spirit-950" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/60" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-8 text-center">
          {/* Subtle Category Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] sm:text-xs font-bold text-accent-300 uppercase tracking-widest mb-4 shadow-md">
            <Users size={14} className="text-accent-400" />
            <span>Join Our Weekly Prayers Channel &bull; Community of Light</span>
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-white mb-3 sm:mb-4 leading-tight drop-shadow-xl">
            Collective Prayers at the{" "}
            <span className="text-accent-400">Holy Kaaba</span>
          </h2>

          {/* Subtitle */}
          <p className="text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed mb-6 font-light drop-shadow max-w-2xl mx-auto">
            We gather Ism-e-Azam recitations and sacred Wazaif from our global
            community to present them in a grand collective prayer in front of
            the Holy Kaaba.
          </p>

          {/* Action CTA Button */}
          <button
            onClick={() => setIsPrayerRequestModalOpen(true)}
            className="inline-flex items-center justify-center gap-2.5 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-3 px-8 sm:py-3.5 sm:px-10 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.45)] hover:shadow-[0_15px_35px_rgba(158,22,74,0.6)] transition-all transform hover:scale-105 active:scale-95 text-sm sm:text-base cursor-pointer"
          >
            <span>Request For Pray Now</span>
            <HandHeart size={18} className="animate-pulse" />
          </button>

          {/* Trust points */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-6 text-[11px] sm:text-xs text-slate-300/80 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Free Spiritual Service
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400"></span>
              100% Ba-Pardah &amp; Confidential
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              Presented at Multazam &amp; Hateem
            </span>
          </div>
        </div>
      </section>
      )}
      </div>

      {/* Divine Guidance & Why Choose Us Section */}
      <div style={sectionStyle("whyChooseUs")}>
      {isSectionVisible("whyChooseUs") && (
      <section className="py-12 lg:py-16 bg-[#FAF8F5] relative overflow-hidden w-full">
        <div className="absolute top-0 right-0 w-80 h-80 bg-accent-50/60 rounded-full blur-3xl opacity-60 -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-spirit-100/40 rounded-full blur-3xl opacity-60 translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

        <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 relative z-10">
          <div className="flex flex-col lg:flex-row items-stretch gap-5 lg:gap-6">

            {/* Left Framed Box: Why Choose Us */}
            <div className="lg:w-[38%] flex flex-col">
              <div className="border-2 border-spirit-900 bg-white/70 backdrop-blur-xs p-5 sm:p-6 lg:p-7 flex flex-col justify-center h-full relative group shadow-xs">
                <span className="text-accent-600 font-bold tracking-[0.25em] uppercase text-[11px] mb-2 block">
                  Divine Guidance
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-[2rem] font-serif font-bold text-spirit-900 leading-tight mb-3">
                  Why Choose us?
                </h2>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed font-light mb-5">
                  We offer authentic, Sunnah-compliant spiritual Istikhara and Quranic healing tailored to your life's crossroads. All guidance is practiced by verified scholars with sincere care and 100% confidentiality.
                </p>
                <div className="mt-auto">
                  <button
                    onClick={() => setIsIstikharaModalOpen(true)}
                    className="inline-flex items-center justify-center bg-spirit-900 text-white font-bold py-2.5 px-6 rounded-xl shadow-md hover:bg-accent-600 transition-all text-xs sm:text-sm group"
                  >
                    <span>Request Istikhara</span>
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Grid: 8 Feature Cards Matching Reference Layout */}
            <div className="lg:w-[62%] grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5 items-stretch">
              {[
                {
                  icon: Compass,
                  title: "Divine Istikhara",
                  desc: "Clarity on life paths"
                },
                {
                  icon: BookOpen,
                  title: "100% Sunnah",
                  desc: "Pure Quranic foundation"
                },
                {
                  icon: ShieldCheck,
                  title: "Sihr & Jinn Kaat",
                  desc: "Spiritual evil eye removal"
                },
                {
                  icon: Lock,
                  title: "100% Confidential",
                  desc: "Strictly private counsel"
                },
                {
                  icon: Award,
                  title: "Verified Scholars",
                  desc: "Authentic wisdom"
                },
                {
                  icon: Sparkles,
                  title: "Ism-e-Azam Wazaif",
                  desc: "Tailored sacred names"
                },
                {
                  icon: Globe,
                  title: "Worldwide Reach",
                  desc: "Believers across 50+ countries"
                },
                {
                  icon: MessageCircle,
                  title: "Dedicated Support",
                  desc: "Direct spiritual guidance"
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="relative overflow-hidden bg-white rounded-xl p-3 sm:p-3.5 flex flex-col items-center justify-center text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 hover:border-spirit-700 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group min-h-[105px] sm:min-h-[115px] cursor-pointer"
                >
                  {/* Color transition effect from bottom-right corner to top-left corner */}
                  <div className="absolute inset-0 bg-gradient-to-tl from-spirit-950 via-spirit-900 to-spirit-800 origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out z-0 pointer-events-none rounded-xl" />

                  {/* Subtle glowing accent corner flare */}
                  <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-accent-500/25 rounded-full blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0 pointer-events-none" />

                  {/* Card Content */}
                  <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <item.icon className="w-7 h-7 sm:w-8 sm:h-8 text-spirit-900 group-hover:text-accent-300 group-hover:scale-110 transition-all duration-300 mb-2 stroke-[1.6]" />
                    <h4 className="text-xs sm:text-[13px] font-bold text-spirit-900 group-hover:text-white transition-colors duration-300 leading-tight mb-0.5">
                      {item.title}
                    </h4>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 group-hover:text-emerald-100/80 transition-colors duration-300 font-light leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>
      )}
      </div>

      {/* Get Ism-e-Azam Section — Balanced, Modern & Professional */}
      <div style={sectionStyle("ismEAzam")}>
      {isSectionVisible("ismEAzam") && (
      <section className="py-12 sm:py-16 lg:py-20 bg-slate-50 relative overflow-hidden w-full border-t border-slate-200/60">
        {/* Soft background ambient light */}
        <div className="absolute top-1/2 left-0 w-96 h-96 bg-accent-500/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-spirit-900/5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* Left Column: Image with balanced height & glowing border (lg:col-span-5) */}
          <div className="lg:col-span-5 flex justify-center order-last lg:order-first">
            <div className="relative w-full max-w-md rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white bg-spirit-950 group">
              <img
                src="https://res.cloudinary.com/dq0ccjs6y/image/upload/v1767286638/Ism-e-Azam_h57xgn.webp"
                alt="Ism-e-Azam"
                className="w-full h-[300px] sm:h-[350px] md:h-[390px] object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-spirit-950/90 via-transparent to-black/20 pointer-events-none" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 z-20 flex items-center justify-between">
                <div>
                  <span className="text-accent-300 font-bold text-[10px] tracking-widest uppercase block mb-0.5">
                    Sacred Divine Name
                  </span>
                  <p className="text-white font-serif font-bold text-base sm:text-lg">
                    Unlock Your Spiritual Potential
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-accent-300">
                  <Sparkles size={18} />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Rich, balanced content (lg:col-span-7) */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-50 text-accent-700 border border-accent-200 text-xs font-bold uppercase tracking-wider mb-3 self-start shadow-xs">
              <Sparkles size={13} className="text-accent-600" />
              <span>Spiritual Power &amp; Divine Blessing</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-spirit-900 mb-3 leading-tight">
              Get Your Personal <span className="text-[#9e164a]">Ism-e-Azam</span>
            </h2>

            {/* Typewriter Paragraph */}
            <div className="text-sm sm:text-base text-slate-600 mb-5 leading-relaxed font-light min-h-[3rem] sm:min-h-[2.5rem]">
              <TypewriterText
                text="The Ism-e-Azam is the Supreme Name of the Divine, a sacred key that unlocks the doors of acceptance for your deepest prayers."
                speed={35}
                infinite={true}
              />
            </div>

            {/* 3 Key Benefits Points */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-spirit-900">Divine Acceptance</h4>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Doors to answered prayers</p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-spirit-900">Spiritual Shield</h4>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Protection against unseen trials</p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-spirit-900">Abjad Calculation</h4>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Personalized numeric pairing</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setIsIsmeAzamModalOpen(true)}
                className="inline-flex items-center justify-center gap-2.5 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-3 sm:py-3.5 px-8 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.4)] hover:shadow-[0_15px_30px_rgba(158,22,74,0.55)] transition-all transform hover:scale-105 active:scale-95 text-xs sm:text-sm cursor-pointer"
              >
                <span>Calculate &amp; Get Ism-e-Azam</span>
                <Star size={16} className="fill-white text-white" />
              </button>

              <button
                onClick={() => openConsultModal("Ism-e-Azam Consultation")}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-spirit-900 border border-slate-300 font-bold py-3 sm:py-3.5 px-6 rounded-full transition text-xs sm:text-sm cursor-pointer shadow-xs"
              >
                <span>Free Consultation</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>
      )}
      </div>

      {/* NEW: Blog Carousel Section */}
      <div style={sectionStyle("blogCarousel")}>
      {isSectionVisible("blogCarousel") && (allPosts.length > 0 && blogSections.length > 0 ? (
        <div className="py-20 bg-white border-t border-slate-50 overflow-hidden px-4 sm:px-8 lg:px-12 2xl:px-16 w-full">
          <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto">
            <BlogSectionsRenderer sections={blogSections} allPosts={allPosts} />
          </div>
        </div>
      ) : blogPosts.length > 0 ? (
        <section className="py-20 bg-white border-t border-slate-50 overflow-hidden w-full">
          <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto px-4 sm:px-8 lg:px-12 2xl:px-16 mb-12 text-center">
            <span className="text-accent-600 font-bold tracking-[0.3em] uppercase text-xs mb-3 block">
              Sacred Knowledge
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-spirit-900">
              Wisdom & Insights
            </h2>
          </div>

          <div className="w-full max-w-[1700px] 2xl:max-w-[1850px] mx-auto group pb-8 px-4 sm:px-8 lg:px-12 2xl:px-16">
            <div className="flex overflow-x-auto snap-x snap-mandatory md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 hide-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {blogPosts.slice(0, 6).map((post) => (
                <div
                  key={post.id}
                  className="w-[85vw] sm:w-[350px] md:w-auto shrink-0 snap-center bg-white rounded-3xl border border-spirit-100 shadow-lg overflow-hidden flex flex-col h-[450px]"
                >
                  <div className="h-56 relative overflow-hidden">
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                    />
                    <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-spirit-800 shadow-sm">
                      {post.category || "Wisdom"}
                    </span>
                  </div>
                  <div className="p-6 flex flex-col flex-grow">
                    <h3 className="font-serif font-bold text-xl text-spirit-900 mb-3 line-clamp-2 leading-tight">
                      {post.title}
                    </h3>
                    <p className="text-slate-500 text-sm line-clamp-3 mb-3 flex-grow">
                      {post.excerpt}
                    </p>
                    <Link
                      to={getBlogPostUrl(post)}
                      className="w-full bg-spirit-50 text-spirit-900 font-bold py-3 rounded-xl hover:bg-spirit-900 hover:text-white transition-colors flex items-center justify-center gap-2 text-sm mt-auto group/btn"
                    >
                      <Book size={16} /> <span>Read Article</span>{" "}
                      <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            {blogPosts.length > 6 && (
              <div className="mt-12 text-center px-6">
                <Link to="/blog" className="inline-flex items-center justify-center bg-spirit-900 text-white font-bold py-4 px-10 rounded-full shadow-lg hover:bg-spirit-800 transition-all hover:scale-105 active:scale-95 group">
                  <span>View All Insights</span>
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            )}
          </div>
        </section>
      ) : null)}
      </div>

      {/* Seek the Light — Full Width Section */}
      <div style={sectionStyle("newsletterCta")}>
      {isSectionVisible("newsletterCta") && (
      <section id="contact" className="bg-gradient-to-r from-spirit-900 to-[#45091f] border-t border-spirit-800 w-full">
        <div className="w-full flex flex-col lg:flex-row items-stretch">
          {/* Left: Text */}
          <div className="flex-1 px-8 sm:px-14 lg:px-20 py-10 flex flex-col justify-center">
            <span className="text-accent-400 font-bold tracking-[0.25em] uppercase text-[11px] mb-2 block">
              Here For You
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white mb-3 leading-snug">
              Seek the Light,{" "}
              <span className="text-accent-400">Find Your Way.</span>
            </h3>
            <p className="text-slate-300 text-sm mb-5 leading-relaxed font-light max-w-sm">
              No matter how heavy the burden, spiritual relief is within reach.
              We guide you with compassion and full confidentiality.
            </p>
            <button
              onClick={() => setIsContactModalOpen(true)}
              className="self-start inline-flex items-center gap-2 bg-white text-spirit-900 font-bold py-2.5 px-6 rounded-full text-sm shadow hover:bg-accent-50 transition group"
            >
              <span>Contact Us Now</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Divider */}
          <div className="hidden lg:block w-px bg-white/10 my-6" />

          {/* Right: Subscribe */}
          <div className="flex-1 px-8 sm:px-14 lg:px-20 py-10 flex flex-col justify-center relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-36 h-36 bg-accent-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10">
              <h4 className="text-xl sm:text-2xl font-serif font-bold text-white mb-1">
                Join the Circle of{" "}
                <span className="text-accent-400">Shifa</span>
              </h4>
              <p className="text-slate-300 text-xs sm:text-sm mb-4 leading-relaxed font-light">
                Subscribe to receive sacred Wazaif and healing affirmations directly to your heart.
              </p>
              <form className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  placeholder="Your Email Address"
                  className="flex-1 px-4 py-2.5 bg-white/10 border border-white/15 rounded-xl outline-none focus:border-accent-400 transition text-white text-sm placeholder:text-slate-400"
                />
                <button className="bg-accent-500 hover:bg-accent-600 text-white font-bold py-2.5 px-5 rounded-xl transition shadow-lg flex items-center justify-center gap-2 text-sm group shrink-0">
                  <span>Subscribe</span>
                  <Send className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
      )}
      </div>

      {/* Dynamic Sections from Elementor Builder (Admin > Sections, targeted at Home "/").
          Every section above is a flex child ordered via getHomepageSectionCssOrder
          (0 through HOMEPAGE_SECTIONS.length - 1) so admins can reorder the built-in
          sections purely with CSS `order`, independent of DOM position. These dynamic
          ones need an explicit order past that range too — otherwise, with none set,
          they default to `order: 0` and the flexbox tie-break (equal order falls back
          to DOM position) hoists them to right after the hero, despite being coded
          last here, leaving a visible gap where quickActionsAndBanner should be. */}
      {pageSections.map((sec, index) => (
        <div key={sec.id} style={{ order: HOMEPAGE_SECTIONS.length + index }}>
          <DynamicSection section={sec} />
        </div>
      ))}

      {/* Consultation Modal */}
      {isConsultModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6 animate-fade-in overflow-hidden">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsConsultModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0"
                />
                <div className="text-center">
                  <h3 className="text-lg font-serif font-bold text-white flex items-center justify-center">
                    <FileText className="w-4 h-4 mr-2 text-accent-500" />{" "}
                    Consultation Request
                  </h3>
                  {consultService && (
                    <p className="text-xs text-slate-300 mt-1">
                      Service: {consultService}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsConsultModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handleConsultSubmit} className="space-y-3" autoComplete="off">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={consultName}
                    onChange={(e) => setConsultName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Mother's Name"
                    value={consultMotherName}
                    onChange={(e) => setConsultMotherName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <PhoneInput
                    country={consultPhoneCountry}
                    value={consultPhone}
                    onCountryChange={(c) => { setConsultPhoneCountry(c); setConsultPhoneError(""); }}
                    onValueChange={(digits) => { setConsultPhone(digits); setConsultPhoneError(""); }}
                    onBlurValidate={() => {
                      if (consultPhone && !isPhoneNumberValid(consultPhoneCountry, consultPhone)) {
                        const expected = consultPhoneCountry.lengths.join(" or ");
                        setConsultPhoneError(`Enter a valid ${expected}-digit number for ${consultPhoneCountry.name}.`);
                      }
                    }}
                    placeholder="Phone Number"
                    required
                    dense
                    error={consultPhoneError}
                  />
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      autoComplete="off"
                      placeholder="Re-enter Phone Number"
                      value={consultPhoneConfirm}
                      onChange={(e) => { setConsultPhoneConfirm(e.target.value.replace(/\D/g, '')); setConsultPhoneConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setConsultPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${consultPhoneConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {consultPhoneConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{consultPhoneConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={consultEmail}
                    onChange={(e) => setConsultEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <div>
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      placeholder="Re-enter Email Address"
                      value={consultEmailConfirm}
                      onChange={(e) => { setConsultEmailConfirm(e.target.value); setConsultEmailConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setConsultEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${consultEmailConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {consultEmailConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{consultEmailConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <CountrySelect
                    value={consultCountryObj}
                    onChange={setConsultCountryObj}
                    placeholder="Country"
                    required
                    dense
                  />
                  <CitySelect
                    countryIso2={consultCountryObj?.iso2}
                    value={consultCity}
                    onChange={setConsultCity}
                    placeholder="City"
                    required
                    dense
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    required
                    placeholder="Date of Birth"
                    value={consultDob}
                    onChange={(e) => setConsultDob(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-600"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Purpose of Consultation"
                    value={consultPurpose}
                    onChange={(e) => setConsultPurpose(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>

                <textarea
                  required
                  rows={3}
                  placeholder="Detailed Message / Situation..."
                  value={consultMessage}
                  onChange={(e) => setConsultMessage(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none"
                ></textarea>

                <button
                  type="submit"
                  disabled={isConsultSubmitting}
                  className="w-full bg-accent-500 text-white font-bold py-4 rounded-xl mt-2 flex items-center justify-center gap-2"
                >
                  {isConsultSubmitting ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <Send size={18} />
                  )}
                  <span>Submit Request</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Video Guide Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-950/80 backdrop-blur-md"
            onClick={() => setIsVideoModalOpen(false)}
          ></div>
          <div className="bg-spirit-900 rounded-3xl w-full max-w-2xl relative z-10 shadow-2xl border border-spirit-800 overflow-hidden">
            <div className="p-4 bg-spirit-950 flex justify-between items-center border-b border-spirit-800">
              <div className="flex items-center gap-2 text-white font-serif font-bold text-base">
                <Sparkles className="w-4 h-4 text-accent-400" />
                <span>The Power of Divine Choice - Online Istikhara</span>
              </div>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <video
                src="https://res.cloudinary.com/dq0ccjs6y/video/upload/v1767285464/Online_Istikhara_iep0cm.mp4"
                className="w-full h-full object-cover"
                controls
                autoPlay
              />
            </div>
          </div>
        </div>
      )}

      {/* Istikhara, Ism-e-Azam, Prayer, Contact Modals */}
      {isIstikharaModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6 animate-fade-in overflow-hidden">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsIstikharaModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-2xl relative z-10 shadow-xl border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0"
                />
                <h3 className="text-lg font-serif font-bold text-white">
                  Istikhara Request
                </h3>
              </div>
              <button
                onClick={() => setIsIstikharaModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handleIstikharaSubmit} className="space-y-3" autoComplete="off">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Full Name"
                    value={istikharaName}
                    onChange={(e) => setIstikharaName(e.target.value)}
                    required
                  />
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Mother's Name"
                    value={istikharaMotherName}
                    onChange={(e) => setIstikharaMotherName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <PhoneInput
                    country={istikharaPhoneCountry}
                    value={istikharaPhone}
                    onCountryChange={(c) => { setIstikharaPhoneCountry(c); setIstikharaPhoneError(""); }}
                    onValueChange={(digits) => { setIstikharaPhone(digits); setIstikharaPhoneError(""); }}
                    onBlurValidate={() => {
                      if (istikharaPhone && !isPhoneNumberValid(istikharaPhoneCountry, istikharaPhone)) {
                        const expected = istikharaPhoneCountry.lengths.join(" or ");
                        setIstikharaPhoneError(`Enter a valid ${expected}-digit number for ${istikharaPhoneCountry.name}.`);
                      }
                    }}
                    placeholder="Phone Number"
                    required
                    dense
                    error={istikharaPhoneError}
                  />
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Re-enter Phone Number"
                      value={istikharaPhoneConfirm}
                      onChange={(e) => { setIstikharaPhoneConfirm(e.target.value.replace(/\D/g, '')); setIstikharaPhoneConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setIstikharaPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setIstikharaPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setIstikharaPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setIstikharaPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      required
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${istikharaPhoneConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition`}
                    />
                    {istikharaPhoneConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{istikharaPhoneConfirmError}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="email"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Email"
                    value={istikharaEmail}
                    onChange={(e) => setIstikharaEmail(e.target.value)}
                    required
                  />
                  <div>
                    <input
                      type="email"
                      autoComplete="off"
                      placeholder="Re-enter Email"
                      value={istikharaEmailConfirm}
                      onChange={(e) => { setIstikharaEmailConfirm(e.target.value); setIstikharaEmailConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setIstikharaEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setIstikharaEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setIstikharaEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setIstikharaEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      required
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${istikharaEmailConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition`}
                    />
                    {istikharaEmailConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{istikharaEmailConfirmError}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <CountrySelect
                    value={istikharaCountryObj}
                    onChange={setIstikharaCountryObj}
                    placeholder="Country"
                    required
                    dense
                  />
                  <CitySelect
                    countryIso2={istikharaCountryObj?.iso2}
                    value={istikharaCity}
                    onChange={setIstikharaCity}
                    placeholder="City"
                    required
                    dense
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-500 focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Date of Birth"
                    value={istikharaDob}
                    onChange={(e) => setIstikharaDob(e.target.value)}
                    required
                  />
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Purpose (e.g. Marriage, Business)"
                    value={istikharaPurpose}
                    onChange={(e) => setIstikharaPurpose(e.target.value)}
                    required
                  />
                </div>
                <textarea
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-accent-500 transition"
                  placeholder="Detailed Message / Situation..."
                  value={istikharaMessage}
                  onChange={(e) => setIstikharaMessage(e.target.value)}
                  rows={3}
                  required
                />

                <button
                  type="submit"
                  disabled={isConsultSubmitting}
                  className="w-full bg-spirit-900 text-white font-bold py-3 rounded-xl hover:bg-spirit-800 transition flex justify-center items-center gap-2"
                >
                  {isConsultSubmitting ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    "Submit Request"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {isIsmeAzamModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6 animate-fade-in overflow-hidden">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsIsmeAzamModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-2xl relative z-10 shadow-xl border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0"
                />
                <h3 className="text-lg font-serif font-bold text-white">
                  Ism-e-Azam Calculation
                </h3>
              </div>
              <button
                onClick={() => setIsIsmeAzamModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handleIsmeAzamSubmit} className="space-y-3" autoComplete="off">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Full Name"
                    value={ismeAzamName}
                    onChange={(e) => setIsmeAzamName(e.target.value)}
                    required
                  />
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Mother's Name"
                    value={ismeAzamMotherName}
                    onChange={(e) => setIsmeAzamMotherName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <PhoneInput
                    country={ismeAzamPhoneCountry}
                    value={ismeAzamPhone}
                    onCountryChange={(c) => { setIsmeAzamPhoneCountry(c); setIsmeAzamPhoneError(""); }}
                    onValueChange={(digits) => { setIsmeAzamPhone(digits); setIsmeAzamPhoneError(""); }}
                    onBlurValidate={() => {
                      if (ismeAzamPhone && !isPhoneNumberValid(ismeAzamPhoneCountry, ismeAzamPhone)) {
                        const expected = ismeAzamPhoneCountry.lengths.join(" or ");
                        setIsmeAzamPhoneError(`Enter a valid ${expected}-digit number for ${ismeAzamPhoneCountry.name}.`);
                      }
                    }}
                    placeholder="Phone Number"
                    required
                    dense
                    error={ismeAzamPhoneError}
                  />
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Re-enter Phone Number"
                      value={ismeAzamPhoneConfirm}
                      onChange={(e) => { setIsmeAzamPhoneConfirm(e.target.value.replace(/\D/g, '')); setIsmeAzamPhoneConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setIsmeAzamPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setIsmeAzamPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setIsmeAzamPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setIsmeAzamPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      required
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${ismeAzamPhoneConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition`}
                    />
                    {ismeAzamPhoneConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{ismeAzamPhoneConfirmError}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="email"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Email"
                    value={ismeAzamEmail}
                    onChange={(e) => setIsmeAzamEmail(e.target.value)}
                    required
                  />
                  <div>
                    <input
                      type="email"
                      autoComplete="off"
                      placeholder="Re-enter Email"
                      value={ismeAzamEmailConfirm}
                      onChange={(e) => { setIsmeAzamEmailConfirm(e.target.value); setIsmeAzamEmailConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setIsmeAzamEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setIsmeAzamEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setIsmeAzamEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setIsmeAzamEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      required
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${ismeAzamEmailConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition`}
                    />
                    {ismeAzamEmailConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{ismeAzamEmailConfirmError}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <CountrySelect
                    value={ismeAzamCountryObj}
                    onChange={setIsmeAzamCountryObj}
                    placeholder="Country"
                    required
                    dense
                  />
                  <CitySelect
                    countryIso2={ismeAzamCountryObj?.iso2}
                    value={ismeAzamCity}
                    onChange={setIsmeAzamCity}
                    placeholder="City"
                    required
                    dense
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-500 focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Date of Birth"
                    value={ismeAzamDob}
                    onChange={(e) => setIsmeAzamDob(e.target.value)}
                    required
                  />
                  <input
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition"
                    placeholder="Purpose / Problem"
                    value={ismeAzamPurpose}
                    onChange={(e) => setIsmeAzamPurpose(e.target.value)}
                    required
                  />
                </div>
                <textarea
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-accent-500 transition"
                  placeholder="Additional Details..."
                  value={ismeAzamMessage}
                  onChange={(e) => setIsmeAzamMessage(e.target.value)}
                  rows={3}
                  required
                />

                <button
                  type="submit"
                  disabled={isConsultSubmitting}
                  className="w-full bg-accent-500 text-white font-bold py-3 rounded-xl hover:bg-accent-600 transition flex justify-center items-center gap-2"
                >
                  {isConsultSubmitting ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    "Calculate Ism-e-Azam"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {isPrayerRequestModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6 animate-fade-in overflow-hidden">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsPrayerRequestModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0"
                />
                <h3 className="text-lg font-serif font-bold text-white flex items-center">
                  <HandHeart className="w-4 h-4 mr-2 text-accent-500" /> Prayer
                  Request
                </h3>
              </div>
              <button
                onClick={() => setIsPrayerRequestModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handlePrayerRequestSubmit} className="space-y-3" autoComplete="off">
                {/* Request Type — drives which fields below are shown/required */}
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer transition ${
                      prayerRequestType === "self"
                        ? "border-accent-500 bg-accent-50 text-spirit-900"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="prayerRequestType"
                      value="self"
                      checked={prayerRequestType === "self"}
                      onChange={() => setPrayerRequestType("self")}
                      className="accent-accent-500"
                    />
                    <HandHeart size={16} />
                    <span className="text-sm font-bold">Pray For Me</span>
                  </label>
                  <label
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer transition ${
                      prayerRequestType === "deceased"
                        ? "border-accent-500 bg-accent-50 text-spirit-900"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="prayerRequestType"
                      value="deceased"
                      checked={prayerRequestType === "deceased"}
                      onChange={() => setPrayerRequestType("deceased")}
                      className="accent-accent-500"
                    />
                    <HeartCrack size={16} />
                    <span className="text-sm font-bold">
                      Pray For My Deceased
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Enter Your Name"
                    value={prayerRequestName}
                    onChange={(e) => setPrayerRequestName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Enter Your Mother's Name"
                    value={prayerRequestMotherName}
                    onChange={(e) => setPrayerRequestMotherName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <PhoneInput
                    country={prayerRequestPhoneCountry}
                    value={prayerRequestPhone}
                    onCountryChange={(c) => { setPrayerRequestPhoneCountry(c); setPrayerRequestPhoneError(""); }}
                    onValueChange={(digits) => { setPrayerRequestPhone(digits); setPrayerRequestPhoneError(""); }}
                    onBlurValidate={() => {
                      if (prayerRequestPhone && !isPhoneNumberValid(prayerRequestPhoneCountry, prayerRequestPhone)) {
                        const expected = prayerRequestPhoneCountry.lengths.join(" or ");
                        setPrayerRequestPhoneError(`Enter a valid ${expected}-digit number for ${prayerRequestPhoneCountry.name}.`);
                      }
                    }}
                    placeholder="WhatsApp Number"
                    required
                    dense
                    error={prayerRequestPhoneError}
                  />
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      autoComplete="off"
                      placeholder="Re-enter WhatsApp Number"
                      value={prayerRequestPhoneConfirm}
                      onChange={(e) => { setPrayerRequestPhoneConfirm(e.target.value.replace(/\D/g, '')); setPrayerRequestPhoneConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setPrayerRequestPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setPrayerRequestPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setPrayerRequestPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setPrayerRequestPhoneConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${prayerRequestPhoneConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {prayerRequestPhoneConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{prayerRequestPhoneConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={prayerRequestEmail}
                    onChange={(e) => setPrayerRequestEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                  <div>
                    <input
                      type="email"
                      required
                      autoComplete="off"
                      placeholder="Re-enter Email Address"
                      value={prayerRequestEmailConfirm}
                      onChange={(e) => { setPrayerRequestEmailConfirm(e.target.value); setPrayerRequestEmailConfirmError(""); }}
                      onPaste={(e) => { e.preventDefault(); setPrayerRequestEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCopy={(e) => { e.preventDefault(); setPrayerRequestEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onCut={(e) => { e.preventDefault(); setPrayerRequestEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      onDrop={(e) => { e.preventDefault(); setPrayerRequestEmailConfirmError("Copy-paste is not allowed. Please type it manually."); }}
                      className={`w-full px-4 py-2.5 bg-slate-50 border ${prayerRequestEmailConfirmError ? 'border-red-400' : 'border-slate-200'} rounded-xl outline-none`}
                    />
                    {prayerRequestEmailConfirmError && <p className="mt-1.5 text-xs text-red-500 font-medium">{prayerRequestEmailConfirmError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <CountrySelect
                    value={prayerRequestCountryObj}
                    onChange={setPrayerRequestCountryObj}
                    placeholder="Country"
                    required
                    dense
                  />
                  <CitySelect
                    countryIso2={prayerRequestCountryObj?.iso2}
                    value={prayerRequestCity}
                    onChange={setPrayerRequestCity}
                    placeholder="City"
                    required
                    dense
                  />
                </div>

                {prayerRequestType === "self" ? (
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="date"
                      required
                      placeholder="Date of Birth"
                      value={prayerRequestDob}
                      onChange={(e) => setPrayerRequestDob(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-600"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Purpose for the Pray (e.g. Health, Success)"
                      value={prayerRequestPurpose}
                      onChange={(e) => setPrayerRequestPurpose(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Marhoom / Marhooma Name"
                      value={prayerRequestDeceasedName}
                      onChange={(e) =>
                        setPrayerRequestDeceasedName(e.target.value)
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Their Mother's / Father's Name"
                      value={prayerRequestDeceasedParentName}
                      onChange={(e) =>
                        setPrayerRequestDeceasedParentName(e.target.value)
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isConsultSubmitting}
                  className="w-full bg-accent-500 text-white font-bold py-4 rounded-xl mt-2 flex items-center justify-center gap-2"
                >
                  {isConsultSubmitting ? (
                    <Loader2 className="animate-spin w-4 h-4" />
                  ) : (
                    <Send size={18} />
                  )}
                  <span>Submit Prayer Request</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {isContactModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/90 backdrop-blur-sm"
            onClick={() => setIsContactModalOpen(false)}
          ></div>
          <div className="bg-white rounded-3xl w-full max-w-xl relative z-10 shadow-xl border border-slate-100 p-6 flex flex-col">
            <div className="flex items-center justify-center relative mb-6">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Site Logo"
                  className="h-9 w-auto shrink-0 invert"
                />
                <h3 className="text-xl font-serif font-bold text-spirit-900">
                  Contact Us
                </h3>
              </div>
              <button
                onClick={() => setIsContactModalOpen(false)}
                className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-spirit-900 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <input
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-spirit-500 transition"
                placeholder="Email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
              />
              <PhoneInput
                country={contactPhoneCountry}
                value={contactPhone}
                onCountryChange={(c) => { setContactPhoneCountry(c); setContactPhoneError(""); }}
                onValueChange={(digits) => { setContactPhone(digits); setContactPhoneError(""); }}
                onBlurValidate={() => {
                  if (contactPhone && !isPhoneNumberValid(contactPhoneCountry, contactPhone)) {
                    const expected = contactPhoneCountry.lengths.join(" or ");
                    setContactPhoneError(`Enter a valid ${expected}-digit number for ${contactPhoneCountry.name}.`);
                  }
                }}
                placeholder="Phone Number"
                required
                error={contactPhoneError}
              />
              <textarea
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-spirit-500 transition"
                placeholder="Message"
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                rows={4}
                required
              />
              <button
                type="submit"
                disabled={isConsultSubmitting}
                className="w-full bg-spirit-900 text-white font-bold py-3 rounded-xl hover:bg-spirit-800 transition flex justify-center items-center gap-2"
              >
                {isConsultSubmitting ? (
                  <Loader2 className="animate-spin w-4 h-4" />
                ) : (
                  "Send Message"
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/80 backdrop-blur-sm"
            onClick={() => setIsSuccessModalOpen(false)}
          ></div>
          <div
            className="bg-white rounded-3xl p-8 max-w-lg w-full text-center relative z-10 shadow-2xl animate-bounce-slow"
            style={{ animationDuration: '6s' }}
          >
            <SiteLogo className="h-16 w-56 mx-auto mb-4" />
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CircleCheck className="w-10 h-10 text-green-500" />
            </div>
            <h3 className="text-2xl font-serif font-bold text-spirit-900 mb-2">
              Request Received
            </h3>
            <p className="text-black mb-6">
              Thank you for reaching out. We have received your details, and a spiritual
              advisor will review them shortly. We have also sent a confirmation email to
              your inbox — if you don't see it within a few minutes, please check your
              Spam or Junk folder and kindly mark it as "Not Spam" so our messages reach
              you directly.
            </p>
            <button
              onClick={() => setIsSuccessModalOpen(false)}
              className="bg-spirit-900 text-white px-8 py-3 rounded-full font-bold hover:bg-spirit-800 transition"
            >
              Alhamdulillah
            </button>
          </div>
        </div>
      )}

      {/* REVEAL WRAPPED IMAGE MODAL */}
      {selectedWrapProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-spirit-950/80 backdrop-blur-md"
            onClick={() => setSelectedWrapProduct(null)}
          />
          <div className="relative bg-white rounded-[2rem] max-w-sm w-full overflow-hidden shadow-2xl border border-spirit-100 z-10 animate-scale-up">
            <div className="bg-gradient-to-br from-spirit-900 to-amber-950 p-6 text-center text-white relative">
              <button
                onClick={() => setSelectedWrapProduct(null)}
                className="absolute top-4 right-4 text-white/50 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition"
              >
                <X size={16} />
              </button>
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-3 text-amber-400">
                <Lock size={20} className="animate-pulse" />
              </div>
              <h3 className="font-serif font-bold text-lg uppercase tracking-wide text-amber-100 font-serif">Premium Image Wrapped</h3>
              <p className="text-[10px] text-slate-300 mt-1 font-sans">The original high-resolution original scan remains covered</p>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden shadow-lg border border-slate-100 relative bg-slate-50">
                <img
                  src={selectedWrapProduct.image}
                  alt={selectedWrapProduct.name}
                  className="w-full h-full object-cover"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }}
                />
                <div className="absolute inset-0 bg-gradient-to-br from-spirit-950 to-amber-950/80" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 10%, 10% 100%, 0 100%)' }} />
                <div className="absolute right-2 bottom-2 bg-amber-500 text-spirit-950 p-1 rounded-full"><Lock size={12} /></div>
              </div>

              <div className="space-y-2">
                <h4 className="font-sans font-bold text-gray-800 uppercase tracking-wider text-xs">{selectedWrapProduct.name}</h4>
                <p className="text-[11px] text-gray-500 leading-relaxed max-w-xs mx-auto">
                  To protect the authentic physical/spiritual properties, this image is partially covered.
                </p>
                <p className="text-[11px] text-spirit-800 font-bold bg-spirit-50 py-2 px-3 rounded-lg border border-spirit-100 inline-block font-mono">
                  🔒 Buy this product to view the full image.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button
                onClick={() => setSelectedWrapProduct(null)}
                className="flex-1 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                Close
              </button>
              <Link
                to={getProductUrl(selectedWrapProduct)}
                onClick={() => setSelectedWrapProduct(null)}
                className="flex-1 bg-spirit-900 text-white py-2 text-xs font-bold rounded-lg text-center hover:bg-spirit-800 transition shadow-md"
              >
                View Product
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
