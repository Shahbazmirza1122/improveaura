import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Lock,
  LayoutDashboard,
  PenTool,
  Save,
  Trash2,
  LogOut,
  Plus,
  CircleCheck,
  Pencil,
  Eye,
  EyeOff,
  ArrowLeft,
  Image as ImageIcon,
  SquareCheck,
  ScrollText,
  Loader2,
  ShoppingBag,
  X,
  Database,
  Tag,
  CalendarClock,
  Package,
  PackageX,
  EyeOff as EyeOffIcon,
  Settings,
  TicketPercent,
  Check,
  Users as UsersIcon,
  Mail as MailIcon,
  Clock,
  Flame,
  Star,
  Sparkles,
  SlidersHorizontal,
  Search,
  ExternalLink,
  ArrowRight,
  RefreshCw,
  Layers,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  ChevronLeft,
  MoveUp,
  MoveDown,
  Copy,
  CheckSquare,
  Square,
  MessageSquareQuote,
  HelpCircle,
  Palette,
  Download,
  UploadCloud,
  FileText,
  AlertTriangle,
  Ruler,
  Gem,
  ChevronDown,
  Scale,
  Coins,
  HandHeart,
  Heart,
  ShieldCheck,
  PlayCircle,
  Film,
  TrendingUp,
} from "lucide-react";
import { BlogPost } from "../types";
import { slugify, getBlogPostUrl, getProductUrl } from "../lib/slug";
import { extractPlainText } from "../lib/seoText";
import TagsInput from "../components/TagsInput";
import SeoSnippetPreview from "../components/SeoSnippetPreview";
import SeoChecklist from "../components/SeoChecklist";
import TrafficAnalyticsTab from "../components/TrafficAnalyticsTab";
import { getDiscountPercent, formatPrice, parsePriceNumber, CURRENCIES } from "../lib/pricing";
import { fetchCoinSettings, DEFAULT_COIN_VALUE, COIN_NAME } from "../lib/coins";
import RichTextEditor from "../components/RichTextEditor";
import SimpleRichTextEditor from "../components/SimpleRichTextEditor";
import CoverImageField from "../components/CoverImageField";
import { PrayCommunityManager } from "../components/admin/PrayCommunityManager";
import { DonationManager } from "../components/admin/DonationManager";
import { SpiritualRequestManager } from "../components/admin/SpiritualRequestManager";
import { SpiritualRequestCategoryDetail } from "../components/admin/SpiritualRequestCategoryDetail";
import { getFormLeadCategories } from "../services/formLeadCategoriesService";
import ArticlePreviewModal from "../components/ArticlePreviewModal";
import ProductPreviewModal from "../components/ProductPreviewModal";
import PageSectionBuilder from "../components/PageSectionBuilder";
import TrashTab from "../components/TrashTab";
import { UsersTab } from "../components/UsersTab";
import { EmailTab } from "../components/EmailTab";
import { OrdersTab } from "../components/OrdersTab";
import { BannersTab } from "../components/BannersTab";
import { TestimonialsManager } from "../components/TestimonialsManager";
import { FaqsManager } from "../components/FaqsManager";
import AppearanceSettings from "../components/admin/AppearanceSettings";
import { ReviewsManager } from "../components/ReviewsManager";
import { BlogSectionsTab } from "../components/BlogSectionsTab";
import { BlogCategoriesTab } from "../components/BlogCategoriesTab";
import { ProductCountdownsManager } from "../components/ProductCountdownsManager";
import ServicesManager from "../components/ServicesManager";
import { NavMenuManager } from "../components/NavMenuManager";
import { SettingsTab } from "../components/SettingsTab";
import { ChangeAdminPasswordModal } from "../components/ChangeAdminPasswordModal";
import {
  AdminSession,
  ADMIN_USERS_TABLE_SQL,
  adminApiFetch,
  adminDb,
  canAccessAdminTab,
  clearAdminSession,
  firstAccessibleTab,
  loadAdminSession,
  saveAdminSession,
} from "../lib/adminAuth";
import { AdminSessionProvider } from "../context/AdminSessionContext";
import { NAV_MENU_ITEMS_TABLE_SQL, fetchFeaturablePageGroups, type FeaturablePageGroup } from "../lib/navMenuData";
import { supabase } from "../lib/supabase";
import { applyRealPostsFilter } from "../lib/postCategories";
import { DOWNLOADS_BUCKET } from "../lib/downloads";
import { isVideoUrl, getVideoThumbnail } from "../lib/videoUrl";
import { Product, products as staticProducts, PRODUCT_TYPES, RING_SIZES, MATERIAL_TYPES, CLOTHING_SIZES, WEIGHT_VOLUME_OPTIONS, ProductVariantOption, ProductTagColors, DEFAULT_TAG_COLORS } from "../data/products";
import {
  getStoreSettings,
  saveStoreSettings,
  StoreSettings,
  StoreCategory,
  defaultCategories,
  defaultStoreSettings,
  StoreSection,
  defaultSections,
  ProductCountdown,
  defaultProductCountdowns,
} from "../data/storeSettings";

// Interface for Coupon
interface Coupon {
  id: string;
  code: string;
  discount_percent: number;
  product_id: string | null; // null means all products
  product_name?: string; // For display
}

// Walkthrough shown to the admin the first time they open "Add Product" (and anytime
// via the help icon), explaining the Product Type -> Ring Size -> Material Type flow.
const PRODUCT_TOUR_STEPS: { icon: React.ElementType; title: string; description: string }[] = [
  {
    icon: Layers,
    title: "1. Choose a Product Type",
    description:
      "Every product needs a Product Type — Clothing, Rings/Stones, Spiritual Item, Herbs, or Cosmetics. This tells the form which extra fields to show next, and controls how the product page looks to shoppers.",
  },
  {
    icon: Ruler,
    title: "2. Pick the Ring Size",
    description:
      "Choosing Rings/Stones reveals a Ring Size box. Just pick the size (12 to 26) — it shows directly inside the box, the same way Product Category does. Each product has one ring size.",
  },
  {
    icon: Gem,
    title: "3. Set the Material Type",
    description:
      "Once a ring size is chosen, a Material Type box appears. Pick Brass, Silver, or Gold — it's shown right inside the box too. This material is shown as an attractive swatch to customers on the product page.",
  },
  {
    icon: PenTool,
    title: "Or, for Clothing: Color, Size & Image",
    description:
      "Choosing Clothing instead reveals Color, Size, and Image URL boxes. Fill them in and click Add — you can add several combinations (e.g. Black, M and Red, L), and shoppers pick one on the product page. Every combination shares the Price and SKU set above.",
  },
  {
    icon: Scale,
    title: "Or, for Herbs/Cosmetics: just a Variant box",
    description:
      "Choosing Herbs or Cosmetics reveals one Variant box. Leave it on No for a single simple price (set above), or switch it to Yes to open a popup where you add one or more Weight/Volume & Price rows (plus Shade, for Cosmetics) — click the + to add more, then hit Save Variants. Each weight has its own price, and the product's cover image stays the same across all of them.",
  },
  {
    icon: CheckCircle2,
    title: "You're ready to save",
    description:
      "Fill in the rest of the details — name, price, category, and a product image — then save. The options you chose here control exactly what the customer sees on the product page.",
  },
];

// RichTextEditor serializes its content as `{"version":1,"rows":[...]}`, not
// plain HTML — a brand-new, visually empty editor still produces this JSON
// shell (with an empty/whitespace-only `rows`), so a visible-text check alone
// would never flag a blog post that has no real content.
const isRichTextContentEmpty = (raw: string | undefined): boolean => {
  const value = raw || "";
  try {
    const parsed = JSON.parse(value);
    if (parsed && Array.isArray(parsed.rows)) {
      return parsed.rows.every((row: any) =>
        (row.columns || []).every((col: any) => {
          const text = (col.content || "").replace(/<[^>]*>/g, "").trim();
          const hasBlocks = Array.isArray(col.blocks) && col.blocks.length > 0;
          return !text && !hasBlocks;
        })
      );
    }
  } catch (e) {
    // Not JSON — legacy/plain HTML content, fall through to a tag-stripped check.
  }
  return !value.replace(/<[^>]*>/g, "").trim();
};

const Admin: React.FC = () => {
  const [adminSession, setAdminSessionState] = useState<AdminSession | null>(() => loadAdminSession());
  const isAuthenticated = !!adminSession;
  // Pre-login bootstrap state: is the admin_users table missing, or does it
  // exist but have zero rows yet (first run — needs an Owner account created)?
  const [adminBootstrapChecked, setAdminBootstrapChecked] = useState(false);
  const [adminUsersTableMissing, setAdminUsersTableMissing] = useState(false);
  const [needsOwnerSetup, setNeedsOwnerSetup] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sqlCopied, setSqlCopied] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "blog" | "duaa" | "products" | "orders" | "services" | "testimonials" | "faqs" | "reviews" | "database" | "sections" | "pages" | "banners" | "nav_menus" | "users" | "email" | "pray_community" | "donations" | "spiritual_requests" | "analytics" | "settings" | "trash" | "appearance"
  >("analytics");
  // "Spiritual Requests" is a parent tab with a dropdown of per-service
  // sub-categories (Dua, Wazaif, Istikhara, ...) — the exact same categories
  // shown under Admin > Users & Leads, so clicking one here shows the same
  // `_form_lead_` data, not a different/empty data source. null = show the
  // overview (blog-submitted Spiritual Solution Requests); a category name =
  // show that category's full request detail table instead.
  const [isSpiritualMenuOpen, setIsSpiritualMenuOpen] = useState(false);
  const [spiritualSubCategory, setSpiritualSubCategory] = useState<string | null>(null);
  const [spiritualCategories, setSpiritualCategories] = useState<string[]>([]);
  // "Page Sections" is likewise a parent tab with Pages / Home Banners / Nav
  // Menus nested under it as a dropdown.
  const [isSectionsMenuOpen, setIsSectionsMenuOpen] = useState(false);
  const [serviceCategories, setServiceCategories] = useState<
    {
      id: string;
      name: string;
      description: string;
      imageUrl: string;
      relatedProducts: string[];
      relatedArticles: string[];
    }[]
  >([]);
  const [serviceCategoryForm, setServiceCategoryForm] = useState({
    name: "",
    description: "",
    imageUrl: "",
  });
  const [editingServiceCategoryId, setEditingServiceCategoryId] = useState<
    string | null
  >(null);
  const [serviceEditTab, setServiceEditTab] = useState<
    "details" | "products" | "articles"
  >("details");
  const [serviceSearchTerm, setServiceSearchTerm] = useState("");

  // Blog State
  const [blogView, setBlogView] = useState<"list" | "form">("list");
  const [blogSubTab, setBlogSubTab] = useState<"posts" | "categories" | "sections">("posts");
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editPostId, setEditPostId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState<Omit<BlogPost, "id"> & { displayPage?: string, displaySection?: string }>({
    title: "",
    excerpt: "",
    content: "",
    author: "",
    date: new Date().toISOString().slice(0, 16),
    imageUrl: "",
    category: "",
    status: "draft",
    displayPage: "all",
    displaySection: "all",
    slug: "",
    seoKeywords: "",
    featuredPages: [],
    tags: [],
    metaTitle: "",
    metaDescription: "",
    canonicalUrl: "",
    ogImage: "",
    noindex: false,
  });
  const [isAddingBlogCategory, setIsAddingBlogCategory] = useState(false);
  const [isSavingBlogCategory, setIsSavingBlogCategory] = useState(false);
  const [showArticlePreview, setShowArticlePreview] = useState(false);
  const [showProductPreview, setShowProductPreview] = useState(false);
  // Aura Healing + Spiritual Services pages this post can be "featured" on
  // (components/DynamicPageArticles.tsx renders the picks on each page).
  const [featurablePageGroups, setFeaturablePageGroups] = useState<FeaturablePageGroup[]>([]);

  useEffect(() => {
    fetchFeaturablePageGroups().then(setFeaturablePageGroups).catch(() => setFeaturablePageGroups([]));
  }, []);

  const toggleFeaturedPage = (pageTarget: string) => {
    setBlogForm((prev) => {
      const current = prev.featuredPages || [];
      const next = current.includes(pageTarget)
        ? current.filter((t) => t !== pageTarget)
        : [...current, pageTarget];
      return { ...prev, featuredPages: next };
    });
  };

  const handleSwitchToBlogCreate = () => {
    fetchPosts();
    setEditPostId(null);
    setBlogForm({
      title: "",
      excerpt: "",
      content: "",
      author: "",
      date: new Date().toISOString().slice(0, 16),
      imageUrl: "",
      category: "",
      status: "draft",
      displayPage: "all",
      displaySection: "all",
      slug: "",
      seoKeywords: "",
      featuredPages: [],
      tags: [],
      metaTitle: "",
      metaDescription: "",
      canonicalUrl: "",
      ogImage: "",
      noindex: false,
    });
    setIsAddingBlogCategory(false);
    setBlogView("form");
  };

  const handleSwitchToBlogList = () => {
    setBlogView("list");
    setEditPostId(null);
  };

  const handleEditPost = (post: BlogPost) => {
    fetchPosts();
    setEditPostId(post.id);
    
    let parsedDisplayPage = "all";
    let parsedDisplaySection = "all";
    let parsedCoverWidth: number | undefined;
    let parsedCoverHeight: number | undefined;
    let parsedCoverCropX: number | undefined;
    let parsedCoverCropY: number | undefined;
    let parsedCoverCropWidth: number | undefined;
    let parsedCoverCropHeight: number | undefined;
    let parsedSlug: string | undefined;
    let parsedSeoKeywords: string | undefined;
    let parsedFeaturedPages: string[] = [];
    let parsedTags: string[] = [];
    let parsedMetaTitle: string | undefined;
    let parsedMetaDescription: string | undefined;
    let parsedCanonicalUrl: string | undefined;
    let parsedOgImage: string | undefined;
    let parsedNoindex = false;
    let parsedDate = post.date || new Date().toISOString().slice(0, 16);

    const applyParsed = (parsed: any) => {
      if (parsed.displayPage) parsedDisplayPage = parsed.displayPage;
      if (parsed.displaySection) parsedDisplaySection = parsed.displaySection;
      if (typeof parsed.coverWidth === "number") parsedCoverWidth = parsed.coverWidth;
      if (typeof parsed.coverHeight === "number") parsedCoverHeight = parsed.coverHeight;
      if (typeof parsed.coverCropX === "number") parsedCoverCropX = parsed.coverCropX;
      if (typeof parsed.coverCropY === "number") parsedCoverCropY = parsed.coverCropY;
      if (typeof parsed.coverCropWidth === "number") parsedCoverCropWidth = parsed.coverCropWidth;
      if (typeof parsed.coverCropHeight === "number") parsedCoverCropHeight = parsed.coverCropHeight;
      if (typeof parsed.slug === "string") parsedSlug = parsed.slug;
      if (typeof parsed.seoKeywords === "string") parsedSeoKeywords = parsed.seoKeywords;
      if (Array.isArray(parsed.featuredPages)) parsedFeaturedPages = parsed.featuredPages;
      if (Array.isArray(parsed.tags)) parsedTags = parsed.tags;
      if (typeof parsed.metaTitle === "string") parsedMetaTitle = parsed.metaTitle;
      if (typeof parsed.metaDescription === "string") parsedMetaDescription = parsed.metaDescription;
      if (typeof parsed.canonicalUrl === "string") parsedCanonicalUrl = parsed.canonicalUrl;
      if (typeof parsed.ogImage === "string") parsedOgImage = parsed.ogImage;
      if (typeof parsed.noindex === "boolean") parsedNoindex = parsed.noindex;
    };

    // Parse related_ids specifically array safely
    if (post.relatedIds && Array.isArray(post.relatedIds)) {
        if (post.relatedIds.length > 0) {
            try {
                applyParsed(JSON.parse(post.relatedIds[0]));
            } catch(e) {}
        }
    } else if (post.relatedIds && typeof post.relatedIds === 'string') {
        try {
            applyParsed(JSON.parse(post.relatedIds));
        } catch(e) {}
    }

    setBlogForm({
      title: post.title || "",
      excerpt: post.excerpt || "",
      content: post.content || "",
      author: post.author || "",
      date: parsedDate.length === 10 ? `${parsedDate}T12:00` : parsedDate.slice(0, 16),
      imageUrl: post.imageUrl || "",
      category: post.category || "",
      status: post.status || "draft",
      displayPage: parsedDisplayPage,
      displaySection: parsedDisplaySection,
      coverWidth: parsedCoverWidth,
      coverHeight: parsedCoverHeight,
      coverCropX: parsedCoverCropX,
      coverCropY: parsedCoverCropY,
      coverCropWidth: parsedCoverCropWidth,
      coverCropHeight: parsedCoverCropHeight,
      // Real `slug` column wins when set; the JSON-embedded one (parsedSlug)
      // is only a fallback for posts saved before that column existed.
      slug: post.slug || parsedSlug || slugify(post.title || ""),
      seoKeywords: parsedSeoKeywords || "",
      featuredPages: parsedFeaturedPages,
      tags: parsedTags,
      metaTitle: parsedMetaTitle || "",
      metaDescription: parsedMetaDescription || "",
      canonicalUrl: parsedCanonicalUrl || "",
      ogImage: parsedOgImage || "",
      noindex: parsedNoindex,
    });
    setIsAddingBlogCategory(
      !!post.category &&
        !posts.some((p) => p.category === "_blog_category_" && p.title === post.category)
    );
    setBlogView("form");
  };

  const handleDeletePost = (id: string) => {
    setDeleteDialog({ isOpen: true, type: 'post', id, message: 'Are you sure you want to delete this post?' });
  };

  const executeDeletePost = async (id: string) => {
    setIsLoading(true);
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) {
      console.warn("Error deleting post: " + error.message);
    } else {
      setNotification("Post deleted successfully.");
      fetchPosts();
      setTimeout(() => setNotification(null), 3000);
    }
    setIsLoading(false);
  };

  // Keeps the real `slug` column unique without a DB round trip — `posts`
  // state already holds every post, including the one being edited (so it's
  // excluded by id). Appends -2, -3, ... on a collision, same idea as most
  // CMS "slug already taken" auto-fixes.
  const resolveUniqueBlogSlug = (desired: string, excludeId: string | null): string => {
    const base = slugify(desired) || "post";
    const taken = new Set(
      posts
        .filter((p) => p.id !== excludeId && p.category !== "_blog_category_")
        .map((p) => p.slug)
        .filter(Boolean)
    );
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();

    const missingFields: string[] = [];
    if (!blogForm.title.trim()) missingFields.push("Title");
    if (!blogForm.excerpt.trim()) missingFields.push("Excerpt");
    if (!blogForm.author.trim()) missingFields.push("Author");
    if (!blogForm.date.trim()) missingFields.push("Schedule Date & Time");
    if (!blogForm.category.trim()) missingFields.push("Category");
    if (isRichTextContentEmpty(blogForm.content)) missingFields.push("Full Content");

    if (missingFields.length > 0) {
      setErrorNotification(
        `Please fill in the required field${missingFields.length > 1 ? "s" : ""}: ${missingFields.join(", ")}.`
      );
      setTimeout(() => setErrorNotification(null), 6000);
      return;
    }

    setIsSavingPost(true);

    const finalSlug = resolveUniqueBlogSlug(blogForm.slug || blogForm.title, editPostId);

    const categoryExists = posts.some(
      (p) => p.category === "_blog_category_" && p.title === blogForm.category
    );
    if (blogForm.category && !categoryExists) {
      const { error: categoryError } = await supabase.from("posts").insert([
        {
          title: blogForm.category,
          category: "_blog_category_",
          status: "published",
          excerpt: "",
          content: "",
        },
      ]);
      if (categoryError) {
        console.warn("Error creating category: " + categoryError.message);
        checkTableError(categoryError, "posts");
        setErrorNotification(
          `Failed to save the category "${blogForm.category}": ${categoryError.message || "Unknown error"}.`
        );
        setIsSavingPost(false);
        setTimeout(() => setErrorNotification(null), 8000);
        return;
      }
    }

    const relatedIdsPayload = [JSON.stringify({
      displayPage: blogForm.displayPage || "all",
      displaySection: blogForm.displaySection || "all",
      coverWidth: blogForm.coverWidth,
      coverHeight: blogForm.coverHeight,
      coverCropX: blogForm.coverCropX,
      coverCropY: blogForm.coverCropY,
      coverCropWidth: blogForm.coverCropWidth,
      coverCropHeight: blogForm.coverCropHeight,
      // Kept here too (redundant with the real `slug` column below) only so
      // a site that hasn't run the slug column migration yet still has it
      // saved somewhere, via the fallback retry below.
      slug: finalSlug,
      seoKeywords: blogForm.seoKeywords || "",
      featuredPages: blogForm.featuredPages || [],
      tags: blogForm.tags || [],
      metaTitle: blogForm.metaTitle || "",
      metaDescription: blogForm.metaDescription || "",
      canonicalUrl: blogForm.canonicalUrl || "",
      ogImage: blogForm.ogImage || "",
      noindex: !!blogForm.noindex,
    })];

    // The `slug` column is a recent addition — a site that hasn't run that
    // migration yet would otherwise fail to save posts at all. Retry once
    // without it so saving keeps working either way (the slug then still
    // round-trips through related_ids above until the column is added).
    const isMissingSlugColumn = (error: any): boolean =>
      error?.code === "PGRST204" || (/column/i.test(error?.message || "") && /\bslug\b/i.test(error?.message || ""));

    if (editPostId) {
      const basePayload = {
        title: blogForm.title,
        excerpt: blogForm.excerpt,
        content: blogForm.content,
        author: blogForm.author,
        date: blogForm.date,
        image_url: blogForm.imageUrl,
        category: blogForm.category,
        status: blogForm.status,
        related_ids: relatedIdsPayload,
      };
      let { error } = await supabase
        .from("posts")
        .update({ ...basePayload, slug: finalSlug })
        .eq("id", editPostId);

      if (error && isMissingSlugColumn(error)) {
        ({ error } = await supabase.from("posts").update(basePayload).eq("id", editPostId));
      }

      if (error) {
        console.warn("Error updating post: " + error.message);
        checkTableError(error, "posts");
        setErrorNotification(
          `Failed to update "${blogForm.title}": ${error.message || "Unknown error"}.`
        );
        setTimeout(() => setErrorNotification(null), 8000);
      } else {
        setNotification("Post updated successfully!");
        handleSwitchToBlogList();
        fetchPosts();
        setTimeout(() => setNotification(null), 3000);
      }
    } else {
      const basePayload = {
        title: blogForm.title,
        excerpt: blogForm.excerpt,
        content: blogForm.content,
        author: blogForm.author,
        date: blogForm.date,
        image_url: blogForm.imageUrl,
        category: blogForm.category,
        status: blogForm.status,
        related_ids: relatedIdsPayload,
      };
      let { error } = await supabase.from("posts").insert([{ ...basePayload, slug: finalSlug }]);

      if (error && isMissingSlugColumn(error)) {
        ({ error } = await supabase.from("posts").insert([basePayload]));
      }

      if (error) {
        console.warn("Error creating post: " + error.message);
        checkTableError(error, "posts");
        setErrorNotification(
          `Failed to create "${blogForm.title}": ${error.message || "Unknown error"}.`
        );
        setTimeout(() => setErrorNotification(null), 8000);
      } else {
        setNotification("Post created successfully!");
        handleSwitchToBlogList();
        fetchPosts();
        setTimeout(() => setNotification(null), 3000);
      }
    }
    setIsSavingPost(false);
  };

  const handleAddBlogCategory = async () => {
    const name = blogForm.category.trim();
    if (!name) return;

    const existing = posts.find(
      (p) => p.category === "_blog_category_" && p.title.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      setBlogForm({ ...blogForm, category: existing.title });
      setIsAddingBlogCategory(false);
      return;
    }

    setIsSavingBlogCategory(true);
    const { error } = await supabase.from("posts").insert([
      {
        title: name,
        category: "_blog_category_",
        status: "published",
        excerpt: "",
        content: "",
      },
    ]);
    setIsSavingBlogCategory(false);

    if (error) {
      console.warn("Error creating category: " + error.message);
      return;
    }

    await fetchPosts();
    setBlogForm({ ...blogForm, category: name });
    setIsAddingBlogCategory(false);
  };

  // Duaa State
  const [dailyDuaa, setDailyDuaa] = useState("");

  // Product State
  const [productView, setProductView] = useState<"list" | "form">("list");
  const [productSubTab, setProductSubTab] = useState<
    "inventory" | "sections" | "categories" | "counter" | "page_content" | "coupons"
  >("inventory");
  const [products, setProducts] = useState<Product[]>([]);
  const [editProductId, setEditProductId] = useState<string | null>(null);

  // Store Settings & Dynamic Categories / Counter States
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(getStoreSettings());
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>("All");
  const [productStockFilter, setProductStockFilter] = useState<string>("all");
  const [productAreaFilter, setProductAreaFilter] = useState<string>("all");
  const [productSearchQuery, setProductSearchQuery] = useState<string>("");

  // Storefront Sections Sub-Tab State
  const [editingSection, setEditingSection] = useState<StoreSection | null>(null);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [sectionProductSearch, setSectionProductSearch] = useState("");
  const [sectionForm, setSectionForm] = useState<StoreSection>({
    id: "",
    heading: "",
    subheading: "",
    badge: "",
    enabled: true,
    order: 1,
    layout: {
      columns: 4,
      maxProducts: 8,
      showRating: true,
      showDescription: false,
    },
    productSource: {
      type: "all",
      selectedCategories: [],
      selectedProductIds: [],
      assignedArea: "featured",
    },
    showViewAll: true,
    viewAllCategory: "All",
  });

  // Categories Sub-Tab State
  const [editingCategory, setEditingCategory] = useState<StoreCategory | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<Omit<StoreCategory, "id">>({
    name: "",
    image: "https://images.unsplash.com/photo-1615486511262-c7b5c7f4297e?q=80&w=400&auto=format&fit=crop",
    subtitle: "Curated Blessed Items",
    isPopular: true,
  });

  // Counter & Flash Deal Sub-Tab Form State
  const [counterForm, setCounterForm] = useState({
    enabled: storeSettings.flashDeal?.enabled ?? true,
    productId: storeSettings.flashDeal?.productId || "1",
    customTitle: storeSettings.flashDeal?.customTitle || "Natural Yemeni Aqeeq Silver Ring",
    customPrice: storeSettings.flashDeal?.customPrice || "$65.00",
    customOriginalPrice: storeSettings.flashDeal?.customOriginalPrice || "$95.00",
    tag: storeSettings.flashDeal?.tag || "Flash Blessed Deal",
    days: storeSettings.flashDeal?.days || "02",
    hours: storeSettings.flashDeal?.hours || "14",
    minutes: storeSettings.flashDeal?.minutes || "38",
    seconds: storeSettings.flashDeal?.seconds || "45",
  });

  // Page Content & Banners Form State
  const [pageSettingsForm, setPageSettingsForm] = useState({
    announcement: { ...storeSettings.announcement },
    hero: { ...storeSettings.hero },
    trustPillars: [...storeSettings.trustPillars] as [
      { title: string; desc: string },
      { title: string; desc: string },
      { title: string; desc: string }
    ],
    promoBanners: {
      banner1: { ...storeSettings.promoBanners.banner1 },
      banner2: { ...storeSettings.promoBanners.banner2 },
    },
    testimonial: { ...storeSettings.testimonial },
    newsletter: { ...storeSettings.newsletter },
  });

  // Coupon State
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponForm, setCouponForm] = useState({
    code: "",
    percent: "",
    productId: "all",
  });

  // Updated Product Form State with new fields
  const [productForm, setProductForm] = useState<Omit<Product, "id">>({
    name: "",
    price: "",
    currency: "USD",
    image: "",
    category: "",
    description: "",
    gallery: [],
    productType: undefined,
    colors: [],
    sizes: [],
    materials: [],
    variants: [],
    sku: "",
    salePrice: "",
    saleStart: "",
    saleEnd: "",
    saleTag: "",
    isOutOfStock: false,
    isBlurBeforeBuy: false,
    isWrapBeforeBuy: false,
    displayArea: "catalog",
    assignedSections: [],
    isVirtual: false,
    downloadFilePath: "",
    slug: "",
    content: "",
    metaTitle: "",
    metaDescription: "",
    seoKeywords: "",
    searchTags: "",
    soldCount: undefined,
    stockCount: undefined,
    tagColors: {},
    coinsReward: undefined,
    coinsPromoBonus: undefined,
    coinsPromoEnd: "",
    isChoice: false,
    isSuperDeal: false,
    couponText: "",
  });
  const [isUploadingDownloadFile, setIsUploadingDownloadFile] = useState(false);
  const [downloadFileUploadError, setDownloadFileUploadError] = useState("");
  const [galleryImageInput, setGalleryImageInput] = useState("");
  // Clothing / Herbs / Cosmetics: draft for the variant (name/color, size or weight-volume) being added
  const [variantDraft, setVariantDraft] = useState({ name: "", colorHex: "#c48a7a", size: "", image: "", price: "", sku: "" });
  // Herbs / Cosmetics: "Variant" toggle (does this product have weight/volume options at all?), the
  // popup that collects every Weight/Volume + Price (+ Shade, for Cosmetics) row, and the rows themselves
  const [hasMultipleWeights, setHasMultipleWeights] = useState(false);
  const [showWeightVariantModal, setShowWeightVariantModal] = useState(false);
  const [extraWeightRows, setExtraWeightRows] = useState<
    { name: string; colorHex: string; size: string; price: string }[]
  >([]);
  // Custom Category combobox (replaces the native <input list> so there's exactly one, functional arrow)
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const categoryFieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!categoryDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryFieldRef.current && !categoryFieldRef.current.contains(e.target as Node)) {
        setCategoryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [categoryDropdownOpen]);

  // Product Classification Tour (Product Type / Ring Size / Material Type walkthrough)
  const [showProductTour, setShowProductTour] = useState(false);
  const [showSeoSection, setShowSeoSection] = useState(false);
  const [showBlogSeoSection, setShowBlogSeoSection] = useState(false);
  const [showBlogSeoAdvanced, setShowBlogSeoAdvanced] = useState(false);
  const [showBlogPlacementSection, setShowBlogPlacementSection] = useState(false);
  const [showBadgesSection, setShowBadgesSection] = useState(false);
  const [showCoinsSection, setShowCoinsSection] = useState(false);
  const [showClassificationSection, setShowClassificationSection] = useState(true);
  const [showDesignSection, setShowDesignSection] = useState(false);
  const [showNameSection, setShowNameSection] = useState(true);
  const [productTourStep, setProductTourStep] = useState(0);

  // Database Schema State
  const [missingTables, setMissingTables] = useState<string[]>([]);
  const [sqlInstructions, setSqlInstructions] = useState<string>("");

  // Noor Coins conversion rates (currency -> value of 1 coin in that currency)
  const [coinRates, setCoinRates] = useState<Record<string, string>>({});
  const [isSavingCoinRates, setIsSavingCoinRates] = useState(false);
  const [coinRatesSaved, setCoinRatesSaved] = useState(false);

  useEffect(() => {
    fetchCoinSettings().then((settings) => {
      const asStrings: Record<string, string> = {};
      CURRENCIES.forEach((c) => {
        asStrings[c.code] = String(settings[c.code] ?? DEFAULT_COIN_VALUE);
      });
      setCoinRates(asStrings);
    });
  }, []);

  const handleSaveCoinRates = async () => {
    setIsSavingCoinRates(true);
    setCoinRatesSaved(false);
    try {
      if (!adminSession) throw new Error("Please log in again.");
      const rows = CURRENCIES.map((c) => ({
        currency: c.code,
        coin_value: Math.max(0, parseFloat(coinRates[c.code]) || DEFAULT_COIN_VALUE),
      }));
      await adminDb.upsert('coin_settings', rows, adminSession.token, 'currency');
      setCoinRatesSaved(true);
      setTimeout(() => setCoinRatesSaved(false), 2500);
    } catch (err: any) {
      console.warn('Failed to save Noor Coins rates:', err.message);
    } finally {
      setIsSavingCoinRates(false);
    }
  };

  // Loading States
  // `isLoading` is shared by every list fetch (products/posts/service categories/
  // coupons/etc.) across the whole admin panel. Driving a Save/Create button's
  // disabled+spinner state off it too meant an unrelated background fetch
  // (e.g. the product list quietly reloading) could leave the post or product
  // form's own submit button stuck showing "Saving..." even though nothing
  // was actually being saved. Each form's submit action gets its own flag.
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Blog Form State
  const [editId, setEditId] = useState<string | null>(null);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");
  const [blogAuthor, setBlogAuthor] = useState("Admin");
  const [blogImage, setBlogImage] = useState(
    "https://picsum.photos/id/1015/800/600",
  );

  // New Form Fields
  const [blogCategory, setBlogCategory] = useState("");
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [selectedRelatedIds, setSelectedRelatedIds] = useState<string[]>([]);

  const [notification, setNotification] = useState<string | null>(null);
  const [errorNotification, setErrorNotification] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{isOpen: boolean, type: string, id: string, message: string}>({isOpen: false, type: '', id: '', message: ''});

  const confirmDeleteAction = async () => {
    const { id, type } = deleteDialog;
    setDeleteDialog({ ...deleteDialog, isOpen: false });
    
    if (type === 'post') await executeDeletePost(id);
    else if (type === 'category') await executeDeleteServiceCategory(id);
    else if (type === 'product') await executeDeleteProduct(id);
    else if (type === 'coupon') await executeDeleteCoupon(id);
  };

  // Initialize Data from Supabase
  useEffect(() => {
    if (isAuthenticated) {
      if (activeTab === "blog") fetchPosts();
      if (activeTab === "duaa") fetchDuaa();
      if (activeTab === "services") {
        fetchServiceCategories();
        fetchProducts();
        fetchPosts();
      }
      if (activeTab === "products") {
        fetchProducts();
        if (productSubTab === "coupons") fetchCoupons();
      }
      // database tab doesn't need fetch
    }
  }, [isAuthenticated, activeTab, productSubTab]);

  const fetchServiceCategories = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("service_categories")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Error fetching service categories:", error);
        checkTableError(error, "service_categories");
        setServiceCategories([]);
      } else {
        const mapped = (data || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          imageUrl: c.image_url,
          relatedProducts: c.related_products || [],
          relatedArticles: c.related_articles || [],
        }));
        setServiceCategories(mapped);
        setMissingTables((prev) =>
          prev.filter((t) => t !== "service_categories"),
        );
      }
    } catch (err) {
      console.warn("Failed to fetch service categories (network/offline):", err);
      setServiceCategories([]);
    } finally {
      setIsLoading(false);
    }
  };

  const saveServiceCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (editingServiceCategoryId) {
      const { error } = await supabase
        .from("service_categories")
        .update({
          name: serviceCategoryForm.name,
          description: serviceCategoryForm.description,
          image_url: serviceCategoryForm.imageUrl,
        })
        .eq("id", editingServiceCategoryId);

      if (error) {
        console.warn("Error updating category: " + error.message);
      } else {
        setNotification("Service category updated successfully!");
        fetchServiceCategories();
        setTimeout(() => setNotification(null), 3000);
      }
    } else {
      const { error } = await supabase.from("service_categories").insert([
        {
          name: serviceCategoryForm.name,
          description: serviceCategoryForm.description,
          image_url: serviceCategoryForm.imageUrl,
          related_products: [],
          related_articles: [],
        },
      ]);

      if (error) {
        console.warn("Error creating category: " + error.message);
      } else {
        setNotification("Service category created successfully!");
        setServiceCategoryForm({ name: "", description: "", imageUrl: "" });
        fetchServiceCategories();
        setTimeout(() => setNotification(null), 3000);
      }
    }
    setIsLoading(false);
  };

  const updateServiceCategoryRelations = async (
    categoryId: string,
    type: "products" | "articles",
    relations: string[],
  ) => {
    const updateData =
      type === "products"
        ? { related_products: relations }
        : { related_articles: relations };
    const { error } = await supabase
      .from("service_categories")
      .update(updateData)
      .eq("id", categoryId);
    if (error) {
      console.warn("Error updating relations: " + error.message);
    } else {
      fetchServiceCategories();
    }
  };

  const deleteServiceCategory = (id: string) => {
    setDeleteDialog({ isOpen: true, type: 'category', id, message: 'Are you sure you want to delete this category?' });
  };

  const executeDeleteServiceCategory = async (id: string) => {
    setIsLoading(true);
    const { error } = await supabase
      .from("service_categories")
      .delete()
      .eq("id", id);
    if (error) {
      console.warn("Error deleting category: " + error.message);
    } else {
      setNotification("Category deleted successfully!");
      fetchServiceCategories();
      setTimeout(() => setNotification(null), 3000);
    }
    setIsLoading(false);
  };

  const checkTableError = (error: any, tableName: string) => {
    if (!error) return false;

    // Check for "undefined_table" error (Postgres code 42P01) or specific message
    const isMissingTable =
      error.code === "42P01" ||
      error.message?.includes("Could not find the table") ||
      error.message?.includes("does not exist");

    // Check for "undefined_column" or missing relation (PGRST200 is common for missing embedding)
    const isSchemaError =
      error.code === "PGRST204" || error.code === "PGRST200";

    if (isMissingTable || isSchemaError) {
      setMissingTables((prev) =>
        prev.includes(tableName) ? prev : [...prev, tableName],
      );
      setSqlInstructions(getSqlSetupInstructions(tableName));
      return true;
    }
    return false;
  };

  const fetchPosts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await applyRealPostsFilter(
        supabase.from("posts").select("*")
      ).order("created_at", { ascending: false });

      if (error) {
        console.warn("Error fetching posts:", error);
        checkTableError(error, "posts");
      } else {
        const mappedPosts = (data || []).map((p: any) => ({
          ...p,
          imageUrl: p.image_url || p.imageUrl,
          relatedIds: p.related_ids || p.relatedIds,
          isLatest: p.is_latest || p.isLatest,
        }));
        setPosts(mappedPosts);
        setMissingTables((prev) => prev.filter((t) => t !== "posts"));
      }
    } catch (err) {
      console.warn("Failed to fetch posts:", err);
      setPosts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !data || data.length === 0) {
        if (error) checkTableError(error, "products");
        const local = localStorage.getItem("sacred_store_products");
        if (local) {
          try {
            setProducts(JSON.parse(local));
          } catch {
            setProducts(staticProducts);
          }
        } else {
          setProducts(staticProducts);
          localStorage.setItem("sacred_store_products", JSON.stringify(staticProducts));
        }
      } else {
        // Map database snake_case to camelCase for frontend
        const mappedProducts = (data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          currency: p.currency,
          image: p.image,
          category: p.category,
          description: p.description,
          gallery: Array.isArray(p.gallery) ? p.gallery : [],
          productType: p.product_type || undefined,
          colors: Array.isArray(p.colors) ? p.colors : [],
          sizes: Array.isArray(p.sizes) ? p.sizes : [],
          materials: Array.isArray(p.materials) ? p.materials : [],
          variants: Array.isArray(p.variants) ? p.variants : [],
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
        setProducts(mappedProducts);
        localStorage.setItem("sacred_store_products", JSON.stringify(mappedProducts));
        setMissingTables((prev) => prev.filter((t) => t !== "products"));
      }
    } catch (err) {
      console.warn("Failed to fetch products:", err);
      const local = localStorage.getItem("sacred_store_products");
      if (local) {
        try {
          setProducts(JSON.parse(local));
        } catch {
          setProducts(staticProducts);
        }
      } else {
        setProducts(staticProducts);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCoupons = async () => {
    setIsLoading(true);
    try {
      // We select coupons and join with products to get product name
      const { data, error } = await supabase
        .from("coupons")
        .select(
          `
              *,
              products ( name )
          `,
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Error fetching coupons:", JSON.stringify(error, null, 2));
        checkTableError(error, "coupons");
        setCoupons([]);
      } else {
        // Safely map data
        const mapped = (data || []).map((c: any) => ({
          id: c.id,
          code: c.code,
          discount_percent: c.discount_percent,
          product_id: c.product_id,
          product_name: c.products ? c.products.name : "All Products",
        }));
        setCoupons(mapped);
        setMissingTables((prev) => prev.filter((t) => t !== "coupons"));
      }
    } catch (err) {
      console.warn("Failed to fetch coupons:", err);
      setCoupons([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDuaa = () => {
    const stored = localStorage.getItem("lumina_daily_duaa");
    if (stored) setDailyDuaa(stored);
  };

  // Checks (once, before any login attempt) whether the admin_users table
  // exists yet and, if so, whether it's empty — which means this is the very
  // first run and whoever is here needs to create the Owner account.
  useEffect(() => {
    if (adminSession) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await adminApiFetch("/api/admin/bootstrap-check");
        if (cancelled) return;
        setAdminUsersTableMissing(!!data.tableMissing);
        setNeedsOwnerSetup(!!data.needsOwnerSetup);
      } catch (e) {
        console.warn("Failed to check admin_users table:", e);
      } finally {
        if (!cancelled) setAdminBootstrapChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adminSession]);

  // Once logged in, make sure activeTab always points at a tab this admin can
  // actually see — relevant right after login, and if an owner later narrows
  // someone's access while they still have an older tab selected.
  useEffect(() => {
    if (adminSession && !canAccessAdminTab(adminSession, activeTab)) {
      setActiveTab(firstAccessibleTab(adminSession) as typeof activeTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminSession]);

  // Populates the Spiritual Requests dropdown with the exact same
  // categories Admin > Users & Leads shows, so the two never drift apart.
  useEffect(() => {
    if (!adminSession) return;
    getFormLeadCategories().then(setSpiritualCategories);
  }, [adminSession]);

  const persistAdminSession = (session: AdminSession) => {
    setAdminSessionState(session);
    saveAdminSession(session);
  };

  const copySetupSql = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_USERS_TABLE_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {}
  };

  const handleCreateOwnerAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const email = username.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setLoginError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setLoginError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setLoginError("Passwords do not match.");
      return;
    }
    setLoginLoading(true);
    try {
      const data = await adminApiFetch("/api/admin/create-owner", {
        method: "POST",
        body: { email, password, confirmPassword },
      });
      persistAdminSession({ ...data.session, token: data.token });
      setUsername("");
      setPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setLoginError(err.message || "Something went wrong.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const email = username.trim().toLowerCase();
    if (!email || !password) {
      setLoginError("Enter your email and password.");
      return;
    }
    setLoginLoading(true);
    try {
      const data = await adminApiFetch("/api/admin/login", { method: "POST", body: { email, password } });
      persistAdminSession({ ...data.session, token: data.token });
      setMustChangePassword(!!data.mustChangePassword);
      setUsername("");
      setPassword("");
    } catch (err: any) {
      setLoginError(err.message || "Invalid email or password.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminSessionState(null);
    clearAdminSession();
    setMustChangePassword(false);
    setUsername("");
    setPassword("");
  };

  const resetForm = () => {
    setEditId(null);
    setBlogTitle("");
    setBlogExcerpt("");
    setBlogContent("");
    setBlogAuthor("Admin");
    setBlogImage("https://picsum.photos/id/1015/800/600");
    setBlogCategory("");
    setNewCategoryInput("");
    setSelectedRelatedIds([]);
  };

  const handleSwitchToCreate = () => {
    resetForm();
    setBlogView("form");
  };

  const handleSwitchToList = () => {
    resetForm();
    setBlogView("list");
  };

  const handleEdit = (post: BlogPost) => {
    setEditId(post.id);
    setBlogTitle(post.title);
    setBlogExcerpt(post.excerpt);
    setBlogContent(post.content);
    setBlogAuthor(post.author);
    setBlogImage(post.imageUrl);
    setBlogCategory(post.category || "");
    setNewCategoryInput("");
    setSelectedRelatedIds(post.relatedIds || []);
    setBlogView("form");
  };

  const handleDelete = async (id: string) => {
    if (true || window.confirm("Are you sure you want to delete this article?")) {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) {
        console.warn("Error deleting post: " + (error.message || "Unknown error"));
      } else {
        setPosts(posts.filter((p) => p.id !== id));
        setNotification("Article deleted successfully.");
        setTimeout(() => setNotification(null), 3000);
      }
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalCategory =
      newCategoryInput.trim() || blogCategory || "Uncategorized";

    const postPayload = {
      title: blogTitle,
      excerpt: blogExcerpt,
      content: blogContent,
      author: blogAuthor,
      image_url: blogImage,
      category: finalCategory,
      related_ids: selectedRelatedIds,
      status: "published",
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };

    let error;
    if (editId) {
      const { error: updateError } = await supabase
        .from("posts")
        .update(postPayload)
        .eq("id", editId);
      error = updateError;
      setNotification("Article updated successfully!");
    } else {
      const { error: insertError } = await supabase
        .from("posts")
        .insert([postPayload]);
      error = insertError;
      setNotification("Article published successfully!");
    }

    if (error) {
      console.warn("Save error:", JSON.stringify(error, null, 2));
      checkTableError(error, "posts");
      console.warn(
        "Failed to save post. " +
          (checkTableError(error, "posts")
            ? "The database table is missing."
            : error.message),
      );
      return;
    }

    await fetchPosts();

    setTimeout(() => {
      setNotification(null);
      handleSwitchToList();
    }, 1500);
  };

  const handleSaveDuaa = () => {
    localStorage.setItem("lumina_daily_duaa", dailyDuaa);
    setNotification("Daily Duaa updated successfully!");
    setTimeout(() => setNotification(null), 3000);
  };

  // --- PRODUCT HANDLERS ---
  const resetProductForm = () => {
    setEditProductId(null);
    setProductForm({
      name: "",
      price: "",
      currency: "USD",
      image: "",
      category: "",
      description: "",
      gallery: [],
      productType: undefined,
      colors: [],
      sizes: [],
      materials: [],
      variants: [],
      sku: "",
      salePrice: "",
      saleStart: "",
      saleEnd: "",
      saleTag: "",
      isOutOfStock: false,
      isBlurBeforeBuy: false,
      isWrapBeforeBuy: false,
      displayArea: "catalog",
      assignedSections: [],
      isVirtual: false,
      downloadFilePath: "",
      slug: "",
      content: "",
      metaTitle: "",
      metaDescription: "",
      seoKeywords: "",
      searchTags: "",
      soldCount: undefined,
      stockCount: undefined,
      tagColors: {},
      coinsReward: undefined,
      coinsPromoBonus: undefined,
      coinsPromoEnd: "",
      isChoice: false,
      isSuperDeal: false,
      couponText: "",
    });
    setGalleryImageInput("");
    setDownloadFileUploadError("");
    setVariantDraft({ name: "", colorHex: "#c48a7a", size: "", image: "", price: "", sku: "" });
    setHasMultipleWeights(false);
    setExtraWeightRows([]);
    setShowWeightVariantModal(false);
  };

  const PRODUCT_TOUR_SEEN_KEY = "jkk_admin_product_tour_seen";

  const handleSwitchToProductCreate = () => {
    resetProductForm();
    setProductView("form");
    try {
      if (!localStorage.getItem(PRODUCT_TOUR_SEEN_KEY)) {
        setProductTourStep(0);
        setShowProductTour(true);
      }
    } catch {
      // localStorage unavailable — simply skip the auto-tour, it's still reachable via the help icon
    }
  };

  const openProductTour = () => {
    setProductTourStep(0);
    setShowProductTour(true);
  };

  const closeProductTour = () => {
    setShowProductTour(false);
    try {
      localStorage.setItem(PRODUCT_TOUR_SEEN_KEY, "1");
    } catch {
      // ignore — not critical if this doesn't persist
    }
  };

  const handleSwitchToProductList = () => {
    resetProductForm();
    setProductView("list");
  };

  const handleEditProduct = (product: Product) => {
    setEditProductId(product.id);
    setProductForm({
      name: product.name,
      price: product.price,
      currency: product.currency || "USD",
      image: product.image,
      category: product.category,
      description: product.description || "",
      gallery: product.gallery || [],
      productType: product.productType || undefined,
      colors: product.colors || [],
      sizes: product.sizes || [],
      materials: product.materials || [],
      variants: product.variants || [],
      sku: product.sku || "",
      salePrice: product.salePrice || "",
      saleStart: product.saleStart || "",
      saleEnd: product.saleEnd || "",
      saleTag: product.saleTag || "",
      isOutOfStock: product.isOutOfStock || false,
      isBlurBeforeBuy: product.isBlurBeforeBuy || false,
      isWrapBeforeBuy: product.isWrapBeforeBuy || false,
      displayArea: product.displayArea || "catalog",
      assignedSections: product.assignedSections || [],
      isVirtual: product.isVirtual || false,
      downloadFilePath: product.downloadFilePath || "",
      slug: product.slug || "",
      content: product.content || "",
      metaTitle: product.metaTitle || "",
      metaDescription: product.metaDescription || "",
      seoKeywords: product.seoKeywords || "",
      searchTags: product.searchTags || "",
      soldCount: product.soldCount,
      stockCount: product.stockCount,
      tagColors: product.tagColors || {},
      coinsReward: product.coinsReward,
      coinsPromoBonus: product.coinsPromoBonus,
      coinsPromoEnd: product.coinsPromoEnd || "",
      isChoice: product.isChoice || false,
      isSuperDeal: product.isSuperDeal || false,
      couponText: product.couponText || "",
    });
    setGalleryImageInput("");
    setDownloadFileUploadError("");
    setVariantDraft({ name: "", colorHex: "#c48a7a", size: "", image: "", price: "", sku: "" });
    setHasMultipleWeights((product.variants || []).length > 0);
    setExtraWeightRows([]);
    setShowWeightVariantModal(false);
    setProductView("form");
  };

  const handleDownloadFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file name later
    if (!file) return;

    setDownloadFileUploadError("");
    setIsUploadingDownloadFile(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `downloads/${Date.now()}_${safeName}`;
      const { error } = await supabase.storage.from(DOWNLOADS_BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;
      setProductForm((prev) => ({ ...prev, downloadFilePath: path }));
    } catch (err: any) {
      console.warn("Failed to upload download file:", err);
      setDownloadFileUploadError(
        err?.message || "Upload failed. Make sure the 'product-downloads' storage bucket exists."
      );
    } finally {
      setIsUploadingDownloadFile(false);
    }
  };

  const handleQuickChangeDisplayArea = async (product: Product, newArea: Product["displayArea"]) => {
    const updated = products.map((p) => (p.id === product.id ? { ...p, displayArea: newArea } : p));
    setProducts(updated);
    try {
      localStorage.setItem("sacred_store_products", JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("store_products_updated", { detail: updated }));
    } catch (e) {
      console.warn(e);
    }
    setNotification(`Updated "${product.name}" display area to ${newArea}.`);
    setTimeout(() => setNotification(null), 3000);

    try {
      if (!adminSession) throw new Error("Please log in again.");
      await adminDb.update("products", product.id, { display_area: newArea }, adminSession.token);
    } catch (e) {
      console.warn(e);
    }
  };

  // --- STOREFRONT SECTION HANDLERS ---
  const handleOpenCreateSectionModal = () => {
    setEditingSection(null);
    setSectionProductSearch("");
    const currentSections = storeSettings.sections || defaultSections;
    setSectionForm({
      id: `sec_${Date.now()}`,
      heading: "New Sacred Showcase",
      subheading: "Handcrafted spiritual collection",
      badge: "Curated",
      enabled: true,
      order: currentSections.length + 1,
      layout: {
        columns: 4,
        maxProducts: 8,
        showRating: true,
        showDescription: false,
      },
      productSource: {
        type: "all",
        selectedCategories: [],
        selectedProductIds: [],
        assignedArea: "featured",
      },
      showViewAll: true,
      viewAllCategory: "All",
    });
    setSectionModalOpen(true);
  };

  const handleOpenEditSectionModal = (section: StoreSection) => {
    setEditingSection(section);
    setSectionProductSearch("");
    setSectionForm({
      ...section,
      layout: { ...section.layout },
      productSource: {
        ...section.productSource,
        selectedCategories: [...(section.productSource.selectedCategories || [])],
        selectedProductIds: [...(section.productSource.selectedProductIds || [])],
      },
    });
    setSectionModalOpen(true);
  };

  const handleSaveSection = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!sectionForm.heading.trim()) {
      setNotification("Please provide a heading for this section.");
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    const currentSections = storeSettings.sections || defaultSections;
    let updatedSections: StoreSection[];

    if (editingSection) {
      updatedSections = currentSections.map((s) => (s.id === editingSection.id ? sectionForm : s));
    } else {
      updatedSections = [...currentSections, sectionForm];
    }

    const updatedSettings: StoreSettings = {
      ...storeSettings,
      sections: updatedSections,
    };

    saveStoreSettings(updatedSettings);
    setStoreSettings(updatedSettings);
    setSectionModalOpen(false);
    setNotification(`Section "${sectionForm.heading}" saved successfully.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleToggleSectionEnabled = (sectionId: string) => {
    const currentSections = storeSettings.sections || defaultSections;
    const updatedSections = currentSections.map((s) =>
      s.id === sectionId ? { ...s, enabled: !s.enabled } : s
    );
    const updatedSettings = { ...storeSettings, sections: updatedSections };
    saveStoreSettings(updatedSettings);
    setStoreSettings(updatedSettings);
    const toggled = updatedSections.find((s) => s.id === sectionId);
    setNotification(`Section "${toggled?.heading}" is now ${toggled?.enabled ? "visible" : "hidden"}.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleMoveSection = (index: number, direction: "up" | "down") => {
    const currentSections = [...(storeSettings.sections || defaultSections)];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentSections.length) return;

    const temp = currentSections[index];
    currentSections[index] = currentSections[targetIndex];
    currentSections[targetIndex] = temp;

    const reordered = currentSections.map((s, idx) => ({ ...s, order: idx + 1 }));
    const updatedSettings = { ...storeSettings, sections: reordered };
    saveStoreSettings(updatedSettings);
    setStoreSettings(updatedSettings);
    setNotification("Section order updated.");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteSection = (sectionId: string) => {
    const currentSections = storeSettings.sections || defaultSections;
    const toDelete = currentSections.find((s) => s.id === sectionId);
    if (!toDelete) return;

    const filtered = currentSections.filter((s) => s.id !== sectionId);
    const reordered = filtered.map((s, idx) => ({ ...s, order: idx + 1 }));
    const updatedSettings = { ...storeSettings, sections: reordered };
    saveStoreSettings(updatedSettings);
    setStoreSettings(updatedSettings);
    setNotification(`Section "${toDelete.heading}" deleted.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDuplicateSection = (section: StoreSection) => {
    const currentSections = storeSettings.sections || defaultSections;
    const duplicated: StoreSection = {
      ...section,
      id: `sec_${Date.now()}`,
      heading: `${section.heading} (Copy)`,
      order: currentSections.length + 1,
      layout: { ...section.layout },
      productSource: {
        ...section.productSource,
        selectedCategories: [...(section.productSource.selectedCategories || [])],
        selectedProductIds: [...(section.productSource.selectedProductIds || [])],
      },
    };
    const updatedSections = [...currentSections, duplicated];
    const updatedSettings = { ...storeSettings, sections: updatedSections };
    saveStoreSettings(updatedSettings);
    setStoreSettings(updatedSettings);
    setNotification(`Duplicated section "${section.heading}".`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteProduct = (id: string) => {
    setDeleteDialog({ isOpen: true, type: 'product', id, message: 'Are you sure you want to delete this product?' });
  };

  const executeDeleteProduct = async (id: string) => {
    // Update local state and localStorage first
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    try {
      localStorage.setItem("sacred_store_products", JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("store_products_updated", { detail: updated }));
    } catch (e) {
      console.warn(e);
    }

    try {
      if (!adminSession) throw new Error("Please log in again.");
      await adminDb.remove("products", id, adminSession.token);
    } catch (e: any) {
      console.warn("Error deleting product from Supabase: " + (e.message || "Unknown error"));
    }
    setNotification("Product deleted successfully.");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleToggleProductStock = async (product: Product) => {
    const nextStock = !product.isOutOfStock;
    const updated = products.map((p) =>
      p.id === product.id ? { ...p, isOutOfStock: nextStock } : p
    );
    setProducts(updated);
    try {
      localStorage.setItem("sacred_store_products", JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("store_products_updated", { detail: updated }));
    } catch (e) {
      console.warn(e);
    }
    try {
      if (!adminSession) throw new Error("Please log in again.");
      await adminDb.update("products", product.id, { is_out_of_stock: nextStock }, adminSession.token);
    } catch (e) {
      console.warn(e);
    }
    setNotification(`Product "${product.name}" marked as ${nextStock ? "Out of Stock" : "In Stock"}.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleAddGalleryImage = () => {
    const url = galleryImageInput.trim();
    if (!url) return;
    setProductForm((prev) => ({ ...prev, gallery: [...(prev.gallery || []), url] }));
    setGalleryImageInput("");
  };

  const handleRemoveGalleryImage = (index: number) => {
    setProductForm((prev) => ({
      ...prev,
      gallery: (prev.gallery || []).filter((_, i) => i !== index),
    }));
  };

  /** Mirrors WooCommerce's variable-product behavior: the base Price becomes a read-only
   *  "from" price — the lowest variant price — once variants exist, so catalog/listing cards
   *  (which read the base `price` field) show a sensible starting price automatically. */
  const syncBasePriceFromVariants = (variants: ProductVariantOption[]) => {
    const amounts = variants.map((v) => parsePriceNumber(v.price)).filter((n): n is number => n !== null);
    if (amounts.length === 0) return;
    setProductForm((prev) => ({ ...prev, price: formatPrice(Math.min(...amounts), prev.currency) }));
  };

  const addExtraWeightRow = () =>
    setExtraWeightRows((prev) => [...prev, { name: "", colorHex: "#c48a7a", size: "", price: "" }]);

  const updateExtraWeightRow = (index: number, field: "name" | "colorHex" | "size" | "price", value: string) =>
    setExtraWeightRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  const removeExtraWeightRow = (index: number) =>
    setExtraWeightRows((prev) => prev.filter((_, i) => i !== index));

  const closeWeightVariantModal = () => {
    setShowWeightVariantModal(false);
    // Only drop back to "No" if nothing has actually been saved yet
    setHasMultipleWeights((productForm.variants || []).length > 0);
    setExtraWeightRows([]);
  };

  const handleAddVariant = () => {
    const isWeighted = productForm.productType === "Herbs" || productForm.productType === "Cosmetics";

    if (isWeighted) {
      const newVariants: ProductVariantOption[] = [];
      extraWeightRows.forEach((row) => {
        const rowName = row.name.trim();
        const rowSize = row.size.trim();
        const rowPrice = row.price.trim();
        if (rowSize && rowPrice) {
          newVariants.push({
            name: rowName || undefined,
            colorHex: rowName ? row.colorHex : undefined,
            size: rowSize,
            price: rowPrice,
          });
        }
      });
      if (newVariants.length === 0) return;
      const updatedVariants = [...(productForm.variants || []), ...newVariants];
      setProductForm((prev) => ({ ...prev, variants: updatedVariants }));
      syncBasePriceFromVariants(updatedVariants);
      setExtraWeightRows([]);
      setShowWeightVariantModal(false);
      return;
    }

    const name = variantDraft.name.trim();
    const size = variantDraft.size.trim();
    const image = variantDraft.image.trim();
    if (!name && !size) return;
    const newVariant: ProductVariantOption = {
      name: name || undefined,
      colorHex: name ? variantDraft.colorHex : undefined,
      size: size || undefined,
      image: image || undefined,
    };
    const updatedVariants = [...(productForm.variants || []), newVariant];
    setProductForm((prev) => ({ ...prev, variants: updatedVariants }));
    setVariantDraft({ name: "", colorHex: "#c48a7a", size: "", image: "", price: "", sku: "" });
  };

  const handleRemoveVariant = (index: number) => {
    const updatedVariants = (productForm.variants || []).filter((_, i) => i !== index);
    setProductForm((prev) => ({ ...prev, variants: updatedVariants }));
    if (updatedVariants.length > 0) syncBasePriceFromVariants(updatedVariants);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProduct(true);

    const buildProduct = (id: string): Product => ({
      id,
      name: productForm.name,
      price: productForm.price,
      currency: productForm.currency || "USD",
      image: productForm.image,
      category: productForm.category,
      description: productForm.description,
      gallery: productForm.gallery || [],
      productType: productForm.productType || undefined,
      colors: productForm.colors || [],
      sizes: productForm.sizes || [],
      materials: productForm.materials || [],
      variants: productForm.variants || [],
      sku: productForm.sku,
      salePrice: productForm.salePrice,
      saleStart: productForm.saleStart,
      saleEnd: productForm.saleEnd,
      saleTag: productForm.saleTag || "",
      isOutOfStock: productForm.isOutOfStock,
      isBlurBeforeBuy: productForm.isBlurBeforeBuy,
      isWrapBeforeBuy: productForm.isWrapBeforeBuy,
      displayArea: productForm.displayArea || "catalog",
      assignedSections: productForm.assignedSections || [],
      isVirtual: productForm.isVirtual || false,
      downloadFilePath: productForm.downloadFilePath || "",
      slug: productForm.slug || slugify(productForm.name),
      content: productForm.content || "",
      metaTitle: productForm.metaTitle || "",
      metaDescription: productForm.metaDescription || "",
      seoKeywords: productForm.seoKeywords || "",
      searchTags: productForm.searchTags || "",
      soldCount: typeof productForm.soldCount === "number" ? productForm.soldCount : undefined,
      stockCount: typeof productForm.stockCount === "number" ? productForm.stockCount : undefined,
      tagColors: productForm.tagColors || {},
      coinsReward: typeof productForm.coinsReward === "number" ? productForm.coinsReward : undefined,
      coinsPromoBonus: typeof productForm.coinsPromoBonus === "number" ? productForm.coinsPromoBonus : undefined,
      coinsPromoEnd: productForm.coinsPromoEnd || undefined,
      isChoice: productForm.isChoice || false,
      isSuperDeal: productForm.isSuperDeal || false,
      couponText: productForm.couponText || "",
      // Rating & review count are aggregated from customer reviews (see the Product Reviews
      // tab) — carried over as-is so saving the product form never clobbers them.
      rating: products.find((p) => p.id === editProductId)?.rating,
      reviewCount: products.find((p) => p.id === editProductId)?.reviewCount,
    });

    // Map camelCase to snake_case for Supabase
    const payload = {
      name: productForm.name,
      price: productForm.price,
      currency: productForm.currency || "USD",
      image: productForm.image,
      category: productForm.category,
      description: productForm.description,
      gallery: productForm.gallery || [],
      product_type: productForm.productType || null,
      colors: productForm.colors || [],
      sizes: productForm.sizes || [],
      materials: productForm.materials || [],
      variants: productForm.variants || [],
      sku: productForm.sku,
      sale_price: productForm.salePrice,
      sale_start: productForm.saleStart,
      sale_end: productForm.saleEnd,
      sale_tag: productForm.saleTag || "",
      is_out_of_stock: productForm.isOutOfStock,
      is_blur_before_buy: productForm.isBlurBeforeBuy,
      is_wrap_before_buy: productForm.isWrapBeforeBuy,
      display_area: productForm.displayArea || "catalog",
      assigned_sections: productForm.assignedSections || [],
      is_virtual: productForm.isVirtual || false,
      download_file_path: productForm.downloadFilePath || null,
      slug: productForm.slug || slugify(productForm.name),
      content: productForm.content || "",
      meta_title: productForm.metaTitle || "",
      meta_description: productForm.metaDescription || "",
      seo_keywords: productForm.seoKeywords || "",
      search_tags: productForm.searchTags || "",
      sold_count: typeof productForm.soldCount === "number" ? productForm.soldCount : null,
      stock_count: typeof productForm.stockCount === "number" ? productForm.stockCount : null,
      tag_colors: productForm.tagColors || {},
      coins_reward: typeof productForm.coinsReward === "number" ? productForm.coinsReward : 0,
      coins_promo_bonus: typeof productForm.coinsPromoBonus === "number" ? productForm.coinsPromoBonus : null,
      coins_promo_end: productForm.coinsPromoEnd || null,
      is_choice: productForm.isChoice || false,
      is_super_deal: productForm.isSuperDeal || false,
      coupon_text: productForm.couponText || "",
    };

    let error;
    // The id actually assigned to this row in the database — may end up different
    // from `editProductId` below (see the fallback-insert cases), so local state and
    // future edits always track the real row instead of a dangling local-only id.
    let savedId = editProductId || "";
    // `products.id` is a `uuid` column. Any product that only ever existed in this
    // browser's local-storage/static fallback copy (bundled demo data's "1", "2", …,
    // or one created by this very form before this fix shipped — it used to hand out
    // `prod_<timestamp>` ids that were never written to Supabase) carries an id that
    // isn't a valid uuid. Matching `.eq("id", ...)` against a uuid column with such a
    // value throws a cast error straight out of the update call, before we'd even get
    // to check "did this match a row" — so those ids must skip the update attempt
    // entirely and go straight to insert, where Postgres assigns a real uuid.
    const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
    try {
      if (!adminSession) throw new Error("Please log in again.");
      if (editProductId && isUuid(editProductId)) {
        // `.update()` alone doesn't fail and reports no error when the id matches zero
        // rows — which happens for a real-looking uuid that was deleted from (or never
        // made it into) the table, e.g. a row added while Supabase was unreachable.
        // That silently "succeeded" while writing nothing, which is exactly what made
        // edits look saved but never persist. The returned rows let us see how many the
        // update actually touched so we can insert it instead when it was zero.
        const { data: updatedRows } = await adminDb.update("products", editProductId, payload, adminSession.token);
        if (!updatedRows || updatedRows.length === 0) {
          const { data: insertedRows } = await adminDb.insert("products", [payload], adminSession.token);
          if (insertedRows && insertedRows[0]) {
            savedId = insertedRows[0].id;
          }
        }
      } else {
        const { data: insertedRows } = await adminDb.insert("products", [payload], adminSession.token);
        if (insertedRows && insertedRows[0]) {
          savedId = insertedRows[0].id;
        }
      }
    } catch (err: any) {
      error = err;
    }

    if (error) {
      console.warn("Supabase sync warning for product:", error);
      // Flags the "products" table in the Database Setup tab's missing-table banner when
      // this is a schema mismatch (e.g. a column the form writes to that the live table
      // doesn't have yet), the same way every other table's save errors already do.
      checkTableError(error, "products");
      setErrorNotification(
        `Failed to save "${productForm.name}" to the database: ${error.message || "Unknown error"}. Your change is only visible in this browser until this is fixed — check the Database Setup tab.`
      );
      setIsSavingProduct(false);
      setTimeout(() => setErrorNotification(null), 8000);
      return;
    }

    if (!savedId) {
      // Should only happen if the insert succeeded but somehow returned no row
      // (e.g. a stricter RLS select policy) — fall back to a local-only id so the
      // admin at least sees their change, rather than silently dropping it.
      savedId = `prod_${Date.now()}`;
    }
    const newProduct = buildProduct(savedId);

    // Only reflect the change locally once the database write actually succeeds,
    // so the admin's own product list can't disagree with the database the way
    // every other page reads it.
    const updatedList: Product[] = editProductId
      ? products.map((p) => (p.id === editProductId ? newProduct : p))
      : [newProduct, ...products];
    setProducts(updatedList);
    try {
      localStorage.setItem("sacred_store_products", JSON.stringify(updatedList));
      window.dispatchEvent(new CustomEvent("store_products_updated", { detail: updatedList }));
    } catch (e) {
      console.warn(e);
    }

    const successMessage = editProductId
      ? "Product updated successfully!"
      : "Product created successfully!";
    setNotification(successMessage);

    // Switch view immediately
    handleSwitchToProductList();
    setIsSavingProduct(false);

    // Clear notification after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // --- CATEGORY HANDLERS ---
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: "",
      image: "https://images.unsplash.com/photo-1615486511262-c7b5c7f4297e?q=80&w=400&auto=format&fit=crop",
      subtitle: "Curated Blessed Items",
      isPopular: true,
    });
    setCategoryModalOpen(true);
  };

  const handleEditCategory = (cat: StoreCategory) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      image: cat.image,
      subtitle: cat.subtitle,
      isPopular: cat.isPopular ?? true,
    });
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;

    const currentCats = storeSettings.categories && storeSettings.categories.length > 0
      ? storeSettings.categories
      : defaultCategories;

    let updatedCategories: StoreCategory[];
    if (editingCategory) {
      updatedCategories = currentCats.map((c) =>
        c.id === editingCategory.id ? { ...editingCategory, ...categoryForm } : c
      );
      setNotification(`Category "${categoryForm.name}" updated successfully!`);
    } else {
      const newCat: StoreCategory = {
        id: categoryForm.name.toLowerCase().replace(/[^a-z0-9]/g, "_") + "_" + Date.now(),
        ...categoryForm,
      };
      updatedCategories = [...currentCats, newCat];
      setNotification(`Category "${categoryForm.name}" created successfully!`);
    }

    const updatedSettings = { ...storeSettings, categories: updatedCategories };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setCategoryModalOpen(false);
    setEditingCategory(null);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteCategory = (catId: string, catName: string) => {
    if (!window.confirm(`Are you sure you want to delete the "${catName}" category?`)) return;
    const currentCats = storeSettings.categories && storeSettings.categories.length > 0
      ? storeSettings.categories
      : defaultCategories;
    const updatedCategories = currentCats.filter((c) => c.id !== catId);
    const updatedSettings = { ...storeSettings, categories: updatedCategories };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setNotification(`Category "${catName}" removed.`);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleTogglePopularCategory = (catId: string) => {
    const currentCats = storeSettings.categories && storeSettings.categories.length > 0
      ? storeSettings.categories
      : defaultCategories;
    const updatedCategories = currentCats.map((c) =>
      c.id === catId ? { ...c, isPopular: !c.isPopular } : c
    );
    const updatedSettings = { ...storeSettings, categories: updatedCategories };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setNotification("Popular categories showcase updated!");
    setTimeout(() => setNotification(null), 2500);
  };

  const handleAddProductForCategory = (categoryName: string) => {
    setProductForm({
      name: "",
      price: "",
      currency: "USD",
      image: "",
      category: categoryName,
      description: "",
      gallery: [],
      colors: [],
      sizes: [],
      sku: "",
      salePrice: "",
      saleStart: "",
      saleEnd: "",
      isOutOfStock: false,
      isBlurBeforeBuy: false,
      isWrapBeforeBuy: false,
    });
    setEditProductId(null);
    setProductSubTab("inventory");
    setProductView("form");
  };

  // --- COUNTER & FLASH DEAL HANDLERS ---
  const handleSaveCounterSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedSettings: StoreSettings = {
      ...storeSettings,
      flashDeal: { ...counterForm },
    };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setNotification("Flash Deal & Countdown Counter saved successfully!");
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSaveCountdowns = (newCountdowns: ProductCountdown[]) => {
    const updatedSettings: StoreSettings = {
      ...storeSettings,
      productCountdowns: newCountdowns,
    };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setNotification("Product countdown timers and section positions saved successfully!");
    setTimeout(() => setNotification(null), 3000);
  };

  // --- PAGE CONTENT & BANNERS HANDLERS ---
  const handleSavePageSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedSettings: StoreSettings = {
      ...storeSettings,
      announcement: { ...pageSettingsForm.announcement },
      hero: { ...pageSettingsForm.hero },
      trustPillars: [...pageSettingsForm.trustPillars] as [
        { title: string; desc: string },
        { title: string; desc: string },
        { title: string; desc: string },
      ],
      promoBanners: {
        banner1: { ...pageSettingsForm.promoBanners.banner1 },
        banner2: { ...pageSettingsForm.promoBanners.banner2 },
      },
      testimonial: { ...pageSettingsForm.testimonial },
      newsletter: { ...pageSettingsForm.newsletter },
    };
    setStoreSettings(updatedSettings);
    saveStoreSettings(updatedSettings);
    setNotification("Store Page Banners & Content saved successfully!");
    setTimeout(() => setNotification(null), 3000);
  };

  // --- COUPON HANDLERS ---
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const payload = {
      code: couponForm.code.toUpperCase(),
      discount_percent: parseInt(couponForm.percent),
      product_id: couponForm.productId === "all" ? null : couponForm.productId,
    };

    try {
      if (!adminSession) throw new Error("Please log in again.");
      await adminDb.insert("coupons", [payload], adminSession.token);
      setNotification("Coupon created successfully!");
      setCouponForm({ code: "", percent: "", productId: "all" });
      await fetchCoupons();
      setTimeout(() => setNotification(null), 3000);
    } catch (error: any) {
      console.warn("Coupon Error:", error);
      checkTableError(error, "coupons");
      console.warn(
        "Failed to save coupon. " +
          (checkTableError(error, "coupons")
            ? "The Coupons table is missing. Go to Database Setup tab."
            : error.message),
      );
    }
    setIsLoading(false);
  };

  const handleDeleteCoupon = (id: string) => {
    setDeleteDialog({ isOpen: true, type: 'coupon', id, message: 'Delete this coupon?' });
  };

  const executeDeleteCoupon = async (id: string) => {
    try {
      if (!adminSession) throw new Error("Please log in again.");
      await adminDb.remove("coupons", id, adminSession.token);
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      setNotification("Coupon deleted successfully!");
      setTimeout(() => setNotification(null), 3000);
    } catch (e) {
      console.warn(e);
    }
  };

  if (!isAuthenticated) {
    // Still checking whether admin_users exists / has rows — avoid flashing
    // the wrong form (login vs. first-run owner setup) before we know.
    if (!adminBootstrapChecked) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-spirit-50 px-4">
          <Loader2 className="w-8 h-8 text-spirit-400 animate-spin" />
        </div>
      );
    }

    if (adminUsersTableMissing) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-spirit-50 px-4 py-10">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-xl w-full border border-amber-200 text-center">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-spirit-900">One-time setup needed</h2>
            <p className="text-gray-500 text-sm mt-2 mb-5">
              The <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">admin_users</code> table doesn't exist
              yet. Paste this once into your Supabase SQL editor, then reload this page.
            </p>
            <div className="relative text-left">
              <pre className="bg-gray-900 text-emerald-300 text-[11px] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap max-h-72">
                {ADMIN_USERS_TABLE_SQL}
              </pre>
              <button
                onClick={copySetupSql}
                className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
              >
                <Copy size={13} /> {sqlCopied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="text-center mt-6">
              <Link to="/" className="text-spirit-600 hover:text-spirit-800 text-sm font-medium transition">
                &larr; Return to Website
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (needsOwnerSetup) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-spirit-50 px-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full border border-spirit-100">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-spirit-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-8 h-8 text-spirit-600" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-spirit-900">Create Your Owner Account</h2>
              <p className="text-gray-500 text-sm">
                No admin account exists yet. Set up the Owner account — it will have full access and can invite other
                admins later.
              </p>
            </div>
            <form onSubmit={handleCreateOwnerAccount} className="space-y-5">
              {loginError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {loginError}
                </div>
              )}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  placeholder="At least 8 characters"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                />
              </div>
              <div className="space-y-4">
                <button
                  disabled={loginLoading}
                  className="w-full bg-spirit-900 text-white font-bold py-3 rounded-lg hover:bg-spirit-800 transition disabled:opacity-50"
                >
                  {loginLoading ? "Creating..." : "Create Owner Account"}
                </button>
                <div className="text-center">
                  <Link to="/" className="text-spirit-600 hover:text-spirit-800 text-sm font-medium transition">
                    &larr; Return to Website
                  </Link>
                </div>
              </div>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-spirit-50 px-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full border border-spirit-100">
          <div className="text-center mb-8">
            <div className="inline-block bg-black rounded-xl px-5 py-3 mb-4">
              <img
                src="/logo.png"
                alt="Improveaura Logo"
                className="h-9"
              />
            </div>
            <h2 className="text-2xl font-serif font-bold text-spirit-900">
              Admin Portal
            </h2>
            <p className="text-gray-500 text-sm">
              Please login to manage the sanctuary.
            </p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            {loginError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {loginError}
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showLoginPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-11 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-spirit-600 transition"
                  aria-label={showLoginPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showLoginPassword ? <EyeOffIcon size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="space-y-4">
              <button
                disabled={loginLoading}
                className="w-full bg-spirit-900 text-white font-bold py-3 rounded-lg hover:bg-spirit-800 transition disabled:opacity-50"
              >
                {loginLoading ? "Signing in..." : "Access Dashboard"}
              </button>
              <div className="text-center">
                <Link
                  to="/"
                  className="text-spirit-600 hover:text-spirit-800 text-sm font-medium transition"
                >
                  &larr; Return to Website
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const getSqlSetupInstructions = (tableName: string) => {
    if (
      tableName === "products" ||
      tableName === "coupons" ||
      tableName === "testimonials" ||
      tableName === "faqs" ||
      tableName === "reviews" ||
      tableName === "wishlists" ||
      tableName === "dashboardPrograms" ||
      tableName === "noorCoins" ||
      tableName === "admin_users" ||
      tableName === "nav_menu_items" ||
      tableName === "analytics_events" ||
      tableName === "all"
    ) {
      const prodSql = `-- 1. PRODUCTS TABLE SETUP
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  price text not null,
  image text not null,
  category text not null,
  description text,
  sku text,
  sale_price text,
  sale_start text,
  sale_end text,
  is_out_of_stock boolean default false,
  is_blur_before_buy boolean default false,
  is_wrap_before_buy boolean default false
);

-- Add columns if table exists but columns do not
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists sale_price text;
alter table public.products add column if not exists sale_start text;
alter table public.products add column if not exists sale_end text;
alter table public.products add column if not exists sale_tag text;
alter table public.products add column if not exists gallery jsonb default '[]'::jsonb;
alter table public.products add column if not exists is_out_of_stock boolean default false;
alter table public.products add column if not exists is_blur_before_buy boolean default false;
alter table public.products add column if not exists is_wrap_before_buy boolean default false;
alter table public.products add column if not exists slug text;
alter table public.products add column if not exists content text;
alter table public.products add column if not exists meta_title text;
alter table public.products add column if not exists meta_description text;
alter table public.products add column if not exists seo_keywords text;
alter table public.products add column if not exists search_tags text;
alter table public.products add column if not exists currency text default 'USD';
alter table public.products add column if not exists colors jsonb default '[]'::jsonb;
alter table public.products add column if not exists sizes jsonb default '[]'::jsonb;
alter table public.products add column if not exists product_type text;
alter table public.products add column if not exists materials jsonb default '[]'::jsonb;
alter table public.products add column if not exists variants jsonb default '[]'::jsonb;
alter table public.products add column if not exists brand text;
alter table public.products add column if not exists is_choice boolean default false;
alter table public.products add column if not exists is_super_deal boolean default false;
alter table public.products add column if not exists coupon_text text;
alter table public.products add column if not exists rating numeric;
alter table public.products add column if not exists review_count int default 0;
alter table public.products add column if not exists sold_count int default 0;
alter table public.products add column if not exists stock_count int;
alter table public.products add column if not exists tag_colors jsonb default '{}'::jsonb;
alter table public.products add column if not exists display_area text default 'catalog';
alter table public.products add column if not exists assigned_sections jsonb default '[]'::jsonb;
alter table public.products add column if not exists is_virtual boolean default false;
alter table public.products add column if not exists download_file_path text;
alter table public.products add column if not exists coins_reward int default 0;
alter table public.products add column if not exists coins_promo_bonus int;
alter table public.products add column if not exists coins_promo_end timestamp with time zone;

-- Enable RLS for Products (Drop first to avoid duplication errors)
alter table public.products enable row level security;
drop policy if exists "Enable all access for all users" on public.products;
create policy "Enable all access for all users" on public.products for all using (true) with check (true);
`;

      const servicesSql = `
-- 5. SERVICE CATEGORIES TABLE SETUP
create table if not exists public.service_categories (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  description text,
  image_url text,
  related_products jsonb default '[]'::jsonb,
  related_articles jsonb default '[]'::jsonb,
  page_extras jsonb default '{}'::jsonb
);

-- Add columns if table exists but columns do not
alter table public.service_categories add column if not exists related_products jsonb default '[]'::jsonb;
alter table public.service_categories add column if not exists related_articles jsonb default '[]'::jsonb;
alter table public.service_categories add column if not exists page_extras jsonb default '{}'::jsonb;

alter table public.service_categories enable row level security;
drop policy if exists "Enable all access for all users" on public.service_categories;
create policy "Enable all access for all users" on public.service_categories for all using (true) with check (true);

-- 5B. SPIRITUAL SERVICES TABLE SETUP (With full rich content, pricing, procedures)
create table if not exists public.services (
  id text primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  slug text,
  description text,
  content text,
  category text,
  category_id uuid references public.service_categories(id) on delete set null,
  icon text,
  image_url text,
  price text,
  duration text,
  features jsonb default '[]'::jsonb,
  status text default 'active'
);

alter table public.services enable row level security;
drop policy if exists "Enable all access for all users" on public.services;
create policy "Enable all access for all users" on public.services for all using (true) with check (true);
`;

      const couponsSql = `
-- 4. COUPONS TABLE SETUP
create table if not exists public.coupons (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  code text not null,
  discount_percent numeric not null,
  product_id uuid references public.products(id) on delete cascade
);
-- Enable RLS for Coupons
alter table public.coupons enable row level security;
drop policy if exists "Enable all access for all users" on public.coupons;
create policy "Enable all access for all users" on public.coupons for all using (true) with check (true);

-- RELOAD SCHEMA CACHE (Critical for Foreign Keys)
NOTIFY pgrst, 'reload schema';
`;

      const testimonialsSql = `
-- 6. TESTIMONIALS / HAPPY CLIENTS TABLE SETUP
create table if not exists public.testimonials (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  role text,
  location text,
  image_url text,
  service text,
  quote text not null,
  rating int default 5,
  status text default 'pending'
);
-- Enable RLS for Testimonials (Drop first to avoid duplication errors)
alter table public.testimonials enable row level security;
drop policy if exists "Enable all access for all users" on public.testimonials;
create policy "Enable all access for all users" on public.testimonials for all using (true) with check (true);
`;

      const faqsSql = `
-- 7. FAQS TABLE SETUP
create table if not exists public.faqs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  question text not null,
  answer text not null,
  show_on_faq_page boolean default true,
  show_on_store_page boolean default false,
  product_scope text default 'none',
  product_ids jsonb default '[]'::jsonb,
  order_index int default 0,
  status text default 'active'
);
-- Enable RLS for FAQs (Drop first to avoid duplication errors)
alter table public.faqs enable row level security;
drop policy if exists "Enable all access for all users" on public.faqs;
create policy "Enable all access for all users" on public.faqs for all using (true) with check (true);
`;

      const reviewsSql = `
-- 8. PRODUCT REVIEWS TABLE SETUP
create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  product_id text not null,
  customer_name text not null,
  customer_email text,
  rating int not null default 5,
  comment text not null,
  status text default 'visible'
);
-- Enable RLS for Reviews (Drop first to avoid duplication errors)
alter table public.reviews enable row level security;
drop policy if exists "Enable all access for all users" on public.reviews;
create policy "Enable all access for all users" on public.reviews for all using (true) with check (true);
`;

      const analyticsEventsSql = `
-- TRAFFIC ANALYTICS TABLE SETUP (first-party pageview tracking)
create table if not exists public.analytics_events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  path text,
  referrer text,
  source text,
  source_category text,
  device text,
  browser text,
  os text,
  is_bot boolean default false,
  visitor_id text,
  session_id text,
  user_agent text
);
-- Enable RLS for Analytics Events (Drop first to avoid duplication errors)
alter table public.analytics_events enable row level security;
drop policy if exists "Enable all access for all users" on public.analytics_events;
create policy "Enable all access for all users" on public.analytics_events for all using (true) with check (true);
create index if not exists analytics_events_created_at_idx on public.analytics_events (created_at desc);
`;

      const wishlistsSql = `
-- 9. USER WISHLISTS TABLE SETUP (customer dashboard)
create table if not exists public.wishlists (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  product_id text not null,
  unique (user_id, product_id)
);
-- Enable RLS for Wishlists (Drop first to avoid duplication errors)
alter table public.wishlists enable row level security;
drop policy if exists "Enable all access for all users" on public.wishlists;
create policy "Enable all access for all users" on public.wishlists for all using (true) with check (true);
`;

      const dashboardProgramsSql = `
-- 10. CUSTOMER DASHBOARD SPIRITUAL PROGRAMS (3-Day Dua Program, Friday Wazifa, Muraqba)
create table if not exists public.dua_program_enrollments (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null unique,
  enrolled_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.dua_program_enrollments enable row level security;
drop policy if exists "Enable all access for all users" on public.dua_program_enrollments;
create policy "Enable all access for all users" on public.dua_program_enrollments for all using (true) with check (true);

create table if not exists public.wazifa_submissions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  wazifa_count int not null
);
alter table public.wazifa_submissions enable row level security;
drop policy if exists "Enable all access for all users" on public.wazifa_submissions;
create policy "Enable all access for all users" on public.wazifa_submissions for all using (true) with check (true);

create table if not exists public.muraqba_sessions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  session_name text
);
alter table public.muraqba_sessions enable row level security;
drop policy if exists "Enable all access for all users" on public.muraqba_sessions;
create policy "Enable all access for all users" on public.muraqba_sessions for all using (true) with check (true);
`;

      const noorCoinsSql = `
-- 11. NOOR COINS (reward wallet): per-currency conversion rate + the earn/redeem ledger
create table if not exists public.coin_settings (
  currency text primary key,
  coin_value numeric not null default 1
);
alter table public.coin_settings enable row level security;
drop policy if exists "Enable all access for all users" on public.coin_settings;
create policy "Enable all access for all users" on public.coin_settings for all using (true) with check (true);

create table if not exists public.noor_coin_ledger (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  order_id uuid,
  type text not null check (type in ('earn', 'redeem', 'adjust')),
  amount int not null,
  note text
);
alter table public.noor_coin_ledger enable row level security;
drop policy if exists "Enable all access for all users" on public.noor_coin_ledger;
create policy "Enable all access for all users" on public.noor_coin_ledger for all using (true) with check (true);
`;

      const storageSql = `
-- 12. STORAGE BUCKET for virtual/digital product downloads (private, served via signed URLs)
insert into storage.buckets (id, name, public)
values ('product-downloads', 'product-downloads', false)
on conflict (id) do nothing;

drop policy if exists "Enable all access for all users" on storage.objects;
create policy "Enable all access for all users" on storage.objects for all
  using (bucket_id = 'product-downloads')
  with check (bucket_id = 'product-downloads');

-- 13. SOCIAL MEDIA LINKS (Settings > Social Links)
-- No new table needed — this reuses the "posts" table created above (step 3),
-- stored as a single row with category = '_social_links_'. As long as the
-- posts table from step 3 has been created, there is nothing else to run.
`;

      if (tableName === "testimonials") return testimonialsSql;
      if (tableName === "faqs") return faqsSql;
      if (tableName === "coupons") return couponsSql;
      if (tableName === "reviews") return reviewsSql;
      if (tableName === "wishlists") return wishlistsSql;
      if (tableName === "dashboardPrograms") return dashboardProgramsSql;
      if (tableName === "noorCoins") return noorCoinsSql;
      if (tableName === "admin_users") return ADMIN_USERS_TABLE_SQL;
      if (tableName === "nav_menu_items") return NAV_MENU_ITEMS_TABLE_SQL;
      if (tableName === "analytics_events") return analyticsEventsSql;
      if (tableName !== "all") return prodSql;

      const ordersSql = `
-- 2. ORDERS TABLE SETUP
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid,
  items jsonb,
  total numeric,
  status text
);
alter table public.orders add column if not exists coins_redeemed int default 0;
alter table public.orders add column if not exists coins_earned int default 0;
-- Enable RLS for Orders (Drop first to avoid duplication errors)
alter table public.orders enable row level security;
drop policy if exists "Enable all access for all users" on public.orders;
create policy "Enable all access for all users" on public.orders for all using (true) with check (true);
`;
      const postsSql = `
-- 3. BLOG POSTS TABLE SETUP
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  excerpt text,
  content text,
  author text,
  image_url text,
  category text,
  status text default 'draft',
  date text,
  is_latest boolean default false,
  related_ids text[]
);
alter table public.posts add column if not exists slug text;
create unique index if not exists posts_slug_idx on public.posts (slug) where slug is not null;
-- Enable RLS for Posts (Drop first to avoid duplication errors)
alter table public.posts enable row level security;
drop policy if exists "Enable all access for all users" on public.posts;
create policy "Enable all access for all users" on public.posts for all using (true) with check (true);`;

      return prodSql + ordersSql + postsSql + couponsSql + servicesSql + testimonialsSql + faqsSql + reviewsSql + wishlistsSql + dashboardProgramsSql + noorCoinsSql + storageSql + "\n" + ADMIN_USERS_TABLE_SQL + "\n" + NAV_MENU_ITEMS_TABLE_SQL + "\n" + analyticsEventsSql;
    }
    return "";
  };

  // WooCommerce-style variable pricing: once a product has variant combinations, its base
  // Price becomes a read-only "from" price computed from them, rather than a manual entry.
  const variantPriceAmounts = (productForm.variants || [])
    .map((v) => parsePriceNumber(v.price))
    .filter((n): n is number => n !== null);
  const hasPricedVariants = variantPriceAmounts.length > 0;
  const minVariantPrice = hasPricedVariants ? Math.min(...variantPriceAmounts) : null;
  const maxVariantPrice = hasPricedVariants ? Math.max(...variantPriceAmounts) : null;

  // One background + text color picker pair for a single badge (Choice/Sale/Sold/Stock/Discount),
  // with a live preview and a reset-to-default button — shared by every row in the "Badge Colors" box below.
  const renderTagColorField = (label: string, bgKey: keyof ProductTagColors, textKey: keyof ProductTagColors) => {
    const bgValue = productForm.tagColors?.[bgKey] || DEFAULT_TAG_COLORS[bgKey];
    const textValue = productForm.tagColors?.[textKey] || DEFAULT_TAG_COLORS[textKey];
    const isOverridden = !!(productForm.tagColors?.[bgKey] || productForm.tagColors?.[textKey]);
    return (
      <div className="space-y-1.5" key={label}>
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-gray-500 uppercase">{label}</p>
          {isOverridden && (
            <button
              type="button"
              onClick={() => {
                const next = { ...(productForm.tagColors || {}) };
                delete next[bgKey];
                delete next[textKey];
                setProductForm({ ...productForm, tagColors: next });
              }}
              className="text-[10px] text-gray-400 hover:text-red-500 font-bold"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={bgValue}
            onChange={(e) =>
              setProductForm({
                ...productForm,
                tagColors: { ...(productForm.tagColors || {}), [bgKey]: e.target.value },
              })
            }
            className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
            title="Background color"
          />
          <input
            type="color"
            value={textValue}
            onChange={(e) =>
              setProductForm({
                ...productForm,
                tagColors: { ...(productForm.tagColors || {}), [textKey]: e.target.value },
              })
            }
            className="w-8 h-8 rounded border border-gray-200 cursor-pointer"
            title="Text color"
          />
          <span
            className="text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap"
            style={{ backgroundColor: bgValue, color: textValue }}
          >
            {label}
          </span>
        </div>
      </div>
    );
  };

  const NAV_TABS: { key: Exclude<typeof activeTab, "settings">; label: string; icon: React.ElementType }[] = [
    { key: "analytics", label: "Traffic Analytics", icon: TrendingUp },
    { key: "blog", label: "Manage Blog", icon: PenTool },
    { key: "products", label: "Manage Products", icon: ShoppingBag },
    { key: "orders", label: "Manage Orders", icon: Package },
    { key: "services", label: "Manage Services", icon: LayoutDashboard },
    { key: "duaa", label: "Manage Duaa", icon: ScrollText },
    { key: "pray_community", label: "Pray Community", icon: HandHeart },
    { key: "donations", label: "Donations", icon: Heart },
    { key: "spiritual_requests", label: "Spiritual Requests", icon: Sparkles },
    { key: "database", label: "Database Setup", icon: Database },
    { key: "sections", label: "Page Sections", icon: LayoutDashboard },
    { key: "testimonials", label: "Happy Clients", icon: MessageSquareQuote },
    { key: "faqs", label: "FAQs", icon: HelpCircle },
    { key: "reviews", label: "Product Reviews", icon: Star },
    { key: "appearance", label: "Widget", icon: Palette },
    { key: "users", label: "Users", icon: UsersIcon },
    { key: "email", label: "Email", icon: MailIcon },
  ];

  return (
    <AdminSessionProvider session={adminSession}>
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className={`relative transition-all duration-300 ease-in-out bg-spirit-900 text-white min-h-[300px] md:h-screen md:sticky md:top-0 flex-shrink-0 ${isSidebarOpen ? "w-full md:w-64" : "w-full md:w-20"}`}>
        {/* Collapse/expand toggle — straddles the sidebar's own edge (half inside,
            half spilling into the main content), the way most collapsible side panels
            do, instead of living fully inside or fully outside it. Kept outside the
            scrolling div below (which is where overflow-y-auto now lives, not on
            <aside> itself) so the half that pokes out isn't clipped — any ancestor
            with overflow other than visible, even just overflow-y-auto, clips an
            absolutely-positioned descendant's horizontal overflow too, scrollbar
            visible or not. Given its own accent treatment (bigger, filled, white
            ring) so it still reads clearly once the sidebar's collapsed to icons. */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className={`hidden md:flex absolute -right-3.5 z-20 items-center justify-center rounded-full border-2 border-white shadow-lg transition-all duration-300 ${
            isSidebarOpen
              ? "top-[30px] w-7 h-7 bg-spirit-700 hover:bg-accent-600 text-white"
              : "top-[22px] w-8 h-8 bg-accent-500 hover:bg-accent-600 text-white"
          }`}
        >
          {isSidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
        <div className={`overflow-hidden md:h-full md:overflow-y-auto md:overscroll-contain hide-scrollbar ${isSidebarOpen ? "pl-3 pr-5 py-6" : "p-4"}`}>
          <nav className="space-y-2">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors text-spirit-200 hover:bg-spirit-800`}
              title="Visit Website"
            >
              <ExternalLink size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
              {isSidebarOpen && <span className="whitespace-nowrap">Visit Website</span>}
            </Link>
            {NAV_TABS.filter((item) => canAccessAdminTab(adminSession, item.key)).map((item) => {
              if (item.key === "spiritual_requests") {
                return (
                  <div key={item.key}>
                    <button
                      onClick={() => {
                        setActiveTab("spiritual_requests");
                        setIsSpiritualMenuOpen((open) => !open);
                      }}
                      className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors ${activeTab === "spiritual_requests" && !spiritualSubCategory ? "bg-spirit-700 text-white" : "text-spirit-200 hover:bg-spirit-800"}`}
                      title={item.label}
                    >
                      <item.icon size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                      {isSidebarOpen && (
                        <>
                          <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
                          <ChevronDown
                            size={16}
                            className={`shrink-0 transition-transform ${isSpiritualMenuOpen ? "rotate-180" : ""}`}
                          />
                        </>
                      )}
                    </button>
                    {isSidebarOpen && isSpiritualMenuOpen && (
                      <div className="mt-1 ml-4 pl-4 border-l border-spirit-800 space-y-1">
                        <button
                          onClick={() => {
                            setActiveTab("spiritual_requests");
                            setSpiritualSubCategory(null);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === "spiritual_requests" && !spiritualSubCategory ? "bg-spirit-700 text-white" : "text-spirit-300 hover:bg-spirit-800"}`}
                        >
                          Overview
                        </button>
                        {spiritualCategories.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => {
                              setActiveTab("spiritual_requests");
                              setSpiritualSubCategory(cat);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === "spiritual_requests" && spiritualSubCategory === cat ? "bg-spirit-700 text-white" : "text-spirit-300 hover:bg-spirit-800"}`}
                          >
                            {cat === "IsmeAzam" ? "Ism-e-Azam" : cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              if (item.key === "sections") {
                const sectionsSubItems: { key: typeof activeTab; label: string }[] = [
                  { key: "pages", label: "Pages" },
                  { key: "banners", label: "Home Banners" },
                  { key: "nav_menus", label: "Nav Menus" },
                ];
                return (
                  <div key={item.key}>
                    <button
                      onClick={() => {
                        setActiveTab("sections");
                        setIsSectionsMenuOpen((open) => !open);
                      }}
                      className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors ${activeTab === "sections" ? "bg-spirit-700 text-white" : "text-spirit-200 hover:bg-spirit-800"}`}
                      title={item.label}
                    >
                      <item.icon size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                      {isSidebarOpen && (
                        <>
                          <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
                          <ChevronDown
                            size={16}
                            className={`shrink-0 transition-transform ${isSectionsMenuOpen ? "rotate-180" : ""}`}
                          />
                        </>
                      )}
                    </button>
                    {isSidebarOpen && isSectionsMenuOpen && (
                      <div className="mt-1 ml-4 pl-4 border-l border-spirit-800 space-y-1">
                        <button
                          onClick={() => setActiveTab("sections")}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === "sections" ? "bg-spirit-700 text-white" : "text-spirit-300 hover:bg-spirit-800"}`}
                        >
                          Overview
                        </button>
                        {sectionsSubItems
                          .filter((sub) => canAccessAdminTab(adminSession, sub.key))
                          .map((sub) => (
                            <button
                              key={sub.key}
                              onClick={() => setActiveTab(sub.key)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === sub.key ? "bg-spirit-700 text-white" : "text-spirit-300 hover:bg-spirit-800"}`}
                            >
                              {sub.label}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors ${activeTab === item.key ? "bg-spirit-700 text-white" : "text-spirit-200 hover:bg-spirit-800"}`}
                  title={item.label}
                >
                  <item.icon size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                  {isSidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
                </button>
              );
            })}
            <div className="pt-8 border-t border-spirit-800 mt-8 space-y-2">
              <button
                onClick={() => setActiveTab("settings")}
                className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors ${activeTab === "settings" ? "bg-spirit-700 text-white" : "text-spirit-200 hover:bg-spirit-800"}`}
                title="Settings"
              >
                <Settings size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                {isSidebarOpen && <span className="whitespace-nowrap">Settings</span>}
              </button>
              {canAccessAdminTab(adminSession, "trash") && (
                <button
                  onClick={() => setActiveTab("trash")}
                  className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors ${activeTab === "trash" ? "bg-spirit-700 text-white" : "text-spirit-200 hover:bg-spirit-800"}`}
                  title="Trash"
                >
                  <Trash2 size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                  {isSidebarOpen && <span className="whitespace-nowrap">Trash</span>}
                </button>
              )}
              <button
                onClick={handleLogout}
                className={`group w-full flex items-center ${isSidebarOpen ? "gap-3 px-4" : "justify-center"} py-3 rounded-xl font-sans font-extrabold text-sm transition-colors text-red-300 hover:bg-red-950/40 hover:text-red-200`}
                title="Logout"
              >
                <LogOut size={18} className="shrink-0 transition-transform duration-200 group-hover:scale-150" />
                {isSidebarOpen && <span className="whitespace-nowrap">Logout</span>}
              </button>
            </div>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto w-full transition-all duration-300">
        {/* Success/error feedback used to be a banner pinned to the top of the (often long,
            scrolled-down) page, which made it easy to miss entirely after saving something
            further down — a centered popup can't be scrolled past. */}
        {(notification || errorNotification) && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-[1px] px-4 animate-fade-in"
            onClick={() => {
              setNotification(null);
              setErrorNotification(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 text-center border-t-4 ${
                errorNotification ? "border-red-500" : "border-green-500"
              }`}
            >
              <div
                className={`w-14 h-14 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  errorNotification ? "bg-red-100" : "bg-green-100"
                }`}
              >
                {errorNotification ? (
                  <AlertTriangle className="w-7 h-7 text-red-600" />
                ) : (
                  <CircleCheck className="w-7 h-7 text-green-600" />
                )}
              </div>
              <p className={`font-bold leading-snug ${errorNotification ? "text-red-800" : "text-green-800"}`}>
                {errorNotification || notification}
              </p>
              <button
                onClick={() => {
                  setNotification(null);
                  setErrorNotification(null);
                }}
                className="mt-5 px-6 py-2 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* Database Missing Warning - Only show if not on Database tab (to avoid dupes) */}
        {missingTables.length > 0 && activeTab !== "database" && (
          <div className="mb-8 bg-spirit-50 border border-spirit-200 p-6 rounded-xl animate-fade-in">
            <div className="flex items-start gap-4">
              <Database className="w-6 h-6 text-spirit-700 mt-1 shrink-0" />
              <div className="flex-1">
                <h3 className="text-lg font-bold text-spirit-950 mb-2">
                  Database Issue Detected
                </h3>
                <p className="text-spirit-800 mb-4">
                  Tables or columns are missing. Go to the{" "}
                  <strong>Database Setup</strong> tab to copy the SQL setup
                  instructions.
                </p>
                <button
                  onClick={() => setActiveTab("database")}
                  className="bg-spirit-800 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-spirit-700 transition"
                >
                  Go to Setup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECTIONS TAB */}
        {activeTab === "sections" && (
          <PageSectionBuilder onNavigateTab={(tab) => setActiveTab(tab as typeof activeTab)} />
        )}

        {/* PAGES TAB: build any page layout with the same visual builder,
            then attach it to a menu or sub-menu item ("Add to Menu" on each
            custom page). */}
        {activeTab === "pages" && (
          <PageSectionBuilder defaultTab="custom_pages" onNavigateTab={(tab) => setActiveTab(tab as typeof activeTab)} />
        )}

        {/* BANNERS TAB */}
        {activeTab === "banners" && (
          <BannersTab />
        )}

        {/* NAV MENUS TAB */}
        {activeTab === "nav_menus" && adminSession && (
          <NavMenuManager
            session={adminSession}
            onNotification={(msg) => {
              setNotification(msg);
              setTimeout(() => setNotification(null), 3000);
            }}
          />
        )}

        {/* TRAFFIC ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <TrafficAnalyticsTab
            onNotification={(msg) => {
              setNotification(msg);
              setTimeout(() => setNotification(null), 3000);
            }}
          />
        )}

        {/* USERS TAB */}
        {activeTab === "users" && (
          <UsersTab />
        )}

        {/* EMAIL TAB */}
        {activeTab === "email" && (
          <EmailTab />
        )}

        {/* SETTINGS TAB (account, admin access) */}
        {activeTab === "settings" && adminSession && (
          <SettingsTab
            session={adminSession}
            onNotification={(msg) => {
              setNotification(msg);
              setTimeout(() => setNotification(null), 3000);
            }}
          />
        )}

        {/* TRASH TAB */}
        {activeTab === "trash" && <TrashTab />}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <OrdersTab />
        )}

        {/* BLOG TAB */}
        {activeTab === "blog" && (
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
              <div>
                <h1 className="text-3xl font-serif font-bold text-gray-800">
                  {blogView === "list" && blogSubTab === "posts"
                    ? "All Posts"
                    : blogView === "list" && blogSubTab === "categories"
                      ? "Categories"
                      : blogView === "list" && blogSubTab === "sections"
                        ? "Blog Page Layout"
                        : editPostId
                          ? "Edit Post"
                          : "Add New Post"}
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                  Manage your spiritual insights and articles here.
                </p>
              </div>

              {blogView === "list" && (
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button
                    onClick={() => { setBlogSubTab("posts"); fetchPosts(); }}
                    className={`px-4 py-2 rounded-md text-sm font-bold transition ${blogSubTab === "posts" ? "bg-white shadow-sm text-spirit-900" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    Posts
                  </button>
                  <button
                    onClick={() => setBlogSubTab("categories")}
                    className={`px-4 py-2 rounded-md text-sm font-bold transition ${blogSubTab === "categories" ? "bg-white shadow-sm text-spirit-900" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    Categories
                  </button>
                  <button
                    onClick={() => setBlogSubTab("sections")}
                    className={`px-4 py-2 rounded-md text-sm font-bold transition ${blogSubTab === "sections" ? "bg-white shadow-sm text-spirit-900" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    Layout Sections
                  </button>
                </div>
              )}

              {blogView === "list" && blogSubTab === "posts" ? (
                <button
                  onClick={handleSwitchToBlogCreate}
                  className="bg-spirit-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-spirit-700 transition shadow-md flex items-center"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  New Post
                </button>
              ) : blogView === "form" ? (
                <button
                  onClick={handleSwitchToBlogList}
                  className="bg-white text-gray-600 font-bold py-2.5 px-6 rounded-lg border border-gray-200 hover:bg-gray-50 transition flex items-center"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Back to List
                </button>
              ) : null}
            </div>

            {blogView === "list" && blogSubTab === "categories" && (
              <BlogCategoriesTab />
            )}

            {blogView === "list" && blogSubTab === "sections" && (
              <BlogSectionsTab />
            )}

            {blogView === "list" && blogSubTab === "posts" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                        <th className="p-4 font-bold border-b border-gray-100">
                          Image
                        </th>
                        <th className="p-4 font-bold border-b border-gray-100">
                          Title
                        </th>
                        <th className="p-4 font-bold border-b border-gray-100">
                          Category
                        </th>
                        <th className="p-4 font-bold border-b border-gray-100">
                          Date
                        </th>
                        <th className="p-4 font-bold border-b border-gray-100">
                          Status
                        </th>
                        <th className="p-4 font-bold border-b border-gray-100 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {posts.filter(p => !['_blog_section_', '_blog_category_'].includes(p.category)).length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-8 text-center text-gray-500"
                          >
                            No posts found. Click "New Post" to add one.
                          </td>
                        </tr>
                      ) : (
                        posts.filter(p => !['_blog_section_', '_blog_category_'].includes(p.category)).map((post) => (
                          <tr
                            key={post.id}
                            className="hover:bg-slate-50 transition"
                          >
                            <td className="p-4">
                              <div className="w-12 h-12 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center">
                                {post.imageUrl ? (
                                  <img
                                    src={post.imageUrl}
                                    alt={post.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <ImageIcon className="text-gray-400 w-5 h-5" />
                                )}
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="font-bold text-spirit-900">
                                {post.title}
                              </div>
                              <div className="text-xs text-gray-500 max-w-xs truncate">
                                {post.excerpt}
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 rounded whitespace-nowrap text-xs font-medium">
                                {post.category || "Uncategorized"}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className="text-sm text-gray-600">
                                {post.date}
                              </span>
                            </td>
                            <td className="p-4">
                              <span
                                className={`inline-block px-2 py-1 rounded text-xs font-medium ${post.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}
                              >
                                {post.status?.toUpperCase() || "DRAFT"}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-2">
                                <a
                                  href={getBlogPostUrl(post)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-gray-500 hover:text-spirit-600 hover:bg-spirit-50 rounded transition"
                                  title="View Post"
                                >
                                  <Eye className="w-4 h-4" />
                                </a>
                                <button
                                  onClick={() => handleEditPost(post)}
                                  className="p-2 text-gray-500 hover:text-spirit-600 hover:bg-spirit-50 rounded transition"
                                  title="Edit Post"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition"
                                  title="Delete Post"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {blogView === "form" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <form onSubmit={handleSavePost} className="space-y-6">
                  <div className="space-y-6">
                  {/* Post Essentials — required fields, always open */}
                  <div className="relative border border-spirit-100 rounded-md">
                    <div className="w-full flex items-center justify-between pl-5 pr-5 py-6 bg-spirit-900 rounded-t-md">
                      <span className="text-sm font-bold text-spirit-200 uppercase tracking-wide flex items-center gap-2">
                        <PenTool className="w-4 h-4 shrink-0" />
                        Post Essentials
                      </span>
                    </div>
                    <div className="bg-gradient-to-br from-spirit-50 to-white p-6 border-t border-spirit-100 rounded-b-md">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={blogForm.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          setBlogForm((prev) => ({
                            ...prev,
                            title,
                            slug: prev.slug ? prev.slug : slugify(title),
                          }));
                        }}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Excerpt (Short Summary) <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        value={blogForm.excerpt}
                        onChange={(e) =>
                          setBlogForm({ ...blogForm, excerpt: e.target.value })
                        }
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none resize-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Author <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={blogForm.author}
                        onChange={(e) =>
                          setBlogForm({ ...blogForm, author: e.target.value })
                        }
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                        placeholder="e.g. Master Spirit"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Schedule Date & Time <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={blogForm.date}
                        onChange={(e) =>
                          setBlogForm({ ...blogForm, date: e.target.value })
                        }
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Category <span className="text-red-500">*</span>
                      </label>
                      {!isAddingBlogCategory ? (
                        <select
                          value={blogForm.category}
                          onChange={(e) => {
                            if (e.target.value === "__add_new__") {
                              setIsAddingBlogCategory(true);
                              setBlogForm({ ...blogForm, category: "" });
                            } else {
                              setBlogForm({ ...blogForm, category: e.target.value });
                            }
                          }}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                        >
                          <option value="" disabled>
                            Select a category...
                          </option>
                          {posts
                            .filter((p) => p.category === "_blog_category_")
                            .map((cat) => (
                              <option key={cat.id} value={cat.title}>
                                {cat.title}
                              </option>
                            ))}
                          <option value="__add_new__">+ Add New Category</option>
                        </select>
                      ) : (
                        <div>
                          <div className="flex gap-2">
                            <input
                              autoFocus
                              type="text"
                              value={blogForm.category}
                              onChange={(e) =>
                                setBlogForm({ ...blogForm, category: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddBlogCategory();
                                }
                              }}
                              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
                              placeholder="e.g. Guidance"
                            />
                            <button
                              type="button"
                              onClick={handleAddBlogCategory}
                              disabled={isSavingBlogCategory || !blogForm.category.trim()}
                              className="px-4 py-2 rounded-lg bg-spirit-800 text-white text-sm font-bold hover:bg-spirit-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
                            >
                              {isSavingBlogCategory ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingBlogCategory(false);
                                setBlogForm({ ...blogForm, category: "" });
                              }}
                              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-bold text-gray-500 hover:bg-gray-50 transition shrink-0"
                            >
                              Cancel
                            </button>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Click Save to add this category to the list.
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Cover Image URL
                      </label>
                      <CoverImageField
                        value={blogForm.imageUrl}
                        onChange={(url) =>
                          setBlogForm({ ...blogForm, imageUrl: url })
                        }
                        coverWidth={blogForm.coverWidth}
                        coverHeight={blogForm.coverHeight}
                        onSizeChange={(size) =>
                          setBlogForm({
                            ...blogForm,
                            coverWidth: size?.width,
                            coverHeight: size?.height,
                          })
                        }
                        crop={
                          blogForm.coverCropWidth
                            ? {
                                x: blogForm.coverCropX || 0,
                                y: blogForm.coverCropY || 0,
                                width: blogForm.coverCropWidth,
                                height: blogForm.coverCropHeight || blogForm.coverCropWidth,
                              }
                            : null
                        }
                        onCropChange={(c) =>
                          setBlogForm({
                            ...blogForm,
                            coverCropX: c?.x,
                            coverCropY: c?.y,
                            coverCropWidth: c?.width,
                            coverCropHeight: c?.height,
                          })
                        }
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Status
                      </label>
                      <select
                        value={blogForm.status}
                        onChange={(e) =>
                          setBlogForm({
                            ...blogForm,
                            status: e.target.value as "draft" | "published",
                          })
                        }
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                    </div>
                    </div>
                    </div>
                  </div>

                  {/* SEO & URL — collapsible, optional */}
                  <div className="relative border border-gray-200 rounded-md">
                    <button
                      type="button"
                      onClick={() => setShowBlogSeoSection((v) => !v)}
                      className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showBlogSeoSection ? "rounded-t-md" : "rounded-md"}`}
                    >
                      <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide flex items-center gap-2 transition-colors">
                        <Search className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-150" />
                        SEO &amp; URL
                        <span className="ml-2 text-xs text-spirit-300 group-hover:text-white/80 font-normal normal-case transition-colors">(Optional)</span>
                      </span>
                      <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                        <ChevronDown
                          size={13}
                          className={`text-white transition-transform duration-300 ${showBlogSeoSection ? "rotate-180" : ""}`}
                        />
                      </span>
                    </button>
                    {showBlogSeoSection && (
                      <div className="p-5 border-t border-gray-100 animate-fade-in rounded-b-md space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Slug (URL-friendly)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={blogForm.slug || ""}
                              onChange={(e) =>
                                setBlogForm({ ...blogForm, slug: slugify(e.target.value) })
                              }
                              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none font-mono text-sm"
                              placeholder="e.g. finding-stillness-silent-heart"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setBlogForm({ ...blogForm, slug: slugify(blogForm.title) })
                              }
                              title="Regenerate from title"
                              className="px-3 rounded-lg border border-gray-300 text-gray-500 hover:text-spirit-700 hover:border-spirit-400 transition shrink-0"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            SEO Keywords
                          </label>
                          <input
                            type="text"
                            value={blogForm.seoKeywords || ""}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, seoKeywords: e.target.value })
                            }
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. islamic jewelry, dua for protection, spiritual healing"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Comma-separated focus keywords this post should rank for. The first one is treated as the primary focus keyword below.
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Tags
                          </label>
                          <TagsInput
                            value={blogForm.tags || []}
                            onChange={(tags) => setBlogForm({ ...blogForm, tags })}
                            placeholder="e.g. istikhara, dua, protection — press Enter to add"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Shown on the article and used to power "related topics" and search engine rich results.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-bold text-gray-700">
                              Meta Title (SEO Title)
                            </label>
                            <span className={`text-xs font-semibold ${(blogForm.metaTitle || "").length > 60 ? "text-red-500" : "text-gray-400"}`}>
                              {(blogForm.metaTitle || "").length}/60
                            </span>
                          </div>
                          <input
                            type="text"
                            value={blogForm.metaTitle || ""}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, metaTitle: e.target.value })
                            }
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder={blogForm.title || "Falls back to the post title"}
                            maxLength={70}
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Overrides the browser tab / Google search result title. Keep it 50–60 characters.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-bold text-gray-700">
                              Meta Description
                            </label>
                            <span className={`text-xs font-semibold ${(blogForm.metaDescription || "").length > 160 ? "text-red-500" : "text-gray-400"}`}>
                              {(blogForm.metaDescription || "").length}/160
                            </span>
                          </div>
                          <textarea
                            value={blogForm.metaDescription || ""}
                            onChange={(e) =>
                              setBlogForm({ ...blogForm, metaDescription: e.target.value })
                            }
                            rows={3}
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                            placeholder={blogForm.excerpt || "Falls back to the post excerpt"}
                            maxLength={200}
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            The snippet Google shows under the title. Keep it 120–160 characters and include your focus keyword.
                          </p>
                        </div>

                        <SeoSnippetPreview
                          title={blogForm.metaTitle || blogForm.title}
                          description={blogForm.metaDescription || blogForm.excerpt}
                          url={`${typeof window !== "undefined" ? window.location.origin : ""}/blog/${slugify(blogForm.slug || blogForm.title) || "new-post"}`}
                        />

                        <SeoChecklist
                          title={blogForm.title}
                          metaTitle={blogForm.metaTitle || ""}
                          metaDescription={blogForm.metaDescription || ""}
                          slug={blogForm.slug || ""}
                          focusKeyword={(blogForm.seoKeywords || "").split(",")[0] || ""}
                          tags={blogForm.tags || []}
                          contentText={extractPlainText(blogForm.content)}
                        />

                        <div className="relative border border-gray-200 rounded-md">
                          <button
                            type="button"
                            onClick={() => setShowBlogSeoAdvanced((v) => !v)}
                            className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-gray-600 hover:text-spirit-700 transition-colors"
                          >
                            <span>Advanced (Canonical URL, Social Image, Indexing)</span>
                            <ChevronDown
                              size={15}
                              className={`transition-transform duration-300 ${showBlogSeoAdvanced ? "rotate-180" : ""}`}
                            />
                          </button>
                          {showBlogSeoAdvanced && (
                            <div className="p-4 border-t border-gray-100 space-y-5">
                              <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                  Canonical URL
                                </label>
                                <input
                                  type="text"
                                  value={blogForm.canonicalUrl || ""}
                                  onChange={(e) =>
                                    setBlogForm({ ...blogForm, canonicalUrl: e.target.value })
                                  }
                                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none font-mono text-sm"
                                  placeholder="Leave blank to use this post's own URL"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                  Only set this if this article is republished from (or duplicated on) another URL, to tell Google which version to rank.
                                </p>
                              </div>

                              <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                  Social Share Image (Open Graph)
                                </label>
                                <input
                                  type="text"
                                  value={blogForm.ogImage || ""}
                                  onChange={(e) =>
                                    setBlogForm({ ...blogForm, ogImage: e.target.value })
                                  }
                                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none"
                                  placeholder="Leave blank to use the cover image"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                  Shown when this post is shared on WhatsApp, Facebook, X, etc.
                                </p>
                              </div>

                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!blogForm.noindex}
                                  onChange={(e) =>
                                    setBlogForm({ ...blogForm, noindex: e.target.checked })
                                  }
                                  className="rounded border-gray-300 text-spirit-600 focus:ring-spirit-500"
                                />
                                <span className="text-sm font-bold text-gray-700">
                                  Hide this post from search engines (noindex)
                                </span>
                              </label>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Placement & Featuring — collapsible, optional */}
                  <div className="relative border border-gray-200 rounded-md">
                    <button
                      type="button"
                      onClick={() => setShowBlogPlacementSection((v) => !v)}
                      className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showBlogPlacementSection ? "rounded-t-md" : "rounded-md"}`}
                    >
                      <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide flex items-center gap-2 transition-colors">
                        <LayoutGrid className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-150" />
                        Placement &amp; Featuring
                        <span className="ml-2 text-xs text-spirit-300 group-hover:text-white/80 font-normal normal-case transition-colors">(Optional)</span>
                      </span>
                      <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                        <ChevronDown
                          size={13}
                          className={`text-white transition-transform duration-300 ${showBlogPlacementSection ? "rotate-180" : ""}`}
                        />
                      </span>
                    </button>
                    {showBlogPlacementSection && (
                      <div className="p-5 border-t border-gray-100 animate-fade-in rounded-b-md space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                              Display On Page
                            </label>
                            <select
                              value={blogForm.displayPage}
                              onChange={(e) =>
                                setBlogForm({ ...blogForm, displayPage: e.target.value })
                              }
                              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                            >
                              <option value="all">Everywhere / Default</option>
                              <option value="home">Home Page</option>
                              <option value="blog">Main Blog Page</option>
                              <optgroup label="Services Pages">
                                {serviceCategories.map(cat => (
                                    <option key={cat.id} value={`service_${cat.id}`}>{cat.name}</option>
                                ))}
                              </optgroup>
                            </select>
                            <p className="text-xs text-slate-500 mt-1">Which page should this appear on?</p>
                          </div>

                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                              Display Section
                            </label>
                            <select
                              value={blogForm.displaySection}
                              onChange={(e) =>
                                setBlogForm({ ...blogForm, displaySection: e.target.value })
                              }
                              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-spirit-500 outline-none bg-white"
                            >
                              <option value="all">Any / Default</option>
                              <optgroup label="Layout Sections">
                                  {posts.filter(p => p.category === '_blog_section_').map(sec => (
                                      <option key={sec.id} value={sec.id}>{sec.title || "Unnamed Section"}</option>
                                  ))}
                              </optgroup>
                            </select>
                            <p className="text-xs text-slate-500 mt-1">Bind to a specific Layout Section?</p>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Feature On These Pages
                          </label>
                          <p className="text-xs text-slate-500 mb-2">
                            Show this article in the "More From Our Blog" section on any Aura Healing or Spiritual Services page. Pick as many as you like.
                          </p>
                          {featurablePageGroups.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">No Aura Healing / Spiritual Services pages found yet.</p>
                          ) : (
                            <div className="border border-gray-300 rounded-lg max-h-72 overflow-y-auto p-3 space-y-4 bg-white">
                              {featurablePageGroups.map((group) => (
                                <div key={group.label}>
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                                    {group.label}
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {group.options.map((opt) => {
                                      const checked = (blogForm.featuredPages || []).includes(opt.pageTarget);
                                      return (
                                        <label
                                          key={opt.id}
                                          className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:text-spirit-700"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleFeaturedPage(opt.pageTarget)}
                                            className="rounded border-gray-300 text-spirit-600 focus:ring-spirit-500"
                                          />
                                          {opt.title}
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Write Your Post — always open, required */}
                  <div className="relative border border-gray-200 rounded-md">
                    <div className="w-full flex items-center justify-between pl-5 pr-5 py-6 bg-spirit-900 rounded-t-md">
                      <span className="text-sm font-bold text-spirit-200 uppercase tracking-wide flex items-center gap-2">
                        <ScrollText className="w-4 h-4 shrink-0" />
                        Write Your Post <span className="text-red-400">*</span>
                      </span>
                    </div>
                    <div className="p-5 border-t border-gray-100 rounded-b-md">
                      <div className="border border-gray-300 rounded-lg overflow-hidden min-h-[300px]">
                        <RichTextEditor
                          key={editPostId || 'new'}
                          initialValue={blogForm.content}
                          onChange={(content) =>
                            setBlogForm({ ...blogForm, content })
                          }
                          startEmpty
                        />
                      </div>
                    </div>
                  </div>
                  </div>

                  <div className="flex justify-end items-center pt-6 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setShowArticlePreview(true)}
                      className="flex items-center text-spirit-700 font-bold py-3 px-6 hover:text-spirit-900 transition mr-auto"
                    >
                      <Eye className="w-5 h-5 mr-2" /> Preview Article
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchToBlogList}
                      className="text-gray-500 font-bold py-3 px-6 hover:text-gray-700 transition mr-4"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingPost}
                      className="bg-spirit-900 text-white font-bold py-3 px-8 rounded-full hover:bg-spirit-800 transition shadow-md flex items-center disabled:opacity-50"
                    >
                      {isSavingPost ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />{" "}
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5 mr-2" />{" "}
                          {editPostId ? "Update Post" : "Create Post"}
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {showArticlePreview && (
                  <ArticlePreviewModal
                    title={blogForm.title}
                    author={blogForm.author}
                    date={blogForm.date}
                    category={blogForm.category}
                    imageUrl={blogForm.imageUrl}
                    coverWidth={blogForm.coverWidth}
                    coverHeight={blogForm.coverHeight}
                    coverCropX={blogForm.coverCropX}
                    coverCropY={blogForm.coverCropY}
                    coverCropWidth={blogForm.coverCropWidth}
                    coverCropHeight={blogForm.coverCropHeight}
                    content={blogForm.content}
                    onClose={() => setShowArticlePreview(false)}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* DATABASE SETUP TAB */}
        {activeTab === "database" && (
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-serif font-bold text-gray-800">
                Database Setup
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                Run these SQL commands in your Supabase SQL Editor to configure
                the database schema.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h3 className="font-bold text-gray-700 flex items-center">
                  <Settings className="w-5 h-5 mr-2 text-spirit-600" />
                  Full Schema (Products, Orders, Posts, Coupons, Reviews)
                </h3>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      getSqlSetupInstructions("all"),
                    );
                    console.warn("SQL copied to clipboard!");
                  }}
                  className="text-xs bg-spirit-900 text-white px-3 py-2 rounded-lg font-bold hover:bg-spirit-800 transition"
                >
                  Copy All SQL
                </button>
              </div>
              <div className="p-0">
                <pre className="bg-slate-900 text-slate-50 p-6 overflow-x-auto text-xs font-mono leading-relaxed">
                  {getSqlSetupInstructions("all")}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* SERVICES TAB */}
        {activeTab === "services" && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <ServicesManager
              products={products}
              posts={posts}
              onNotification={(msg) => {
                setNotification(msg);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          </div>
        )}

        {/* TESTIMONIALS / HAPPY CLIENTS TAB */}
        {activeTab === "testimonials" && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <TestimonialsManager
              onNotification={(msg) => {
                setNotification(msg);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          </div>
        )}

        {/* FAQS TAB */}
        {activeTab === "faqs" && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <FaqsManager
              onNotification={(msg) => {
                setNotification(msg);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          </div>
        )}

        {/* PRODUCT REVIEWS TAB */}
        {activeTab === "reviews" && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <ReviewsManager
              products={products}
              onNotification={(msg) => {
                setNotification(msg);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          </div>
        )}

        {/* APPEARANCE TAB */}
        {activeTab === "appearance" && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <AppearanceSettings
              onNotification={(msg) => {
                setNotification(msg);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          </div>
        )}

        {/* DUAA TAB */}
        {activeTab === "duaa" && (
          <div className="max-w-4xl mx-auto">
            {/* ... Duaa code ... */}
            <div className="mb-8">
              <h1 className="text-3xl font-serif font-bold text-gray-800">
                Daily Duaa Management
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                Update the scrolling message displayed below the website
                navigation.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Message Content
                </label>
                <textarea
                  rows={4}
                  value={dailyDuaa}
                  onChange={(e) => setDailyDuaa(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-lg"
                  placeholder="Enter the daily duaa or message here..."
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleSaveDuaa}
                  className="bg-spirit-600 text-white font-bold py-3 px-8 rounded-full hover:bg-spirit-700 transition shadow-md flex items-center"
                >
                  <Save className="w-5 h-5 mr-2" /> Update Message
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "pray_community" && (
          <div className="p-6">
            <PrayCommunityManager />
          </div>
        )}

        {activeTab === "donations" && (
          <div className="p-6">
            <DonationManager />
          </div>
        )}

        {activeTab === "spiritual_requests" && (
          <div className="p-6">
            {spiritualSubCategory ? (
              <SpiritualRequestCategoryDetail category={spiritualSubCategory} />
            ) : (
              <SpiritualRequestManager />
            )}
          </div>
        )}


        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <div>
                <h1 className="text-3xl font-serif font-bold text-gray-800 flex items-center gap-3">
                  {productView === "form" ? (
                    editProductId ? "Edit Product" : "Add New Product"
                  ) : productSubTab === "inventory" ? (
                    <>
                      <span>Products Catalog & Inventory</span>
                      <span className="text-xs font-sans px-2.5 py-1 bg-spirit-100 text-spirit-800 rounded-full font-bold">
                        {products.length} Items
                      </span>
                    </>
                  ) : productSubTab === "sections" ? (
                    <>
                      <span>Storefront Sections & Layouts</span>
                      <span className="text-xs font-sans px-2.5 py-1 bg-spirit-100 text-spirit-800 rounded-full font-bold border border-spirit-200/60">
                        {(storeSettings.sections || defaultSections).length} Sections
                      </span>
                    </>
                  ) : productSubTab === "categories" ? (
                    <>
                      <span>Categories & Popular Showcase</span>
                      <span className="text-xs font-sans px-2.5 py-1 bg-spirit-100 text-spirit-800 rounded-full font-bold border border-spirit-200/60">
                        {(storeSettings.categories || defaultCategories).length} Categories
                      </span>
                    </>
                  ) : productSubTab === "counter" ? (
                    <>
                      <span>Countdown Counter & Flash Deal</span>
                      <span className="text-xs font-sans px-2.5 py-1 bg-spirit-100 text-spirit-800 rounded-full font-bold border border-spirit-200/60 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-spirit-600" /> Live Banner
                      </span>
                    </>
                  ) : productSubTab === "page_content" ? (
                    <span>Store Page Banners & Content</span>
                  ) : (
                    <span>Promotional Coupons</span>
                  )}
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                  {productView === "form"
                    ? "Enter product specifications, pricing, category assignment, and display flags."
                    : productSubTab === "inventory"
                    ? "Add, filter, edit, and adjust products and in-stock inventory for the store."
                    : productSubTab === "sections"
                    ? "Add, arrange, and customize storefront sections, headings, grid columns, product count limits, and targeted products & categories."
                    : productSubTab === "categories"
                    ? "Manage store categories, taglines, and pick which ones are featured in the Popular Categories showcase."
                    : productSubTab === "counter"
                    ? "Configure the live countdown timer counter and flash blessed deal shown at the top of the Store page."
                    : productSubTab === "page_content"
                    ? "Customize hero banner, trust pillars, dual promotional cards, and customer testimonials."
                    : "Create and distribute promotional discount codes for your customers."}
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <Link
                  to="/store"
                  target="_blank"
                  className="px-3.5 py-2 text-xs font-bold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition flex items-center shadow-sm"
                  title="Open customer storefront in a new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5 text-spirit-600" />
                  View Store Front
                </Link>

                {productView === "list" && productSubTab === "inventory" && (
                  <button
                    onClick={handleSwitchToProductCreate}
                    className="bg-spirit-800 text-white font-bold py-2 px-4 rounded-lg hover:bg-spirit-700 transition shadow-md flex items-center text-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Product
                  </button>
                )}

                {productView === "list" && productSubTab === "sections" && (
                  <button
                    onClick={handleOpenCreateSectionModal}
                    className="bg-spirit-800 text-white font-bold py-2 px-4 rounded-lg hover:bg-spirit-700 transition shadow-md flex items-center text-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Section
                  </button>
                )}

                {productView === "list" && productSubTab === "categories" && (
                  <button
                    onClick={handleOpenAddCategory}
                    className="bg-spirit-800 text-white font-bold py-2 px-4 rounded-lg hover:bg-spirit-700 transition shadow-md flex items-center text-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Category
                  </button>
                )}

                {productView === "form" && (
                  <button
                    onClick={handleSwitchToProductList}
                    className="bg-white text-gray-600 font-bold py-2 px-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition flex items-center text-sm cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1.5" />
                    Back to Products
                  </button>
                )}
              </div>
            </div>

            {/* Sub-Tab Navigation Bar */}
            {productView === "list" && (
              <div className="flex bg-gray-100 p-1 rounded-xl mb-6 overflow-x-auto gap-1">
                <button
                  onClick={() => {
                    setProductSubTab("inventory");
                    fetchProducts();
                  }}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "inventory"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <Package className="w-4 h-4 mr-2 text-spirit-600" />
                  Products ({products.length})
                </button>

                <button
                  onClick={() => setProductSubTab("sections")}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "sections"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 mr-2 text-spirit-600" />
                  Storefront Sections ({(storeSettings.sections || defaultSections).length})
                </button>

                <button
                  onClick={() => setProductSubTab("categories")}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "categories"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <Layers className="w-4 h-4 mr-2 text-spirit-600" />
                  Categories & Popular ({(storeSettings.categories || defaultCategories).length})
                </button>

                <button
                  onClick={() => setProductSubTab("counter")}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "counter"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <Clock className="w-4 h-4 mr-2 text-spirit-600" />
                  Countdown & Flash Deal
                </button>

                <button
                  onClick={() => setProductSubTab("page_content")}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "page_content"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 mr-2 text-spirit-600" />
                  Page Banners & Content
                </button>

                <button
                  onClick={() => {
                    setProductSubTab("coupons");
                    fetchCoupons();
                  }}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition flex items-center whitespace-nowrap cursor-pointer ${
                    productSubTab === "coupons"
                      ? "bg-white shadow-sm text-spirit-900"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <TicketPercent className="w-4 h-4 mr-2 text-spirit-600" />
                  Coupons ({coupons.length})
                </button>
              </div>
            )}

            {/* COUPON SECTION */}
            {productView === "list" && productSubTab === "coupons" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Create Coupon Form */}
                <div className="md:col-span-1">
                  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center">
                      <TicketPercent className="w-5 h-5 mr-2 text-spirit-600" />{" "}
                      Create Coupon
                    </h3>
                    <form onSubmit={handleSaveCoupon} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Coupon Code
                        </label>
                        <input
                          type="text"
                          required
                          value={couponForm.code}
                          onChange={(e) =>
                            setCouponForm({
                              ...couponForm,
                              code: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-spirit-500 uppercase font-mono"
                          placeholder="SALE2024"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Discount (%)
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          max="100"
                          value={couponForm.percent}
                          onChange={(e) =>
                            setCouponForm({
                              ...couponForm,
                              percent: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-spirit-500"
                          placeholder="10"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Applies To
                        </label>
                        <select
                          value={couponForm.productId}
                          onChange={(e) =>
                            setCouponForm({
                              ...couponForm,
                              productId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-spirit-500 text-sm"
                        >
                          <option value="all">All Products</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        disabled={isLoading}
                        className="w-full bg-spirit-900 text-white font-bold py-3 rounded-lg hover:bg-spirit-800 transition"
                      >
                        {isLoading ? (
                          <Loader2 className="animate-spin w-4 h-4 mx-auto" />
                        ) : (
                          "Create Coupon"
                        )}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Coupon List */}
                <div className="md:col-span-2">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-6 py-4 font-bold text-gray-700 text-sm uppercase">
                            Code
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-sm uppercase">
                            Discount
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-sm uppercase">
                            Target
                          </th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {coupons.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="text-center py-8 text-gray-500"
                            >
                              No active coupons found.
                            </td>
                          </tr>
                        ) : (
                          coupons.map((c) => (
                            <tr key={c.id}>
                              <td className="px-6 py-4 font-mono font-bold text-spirit-900">
                                {c.code}
                              </td>
                              <td className="px-6 py-4 text-green-600 font-bold">
                                {c.discount_percent}% Off
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600">
                                {c.product_name}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  onClick={() => handleDeleteCoupon(c.id)}
                                  className="text-gray-400 hover:text-red-500 transition"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCT LIST & INVENTORY */}
            {productView === "list" && productSubTab === "inventory" && (
              <div className="space-y-6">
                {/* Search & Filter Bar */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:w-80">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      placeholder="Search products, SKU, category..."
                      className="w-full pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                    />
                    {productSearchQuery && (
                      <button
                        onClick={() => setProductSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
                    {/* Category Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-500 uppercase">Category:</span>
                      <select
                        value={productCategoryFilter}
                        onChange={(e) => setProductCategoryFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="All">All Categories ({products.length})</option>
                        {(storeSettings.categories || defaultCategories).map((cat) => {
                          const count = products.filter(
                            (p) => p.category?.toLowerCase() === cat.name.toLowerCase()
                          ).length;
                          return (
                            <option key={cat.id} value={cat.name}>
                              {cat.name} ({count})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Stock Status Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-500 uppercase">Status:</span>
                      <select
                        value={productStockFilter}
                        onChange={(e) => setProductStockFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="all">All Status</option>
                        <option value="instock">In Stock Only</option>
                        <option value="outofstock">Out of Stock Only</option>
                        <option value="onsale">On Sale Only</option>
                      </select>
                    </div>

                    {/* Display Area Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-500 uppercase">Area:</span>
                      <select
                        value={productAreaFilter}
                        onChange={(e) => setProductAreaFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                      >
                        <option value="all">All Display Areas</option>
                        <option value="featured">Featured Spotlight</option>
                        <option value="best_sellers">Best Sellers</option>
                        <option value="catalog">Catalog</option>
                        <option value="flash_deal">Flash Deal</option>
                        <option value="hero">Hero Spotlight</option>
                      </select>
                    </div>

                    {(productCategoryFilter !== "All" || productStockFilter !== "all" || productAreaFilter !== "all" || productSearchQuery) && (
                      <button
                        onClick={() => {
                          setProductCategoryFilter("All");
                          setProductStockFilter("all");
                          setProductAreaFilter("all");
                          setProductSearchQuery("");
                        }}
                        className="text-xs text-spirit-700 hover:text-spirit-900 font-bold underline px-2 cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider w-20">
                            Image
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider">
                            Product & SKU
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider">
                            Category
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider">
                            Price
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider">
                            Display Area
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider">
                            Stock Status
                          </th>
                          <th className="px-6 py-4 font-bold text-gray-700 text-xs uppercase tracking-wider text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {isLoading ? (
                          <tr>
                            <td colSpan={7} className="text-center py-8">
                              <Loader2 className="animate-spin w-6 h-6 mx-auto text-spirit-500" />
                            </td>
                          </tr>
                        ) : products.filter((p) => {
                            if (productSearchQuery.trim()) {
                              const q = productSearchQuery.toLowerCase();
                              const mName = p.name?.toLowerCase().includes(q);
                              const mSku = p.sku?.toLowerCase().includes(q);
                              const mCat = p.category?.toLowerCase().includes(q);
                              const mDesc = p.description?.toLowerCase().includes(q);
                              if (!mName && !mSku && !mCat && !mDesc) return false;
                            }
                            if (productCategoryFilter !== "All") {
                              if (p.category?.toLowerCase() !== productCategoryFilter.toLowerCase())
                                return false;
                            }
                            if (productStockFilter === "instock" && p.isOutOfStock) return false;
                            if (productStockFilter === "outofstock" && !p.isOutOfStock) return false;
                            if (productStockFilter === "onsale" && !p.salePrice) return false;
                            if (productAreaFilter !== "all") {
                              const currentArea = p.displayArea || "catalog";
                              if (currentArea !== productAreaFilter) return false;
                            }
                            return true;
                          }).length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                              <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                              <p className="font-bold text-gray-700">No matching products found</p>
                              <p className="text-xs text-gray-400 mt-1">
                                Try resetting filters or click &quot;New Product&quot; to add an item.
                              </p>
                            </td>
                          </tr>
                        ) : (
                          products
                            .filter((p) => {
                              if (productSearchQuery.trim()) {
                                const q = productSearchQuery.toLowerCase();
                                const mName = p.name?.toLowerCase().includes(q);
                                const mSku = p.sku?.toLowerCase().includes(q);
                                const mCat = p.category?.toLowerCase().includes(q);
                                const mDesc = p.description?.toLowerCase().includes(q);
                                if (!mName && !mSku && !mCat && !mDesc) return false;
                              }
                              if (productCategoryFilter !== "All") {
                                if (p.category?.toLowerCase() !== productCategoryFilter.toLowerCase())
                                  return false;
                              }
                              if (productStockFilter === "instock" && p.isOutOfStock) return false;
                              if (productStockFilter === "outofstock" && !p.isOutOfStock) return false;
                              if (productStockFilter === "onsale" && !p.salePrice) return false;
                              if (productAreaFilter !== "all") {
                                const currentArea = p.displayArea || "catalog";
                                if (currentArea !== productAreaFilter) return false;
                              }
                              return true;
                            })
                            .map((product) => (
                              <tr key={product.id} className="hover:bg-gray-50/80 transition group">
                                <td className="px-6 py-3.5">
                                  <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 relative border border-gray-200">
                                    {product.image ? (
                                      <div className="w-full h-full relative">
                                        <img
                                          src={product.image}
                                          alt=""
                                          className={`w-full h-full object-cover ${
                                            product.isBlurBeforeBuy ? "blur-[2px]" : ""
                                          }`}
                                          style={
                                            product.isWrapBeforeBuy
                                              ? { clipPath: "polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)" }
                                              : undefined
                                          }
                                        />
                                        {product.isWrapBeforeBuy && (
                                          <div
                                            className="absolute inset-0 bg-amber-950/40 pointer-events-none"
                                            style={{
                                              clipPath: "polygon(0 0, 100% 0, 100% 35%, 35% 100%, 0 100%)",
                                            }}
                                          />
                                        )}
                                      </div>
                                    ) : (
                                      <ImageIcon className="w-6 h-6 m-3 text-gray-300" />
                                    )}
                                    {product.salePrice && (
                                      <div
                                        className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white shadow-xs"
                                        title="On Sale"
                                      />
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-3.5">
                                  <div className="font-bold text-gray-900 text-sm">{product.name}</div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {product.sku && (
                                      <span className="text-[11px] text-gray-400 font-mono">
                                        SKU: {product.sku}
                                      </span>
                                    )}
                                    {product.isBlurBeforeBuy && (
                                      <span className="inline-flex items-center text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.2 rounded font-semibold">
                                        <EyeOffIcon className="w-2.5 h-2.5 mr-1" /> Blurred
                                      </span>
                                    )}
                                    {product.isWrapBeforeBuy && (
                                      <span className="inline-flex items-center text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-semibold border border-amber-200">
                                        <Lock className="w-2.5 h-2.5 mr-1" /> Wrapped
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-3.5">
                                  <button
                                    onClick={() => setProductCategoryFilter(product.category)}
                                    className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-spirit-50 hover:text-spirit-800 transition cursor-pointer"
                                    title={`Filter by ${product.category}`}
                                  >
                                    {product.category}
                                  </button>
                                  {product.productType && (
                                    <div className="mt-1">
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-spirit-50 text-spirit-800 border border-spirit-100">
                                        {product.productType}
                                      </span>
                                    </div>
                                  )}
                                </td>
                                <td className="px-6 py-3.5 text-sm font-bold text-spirit-900">
                                  {product.salePrice ? (
                                    <div>
                                      <span className="text-red-600 font-bold">{formatPrice(product.salePrice, product.currency)}</span>
                                      <span className="text-gray-400 text-xs line-through block font-normal">
                                        {formatPrice(product.price, product.currency)}
                                      </span>
                                    </div>
                                  ) : (
                                    formatPrice(product.price, product.currency)
                                  )}
                                </td>
                                <td className="px-6 py-3.5 text-xs">
                                  <div className="flex flex-col gap-1 items-start">
                                    <select
                                      value={product.displayArea || "catalog"}
                                      onChange={(e) => handleQuickChangeDisplayArea(product, e.target.value as any)}
                                      className="text-xs font-semibold px-2 py-1 rounded-md border border-gray-200 bg-white hover:border-spirit-400 focus:ring-1 focus:ring-spirit-500 cursor-pointer text-gray-700 shadow-2xs"
                                      title="Change storefront display area"
                                    >
                                      <option value="catalog">Catalog</option>
                                      <option value="featured">Featured Spotlight</option>
                                      <option value="best_sellers">Best Sellers</option>
                                      <option value="flash_deal">Flash Deal</option>
                                      <option value="hero">Hero Spotlight</option>
                                    </select>
                                    {product.assignedSections && product.assignedSections.length > 0 && (
                                      <div className="flex items-center gap-1 flex-wrap mt-0.5">
                                        {product.assignedSections.map((secId) => {
                                          const sec = (storeSettings.sections || defaultSections).find((s) => s.id === secId);
                                          return (
                                            <span
                                              key={secId}
                                              className="text-[10px] bg-spirit-50 text-spirit-800 px-1.5 py-0.5 rounded font-medium border border-spirit-200/80"
                                              title={`Assigned to section: ${sec?.heading || secId}`}
                                            >
                                              {sec?.heading || secId}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-3.5 text-sm">
                                  {/* Quick toggle stock with 1 click */}
                                  <button
                                    onClick={() => handleToggleProductStock(product)}
                                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer shadow-2xs ${
                                      product.isOutOfStock
                                        ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                                        : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                    }`}
                                    title="Click to toggle stock status"
                                  >
                                    {product.isOutOfStock ? (
                                      <>
                                        <PackageX className="w-3.5 h-3.5 mr-1 text-red-500" />
                                        Out of Stock
                                      </>
                                    ) : (
                                      <>
                                        <CircleCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                                        In Stock
                                      </>
                                    )}
                                  </button>
                                </td>
                                <td className="px-6 py-3.5 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end space-x-1">
                                    <a
                                      href={getProductUrl(product)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1.5 text-gray-400 hover:text-spirit-600 hover:bg-spirit-50 rounded-lg transition cursor-pointer"
                                      title="View Product"
                                    >
                                      <Eye size={16} />
                                    </a>
                                    <button
                                      onClick={() => handleEditProduct(product)}
                                      className="p-1.5 text-gray-400 hover:text-spirit-600 hover:bg-spirit-50 rounded-lg transition cursor-pointer"
                                      title="Edit Product"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteProduct(product.id)}
                                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                      title="Delete Product"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* STOREFRONT SECTIONS & LAYOUTS SUB-TAB */}
            {productView === "list" && productSubTab === "sections" && (
              <div className="space-y-6">
                {/* Info Card */}
                <div className="bg-gradient-to-r from-spirit-50 via-spirit-100/30 to-spirit-50 border border-spirit-200/80 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-spirit-950 font-bold text-base">
                      <LayoutGrid className="w-5 h-5 text-spirit-700" />
                      <span>Dynamic Storefront Section & Layout Builder</span>
                    </div>
                    <p className="text-xs text-spirit-900/80 mt-1 max-w-2xl leading-relaxed">
                      Build and manage your Store page layout directly from here. Add customized section headings,
                      adjust product grid columns, set maximum product limits, and target specific products or categories
                      to showcase in each section.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={handleOpenCreateSectionModal}
                      className="bg-spirit-800 text-white font-bold py-2.5 px-5 rounded-xl hover:bg-spirit-700 transition shadow-md flex items-center text-xs cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 mr-1.5" />
                      Add New Section
                    </button>
                  </div>
                </div>

                {/* Section Cards List */}
                <div className="space-y-4">
                  {((storeSettings.sections || defaultSections).length === 0) ? (
                    <div className="bg-white p-12 text-center rounded-2xl border border-gray-200">
                      <LayoutGrid className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <h4 className="font-bold text-gray-800 text-base">No storefront sections configured</h4>
                      <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                        Click &quot;Add New Section&quot; to create a custom product showcase with custom headings, layout adjustments, and curated products.
                      </p>
                      <button
                        onClick={handleOpenCreateSectionModal}
                        className="mt-4 bg-spirit-800 text-white font-bold py-2 px-4 rounded-lg text-xs hover:bg-spirit-700 transition cursor-pointer"
                      >
                        Create First Section
                      </button>
                    </div>
                  ) : (
                    (storeSettings.sections || defaultSections).map((section, index) => {
                      // Calculate matching products for preview
                      let matchingProducts: Product[] = [];
                      const src = section.productSource || { type: "all" };

                      if (src.type === "specific_products") {
                        const ids = src.selectedProductIds || [];
                        matchingProducts = products.filter((p) => ids.includes(p.id));
                      } else if (src.type === "by_category") {
                        const cats = (src.selectedCategories || []).map((c) => c.toLowerCase());
                        matchingProducts = products.filter((p) => cats.includes((p.category || "").toLowerCase()));
                      } else if (src.type === "assigned_area") {
                        const area = src.assignedArea || "featured";
                        matchingProducts = products.filter(
                          (p) =>
                            (p.displayArea === area) ||
                            (area === "featured" && (!p.displayArea || p.displayArea === "featured")) ||
                            (p.assignedSections && p.assignedSections.includes(section.id))
                        );
                      } else {
                        matchingProducts = [...products];
                      }

                      // Also check products explicitly assigned to this section
                      const explicit = products.filter((p) => p.assignedSections && p.assignedSections.includes(section.id));
                      explicit.forEach((p) => {
                        if (!matchingProducts.some((existing) => existing.id === p.id)) {
                          matchingProducts.push(p);
                        }
                      });

                      const totalMatching = matchingProducts.length;
                      const maxLimit = section.layout?.maxProducts || 8;
                      const displayedCount = Math.min(totalMatching, maxLimit);

                      return (
                        <div
                          key={section.id}
                          className={`bg-white rounded-2xl border transition shadow-xs hover:shadow-md p-5 ${
                            section.enabled ? "border-gray-200" : "border-gray-200/60 bg-gray-50/50 opacity-75"
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                            {/* Left: Reorder & Main Info */}
                            <div className="flex items-start gap-3.5 flex-1 min-w-0">
                              {/* Order & Reorder Arrows */}
                              <div className="flex flex-col items-center justify-center shrink-0 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleMoveSection(index, "up")}
                                  disabled={index === 0}
                                  className={`p-1 rounded hover:bg-gray-100 transition cursor-pointer ${
                                    index === 0 ? "text-gray-200 cursor-not-allowed" : "text-gray-500 hover:text-spirit-700"
                                  }`}
                                  title="Move Section Up"
                                >
                                  <MoveUp size={14} />
                                </button>
                                <span className="text-[11px] font-bold font-mono text-gray-500 my-0.5">
                                  #{index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleMoveSection(index, "down")}
                                  disabled={index === (storeSettings.sections || defaultSections).length - 1}
                                  className={`p-1 rounded hover:bg-gray-100 transition cursor-pointer ${
                                    index === (storeSettings.sections || defaultSections).length - 1
                                      ? "text-gray-200 cursor-not-allowed"
                                      : "text-gray-500 hover:text-spirit-700"
                                  }`}
                                  title="Move Section Down"
                                >
                                  <MoveDown size={14} />
                                </button>
                              </div>

                              {/* Title, Badge & Meta */}
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-base font-serif font-bold text-gray-900 truncate">
                                    {section.heading}
                                  </h3>
                                  {section.badge && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-spirit-50 text-spirit-800 border border-spirit-200 uppercase tracking-wider">
                                      {section.badge}
                                    </span>
                                  )}
                                  <button
                                    onClick={() => handleToggleSectionEnabled(section.id)}
                                    className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition ${
                                      section.enabled
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                        : "bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200"
                                    }`}
                                    title="Click to toggle section visibility on the storefront"
                                  >
                                    {section.enabled ? (
                                      <>
                                        <CircleCheck className="w-3 h-3 mr-1 text-emerald-500" />
                                        Visible on Store
                                      </>
                                    ) : (
                                      <>
                                        <EyeOff className="w-3 h-3 mr-1 text-gray-400" />
                                        Hidden
                                      </>
                                    )}
                                  </button>
                                </div>

                                {section.subheading && (
                                  <p className="text-xs text-gray-500 line-clamp-1">{section.subheading}</p>
                                )}

                                {/* Badges for layout, product source & limit */}
                                <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px]">
                                  {/* Grid columns */}
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                                    <LayoutGrid className="w-3 h-3 mr-1 text-gray-500" />
                                    {section.layout?.columns || 4} Columns Grid
                                  </span>

                                  {/* Max products limit */}
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                                    <Tag className="w-3 h-3 mr-1 text-gray-500" />
                                    Limit: {maxLimit} Products (Showing {displayedCount})
                                  </span>

                                  {/* Product source */}
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-spirit-50 text-spirit-800 font-medium border border-spirit-200/50">
                                    <Layers className="w-3 h-3 mr-1 text-spirit-600" />
                                    {src.type === "all"
                                      ? "Source: All Catalog"
                                      : src.type === "by_category"
                                      ? `Categories: ${(src.selectedCategories || []).join(", ") || "None"}`
                                      : src.type === "specific_products"
                                      ? `Specific: ${(src.selectedProductIds || []).length} Chosen Products`
                                      : `Area: ${src.assignedArea || "featured"}`}
                                  </span>

                                  {section.showViewAll && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-spirit-50 text-spirit-800 font-medium border border-spirit-200/50">
                                      View All: {section.viewAllCategory || "All"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Middle / Right: Product Avatars Preview & Actions */}
                            <div className="flex items-center justify-between lg:justify-end gap-4 w-full lg:w-auto border-t lg:border-t-0 pt-3 lg:pt-0 border-gray-100">
                              {/* Product avatars thumbnails */}
                              <div className="flex items-center gap-1.5" title="Sample products in this section">
                                {matchingProducts.slice(0, 4).map((p) => (
                                  <img
                                    key={p.id}
                                    src={p.image}
                                    alt={p.name}
                                    className="w-8 h-8 rounded-md object-cover border border-gray-200 bg-gray-50"
                                    title={p.name}
                                  />
                                ))}
                                {totalMatching > 4 && (
                                  <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-1.5 py-1 rounded">
                                    +{totalMatching - 4}
                                  </span>
                                )}
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditSectionModal(section)}
                                  className="px-3 py-1.5 text-xs font-bold text-spirit-800 bg-spirit-50 hover:bg-spirit-100 rounded-lg border border-spirit-200/80 transition flex items-center gap-1 cursor-pointer"
                                  title="Edit section layout, heading & products"
                                >
                                  <Pencil size={13} />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateSection(section)}
                                  className="p-1.5 text-gray-400 hover:text-spirit-700 hover:bg-spirit-50 rounded-lg transition cursor-pointer"
                                  title="Duplicate Section"
                                >
                                  <Copy size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSection(section.id)}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                  title="Delete Section"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Section Add/Edit Modal */}
                {sectionModalOpen && (
                  <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-2xl w-full p-6 my-auto max-h-[92vh] flex flex-col animate-fade-in">
                      {/* Modal Header */}
                      <div className="flex justify-between items-center pb-3 border-b border-gray-100 shrink-0">
                        <div>
                          <h3 className="text-xl font-serif font-bold text-gray-900 flex items-center gap-2">
                            <LayoutGrid className="w-5 h-5 text-spirit-700" />
                            {editingSection ? "Edit Storefront Section" : "Create Storefront Section"}
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Adjust section heading, column layout, product display limit, and targeted products.
                          </p>
                        </div>
                        <button
                          onClick={() => setSectionModalOpen(false)}
                          className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <form onSubmit={handleSaveSection} className="space-y-5 overflow-y-auto py-4 pr-1 flex-1">
                        {/* 1. SECTION HEADING & BADGE */}
                        <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-200 space-y-3">
                          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                            <PenTool className="w-3.5 h-3.5 text-spirit-700" />
                            Section Heading & Content
                          </h4>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="md:col-span-2">
                              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                                Section Heading <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={sectionForm.heading}
                                onChange={(e) => setSectionForm({ ...sectionForm, heading: e.target.value })}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none font-semibold text-gray-800"
                                placeholder="e.g. Rare Yemeni Aqeeq Treasures"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                                Eyebrow Badge (Optional)
                              </label>
                              <input
                                type="text"
                                value={sectionForm.badge || ""}
                                onChange={(e) => setSectionForm({ ...sectionForm, badge: e.target.value })}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                                placeholder="e.g. Sacred Collection"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                              Subheading / Description
                            </label>
                            <input
                              type="text"
                              value={sectionForm.subheading || ""}
                              onChange={(e) => setSectionForm({ ...sectionForm, subheading: e.target.value })}
                              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none text-gray-600"
                              placeholder="e.g. Masterfully engraved spiritual rings with authentic natural stones."
                            />
                          </div>

                          {/* View All button config */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-gray-200/60">
                            <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-200">
                              <span className="text-xs font-semibold text-gray-700">Show &quot;View All&quot; Link</span>
                              <input
                                type="checkbox"
                                checked={sectionForm.showViewAll}
                                onChange={(e) => setSectionForm({ ...sectionForm, showViewAll: e.target.checked })}
                                className="rounded border-gray-300 text-spirit-800 focus:ring-spirit-500 w-4 h-4 cursor-pointer"
                              />
                            </div>
                            {sectionForm.showViewAll && (
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-600 font-semibold whitespace-nowrap">Filter To:</span>
                                <select
                                  value={sectionForm.viewAllCategory || "All"}
                                  onChange={(e) => setSectionForm({ ...sectionForm, viewAllCategory: e.target.value })}
                                  className="w-full px-2.5 py-2 rounded-lg border border-gray-200 text-xs bg-white focus:ring-2 focus:ring-spirit-500 outline-none"
                                >
                                  <option value="All">All Categories</option>
                                  {(storeSettings.categories || defaultCategories).map((c) => (
                                    <option key={c.id} value={c.name}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 2. LAYOUT ADJUSTMENT & PRODUCT NUMBER */}
                        <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-200 space-y-3">
                          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-spirit-700" />
                            Section Layout Adjustment & Product Limit
                          </h4>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Grid Columns */}
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1.5">
                                Grid Columns (Desktop)
                              </label>
                              <div className="grid grid-cols-5 gap-1.5">
                                {[2, 3, 4, 5, 6].map((cols) => (
                                  <button
                                    type="button"
                                    key={cols}
                                    onClick={() =>
                                      setSectionForm({
                                        ...sectionForm,
                                        layout: { ...sectionForm.layout, columns: cols },
                                      })
                                    }
                                    className={`py-2 text-xs font-bold rounded-lg border transition cursor-pointer text-center ${
                                      sectionForm.layout?.columns === cols
                                        ? "bg-spirit-800 text-white border-spirit-800 shadow-xs"
                                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                                    }`}
                                  >
                                    {cols} Cols
                                  </button>
                                ))}
                              </div>
                              <p className="text-[10px] text-gray-500 mt-1">
                                Controls how many product cards are displayed per row.
                              </p>
                            </div>

                            {/* Max Products Limit */}
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1.5">
                                Number of Products to Display
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={1}
                                  max={48}
                                  value={sectionForm.layout?.maxProducts || 8}
                                  onChange={(e) =>
                                    setSectionForm({
                                      ...sectionForm,
                                      layout: {
                                        ...sectionForm.layout,
                                        maxProducts: Math.max(1, parseInt(e.target.value) || 1),
                                      },
                                    })
                                  }
                                  className="w-24 px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white font-bold text-spirit-950 focus:ring-2 focus:ring-spirit-500 outline-none text-center"
                                />
                                <div className="flex items-center gap-1 flex-wrap">
                                  {[4, 8, 12, 16].map((num) => (
                                    <button
                                      type="button"
                                      key={num}
                                      onClick={() =>
                                        setSectionForm({
                                          ...sectionForm,
                                          layout: { ...sectionForm.layout, maxProducts: num },
                                        })
                                      }
                                      className={`px-2 py-1 text-[11px] font-bold rounded border transition cursor-pointer ${
                                        sectionForm.layout?.maxProducts === num
                                          ? "bg-spirit-100 text-spirit-800 border-spirit-300"
                                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-100"
                                      }`}
                                    >
                                      {num}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <p className="text-[10px] text-gray-500 mt-1">
                                Caps maximum products shown in this section.
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 3. PRODUCT & CATEGORY TARGETING */}
                        <div className="bg-gray-50/70 p-4 rounded-xl border border-gray-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                              <Package className="w-3.5 h-3.5 text-spirit-700" />
                              Displaying Specific Products & Categories
                            </h4>
                            <span className="text-[11px] text-spirit-800 font-semibold bg-spirit-50 px-2 py-0.5 rounded border border-spirit-200">
                              Targeting Strategy
                            </span>
                          </div>

                          {/* Source Strategy Tabs */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-gray-200/70 p-1 rounded-lg">
                            <button
                              type="button"
                              onClick={() =>
                                setSectionForm({
                                  ...sectionForm,
                                  productSource: { ...sectionForm.productSource, type: "all" },
                                })
                              }
                              className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer text-center ${
                                sectionForm.productSource.type === "all"
                                  ? "bg-white text-spirit-900 shadow-xs"
                                  : "text-gray-600 hover:text-gray-900"
                              }`}
                            >
                              All Catalog
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSectionForm({
                                  ...sectionForm,
                                  productSource: { ...sectionForm.productSource, type: "by_category" },
                                })
                              }
                              className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer text-center ${
                                sectionForm.productSource.type === "by_category"
                                  ? "bg-white text-spirit-900 shadow-xs"
                                  : "text-gray-600 hover:text-gray-900"
                              }`}
                            >
                              By Category
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSectionForm({
                                  ...sectionForm,
                                  productSource: { ...sectionForm.productSource, type: "specific_products" },
                                })
                              }
                              className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer text-center ${
                                sectionForm.productSource.type === "specific_products"
                                  ? "bg-white text-spirit-900 shadow-xs"
                                  : "text-gray-600 hover:text-gray-900"
                              }`}
                            >
                              Specific Products
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSectionForm({
                                  ...sectionForm,
                                  productSource: { ...sectionForm.productSource, type: "assigned_area" },
                                })
                              }
                              className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer text-center ${
                                sectionForm.productSource.type === "assigned_area"
                                  ? "bg-white text-spirit-900 shadow-xs"
                                  : "text-gray-600 hover:text-gray-900"
                              }`}
                            >
                              Assigned Area
                            </button>
                          </div>

                          {/* 3A. Strategy: BY CATEGORY */}
                          {sectionForm.productSource.type === "by_category" && (
                            <div className="space-y-2 bg-white p-3.5 rounded-xl border border-gray-200">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-gray-700">Select Categories for this Section:</span>
                                <span className="text-[11px] text-gray-500">
                                  {(sectionForm.productSource.selectedCategories || []).length} Selected
                                </span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {(storeSettings.categories || defaultCategories).map((cat) => {
                                  const isSelected = (sectionForm.productSource.selectedCategories || []).includes(cat.name);
                                  const count = products.filter(
                                    (p) => p.category?.toLowerCase() === cat.name.toLowerCase()
                                  ).length;
                                  return (
                                    <label
                                      key={cat.id}
                                      className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition ${
                                        isSelected
                                          ? "bg-spirit-50 border-spirit-300 text-spirit-900 font-semibold"
                                          : "border-gray-200 hover:bg-gray-50 text-gray-700"
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(e) => {
                                          const current = sectionForm.productSource.selectedCategories || [];
                                          const updated = e.target.checked
                                            ? [...current, cat.name]
                                            : current.filter((c) => c !== cat.name);
                                          setSectionForm({
                                            ...sectionForm,
                                            productSource: {
                                              ...sectionForm.productSource,
                                              selectedCategories: updated,
                                            },
                                          });
                                        }}
                                        className="rounded border-gray-300 text-spirit-800 focus:ring-spirit-500 w-3.5 h-3.5 cursor-pointer"
                                      />
                                      <span className="truncate">{cat.name}</span>
                                      <span className="text-[10px] text-gray-400 font-normal ml-auto">({count})</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* 3B. Strategy: SPECIFIC PRODUCTS PICKER */}
                          {sectionForm.productSource.type === "specific_products" && (
                            <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-gray-200">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <span className="text-xs font-bold text-gray-700">
                                  Select Specific Products to Display:
                                </span>
                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                  <div className="relative flex-1 sm:w-48">
                                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                    <input
                                      type="text"
                                      value={sectionProductSearch}
                                      onChange={(e) => setSectionProductSearch(e.target.value)}
                                      placeholder="Search products..."
                                      className="w-full pl-8 pr-2 py-1 text-xs rounded border border-gray-200 outline-none focus:ring-1 focus:ring-spirit-500"
                                    />
                                  </div>
                                  <span className="text-[11px] font-bold text-spirit-800 bg-spirit-50 px-2 py-1 rounded border border-spirit-200 whitespace-nowrap">
                                    {(sectionForm.productSource.selectedProductIds || []).length} Picked
                                  </span>
                                </div>
                              </div>

                              {/* Checklist of products */}
                              <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-lg pr-1">
                                {products
                                  .filter((p) => {
                                    if (!sectionProductSearch.trim()) return true;
                                    const q = sectionProductSearch.toLowerCase();
                                    return (
                                      p.name?.toLowerCase().includes(q) ||
                                      p.category?.toLowerCase().includes(q) ||
                                      p.sku?.toLowerCase().includes(q)
                                    );
                                  })
                                  .map((product) => {
                                    const isChecked = (
                                      sectionForm.productSource.selectedProductIds || []
                                    ).includes(product.id);
                                    return (
                                      <label
                                        key={product.id}
                                        className={`flex items-center gap-3 p-2 hover:bg-gray-50 text-xs cursor-pointer transition ${
                                          isChecked ? "bg-spirit-50/70" : ""
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={(e) => {
                                            const current =
                                              sectionForm.productSource.selectedProductIds || [];
                                            const updated = e.target.checked
                                              ? [...current, product.id]
                                              : current.filter((id) => id !== product.id);
                                            setSectionForm({
                                              ...sectionForm,
                                              productSource: {
                                                ...sectionForm.productSource,
                                                selectedProductIds: updated,
                                              },
                                            });
                                          }}
                                          className="rounded border-gray-300 text-spirit-800 focus:ring-spirit-500 w-4 h-4 cursor-pointer"
                                        />
                                        <img
                                          src={product.image}
                                          alt=""
                                          className="w-9 h-9 rounded object-cover border border-gray-200 bg-gray-100 shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="font-bold text-gray-900 truncate">{product.name}</div>
                                          <div className="text-[11px] text-gray-400 flex items-center gap-2">
                                            <span>{product.category}</span>
                                            <span>•</span>
                                            <span className="font-semibold text-spirit-800">{formatPrice(product.price, product.currency)}</span>
                                          </div>
                                        </div>
                                      </label>
                                    );
                                  })}
                              </div>
                            </div>
                          )}

                          {/* 3C. Strategy: ASSIGNED DISPLAY AREA */}
                          {sectionForm.productSource.type === "assigned_area" && (
                            <div className="space-y-2 bg-white p-3.5 rounded-xl border border-gray-200">
                              <label className="block text-xs font-bold text-gray-700 mb-1">
                                Select Display Area:
                              </label>
                              <select
                                value={sectionForm.productSource.assignedArea || "featured"}
                                onChange={(e) =>
                                  setSectionForm({
                                    ...sectionForm,
                                    productSource: {
                                      ...sectionForm.productSource,
                                      assignedArea: e.target.value as any,
                                    },
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:ring-2 focus:ring-spirit-500 outline-none font-semibold text-gray-800"
                              >
                                <option value="featured">Featured Spotlight</option>
                                <option value="best_sellers">Best Sellers</option>
                                <option value="catalog">Standard Catalog</option>
                                <option value="flash_deal">Flash Deal</option>
                                <option value="hero">Hero Spotlight</option>
                              </select>
                              <p className="text-[11px] text-gray-500">
                                This section will pull all products whose &quot;Display Area&quot; matches this setting.
                              </p>
                            </div>
                          )}

                          {/* 3D. Strategy: ALL CATALOG */}
                          {sectionForm.productSource.type === "all" && (
                            <div className="bg-white p-3 rounded-lg border border-gray-200 text-xs text-gray-600">
                              This section will display all available catalog items up to the maximum product limit of{" "}
                              <strong className="text-spirit-950">{sectionForm.layout?.maxProducts || 8} products</strong>.
                            </div>
                          )}
                        </div>

                        {/* Modal Action Buttons */}
                        <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                          <button
                            type="button"
                            onClick={() => setSectionModalOpen(false)}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-6 py-2.5 rounded-xl text-xs font-bold bg-spirit-800 text-white hover:bg-spirit-700 transition shadow-md flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-4 h-4" />
                            {editingSection ? "Update Section" : "Create Section"}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CATEGORIES & POPULAR SHOWCASE SUB-TAB */}
            {productView === "list" && productSubTab === "categories" && (
              <div className="space-y-6">
                {/* Info Card */}
                <div className="bg-gradient-to-r from-spirit-50 via-spirit-100/30 to-spirit-50 border border-spirit-200/80 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-spirit-950 font-bold">
                      <Sparkles className="w-5 h-5 text-spirit-700" />
                      <span>Dynamic Category System</span>
                    </div>
                    <p className="text-xs text-spirit-900/80 mt-1 max-w-2xl leading-relaxed">
                      Categories here dynamically populate the top filter bar and product groupings on the Store page.
                      Toggle the <strong className="text-spirit-950">⭐ Popular Showcase</strong> switch on any category
                      to feature it inside the prominent 4-card Popular Categories section.
                    </p>
                  </div>
                  <button
                    onClick={handleOpenAddCategory}
                    className="bg-spirit-800 text-white font-bold py-2.5 px-5 rounded-xl hover:bg-spirit-700 transition shadow-sm flex items-center text-sm shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Category
                  </button>
                </div>

                {/* Categories Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(storeSettings.categories || defaultCategories).map((cat) => {
                    const categoryProducts = products.filter(
                      (p) => p.category?.toLowerCase() === cat.name.toLowerCase()
                    );
                    const isPopular = cat.isPopular ?? true;

                    return (
                      <div
                        key={cat.id}
                        className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                      >
                        {/* Image Header */}
                        <div className="h-36 relative bg-gray-100 overflow-hidden">
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                          <div className="absolute bottom-3 left-4 right-4 flex justify-between items-end">
                            <div>
                              <h3 className="text-lg font-serif font-bold text-white leading-tight">
                                {cat.name}
                              </h3>
                              <p className="text-xs text-spirit-200/90 font-medium mt-0.5">
                                {cat.subtitle || `${categoryProducts.length} Items`}
                              </p>
                            </div>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white font-bold">
                              {categoryProducts.length} Products
                            </span>
                          </div>

                          {/* Popular Tag Badge */}
                          <div className="absolute top-3 right-3">
                            <button
                              onClick={() => handleTogglePopularCategory(cat.id)}
                              className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center shadow-xs transition cursor-pointer ${
                                isPopular
                                  ? "bg-spirit-800 text-white hover:bg-spirit-700"
                                  : "bg-black/40 text-gray-300 hover:bg-black/60"
                              }`}
                              title={isPopular ? "Featured in Popular Showcase" : "Click to feature in Popular Showcase"}
                            >
                              <Star className={`w-3 h-3 mr-1 ${isPopular ? "fill-white" : ""}`} />
                              {isPopular ? "Popular" : "Standard"}
                            </button>
                          </div>
                        </div>

                        {/* Card Body & Actions */}
                        <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <span>Showcase Status:</span>
                              <span className={isPopular ? "text-spirit-800 font-bold" : "text-gray-400 font-medium"}>
                                {isPopular ? "⭐ Active in 4-Card Grid" : "Top Filter Only"}
                              </span>
                            </div>

                            {/* Direct "Add Product for this Category" Button */}
                            <button
                              onClick={() => handleAddProductForCategory(cat.name)}
                              className="w-full py-2 px-3 rounded-lg bg-spirit-50 hover:bg-spirit-100 text-spirit-800 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-spirit-200/60"
                            >
                              <Plus className="w-3.5 h-3.5 text-spirit-600" />
                              Add Product to {cat.name}
                            </button>
                          </div>

                          <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                            <button
                              onClick={() => {
                                setProductCategoryFilter(cat.name);
                                setProductSubTab("inventory");
                              }}
                              className="text-xs text-gray-500 hover:text-spirit-700 font-medium flex items-center gap-1 cursor-pointer"
                            >
                              View Products ({categoryProducts.length}) <ChevronRight className="w-3 h-3" />
                            </button>

                            <div className="flex items-center space-x-1">
                              <button
                                onClick={() => handleEditCategory(cat)}
                                className="p-1.5 text-gray-400 hover:text-spirit-600 hover:bg-spirit-50 rounded-lg transition cursor-pointer"
                                title="Edit Category"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                title="Delete Category"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Category Add/Edit Modal */}
                {categoryModalOpen && (
                  <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full p-4 sm:p-5 my-auto max-h-[90vh] flex flex-col animate-fade-in">
                      <div className="flex justify-between items-center mb-3 pb-2.5 border-b border-gray-100 shrink-0">
                        <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900">
                          {editingCategory ? "Edit Category" : "Add New Category"}
                        </h3>
                        <button
                          onClick={() => setCategoryModalOpen(false)}
                          className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <form onSubmit={handleSaveCategory} className="space-y-3 overflow-y-auto pr-1 flex-1">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                            Category Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={categoryForm.name}
                            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. Sacred Oils & Oud"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                            Subtitle / Tagline
                          </label>
                          <input
                            type="text"
                            value={categoryForm.subtitle || ""}
                            onChange={(e) => setCategoryForm({ ...categoryForm, subtitle: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. 12+ Rare Pure Scents"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                            Cover Image URL
                          </label>
                          <input
                            type="text"
                            required
                            value={categoryForm.image}
                            onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="https://images.unsplash.com/..."
                          />

                          {/* Preset Images Chooser */}
                          <div className="mt-1.5">
                            <span className="text-[10px] text-gray-400 block mb-1 font-medium">
                              Or pick curated spiritual photography:
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { name: "Rings / Aqeeq", url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=400&auto=format&fit=crop" },
                                { name: "Crystal Beads", url: "https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?q=80&w=400&auto=format&fit=crop" },
                                { name: "Pure Musk", url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=400&auto=format&fit=crop" },
                                { name: "Zamzam Flacon", url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=400&auto=format&fit=crop" },
                                { name: "Calligraphy", url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=400&auto=format&fit=crop" },
                                { name: "Bakhoor & Oud", url: "https://images.unsplash.com/photo-1615486511262-c7b5c7f4297e?q=80&w=400&auto=format&fit=crop" },
                              ].map((preset) => (
                                <button
                                  type="button"
                                  key={preset.name}
                                  onClick={() => setCategoryForm({ ...categoryForm, image: preset.url })}
                                  className="text-[10px] py-1 px-1.5 rounded border border-gray-200 text-gray-600 hover:border-spirit-500 hover:text-spirit-800 bg-gray-50 text-left truncate transition cursor-pointer"
                                >
                                  {preset.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Popular Showcase Toggle */}
                        <div className="pt-2.5 pb-0.5 border-t border-gray-100 flex items-center justify-between">
                          <div>
                            <span className="text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-1.5">
                              <Star className="w-3.5 h-3.5 text-spirit-600 fill-spirit-600" />
                              Feature in Popular Showcase
                            </span>
                            <span className="text-[10px] sm:text-[11px] text-gray-500 block">
                              Include in visual cards showcase on store front.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCategoryForm({ ...categoryForm, isPopular: !categoryForm.isPopular })}
                            className={`relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                              categoryForm.isPopular ? "bg-spirit-800" : "bg-gray-200"
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                categoryForm.isPopular ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCategoryModalOpen(false)}
                            className="px-3.5 py-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-1.5 bg-spirit-800 text-white text-xs sm:text-sm font-bold rounded-lg hover:bg-spirit-700 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {editingCategory ? "Update Category" : "Save Category"}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* COUNTDOWN COUNTER & PRODUCT TIMERS SUB-TAB */}
            {productView === "list" && productSubTab === "counter" && (
              <div className="space-y-6">
                <ProductCountdownsManager
                  products={products}
                  countdowns={storeSettings.productCountdowns || defaultProductCountdowns}
                  onSave={handleSaveCountdowns}
                />
              </div>
            )}

            {/* STORE PAGE BANNERS & CONTENT SUB-TAB */}
            {productView === "list" && productSubTab === "page_content" && (
              <div className="space-y-6">
                <form onSubmit={handleSavePageSettings} className="space-y-8">
                  {/* Announcement Bar */}
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
                    <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                      <h3 className="font-serif font-bold text-gray-900 text-lg">Top Announcement Bar</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-500">Enable:</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              announcement: {
                                ...pageSettingsForm.announcement,
                                enabled: !pageSettingsForm.announcement.enabled,
                              },
                            })
                          }
                          className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            pageSettingsForm.announcement.enabled ? "bg-spirit-600" : "bg-gray-300"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              pageSettingsForm.announcement.enabled ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Announcement Text
                      </label>
                      <input
                        type="text"
                        value={pageSettingsForm.announcement.text}
                        onChange={(e) =>
                          setPageSettingsForm({
                            ...pageSettingsForm,
                            announcement: { ...pageSettingsForm.announcement, text: e.target.value },
                          })
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Sanctuary Hero Banner */}
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
                    <h3 className="font-serif font-bold text-gray-900 text-lg pb-3 border-b border-gray-100">
                      Storefront Hero Banner
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Badge Pill</label>
                        <input
                          type="text"
                          value={pageSettingsForm.hero.badge}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              hero: { ...pageSettingsForm.hero, badge: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title Heading</label>
                        <input
                          type="text"
                          value={pageSettingsForm.hero.title}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              hero: { ...pageSettingsForm.hero, title: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Highlight Word (Gold Accent)
                        </label>
                        <input
                          type="text"
                          value={pageSettingsForm.hero.highlight}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              hero: { ...pageSettingsForm.hero, highlight: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none text-spirit-800 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Discount Tag</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={pageSettingsForm.hero.discountTag}
                            onChange={(e) =>
                              setPageSettingsForm({
                                ...pageSettingsForm,
                                hero: { ...pageSettingsForm.hero, discountTag: e.target.value },
                              })
                            }
                            className="flex-1 px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                          />
                          <input
                            type="text"
                            value={pageSettingsForm.hero.discountPercent}
                            onChange={(e) =>
                              setPageSettingsForm({
                                ...pageSettingsForm,
                                hero: { ...pageSettingsForm.hero, discountPercent: e.target.value },
                              })
                            }
                            className="w-20 px-2 py-2 text-center rounded-lg border border-gray-200 text-sm font-bold text-red-600"
                          />
                        </div>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Subtitle</label>
                        <textarea
                          rows={2}
                          value={pageSettingsForm.hero.subtitle}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              hero: { ...pageSettingsForm.hero, subtitle: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Hero Showcase Image URL
                        </label>
                        <input
                          type="text"
                          value={pageSettingsForm.hero.image}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              hero: { ...pageSettingsForm.hero, image: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-spirit-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Dual Promo Banners */}
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
                    <h3 className="font-serif font-bold text-gray-900 text-lg pb-3 border-b border-gray-100">
                      Dual Promotional Banners (Amber & Emerald)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Banner 1 */}
                      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                        <span className="text-xs font-bold text-amber-900 uppercase">Banner 1 (Amber Glow)</span>
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner1.tag}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner1: { ...pageSettingsForm.promoBanners.banner1, tag: e.target.value },
                              },
                            })
                          }
                          placeholder="Tag"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner1.title}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner1: { ...pageSettingsForm.promoBanners.banner1, title: e.target.value },
                              },
                            })
                          }
                          placeholder="Title"
                          className="w-full px-3 py-1.5 text-sm font-bold rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner1.subtitle}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner1: { ...pageSettingsForm.promoBanners.banner1, subtitle: e.target.value },
                              },
                            })
                          }
                          placeholder="Subtitle"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner1.image}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner1: { ...pageSettingsForm.promoBanners.banner1, image: e.target.value },
                              },
                            })
                          }
                          placeholder="Image URL"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                      </div>

                      {/* Banner 2 */}
                      <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                        <span className="text-xs font-bold text-emerald-900 uppercase">Banner 2 (Emerald Grace)</span>
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner2.tag}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner2: { ...pageSettingsForm.promoBanners.banner2, tag: e.target.value },
                              },
                            })
                          }
                          placeholder="Tag"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner2.title}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner2: { ...pageSettingsForm.promoBanners.banner2, title: e.target.value },
                              },
                            })
                          }
                          placeholder="Title"
                          className="w-full px-3 py-1.5 text-sm font-bold rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner2.subtitle}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner2: { ...pageSettingsForm.promoBanners.banner2, subtitle: e.target.value },
                              },
                            })
                          }
                          placeholder="Subtitle"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                        <input
                          type="text"
                          value={pageSettingsForm.promoBanners.banner2.image}
                          onChange={(e) =>
                            setPageSettingsForm({
                              ...pageSettingsForm,
                              promoBanners: {
                                ...pageSettingsForm.promoBanners,
                                banner2: { ...pageSettingsForm.promoBanners.banner2, image: e.target.value },
                              },
                            })
                          }
                          placeholder="Image URL"
                          className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-gray-100">
                    <button
                      type="submit"
                      className="bg-spirit-900 text-white font-bold px-8 py-3 rounded-xl hover:bg-spirit-800 transition shadow-md flex items-center gap-2 cursor-pointer"
                    >
                      <Save className="w-5 h-5" />
                      Save Store Page Content
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* PRODUCT FORM */}
            {productView === "form" && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-3 animate-fade-in"
              >
                {/* Product Name & Description — open by default (holds the required Name field) */}
                <div className="relative border border-gray-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowNameSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showNameSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide transition-colors">
                      Product Name &amp; Description
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showNameSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showNameSection && (
                    <div className="p-5 border-t border-gray-100 space-y-5 animate-fade-in rounded-b-md">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          Product Name
                        </label>
                        <input
                          type="text"
                          required
                          value={productForm.name}
                          onChange={(e) => {
                            const name = e.target.value;
                            setProductForm((prev) => ({
                              ...prev,
                              name,
                              slug: prev.slug ? prev.slug : slugify(name),
                            }));
                          }}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                          placeholder="e.g. Yemeni Aqeeq Ring"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          Short Description
                          <span className="text-gray-400 text-xs ml-2 font-normal">
                            (Shown in listings &amp; used for on-site search)
                          </span>
                        </label>
                        <SimpleRichTextEditor
                          key={`desc-${editProductId || "new"}`}
                          value={productForm.description || ""}
                          onChange={(description) =>
                            setProductForm((prev) => ({ ...prev, description }))
                          }
                          placeholder="Short summary shown on product cards and search results..."
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          Slug (URL-friendly)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={productForm.slug || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, slug: slugify(e.target.value) })
                            }
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none font-mono text-sm"
                            placeholder="e.g. natural-yemeni-aqeeq-ring"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({ ...productForm, slug: slugify(productForm.name) })
                            }
                            title="Regenerate from product name"
                            className="px-3 rounded-lg border border-gray-200 text-gray-500 hover:text-spirit-700 hover:border-spirit-400 transition shrink-0"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* SEO & Search — collapsed by default, expanded via the arrow button */}
                <div className="relative border border-gray-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowSeoSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showSeoSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide transition-colors">
                      SEO &amp; Search
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showSeoSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showSeoSection && (
                    <div className="p-5 border-t border-gray-100 animate-fade-in rounded-b-md">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Meta Title
                          </label>
                          <input
                            type="text"
                            value={productForm.metaTitle || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, metaTitle: e.target.value })
                            }
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. Natural Yemeni Aqeeq Ring | Improveaura"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Overrides the browser tab title &amp; search engine result title. Falls back to the product name.
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Meta Description
                          </label>
                          <textarea
                            rows={2}
                            value={productForm.metaDescription || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, metaDescription: e.target.value })
                            }
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none resize-none"
                            placeholder="A short, compelling summary shown under the title in search engine results..."
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            SEO Keywords
                          </label>
                          <input
                            type="text"
                            value={productForm.seoKeywords || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, seoKeywords: e.target.value })
                            }
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. yemeni aqeeq ring, islamic jewelry, aqeeq stone"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Comma-separated keywords for search engines.
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            Search Tags
                          </label>
                          <input
                            type="text"
                            value={productForm.searchTags || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, searchTags: e.target.value })
                            }
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none"
                            placeholder="e.g. ring, aqeeq, silver, protection"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Comma-separated tags to help customers find this product in the on-site search bar.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Badges (Choice, Sale, Sold, Stock, Discount) — collapsed by default */}
                <div className="relative border border-gray-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowBadgesSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showBadgesSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide transition-colors">
                      Badges <span className="ml-2 text-xs text-spirit-300 group-hover:text-white/80 font-normal normal-case transition-colors">(Optional)</span>
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showBadgesSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showBadgesSection && (
                    <div className="p-5 border-t border-gray-100 animate-fade-in rounded-b-md">
                      <p className="text-xs text-gray-500 mb-4">
                        Turn on the badges this product should show on its card and product page. The color pickers further down only restyle a badge that's already turned on here — they don't show it by themselves.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6 pb-6 border-b border-gray-100">
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({ ...productForm, isChoice: !productForm.isChoice })
                            }
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isChoice ? "bg-spirit-600" : "bg-gray-200"}`}
                          >
                            <span className="sr-only">Use setting</span>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isChoice ? "translate-x-5" : "translate-x-0"}`}
                            />
                          </button>
                          <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                            <Star className="w-4 h-4 mr-2 text-gray-500" />
                            Show "Choice" Badge
                          </span>
                        </div>

                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({ ...productForm, isSuperDeal: !productForm.isSuperDeal })
                            }
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isSuperDeal ? "bg-[#ef1f6b]" : "bg-gray-200"}`}
                          >
                            <span className="sr-only">Use setting</span>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isSuperDeal ? "translate-x-5" : "translate-x-0"}`}
                            />
                          </button>
                          <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                            <Flame className="w-4 h-4 mr-2 text-gray-500" />
                            Show "Welcome Deal · Free Shipping" Ribbon
                          </span>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5 flex items-center">
                            <TicketPercent className="w-4 h-4 mr-1.5 text-gray-500" />
                            Coupon Text
                          </label>
                          <input
                            type="text"
                            value={productForm.couponText || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, couponText: e.target.value })
                            }
                            placeholder="e.g. $5 OFF Coupon"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm max-w-md"
                          />
                          <p className="text-[11px] text-gray-500 mt-1">
                            Shown as a dashed coupon line on the product card. Leave empty to hide it.
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-gray-500 mb-4">
                        Override the background &amp; text color of each badge on this product's card. Leave any one alone to keep the site default.
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
                        {renderTagColorField("Choice", "choiceBg", "choiceText")}
                        {renderTagColorField("Sale", "saleBg", "saleText")}
                        {renderTagColorField("Sold", "soldBg", "soldText")}
                        {renderTagColorField("Stock", "stockBg", "stockText")}
                        {renderTagColorField("Low Stock", "stockLowBg", "stockLowText")}
                        {renderTagColorField("Discount %", "discountBg", "discountText")}
                      </div>
                    </div>
                  )}
                </div>

                {/* Noor Coins Conversion Rates — a site-wide setting (applies to every
                    product and every checkout), kept here since this is where an admin
                    is already thinking about coins while setting a product's reward.
                    Collapsed by default, like the other optional sections. */}
                <div className="relative border border-amber-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowCoinsSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showCoinsSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide flex items-center transition-colors">
                      <Coins className="w-4 h-4 mr-1.5 shrink-0 transition-transform duration-300 group-hover:scale-150" />
                      {COIN_NAME} — Conversion Rates
                      <span className="ml-2 text-xs text-spirit-300 group-hover:text-white/80 font-normal normal-case transition-colors">(Site-wide — applies to every product)</span>
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showCoinsSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showCoinsSection && (
                  <div className="bg-amber-50 p-6 border-t border-amber-200 animate-fade-in rounded-b-md">
                  <p className="text-xs text-amber-700/80 mb-4">
                    How much 1 {COIN_NAME} is worth in each currency. Used to work out the discount when a customer redeems coins at checkout, and as a reference when you set "Coins Earned Per Unit" below.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {CURRENCIES.map((c) => (
                      <div key={c.code}>
                        <label className="block text-xs font-bold text-amber-700 uppercase mb-1">
                          1 Coin in {c.code}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={coinRates[c.code] ?? String(DEFAULT_COIN_VALUE)}
                          onChange={(e) =>
                            setCoinRates({ ...coinRates, [c.code]: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-amber-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm bg-white"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-4">
                    <button
                      type="button"
                      onClick={handleSaveCoinRates}
                      disabled={isSavingCoinRates}
                      className="text-xs bg-spirit-900 text-white px-4 py-2.5 rounded-lg font-bold hover:bg-spirit-800 transition disabled:opacity-50"
                    >
                      {isSavingCoinRates ? "Saving..." : "Save Conversion Rates"}
                    </button>
                    {coinRatesSaved && (
                      <span className="text-xs font-bold text-green-600">Saved!</span>
                    )}
                  </div>

                  {/* Promotional Offer — base reward + limited-time bonus, credited to the
                      buyer's wallet once this order is marked Paid. Each card sweeps in the
                      same spirit-900/800 the left sidebar uses on hover, diagonally from the
                      bottom-right corner (same technique as the dashboard's stat tiles). */}
                  <div className="bg-white p-5 rounded-xl border border-amber-200 mt-6">
                    <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-1 flex items-center">
                      Promotional Offer{" "}
                      <span className="ml-2 text-xs text-gray-500 font-normal">(Optional, for this product)</span>
                    </h4>
                    <p className="text-xs text-gray-500 mb-4">
                      How many Noor Coins this product earns, plus an optional limited-time bonus. While the bonus is active, this product is featured in the customer Wallet tab to encourage buyers to grab the offer.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="group relative overflow-hidden bg-white rounded-xl border border-gray-200 hover:border-spirit-900 p-4 transition-colors duration-500">
                        <span className="absolute inset-0 bg-spirit-900 origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out pointer-events-none" />
                        <div className="relative z-10">
                          <label className="block text-xs font-bold text-gray-500 group-hover:text-white/70 uppercase mb-1 transition-colors duration-500">
                            Coins Earned Per Unit
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={productForm.coinsReward ?? ""}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                coinsReward: e.target.value === "" ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0),
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 group-hover:border-white/30 bg-white group-hover:bg-white/10 focus:ring-2 focus:ring-spirit-500 outline-none text-sm text-gray-900 group-hover:text-white placeholder-gray-400 group-hover:placeholder-white/50 transition-colors duration-500"
                            placeholder="e.g. 50"
                          />
                          <p className="text-[11px] text-gray-500 group-hover:text-white/60 mt-1 transition-colors duration-500">
                            Leave empty for no coins on this product.
                          </p>
                        </div>
                      </div>

                      <div className="group relative overflow-hidden bg-white rounded-xl border border-gray-200 hover:border-spirit-900 p-4 transition-colors duration-500">
                        <span className="absolute inset-0 bg-spirit-900 origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out pointer-events-none" />
                        <div className="relative z-10">
                          <label className="block text-xs font-bold text-gray-500 group-hover:text-white/70 uppercase mb-1 transition-colors duration-500">
                            Bonus Coins Per Unit
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={productForm.coinsPromoBonus ?? ""}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                coinsPromoBonus: e.target.value === "" ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0),
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 group-hover:border-white/30 bg-white group-hover:bg-white/10 focus:ring-2 focus:ring-spirit-500 outline-none text-sm text-gray-900 group-hover:text-white placeholder-gray-400 group-hover:placeholder-white/50 transition-colors duration-500"
                            placeholder="e.g. 20"
                          />
                          <p className="text-[11px] text-gray-500 group-hover:text-white/60 mt-1 transition-colors duration-500">
                            Extra coins on top, only while the offer is active.
                          </p>
                        </div>
                      </div>

                      <div className="group relative overflow-hidden bg-white rounded-xl border border-gray-200 hover:border-spirit-900 p-4 transition-colors duration-500">
                        <span className="absolute inset-0 bg-spirit-900 origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out pointer-events-none" />
                        <div className="relative z-10">
                          <label className="block text-xs font-bold text-gray-500 group-hover:text-white/70 uppercase mb-1 transition-colors duration-500">
                            Offer Ends At
                          </label>
                          <input
                            type="datetime-local"
                            value={productForm.coinsPromoEnd || ""}
                            onChange={(e) =>
                              setProductForm({ ...productForm, coinsPromoEnd: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 group-hover:border-white/30 bg-white group-hover:bg-white/10 focus:ring-2 focus:ring-spirit-500 outline-none text-sm text-gray-900 group-hover:text-white transition-colors duration-500 [color-scheme:light] group-hover:[color-scheme:dark]"
                          />
                          <p className="text-[11px] text-gray-500 group-hover:text-white/60 mt-1 transition-colors duration-500">
                            Bonus coins apply only until this moment.
                          </p>
                        </div>
                      </div>
                    </div>
                    {!!productForm.coinsPromoBonus && !productForm.coinsPromoEnd && (
                      <p className="text-[11px] text-red-500 mt-3">Set an end date/time, or the bonus coins won't apply (the offer is treated as never active).</p>
                    )}
                  </div>
                  </div>
                  )}
                </div>

                {/* Product Classification: Type, Ring Size & Material — kept on a single line.
                    Collapsible like the sections above, but open by default since it holds
                    required fields (Product Type, Category, Price, Cover Image) plus the
                    Storefront Display and Advanced Options groups nested inside it below. */}
                <div className="relative border border-spirit-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowClassificationSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showClassificationSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide flex items-center gap-2 transition-colors">
                      <Layers className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-150" />
                      Product Classification
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showClassificationSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showClassificationSection && (
                  <div className="bg-gradient-to-br from-spirit-50 to-white p-6 border-t border-spirit-100 space-y-4 animate-fade-in rounded-b-md">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={openProductTour}
                      className="flex items-center gap-1.5 text-xs font-bold text-spirit-700 hover:text-spirit-900 bg-white border border-spirit-200 hover:border-spirit-400 px-3 py-1.5 rounded-full transition shadow-sm cursor-pointer"
                      title="Show me how this works"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      How this works
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {/* Product Type Selector */}
                    <div className="space-y-2 flex-1 min-w-[150px]">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Product Type <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Layers className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          required
                          value={productForm.productType || ""}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              productType: (e.target.value || undefined) as Product["productType"],
                            })
                          }
                          className="w-full appearance-none pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                        >
                          <option value="" disabled>
                            Select type...
                          </option>
                          {PRODUCT_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* SKU — base/parent SKU; each variant below can optionally carry its own SKU */}
                    <div className="space-y-2 flex-1 min-w-[150px]">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        SKU
                        <span className="text-gray-400 text-[10px] ml-1 font-normal normal-case">(optional)</span>
                      </label>
                      <div className="relative">
                        <Tag className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={productForm.sku}
                          onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                          className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                          placeholder="SKU-123"
                        />
                      </div>
                    </div>

                    {/* Category Selector — a single field: pick from the list or type a custom category directly inside it */}
                    <div className="space-y-2 flex-1 min-w-[150px]" ref={categoryFieldRef}>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Category <span className="text-red-500">*</span>
                      </label>

                      <div className="relative">
                        <Tag className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              category: e.target.value,
                            })
                          }
                          onFocus={() => setCategoryDropdownOpen(true)}
                          placeholder="Select or type a category..."
                          className="w-full text-left pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setCategoryDropdownOpen((open) => !open)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-spirit-700 transition cursor-pointer"
                          title="Show category list"
                        >
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${categoryDropdownOpen ? "rotate-180" : ""}`} />
                        </button>

                        {categoryDropdownOpen && (
                          <div className="absolute z-20 mt-1.5 w-full max-h-56 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg py-1">
                            {(storeSettings.categories || defaultCategories).map((cat) => (
                              <button
                                type="button"
                                key={cat.id}
                                onClick={() => {
                                  setProductForm({ ...productForm, category: cat.name });
                                  setCategoryDropdownOpen(false);
                                }}
                                className="w-full text-left px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-spirit-50 hover:text-spirit-900 transition cursor-pointer"
                              >
                                {cat.name} {cat.isPopular ? "⭐" : ""}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Price — editable for simple products; becomes a read-only "from" range once variant prices exist
                        (e.g. once Herbs/Cosmetics weight/price combinations have been added via the Variant popup below). */}
                    <div className="space-y-2 flex-1 min-w-[150px]">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Price <span className="text-red-500">*</span>
                      </label>
                      {hasPricedVariants ? (
                        <div
                          className="w-full px-4 py-3 rounded-lg border border-dashed border-spirit-300 bg-spirit-50/70 text-sm font-bold text-spirit-900"
                          title="Auto-calculated from the variant prices added below"
                        >
                          {minVariantPrice === maxVariantPrice
                            ? formatPrice(minVariantPrice ?? undefined, productForm.currency)
                            : `${formatPrice(minVariantPrice ?? undefined, productForm.currency)} – ${formatPrice(maxVariantPrice ?? undefined, productForm.currency)}`}
                        </div>
                      ) : (
                        <input
                          type="text"
                          required
                          value={productForm.price}
                          onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                          placeholder="85.00"
                        />
                      )}
                      {hasPricedVariants && (
                        <p className="text-[10px] text-spirit-700/70">From the variant prices below</p>
                      )}
                    </div>

                    {/* Weight / Volume — Herbs/Cosmetics only; the product's primary weight, paired with Price above.
                        Additional weight/price combinations are added via the Variant popup below. */}
                    {(productForm.productType === "Herbs" || productForm.productType === "Cosmetics") && (
                      <div className="space-y-2 flex-1 min-w-[150px]">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Weight <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Scale className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            required
                            value={productForm.sizes?.[0] || ""}
                            onChange={(e) =>
                              setProductForm((prev) => ({
                                ...prev,
                                sizes: e.target.value ? [e.target.value] : [],
                              }))
                            }
                            className="w-full appearance-none pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                          >
                            <option value="" disabled>
                              Select...
                            </option>
                            {WEIGHT_VOLUME_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    )}

                    {/* Symbol — the currency applied to the base price and every variant price; kept compact since it's just a glyph */}
                    <div className="space-y-2 shrink-0 w-20">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Symbol</label>
                      <div className="relative">
                        <select
                          value={productForm.currency || "USD"}
                          onChange={(e) => setProductForm({ ...productForm, currency: e.target.value })}
                          title={CURRENCIES.find((c) => c.code === (productForm.currency || "USD"))?.label}
                          className="w-full appearance-none pl-3 pr-6 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                        >
                          {CURRENCIES.map((c) => (
                            <option key={c.code} value={c.code} title={c.label}>
                              {c.symbol}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3 h-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Ring Size Selector — only for Rings/Stones; picked value shows directly inside the field, like Category */}
                    {productForm.productType === "Rings/Stones" && (
                      <div className="space-y-2 flex-1 min-w-[150px]">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Ring Size <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Ruler className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            required
                            value={productForm.sizes?.[0] || ""}
                            onChange={(e) =>
                              setProductForm((prev) => ({
                                ...prev,
                                sizes: e.target.value ? [e.target.value] : [],
                              }))
                            }
                            className="w-full appearance-none pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                          >
                            <option value="" disabled>
                              12 - 26...
                            </option>
                            {RING_SIZES.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    )}

                    {/* Material Type Selector — only once a ring size has been chosen; picked value shows directly inside the field, like Category */}
                    {productForm.productType === "Rings/Stones" && productForm.sizes && productForm.sizes.length > 0 && (
                      <div className="space-y-2 flex-1 min-w-[150px]">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Material Type <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Gem className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            required
                            value={productForm.materials?.[0] || ""}
                            onChange={(e) =>
                              setProductForm((prev) => ({
                                ...prev,
                                materials: e.target.value ? [e.target.value] : [],
                              }))
                            }
                            className="w-full appearance-none pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                          >
                            <option value="" disabled>
                              Select material...
                            </option>
                            {MATERIAL_TYPES.map((material) => (
                              <option key={material} value={material}>
                                {material}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    )}

                    {/* Clothing fields: Color, Size & Image — add one or more combinations (shares the Price/SKU above) */}
                    {productForm.productType === "Clothing" && (
                      <>
                        <div className="space-y-2 flex-1 min-w-[150px]">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Color</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={variantDraft.colorHex}
                              onChange={(e) => setVariantDraft((prev) => ({ ...prev, colorHex: e.target.value }))}
                              title="Click to pick a color"
                              className="w-11 h-11 rounded-full border-2 border-gray-200 cursor-pointer shadow-sm hover:border-spirit-300 transition shrink-0 p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch-wrapper]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-none [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-none"
                            />
                            <input
                              type="text"
                              value={variantDraft.name}
                              onChange={(e) => setVariantDraft((prev) => ({ ...prev, name: e.target.value }))}
                              placeholder="e.g. Midnight Black"
                              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 flex-1 min-w-[150px]">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Size</label>
                          <div className="relative">
                            <Ruler className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <select
                              value={variantDraft.size}
                              onChange={(e) => setVariantDraft((prev) => ({ ...prev, size: e.target.value }))}
                              className="w-full appearance-none pl-9 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                            >
                              <option value="">Select...</option>
                              {CLOTHING_SIZES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <div className="space-y-2 flex-1 min-w-[150px]">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Image URL</label>
                          <div className="relative">
                            <ImageIcon className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={variantDraft.image}
                              onChange={(e) => setVariantDraft((prev) => ({ ...prev, image: e.target.value }))}
                              placeholder="Photo for this color..."
                              className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 shrink-0 self-end">
                          <button
                            type="button"
                            onClick={handleAddVariant}
                            className="px-4 py-3 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition shadow-sm"
                          >
                            Add
                          </button>
                        </div>
                      </>
                    )}

                    {/* Herbs / Cosmetics: just a "Variant" toggle — "Yes" opens a popup to add one or more
                        Weight/Volume & Price combinations (plus Shade, for Cosmetics). "No" means a single simple price. */}
                    {(productForm.productType === "Herbs" || productForm.productType === "Cosmetics") && (
                      <div className="space-y-2 flex-1 min-w-[150px]">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Variant</label>
                        <div className="relative">
                          <select
                            value={hasMultipleWeights ? "yes" : "no"}
                            onChange={(e) => {
                              const yes = e.target.value === "yes";
                              setHasMultipleWeights(yes);
                              if (yes) {
                                setExtraWeightRows((prev) =>
                                  prev.length > 0 ? prev : [{ name: "", colorHex: "#c48a7a", size: "", price: "" }]
                                );
                                setShowWeightVariantModal(true);
                              } else {
                                setExtraWeightRows([]);
                                setShowWeightVariantModal(false);
                                if ((productForm.variants || []).length > 0) {
                                  setProductForm((prev) => ({ ...prev, variants: [] }));
                                }
                              }
                            }}
                            className="w-full appearance-none pl-3 pr-7 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                          >
                            <option value="no">No</option>
                            <option value="yes">Yes</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                        {hasMultipleWeights && (
                          <button
                            type="button"
                            onClick={() => {
                              setExtraWeightRows((prev) =>
                                prev.length > 0 ? prev : [{ name: "", colorHex: "#c48a7a", size: "", price: "" }]
                              );
                              setShowWeightVariantModal(true);
                            }}
                            className="text-xs font-bold text-spirit-700 hover:text-spirit-900 underline underline-offset-2 cursor-pointer"
                          >
                            Manage weights &amp; prices ({(productForm.variants || []).length} saved)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Cover Image URL */}
                    <div className="space-y-2 flex-1 min-w-[150px]">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Cover Image URL <span className="text-red-500">*</span>
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <ImageIcon className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            required
                            value={productForm.image}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                image: e.target.value,
                              })
                            }
                            className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                            placeholder="https://images.unsplash.com/..."
                          />
                        </div>
                        {productForm.image && (
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-gray-200 shrink-0 relative">
                            <img src={productForm.image} alt="Preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Add Gallery Images or Videos */}
                    <div className="space-y-2 flex-1 min-w-[150px]">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Add Gallery Images or Videos
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <ImageIcon className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={galleryImageInput}
                            onChange={(e) => setGalleryImageInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddGalleryImage();
                              }
                            }}
                            className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                            placeholder="Image URL, YouTube/Vimeo link, or .mp4 URL — press Add..."
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAddGalleryImage}
                          className="px-4 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition shrink-0 shadow-sm"
                        >
                          Add
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Videos are shown with a play button in the gallery and open in the product page's main viewer.
                      </p>
                    </div>
                  </div>

                  {/* Added variant combinations — Clothing, Herbs & Cosmetics */}
                  {(productForm.productType === "Clothing" ||
                    productForm.productType === "Herbs" ||
                    productForm.productType === "Cosmetics") &&
                    productForm.variants &&
                    productForm.variants.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {productForm.variants.map((variant, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 bg-white border border-gray-200 rounded-full pl-1.5 pr-3 py-1.5 shadow-sm"
                          >
                            {variant.name && (
                              <span
                                className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                                style={{ backgroundColor: variant.colorHex || "#c48a7a" }}
                              />
                            )}
                            <span className="text-xs font-semibold text-gray-700">
                              {[variant.name, variant.size].filter(Boolean).join(" · ")}
                            </span>
                            {variant.price && (
                              <span className="text-xs font-bold text-spirit-900">{variant.price}</span>
                            )}
                            {variant.sku && (
                              <span className="text-[10px] font-mono text-gray-400">{variant.sku}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveVariant(index)}
                              className="text-gray-400 hover:text-red-500 transition"
                              title="Remove variant"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Cover image presets */}
                  <div>
                    <span className="text-[11px] text-gray-400 block mb-1 font-medium">
                      Curated Spiritual Presets:
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {[
                        { name: "Aqeeq Ring", url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=600&auto=format&fit=crop" },
                        { name: "Tasbih / Beads", url: "https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?q=80&w=600&auto=format&fit=crop" },
                        { name: "Pure Oud / Musk", url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=600&auto=format&fit=crop" },
                        { name: "Holy Quran / Book", url: "https://images.unsplash.com/photo-1609599006353-e629aaabfeae?q=80&w=600&auto=format&fit=crop" },
                        { name: "Zamzam Flacon", url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=600&auto=format&fit=crop" },
                        { name: "Calligraphy Slate", url: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=600&auto=format&fit=crop" },
                      ].map((preset) => (
                        <button
                          type="button"
                          key={preset.name}
                          onClick={() => setProductForm({ ...productForm, image: preset.url })}
                          className="text-[11px] px-2 py-1 rounded border border-gray-200 text-gray-600 hover:border-spirit-500 hover:text-spirit-900 bg-white text-left truncate transition cursor-pointer"
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gallery thumbnails */}
                  {productForm.gallery && productForm.gallery.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
                      {productForm.gallery.map((url, index) => {
                        const isVideo = isVideoUrl(url);
                        const videoThumb = isVideo ? getVideoThumbnail(url) : null;
                        return (
                          <div
                            key={index}
                            className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-900"
                          >
                            {isVideo ? (
                              <>
                                {videoThumb ? (
                                  <img src={videoThumb} alt={`Gallery video ${index + 1}`} className="w-full h-full object-cover opacity-80" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gray-800">
                                    <Film className="w-6 h-6 text-gray-400" />
                                  </div>
                                )}
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <PlayCircle className="w-7 h-7 text-white drop-shadow" />
                                </div>
                              </>
                            ) : (
                              <img src={url} alt={`Gallery ${index + 1}`} className="w-full h-full object-cover" />
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryImage(index)}
                              className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                              title={isVideo ? "Remove video" : "Remove image"}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[11px] text-spirit-700/70">
                    Product type determines which extra options appear here (e.g. ring size &amp; material, or priced color/size &amp; shade/weight combinations) and how they're presented to shoppers on the product page. The cover image is used in listings &amp; cards; gallery images appear on the product detail page.
                  </p>

                {/* Storefront Display Area & Section Placement — moved inside Product Classification */}
                <div className="bg-spirit-50/50 p-6 rounded-xl border border-spirit-100 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-spirit-100">
                    <div>
                      <h4 className="text-sm font-bold text-spirit-950 uppercase tracking-wide flex items-center gap-2">
                        <LayoutGrid className="w-4 h-4 text-spirit-700" />
                        Storefront Display & Section Placement
                      </h4>
                      <p className="text-xs text-spirit-800/80 mt-0.5">
                        Control where this product appears on the Store page and in curated showcase sections.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Display Area Selector */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center justify-between">
                        <span>Store Display Area</span>
                        <span className="text-spirit-700 font-normal lowercase text-[11px]">automatic routing</span>
                      </label>
                      <select
                        value={productForm.displayArea || "catalog"}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            displayArea: e.target.value as any,
                          })
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-spirit-500 outline-none text-sm font-medium text-gray-800"
                      >
                        <option value="catalog">Standard Catalog (Shown in main store catalog list)</option>
                        <option value="featured">Featured Spotlight (Primary top showcase section)</option>
                        <option value="best_sellers">Best Sellers (Top ranking spiritual items)</option>
                        <option value="flash_deal">Flash Deal (Countdown highlight block)</option>
                        <option value="hero">Hero Spotlight (Top banner showcase)</option>
                      </select>
                      <p className="text-[11px] text-gray-500 mt-1.5">
                        Sections configured with &quot;By Assigned Area&quot; will automatically display products matching this area.
                      </p>
                    </div>

                    {/* Direct Section Assignment */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                        Assign to Specific Storefront Sections
                      </label>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 border border-gray-200 rounded-lg p-2.5 bg-white">
                        {(storeSettings.sections || defaultSections).length === 0 ? (
                          <p className="text-xs text-gray-400 italic">No storefront sections configured yet.</p>
                        ) : (
                          (storeSettings.sections || defaultSections).map((sec) => {
                            const isAssigned = (productForm.assignedSections || []).includes(sec.id);
                            return (
                              <label
                                key={sec.id}
                                className={`flex items-center justify-between p-2 rounded-md border text-xs cursor-pointer transition ${
                                  isAssigned
                                    ? "bg-spirit-50 border-spirit-200 text-spirit-900 font-semibold"
                                    : "border-gray-100 hover:bg-gray-50 text-gray-700"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={isAssigned}
                                    onChange={(e) => {
                                      const current = productForm.assignedSections || [];
                                      const updated = e.target.checked
                                        ? [...current, sec.id]
                                        : current.filter((id) => id !== sec.id);
                                      setProductForm({ ...productForm, assignedSections: updated });
                                    }}
                                    className="rounded border-gray-300 text-spirit-800 focus:ring-spirit-500 w-4 h-4 cursor-pointer"
                                  />
                                  <span>{sec.heading}</span>
                                </div>
                                {sec.badge && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/80 text-gray-600 border border-gray-200">
                                    {sec.badge}
                                  </span>
                                )}
                              </label>
                            );
                          })
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        Sections will explicitly feature this product regardless of its category.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Advanced Options (Sale & Stock) */}
                <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                  <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 flex items-center">
                    Advanced Options{" "}
                    <span className="ml-2 text-xs text-gray-500 font-normal">
                      (Optional)
                    </span>
                  </h4>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Out of Stock Toggle */}
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              isOutOfStock: !productForm.isOutOfStock,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isOutOfStock ? "bg-red-500" : "bg-gray-200"}`}
                        >
                          <span className="sr-only">Use setting</span>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isOutOfStock ? "translate-x-5" : "translate-x-0"}`}
                          />
                        </button>
                        <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                          <PackageX className="w-4 h-4 mr-2 text-gray-500" />
                          Mark Out of Stock
                        </span>
                      </div>

                      {/* Blur Image Toggle */}
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              isBlurBeforeBuy: !productForm.isBlurBeforeBuy,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isBlurBeforeBuy ? "bg-spirit-600" : "bg-gray-200"}`}
                        >
                          <span className="sr-only">Use setting</span>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isBlurBeforeBuy ? "translate-x-5" : "translate-x-0"}`}
                          />
                        </button>
                        <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                          <EyeOffIcon className="w-4 h-4 mr-2 text-gray-500" />
                          Blur Before Purchase
                        </span>
                      </div>

                      {/* Wrap Image Toggle */}
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              isWrapBeforeBuy: !productForm.isWrapBeforeBuy,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isWrapBeforeBuy ? "bg-spirit-800" : "bg-gray-200"}`}
                        >
                          <span className="sr-only">Use setting</span>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isWrapBeforeBuy ? "translate-x-5" : "translate-x-0"}`}
                          />
                        </button>
                        <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                          <Lock className="w-4 h-4 mr-2 text-gray-500" />
                          Wrap Image (Top Left Diagonal 60%)
                        </span>
                      </div>
                    </div>

                    {/* Sale Price */}
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1 flex items-center justify-between">
                        <span>Sale Price</span>
                        {(() => {
                          const discount = getDiscountPercent(productForm.price, productForm.salePrice);
                          return discount !== null ? (
                            <span className="normal-case font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[11px]">
                              -{discount}% off
                            </span>
                          ) : null;
                        })()}
                      </label>
                      <input
                        type="text"
                        value={productForm.salePrice || ""}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            salePrice: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                        placeholder="Leave empty for no sale"
                      />
                    </div>

                    {/* Sale Tag */}
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                        Sale Tag (Badge Text)
                      </label>
                      <input
                        type="text"
                        value={productForm.saleTag || ""}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            saleTag: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                        placeholder='e.g. Flash Sale, Clearance (defaults to "Sale")'
                      />
                      <p className="text-[11px] text-gray-500 mt-1">
                        Shown as the badge on the product while a sale price is active. The percent off above is calculated automatically.
                      </p>
                    </div>

                    {/* Sale Dates */}
                    <div className="lg:col-span-1 grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Sale Start
                        </label>
                        <input
                          type="datetime-local"
                          value={productForm.saleStart || ""}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              saleStart: e.target.value,
                            })
                          }
                          className="w-full px-2 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Sale End
                        </label>
                        <input
                          type="datetime-local"
                          value={productForm.saleEnd || ""}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              saleEnd: e.target.value,
                            })
                          }
                          className="w-full px-2 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  </div>

                  {/* Merchandising Numbers (Sold Count, Stock Count & Rating) — moved inside Product Classification */}
                  <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                    <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 flex items-center">
                      Sold Count, Stock &amp; Rating{" "}
                      <span className="ml-2 text-xs text-gray-500 font-normal">
                        (Optional)
                      </span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Sold Count
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={productForm.soldCount ?? ""}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              soldCount: e.target.value === "" ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                          placeholder="e.g. 2300"
                        />
                        <p className="text-[11px] text-gray-500 mt-1">
                          Shown on the product card as "{"{"}count{"}"}+ sold". Leave empty to hide.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Stock Count
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={productForm.stockCount ?? ""}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              stockCount: e.target.value === "" ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none text-sm"
                          placeholder="e.g. 14"
                        />
                        <p className="text-[11px] text-gray-500 mt-1">
                          Shows "Only X left" (urgency) at 20 or fewer, otherwise "X in stock". Leave empty to hide.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                          Rating (from customer reviews)
                        </label>
                        {(() => {
                          const current = products.find((p) => p.id === editProductId);
                          const rating = current?.rating;
                          const reviewCount = current?.reviewCount || 0;
                          return (
                            <div className="w-full px-3 py-2 rounded-lg border border-dashed border-gray-300 bg-white text-sm flex items-center gap-1.5">
                              {typeof rating === "number" ? (
                                <>
                                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                  <span className="font-bold text-gray-800">{rating.toFixed(1)}</span>
                                  <span className="text-gray-400">· {reviewCount} review{reviewCount === 1 ? "" : "s"}</span>
                                </>
                              ) : (
                                <span className="text-gray-400">No reviews yet</span>
                              )}
                            </div>
                          );
                        })()}
                        <p className="text-[11px] text-gray-500 mt-1">
                          Read-only — calculated automatically from customer reviews. Manage reviews in the "Product Reviews" tab.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Digital Delivery (Virtual / Downloadable Products) — moved inside Product Classification */}
                  <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                    <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 flex items-center">
                      Digital Delivery{" "}
                      <span className="ml-2 text-xs text-gray-500 font-normal">
                        (Optional)
                      </span>
                    </h4>

                    <div className="flex items-center mb-4">
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            isVirtual: !productForm.isVirtual,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${productForm.isVirtual ? "bg-emerald-600" : "bg-gray-200"}`}
                      >
                        <span className="sr-only">Use setting</span>
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${productForm.isVirtual ? "translate-x-5" : "translate-x-0"}`}
                        />
                      </button>
                      <span className="ml-3 text-sm font-bold text-gray-700 flex items-center">
                        <Download className="w-4 h-4 mr-2 text-gray-500" />
                        Virtual / Downloadable Product
                      </span>
                    </div>

                    {productForm.isVirtual && (
                      <div className="pl-1">
                        <p className="text-xs text-gray-500 mb-3">
                          Upload the file customers will receive. It is emailed automatically (with a secure, expiring link)
                          once an order is marked <strong>Paid</strong>, and stays available for re-download from the
                          customer's <strong>My Orders</strong> dashboard.
                        </p>

                        <input
                          type="file"
                          id="downloadFileInput"
                          onChange={handleDownloadFileSelect}
                          className="hidden"
                          disabled={isUploadingDownloadFile}
                        />
                        <label
                          htmlFor="downloadFileInput"
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-bold text-gray-700 cursor-pointer hover:border-spirit-400 hover:text-spirit-700 transition ${isUploadingDownloadFile ? "opacity-60 pointer-events-none" : ""}`}
                        >
                          {isUploadingDownloadFile ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                          {isUploadingDownloadFile
                            ? "Uploading..."
                            : productForm.downloadFilePath
                            ? "Replace File"
                            : "Upload File"}
                        </label>

                        {productForm.downloadFilePath && !isUploadingDownloadFile && (
                          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-mono truncate">
                              {productForm.downloadFilePath.split("/").pop()}
                            </span>
                          </div>
                        )}

                        {downloadFileUploadError && (
                          <p className="mt-2 text-xs text-red-600 font-semibold">{downloadFileUploadError}</p>
                        )}
                      </div>
                    )}
                  </div>
                  </div>
                  )}
                </div>

                {/* Design Your Product Page — collapsed by default, expanded via the arrow button */}
                <div className="relative border border-gray-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setShowDesignSection((v) => !v)}
                    className={`group relative w-full flex items-center justify-between pl-5 pr-9 py-6 bg-spirit-900 hover:bg-spirit-800 transition-colors text-left ${showDesignSection ? "rounded-t-md" : "rounded-md"}`}
                  >
                    <span className="text-sm font-bold text-spirit-200 group-hover:text-white uppercase tracking-wide transition-colors">
                      Design Your Product Page{" "}
                      <span className="ml-2 text-xs text-spirit-300 group-hover:text-white/80 font-normal normal-case transition-colors">
                        (headings, rich text, images, video, buttons &amp; more)
                      </span>
                    </span>
                    <span className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-spirit-700 group-hover:bg-accent-600 shadow-lg transition-all duration-300">
                      <ChevronDown
                        size={13}
                        className={`text-white transition-transform duration-300 ${showDesignSection ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {showDesignSection && (
                    <div className="p-5 border-t border-gray-100 animate-fade-in rounded-b-md">
                      <div className="border border-gray-200 rounded-lg overflow-hidden min-h-[300px]">
                        <RichTextEditor
                          key={editProductId || "new"}
                          initialValue={productForm.content || ""}
                          onChange={(content) =>
                            setProductForm({ ...productForm, content })
                          }
                          startEmpty
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Optional — if left empty, the product page falls back to the Short Description above.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end items-center gap-2 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowProductPreview(true)}
                    className="mr-auto bg-white text-spirit-700 font-bold px-6 py-3 rounded-lg border-2 border-spirit-200 hover:border-spirit-400 hover:bg-spirit-50 transition flex items-center"
                    title="See how this product page will look to shoppers, including any unsaved changes"
                  >
                    <Eye className="w-5 h-5 mr-2" /> Preview Product
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchToProductList}
                    className="mr-4 text-gray-500 font-bold px-6 py-3 hover:text-gray-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProduct}
                    className="bg-spirit-900 text-white font-bold px-8 py-3 rounded-lg hover:bg-spirit-800 transition shadow-lg flex items-center"
                  >
                    {isSavingProduct ? (
                      <Loader2 className="animate-spin w-5 h-5 mr-2" />
                    ) : (
                      <Save className="w-5 h-5 mr-2" />
                    )}
                    {editProductId ? "Update Product" : "Create Product"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {showProductPreview && (
          <ProductPreviewModal product={productForm} onClose={() => setShowProductPreview(false)} />
        )}

        {/* Herbs/Cosmetics: popup for adding every Weight/Volume + Price (+ Shade, for Cosmetics) combination */}
        {showWeightVariantModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-lg w-full p-6 max-h-[90vh] flex flex-col animate-fade-in">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-spirit-100 to-spirit-50 border border-spirit-100 flex items-center justify-center shrink-0">
                    <Scale className="w-5 h-5 text-spirit-700" />
                  </div>
                  <div>
                    <h3 className="text-lg font-serif font-bold text-gray-900">Weights &amp; Prices</h3>
                    <p className="text-xs text-gray-500">Add one or more weight/volume options, each with its own price</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeWeightVariantModal}
                  className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer shrink-0"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto mt-4 space-y-3 pr-1 -mr-1">
                {extraWeightRows.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex items-end gap-2 bg-spirit-50/60 border border-spirit-100 rounded-xl p-3"
                  >
                    {productForm.productType === "Cosmetics" && (
                      <div className="flex-1 space-y-1.5">
                        <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Shade</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={row.colorHex}
                            onChange={(e) => updateExtraWeightRow(rowIndex, "colorHex", e.target.value)}
                            title="Click to pick a color"
                            className="w-9 h-9 rounded-full border-2 border-gray-200 cursor-pointer shadow-sm hover:border-spirit-300 transition shrink-0 p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch-wrapper]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-none [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-none"
                          />
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateExtraWeightRow(rowIndex, "name", e.target.value)}
                            placeholder="e.g. Rose Gold"
                            className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex-1 space-y-1.5">
                      <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">
                        Weight / Volume
                      </label>
                      <div className="relative">
                        <Scale className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={row.size}
                          onChange={(e) => updateExtraWeightRow(rowIndex, "size", e.target.value)}
                          className="w-full appearance-none pl-9 pr-7 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition cursor-pointer"
                        >
                          <option value="">Select...</option>
                          {WEIGHT_VOLUME_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wide">Price</label>
                      <div className="relative">
                        <Tag className="w-4 h-4 text-spirit-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={row.price}
                          onChange={(e) => updateExtraWeightRow(rowIndex, "price", e.target.value)}
                          placeholder="e.g. $20.00"
                          className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-spirit-500 outline-none bg-white text-sm font-semibold text-gray-800 shadow-sm hover:border-spirit-300 transition"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeExtraWeightRow(rowIndex)}
                      disabled={extraWeightRows.length === 1}
                      className="text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:pointer-events-none transition p-2.5 shrink-0"
                      title="Remove this row"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addExtraWeightRow}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border-2 border-dashed border-spirit-200 text-spirit-700 hover:border-spirit-400 hover:bg-spirit-50 transition text-sm font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add another weight
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 mt-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeWeightVariantModal}
                  className="px-4 py-2.5 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="px-5 py-2.5 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition cursor-pointer"
                >
                  Save Variants
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Product Classification Tour Guide */}
        {showProductTour && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full p-6 animate-fade-in">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-spirit-50 border border-spirit-100 flex items-center justify-center shrink-0">
                  {React.createElement(PRODUCT_TOUR_STEPS[productTourStep].icon, {
                    className: "w-5 h-5 text-spirit-700",
                  })}
                </div>
                <button
                  type="button"
                  onClick={closeProductTour}
                  className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                  title="Close guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] font-bold text-spirit-700 uppercase tracking-wide mb-1">
                Adding a Product · Step {productTourStep + 1} of {PRODUCT_TOUR_STEPS.length}
              </p>
              <h3 className="text-lg font-serif font-bold text-gray-900 mb-2">
                {PRODUCT_TOUR_STEPS[productTourStep].title}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed mb-6">
                {PRODUCT_TOUR_STEPS[productTourStep].description}
              </p>

              <div className="flex items-center justify-center gap-1.5 mb-5">
                {PRODUCT_TOUR_STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === productTourStep ? "w-6 bg-spirit-900" : "w-1.5 bg-gray-200"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setProductTourStep((s) => Math.max(0, s - 1))}
                  disabled={productTourStep === 0}
                  className="px-4 py-2 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-100 transition disabled:opacity-0 disabled:pointer-events-none cursor-pointer"
                >
                  Back
                </button>
                {productTourStep < PRODUCT_TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setProductTourStep((s) => Math.min(PRODUCT_TOUR_STEPS.length - 1, s + 1))}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={closeProductTour}
                    className="px-5 py-2 rounded-lg bg-spirit-900 text-white font-bold text-sm hover:bg-spirit-800 transition cursor-pointer"
                  >
                    Got it
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteDialog.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Confirm Delete</h3>
              <p className="text-gray-500 mb-6">{deleteDialog.message}</p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setDeleteDialog({...deleteDialog, isOpen: false})}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => confirmDeleteAction()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {mustChangePassword && adminSession && (
          <ChangeAdminPasswordModal
            session={adminSession}
            forced={mustChangePassword}
            onClose={() => setMustChangePassword(false)}
            onNotification={(msg) => {
              setNotification(msg);
              setTimeout(() => setNotification(null), 3000);
            }}
          />
        )}
      </main>
    </div>
    </AdminSessionProvider>
  );
};

export default Admin;
