import { ElementorBlock, ElementorWidgetType } from '../../types';

export const generateBlockId = () => 'blk_' + Math.random().toString(36).substr(2, 9);

export interface WidgetCatalogItem {
  type: ElementorWidgetType;
  label: string;
  category: 'basic' | 'layout' | 'general' | 'interactive' | 'spiritual';
  icon: string;
  description: string;
  defaultData: Partial<ElementorBlock['data']>;
  defaultStyles: Partial<ElementorBlock['styles']>;
}

export const WIDGET_CATALOG: WidgetCatalogItem[] = [
  // ==========================================
  // BASIC ELEMENTS (Exact Match to Elementor)
  // ==========================================
  {
    type: 'inner_section',
    label: 'Inner Section',
    category: 'basic',
    icon: 'Columns2',
    description: 'Nested 2-column inner section for intricate layouts',
    defaultData: {},
    defaultStyles: { paddingY: 'sm' }
  },
  {
    type: 'heading',
    label: 'Heading',
    category: 'basic',
    icon: 'Heading',
    description: 'Add prominent eye-catching headings and subheadings',
    defaultData: {
      text: 'Sacred Rohani Ilaj & Istikhara Guidance',
      subtext: 'BLESSED QURANIC HEALING',
      headingTag: 'h2'
    },
    defaultStyles: {
      align: 'center',
      fontFamily: 'serif',
      fontSize: '3xl',
      textColor: '#0f172a',
      paddingY: 'sm'
    }
  },
  {
    type: 'image',
    label: 'Image',
    category: 'basic',
    icon: 'ImageIcon',
    description: 'High quality responsive image with link & caption',
    defaultData: {
      imageUrl: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=1200&q=80',
      imageAlt: 'Sacred Architecture',
      imageCaption: '',
      imageRadius: 'rounded-xl',
      imageSize: 'auto'
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'md',
      shadow: 'md',
      borderRadius: 'lg'
    }
  },
  {
    type: 'text',
    label: 'Text Editor',
    category: 'basic',
    icon: 'FileText',
    description: 'Rich paragraph and formatted WYSIWYG text block',
    defaultData: {
      htmlContent: '<p>Every trial in life holds a hidden opportunity for spiritual elevation. Through authentic Quranic supplications, istikhara, and traditional Islamic healing methods, our mission is to illuminate your pathway toward shifa and inner tranquility.</p>'
    },
    defaultStyles: {
      align: 'left',
      fontSize: 'base',
      textColor: '#475569',
      paddingY: 'sm'
    }
  },
  {
    type: 'video',
    label: 'Video',
    category: 'basic',
    icon: 'Video',
    description: 'Embed YouTube, Vimeo, or MP4 video stream',
    defaultData: {
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'md',
      borderRadius: 'xl',
      shadow: 'md'
    }
  },
  {
    type: 'button',
    label: 'Button',
    category: 'basic',
    icon: 'MousePointerClick',
    description: 'Interactive button with custom styles and actions',
    defaultData: {
      buttonText: 'Book Free Consultation',
      buttonLink: '#contact',
      buttonVariant: 'primary',
      buttonSize: 'md',
      openInNewTab: false
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'sm',
      borderRadius: 'full'
    }
  },
  {
    type: 'star_rating',
    label: 'Star Rating',
    category: 'basic',
    icon: 'Star',
    description: 'Display 5-star customer ratings and review scores',
    defaultData: {
      ratingValue: 5,
      ratingScale: 5,
      ratingTitle: 'Client Trust & Satisfaction',
      ratingCount: '4.9/5 (1,240+ Verified Reviews)'
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'sm',
      textColor: '#f59e0b'
    }
  },
  {
    type: 'divider',
    label: 'Divider',
    category: 'basic',
    icon: 'Minus',
    description: 'Separating line, dotted rule, or Islamic ornate flourish',
    defaultData: {
      dividerStyle: 'ornate',
      dividerWidth: '80'
    },
    defaultStyles: {
      paddingY: 'md',
      align: 'center'
    }
  },
  {
    type: 'google_maps',
    label: 'Google Maps',
    category: 'basic',
    icon: 'MapPin',
    description: 'Interactive embed of your office or sanctuary address',
    defaultData: {
      mapLocation: 'Lahore, Pakistan',
      mapZoom: 14,
      mapHeight: 320
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: 'xl',
      shadow: 'sm'
    }
  },
  {
    type: 'icon',
    label: 'Icon',
    category: 'basic',
    icon: 'Sparkles',
    description: 'Vector icon with customizable color, shape, and link',
    defaultData: {
      iconSymbol: 'Sparkles',
      iconSize: 'lg',
      iconShape: 'circle',
      iconLink: ''
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'sm',
      textColor: '#e01e5a',
      bgColor: '#fff1f5'
    }
  },
  {
    type: 'image_box',
    label: 'Image Box',
    category: 'basic',
    icon: 'Layout',
    description: 'Image accompanied by title, description, and link',
    defaultData: {
      imageBoxUrl: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=600&q=80',
      imageBoxTitle: 'Holy Madina Sanctuary',
      imageBoxDescription: 'Experience spiritual peace and sacred guidance rooted in authentic prophetic tradition.',
      imageBoxLink: '#services',
      imageBoxPosition: 'top'
    },
    defaultStyles: {
      align: 'center',
      bgColor: '#ffffff',
      borderColor: '#f1f5f9',
      borderWidth: 'thin',
      borderRadius: 'xl',
      paddingY: 'md',
      paddingX: 'md',
      shadow: 'sm'
    }
  },
  {
    type: 'iconbox',
    label: 'Icon Box',
    category: 'basic',
    icon: 'Award',
    description: 'Icon with title, descriptive text, and link',
    defaultData: {
      iconName: 'Moon',
      iconTitle: 'Spiritual Istikhara',
      iconDescription: 'Authentic guidance grounded in the Sunnah to help you make life decisions with certainty and divine peace.',
      iconLink: '#services',
      iconPosition: 'top'
    },
    defaultStyles: {
      align: 'center',
      bgColor: '#ffffff',
      borderColor: '#f1f5f9',
      borderWidth: 'thin',
      borderRadius: 'xl',
      paddingY: 'md',
      paddingX: 'md',
      shadow: 'sm'
    }
  },
  {
    type: 'gallery',
    label: 'Basic Gallery',
    category: 'basic',
    icon: 'Grid',
    description: 'Multi-column image gallery with light preview',
    defaultData: {
      galleryColumns: 3,
      galleryImages: [
        { id: '1', url: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=600&q=80', title: 'Sacred Mosque' },
        { id: '2', url: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=600&q=80', title: 'Makkah Al-Mukarramah' },
        { id: '3', url: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=600&q=80', title: 'Madina Al-Munawwarah' },
        { id: '4', url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=600&q=80', title: 'Holy Quran Kareem' },
        { id: '5', url: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=600&q=80', title: 'Spiritual Lantern' },
        { id: '6', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80', title: 'Islamic Community' }
      ]
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: 'xl'
    }
  },
  {
    type: 'carousel',
    label: 'Image Carousel',
    category: 'basic',
    icon: 'GalleryHorizontal',
    description: 'Interactive sliding carousel with navigation arrows & dots',
    defaultData: {
      carouselAutoplay: true,
      carouselSlides: [
        {
          id: '1',
          imageUrl: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=1200&q=80',
          title: 'Spiritual Consultation',
          caption: 'Find relief and peace through genuine Quranic Istikhara.'
        },
        {
          id: '2',
          imageUrl: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=80',
          title: 'Sacred Rohani Healing',
          caption: 'Authentic remedies grounded in the Sunnah and Hadith.'
        },
        {
          id: '3',
          imageUrl: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=80',
          title: 'Divine Protection & Dua',
          caption: 'Prescribed daily prayers for marriage, peace, and prosperity.'
        }
      ]
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: '2xl',
      shadow: 'lg'
    }
  },
  {
    type: 'icon_list',
    label: 'Icon List',
    category: 'basic',
    icon: 'ListChecks',
    description: 'Bullet list with custom icon symbols and links',
    defaultData: {
      iconListLayout: 'vertical',
      iconListItems: [
        { id: '1', text: '100% Halal Quranic Istikhara according to Sunnah', icon: 'CheckCircle2' },
        { id: '2', text: 'Confidential 1-on-1 Spiritual Guidance Session', icon: 'CheckCircle2' },
        { id: '3', text: 'Protection against Evil Eye (Nazar) & Black Magic (Sihr)', icon: 'CheckCircle2' },
        { id: '4', text: 'Daily Morning & Evening Masnoon Duas provided', icon: 'CheckCircle2' }
      ]
    },
    defaultStyles: {
      align: 'left',
      paddingY: 'sm',
      textColor: '#334155'
    }
  },
  {
    type: 'counter',
    label: 'Counter',
    category: 'basic',
    icon: 'Hash',
    description: 'Milestone numbers with prefix, suffix, and title',
    defaultData: {
      counterNumber: '15,000',
      counterPrefix: '',
      counterSuffix: '+',
      counterTitle: 'Spiritual Consultations Completed'
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'sm',
      textColor: '#0f172a'
    }
  },
  {
    type: 'spacer',
    label: 'Spacer',
    category: 'basic',
    icon: 'MoveVertical',
    description: 'Add adjustable whitespace between blocks',
    defaultData: {
      spacerHeight: 48
    },
    defaultStyles: {}
  },
  {
    type: 'testimonial',
    label: 'Testimonial',
    category: 'basic',
    icon: 'Quote',
    description: 'Customer review quote with avatar, author, and stars',
    defaultData: {
      testimonialQuote: 'SubhanAllah, the clarity and tranquility I received after our Istikhara consultation was profound. All the heavy burdens I felt for months were dissolved.',
      testimonialAuthor: 'Haji Muhammad Rizwan',
      testimonialRole: 'Verified Client • Lahore',
      testimonialAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      testimonialRating: 5
    },
    defaultStyles: {
      bgColor: '#ffffff',
      borderRadius: 'xl',
      borderColor: '#e2e8f0',
      borderWidth: 'thin',
      paddingY: 'md',
      paddingX: 'md',
      shadow: 'md'
    }
  },
  {
    type: 'tabs',
    label: 'Tabs',
    category: 'basic',
    icon: 'Folder',
    description: 'Interactive tabbed content panels for multi-topic views',
    defaultData: {
      tabActiveIndex: 0,
      tabItems: [
        {
          id: '1',
          title: 'Rohani Istikhara',
          content: 'Sunnah-compliant spiritual Istikhara to gain divine clarity in marriage proposals, career directions, and major life crossroads.'
        },
        {
          id: '2',
          title: 'Spiritual Shifa',
          content: 'Authentic Quranic healing supplications and Ruqyah ash-Shar\'iyyah for chronic spiritual disturbances, fear, and anxieties.'
        },
        {
          id: '3',
          title: 'Evil Eye & Nazar',
          content: 'Potent prophetic remedies and protective shields to safeguard your family and business from jealousy and harmful gazes.'
        }
      ]
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: 'xl'
    }
  },
  {
    type: 'accordion',
    label: 'Accordion',
    category: 'basic',
    icon: 'Layers',
    description: 'Expandable FAQ questions (one open at a time)',
    defaultData: {
      accordionItems: [
        {
          id: '1',
          title: 'What is the procedure for Rohani Istikhara?',
          content: 'Our scholars perform Sunnah-compliant Istikhara with specific Quranic supplications, discerning divine guidance regarding marriages, business, and major decisions.'
        },
        {
          id: '2',
          title: 'Are all your spiritual remedies 100% halal and Quranic?',
          content: 'Yes, absolutely. We strictly adhere to the Quran and authentic Sunnah. No un-Islamic rituals, amulets, or unlawful methods are ever practiced.'
        },
        {
          id: '3',
          title: 'How quickly can I expect results and relief?',
          content: 'By the will of Allah (InshaAllah), many individuals experience immediate spiritual solace within days of beginning the prescribed daily wird and ruqyah.'
        }
      ]
    },
    defaultStyles: {
      paddingY: 'md',
      bgColor: '#ffffff',
      borderRadius: 'xl',
      shadow: 'sm'
    }
  },
  {
    type: 'toggle',
    label: 'Toggle',
    category: 'basic',
    icon: 'ListFilter',
    description: 'Collapsible items where multiple sections can stay open',
    defaultData: {
      toggleItems: [
        {
          id: '1',
          title: 'Online Video & Voice Consultations',
          content: 'Connect directly with our senior spiritual counselor from anywhere in the world via confidential WhatsApp or Google Meet.'
        },
        {
          id: '2',
          title: 'Prescribed Quranic Wazifas',
          content: 'Receive a personalized schedule of sacred Quranic verses and remembrance tailored to your spiritual situation.'
        },
        {
          id: '3',
          title: 'Follow-up Check-ins',
          content: 'We remain available for subsequent spiritual progress check-ins until peace and stability are fully established.'
        }
      ]
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: 'xl'
    }
  },
  {
    type: 'social_icons',
    label: 'Social Icons',
    category: 'basic',
    icon: 'Share2',
    description: 'Social media profile links with official brand colors',
    defaultData: {
      socialShape: 'circle',
      socialLinks: [
        { id: '1', platform: 'whatsapp', url: 'https://wa.me/923000000000', label: 'WhatsApp' },
        { id: '2', platform: 'youtube', url: 'https://youtube.com', label: 'YouTube' },
        { id: '3', platform: 'facebook', url: 'https://facebook.com', label: 'Facebook' },
        { id: '4', platform: 'instagram', url: 'https://instagram.com', label: 'Instagram' }
      ]
    },
    defaultStyles: {
      align: 'center',
      paddingY: 'sm'
    }
  },
  {
    type: 'progress_bar',
    label: 'Progress Bar',
    category: 'basic',
    icon: 'Activity',
    description: 'Visual progress percentage bar with custom label',
    defaultData: {
      progressTitle: 'Consultation Satisfaction Rate',
      progressPercentage: 98,
      progressInnerColor: '#39b54a',
      progressShowPercentage: true
    },
    defaultStyles: {
      paddingY: 'sm'
    }
  },
  {
    type: 'soundcloud',
    label: 'Sound Cloud',
    category: 'basic',
    icon: 'Headphones',
    description: 'SoundCloud audio player or sacred Quran recitation stream',
    defaultData: {
      soundcloudUrl: 'https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/293&color=%23ff5500&auto_play=false',
      soundcloudTitle: 'Surah Ar-Rahman (Heart Tranquility Recitation)',
      audioReciter: 'Qari Abdul Basit'
    },
    defaultStyles: {
      paddingY: 'md',
      borderRadius: 'xl',
      shadow: 'sm'
    }
  },
  {
    type: 'shortcode',
    label: 'Shortcode',
    category: 'basic',
    icon: 'Code',
    description: 'Embed WordPress-style shortcodes with live execution',
    defaultData: {
      shortcodeString: '[rohani_prayer_times location="Lahore"]'
    },
    defaultStyles: {
      paddingY: 'sm',
      align: 'center'
    }
  },
  {
    type: 'html',
    label: 'HTML',
    category: 'basic',
    icon: 'Code2',
    description: 'Custom raw HTML, iframe, script, or embed markup',
    defaultData: {
      customHtml: '<div class="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-center font-serif text-sm">\n  ✨ <strong>Special Rohani Wazifa</strong>: Recite <em>Hasbunallahu wa ni\'mal wakeel</em> 313 times daily after Maghrib.\n</div>'
    },
    defaultStyles: {
      paddingY: 'sm'
    }
  },
  {
    type: 'menu_anchor',
    label: 'Menu Anchor',
    category: 'basic',
    icon: 'Anchor',
    description: 'Smooth scroll target anchor for one-page menu navigation',
    defaultData: {
      anchorName: 'spiritual-services'
    },
    defaultStyles: {
      paddingY: 'none'
    }
  },
  {
    type: 'sidebar',
    label: 'Sidebar',
    category: 'basic',
    icon: 'PanelLeftClose',
    description: 'Widgetized sidebar with search, categories & quick contact',
    defaultData: {
      sidebarTitle: 'Rohani Quick Portal'
    },
    defaultStyles: {
      paddingY: 'md'
    }
  },
  {
    type: 'alert',
    label: 'Alert',
    category: 'basic',
    icon: 'AlertCircle',
    description: 'Dismissible notification banner (info, success, warning, danger)',
    defaultData: {
      alertType: 'info',
      alertTitle: 'Important Spiritual Notice',
      alertDescription: 'All our Istikhara consultations are conducted strictly by authenticated scholars using Quranic methodology.',
      alertDismissible: true
    },
    defaultStyles: {
      paddingY: 'sm'
    }
  },
  {
    type: 'blog_posts',
    label: 'Blog Posts',
    category: 'basic',
    icon: 'Newspaper',
    description: 'A row of hand-picked articles, or every article from one category — always shows the current posts, live',
    defaultData: {
      blogPostsHeading: 'From Our Blog',
      blogPostsMode: 'category',
      blogPostCategory: '',
      blogPostIds: [],
      blogPostsLimit: 3
    },
    defaultStyles: {
      paddingY: 'md'
    }
  },

  // ==========================================
  // STRUCTURE & LAYOUT PRESETS
  // ==========================================
  {
    type: 'columns',
    label: '2 Columns (50/50)',
    category: 'layout',
    icon: 'Columns2',
    description: 'Two equal split responsive columns',
    defaultData: {},
    defaultStyles: { paddingY: 'md' }
  },
  {
    type: 'columns',
    label: '3 Columns (33/33/33)',
    category: 'layout',
    icon: 'Columns3',
    description: 'Three equal responsive columns',
    defaultData: {},
    defaultStyles: { paddingY: 'md' }
  },
  {
    type: 'columns',
    label: 'Split (66/33)',
    category: 'layout',
    icon: 'Split',
    description: 'Wide main column with sidebar',
    defaultData: {},
    defaultStyles: { paddingY: 'md' }
  },

  // ==========================================
  // SPIRITUAL & INTERACTIVE PRESETS
  // ==========================================
  {
    type: 'happy_clients_showcase',
    label: 'Our Happy Clients Showcase',
    category: 'spiritual',
    icon: 'Users',
    description: '4 Client avatars cards with ratings & 3 rounded stat pillars with sanctuary emerald color theme',
    defaultData: {
      title: 'Our Happy Clients',
      subtitle: 'Alhamdulillah, brothers and sisters around the world have found clarity, spiritual solace, and genuine protection.',
    },
    defaultStyles: {
      bgColor: '#f0fdf9',
      borderRadius: '2xl',
      shadow: 'xl',
      paddingY: 'lg'
    }
  },
  {
    type: 'islamic_services_bar',
    label: 'Banner Overlap Services Bar',
    category: 'spiritual',
    icon: 'Sparkles',
    description: 'Floating quick-action bar with 50% banner overlap (Read Quran, Learn to Pray, Islamic Story, Q & A)',
    defaultData: {
      item1Text: 'Read Quran',
      item2Text: 'Learn to Pray',
      item3Text: 'Islamic Story',
      item4Text: 'Q & A With Syekh',
    },
    defaultStyles: {
      overlapBanner: true,
      marginTop: '-half',
      bgColor: '#073630',
      borderRadius: 'xl',
      shadow: 'xl'
    }
  },
  {
    type: 'ayat',
    label: 'Sacred Ayat / Quote Box',
    category: 'spiritual',
    icon: 'BookOpen',
    description: 'Arabic calligraphy quote with translation',
    defaultData: {
      arabicText: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
      translationText: '"Unquestionably, by the remembrance of Allah hearts are assured."',
      sourceRef: 'Surah Ar-Ra\'d (13:28)'
    },
    defaultStyles: {
      align: 'center',
      bgColor: '#f8fafc',
      borderColor: '#e2e8f0',
      borderWidth: 'thin',
      borderRadius: 'xl',
      paddingY: 'lg',
      paddingX: 'lg',
      shadow: 'sm'
    }
  },
  {
    type: 'stats',
    label: 'Stats & Counters',
    category: 'general',
    icon: 'BarChart2',
    description: 'Display milestones and impact numbers',
    defaultData: {
      statsItems: [
        { id: '1', number: '12+', label: 'Years of Rohani Khidmat', icon: 'Clock' },
        { id: '2', number: '15,000+', label: 'Consultations Completed', icon: 'Users' },
        { id: '3', number: '100%', label: 'Confidential & Quranic', icon: 'ShieldCheck' },
        { id: '4', number: '40+', label: 'Countries Reached', icon: 'Globe' }
      ]
    },
    defaultStyles: {
      paddingY: 'lg',
      bgColor: '#0f172a',
      textColor: '#ffffff',
      borderRadius: '2xl'
    }
  },
  {
    type: 'hero',
    label: 'Hero Header Banner',
    category: 'interactive',
    icon: 'Maximize2',
    description: 'Full width hero banner with action buttons',
    defaultData: {
      heroBadge: '✨ TRUSTED SPIRITUAL SANCTUARY',
      heroTitle: 'Sacred Rohani Ilaj & Islamic Guidance',
      heroSubtitle: 'Find divine remedies for spiritual ailments, evil eye, black magic (Sihr), and relationship harmony through the pure light of the Quran.',
      heroPrimaryBtnText: 'Get Consultation',
      heroPrimaryBtnLink: '#contact',
      heroSecondaryBtnText: 'Explore Remedies',
      heroSecondaryBtnLink: '/services'
    },
    defaultStyles: {
      align: 'center',
      bgColor: '#0b1329',
      textColor: '#ffffff',
      bgOverlayOpacity: 0.6,
      bgImageUrl: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=1600&q=80',
      paddingY: 'xl'
    }
  },
  {
    type: 'cta',
    label: 'Call To Action Box',
    category: 'interactive',
    icon: 'Megaphone',
    description: 'High-converting urgent spiritual CTA banner',
    defaultData: {
      ctaTitle: 'Facing Spiritual Hardship or Distress?',
      ctaDescription: 'Do not despair of Allah\'s mercy. Reach out to our experienced scholars directly for personalized istikhara and spiritual diagnosis.',
      ctaBtnText: 'Contact Us on WhatsApp',
      ctaBtnLink: 'https://wa.me/923000000000'
    },
    defaultStyles: {
      align: 'center',
      bgColor: '#1e293b',
      textColor: '#ffffff',
      borderRadius: '2xl',
      paddingY: 'lg',
      paddingX: 'lg',
      shadow: 'xl'
    }
  },
  {
    type: 'form',
    label: 'Spiritual Inquiry Form',
    category: 'interactive',
    icon: 'CheckSquare',
    description: 'Lead capture form for consultations and prayer requests',
    defaultData: {
      formTitle: 'Request Confidential Consultation',
      formSubtitle: 'Submit your details below. Our spiritual counselor will contact you privately within 24 hours.',
      formButtonText: 'Submit Inquiry',
      formFields: [
        { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Your Name', required: true },
        { name: 'phone', label: 'WhatsApp / Phone Number', type: 'tel', placeholder: '+92 300 1234567', required: true },
        { name: 'concern', label: 'Spiritual Concern / Purpose', type: 'select', placeholder: 'Select topic', required: true },
        { name: 'message', label: 'Brief Description of Situation', type: 'textarea', placeholder: 'Describe what you are experiencing...', required: false }
      ]
    },
    defaultStyles: {
      bgColor: '#ffffff',
      borderRadius: '2xl',
      borderColor: '#e2e8f0',
      borderWidth: 'thin',
      paddingY: 'lg',
      paddingX: 'lg',
      shadow: 'lg'
    }
  }
];

export function createBlockFromWidget(widget: WidgetCatalogItem, customTitle?: string): ElementorBlock {
  const id = generateBlockId();

  if (widget.type === 'columns' || widget.type === 'inner_section') {
    let colsCount = 2;
    let layout = '50-50';
    if (widget.label.includes('3 Columns')) {
      colsCount = 3;
      layout = '33-33-33';
    } else if (widget.label.includes('66/33')) {
      colsCount = 2;
      layout = '66-33';
    }

    const columnsData: ElementorBlock[][] = [];
    for (let i = 0; i < colsCount; i++) {
      columnsData.push([]);
    }

    return {
      id,
      type: widget.type,
      title: customTitle || widget.label,
      columnsCount: colsCount,
      columnLayout: layout,
      columnsData,
      data: { ...widget.defaultData },
      styles: {
        paddingY: widget.type === 'inner_section' ? 'sm' : 'md',
        maxWidth: 'xl',
        ...widget.defaultStyles
      }
    };
  }

  return {
    id,
    type: widget.type,
    title: customTitle || widget.label,
    data: { ...widget.defaultData },
    styles: { ...widget.defaultStyles }
  };
}

// Pre-built Elementor Full Section Templates
export interface ElementorTemplatePreset {
  id: string;
  name: string;
  category: string;
  description: string;
  thumbnail: string;
  blocks: ElementorBlock[];
}

export const ELEMENTOR_PRESET_TEMPLATES: ElementorTemplatePreset[] = [
  {
    id: 'hero-spiritual',
    name: 'Sacred Sanctuary Hero',
    category: 'Hero',
    description: 'Majestic dark-sky Islamic sanctuary banner with illuminated typography and dual action buttons.',
    thumbnail: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'hero',
        title: 'Sacred Hero Banner',
        data: {
          heroBadge: '✦ BISMILLAH AR-RAHMAN AR-RAHEEM ✦',
          heroTitle: 'Light & Healing for Troubled Souls',
          heroSubtitle: 'Rooted in authentic Quranic wisdom, our verified scholars provide spiritual diagnostics, istikhara guidance, and protective rohani remedies.',
          heroPrimaryBtnText: 'Request Healing Consultation',
          heroPrimaryBtnLink: '#contact',
          heroSecondaryBtnText: 'View Our Services',
          heroSecondaryBtnLink: '/services'
        },
        styles: {
          align: 'center',
          bgColor: '#0b1329',
          textColor: '#ffffff',
          bgOverlayOpacity: 0.65,
          bgImageUrl: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=1600&q=80',
          paddingY: 'xl'
        }
      }
    ]
  },
  {
    id: 'features-three-pillars',
    name: '3 Sacred Pillars of Guidance',
    category: 'Features',
    description: 'Elegant 3-column layout highlighting Spiritual Diagnosis, Istikhara, and Continuous Duaa.',
    thumbnail: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'heading',
        data: {
          subtext: 'SACRED METHODOLOGY',
          text: 'How We Walk With You Towards Shifa',
          headingTag: 'h2'
        },
        styles: {
          align: 'center',
          fontFamily: 'serif',
          fontSize: '3xl',
          textColor: '#0f172a',
          paddingY: 'sm'
        }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        columnsCount: 3,
        columnLayout: '33-33-33',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Search',
                iconTitle: '1. Spiritual Diagnosis',
                iconDescription: 'Identifying the spiritual root cause of distress, Nazar (evil eye), or Sihr through Sunnah methods.',
                iconLink: '#services'
              },
              styles: {
                align: 'center',
                bgColor: '#f8fafc',
                borderRadius: 'xl',
                paddingY: 'md',
                paddingX: 'md',
                shadow: 'sm'
              }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Compass',
                iconTitle: '2. Sacred Istikhara',
                iconDescription: 'Seeking divine affirmation and clarity before entering marriage, new partnerships, or major life shifts.',
                iconLink: '#services'
              },
              styles: {
                align: 'center',
                bgColor: '#f8fafc',
                borderRadius: 'xl',
                paddingY: 'md',
                paddingX: 'md',
                shadow: 'sm'
              }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Shield',
                iconTitle: '3. Protective Ruqyah',
                iconDescription: 'Custom daily wird, verified azkaar, and authentic protective Quranic recitations tailored for your heart.',
                iconLink: '#services'
              },
              styles: {
                align: 'center',
                bgColor: '#f8fafc',
                borderRadius: 'xl',
                paddingY: 'md',
                paddingX: 'md',
                shadow: 'sm'
              }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'md' }
      }
    ]
  },
  {
    id: 'ayat-callout',
    name: 'Quranic Ayat & Reflection',
    category: 'Content',
    description: 'A deeply serene spiritual callout box featuring Arabic calligraphy and English translation.',
    thumbnail: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'ayat',
        data: {
          arabicText: 'وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ',
          translationText: '"And when I am ill, it is He who cures me."',
          sourceRef: 'Surah Ash-Shu\'ara (26:80)'
        },
        styles: {
          align: 'center',
          bgColor: '#0f172a',
          textColor: '#f8fafc',
          borderRadius: '2xl',
          paddingY: 'lg',
          paddingX: 'lg',
          shadow: 'lg'
        }
      }
    ]
  },
  {
    id: 'faq-section',
    name: 'Comprehensive FAQ Accordion',
    category: 'Interactive',
    description: 'Header plus expandable questions regarding consultation privacy, procedure, and authenticity.',
    thumbnail: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'heading',
        data: {
          subtext: 'COMMON QUESTIONS',
          text: 'Frequently Asked Questions',
          headingTag: 'h2'
        },
        styles: {
          align: 'center',
          fontFamily: 'serif',
          fontSize: '3xl',
          textColor: '#0f172a',
          paddingY: 'sm'
        }
      },
      {
        id: generateBlockId(),
        type: 'accordion',
        data: {
          accordionItems: [
            {
              id: '1',
              title: 'How confidential is my consultation?',
              content: 'Your privacy is an absolute sacred trust (Amanah). All conversations, names, and details are strictly confidential between you and the scholar.'
            },
            {
              id: '2',
              title: 'Can overseas clients request guidance?',
              content: 'Yes! We serve clients across the UK, USA, Canada, UAE, Saudi Arabia, Europe, and Pakistan via private WhatsApp and voice consultations.'
            },
            {
              id: '3',
              title: 'How do I know if I need Rohani Ilaj or medical care?',
              content: 'We always advise seeking standard medical treatment alongside spiritual prayer. True Islamic healing works in perfect harmony with medical science.'
            }
          ]
        },
        styles: {
          paddingY: 'md',
          bgColor: '#ffffff',
          borderRadius: 'xl',
          shadow: 'sm'
        }
      }
    ]
  },
  {
    id: 'stats-impact',
    name: 'Impact & Trust Counter',
    category: 'Stats',
    description: 'High-contrast trust metrics highlighting years of service, consultations, and global reach.',
    thumbnail: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'stats',
        data: {
          statsItems: [
            { id: '1', number: '12+', label: 'Years Of Khidmat', icon: 'Clock' },
            { id: '2', number: '18,500+', label: 'Duaas & Istikhara Done', icon: 'Heart' },
            { id: '3', number: '100%', label: 'Strict Sunnah Compliance', icon: 'ShieldCheck' },
            { id: '4', number: '50+', label: 'Global Communities', icon: 'Globe' }
          ]
        },
        styles: {
          bgColor: '#0f172a',
          textColor: '#ffffff',
          borderRadius: '2xl',
          paddingY: 'lg',
          shadow: 'xl'
        }
      }
    ]
  },
  {
    id: 'category-page-sidebar',
    name: 'Category Page (Hero + Left Sidebar)',
    category: 'Layout',
    description: 'Pixel-matched to the site\'s real category pages (components/CategoryPageTemplate.tsx): dark hero, a black full-width section with a left sidebar, color-swap category cards, and a maroon CTA strip.',
    thumbnail: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'hero',
        title: 'Category Hero Banner',
        data: {
          heroBadge: '✦ SPIRITUAL SERVICES ✦',
          heroTitle: 'Explore Our Spiritual Services',
          heroSubtitle: 'Authentic, scholar-guided remedies for healing, protection, and peace of mind.',
          heroPrimaryBtnText: 'Get a Free Consultation',
          heroPrimaryBtnLink: '/contact',
          heroSecondaryBtnText: 'View All Services',
          heroSecondaryBtnLink: '/services'
        },
        styles: {
          align: 'center',
          bgColor: '#1a0a12',
          textColor: '#ffffff',
          bgOverlayOpacity: 0.55,
          paddingY: 'xl'
        }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Black Section — Sidebar + Content',
        columnsCount: 2,
        columnLayout: '33-66',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Left Sidebar',
              data: {
                customHtml: `<div class="mb-4">
  <a href="#" onclick="event.preventDefault(); var p = document.getElementById('cp-sidebar-panel'); if (p) { p.classList.toggle('hidden'); }" class="animate-vibrate inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-[#9e164a] hover:bg-[#7d1139] shadow-xl ring-4 ring-[#ffd4df] active:scale-95 hover:scale-105 transition-all duration-200 cursor-pointer no-underline">
    <span class="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0 text-white">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-3 h-3">
        <rect width="18" height="18" x="3" y="3" rx="2"></rect>
        <path d="M9 3v18"></path>
        <path d="m14 9 3 3-3 3"></path>
      </svg>
    </span>
    <span class="text-white text-[11px] font-bold uppercase tracking-wide whitespace-nowrap">Click Me</span>
  </a>
</div>
<div id="cp-sidebar-panel" class="bg-black rounded-2xl border border-white/10 overflow-hidden">
  <div class="flex items-center justify-between px-4 py-4 border-b border-white/10">
    <span class="text-xs font-sans font-extrabold uppercase tracking-wider text-white/60">Spiritual Services</span>
  </div>
  <nav class="p-3 flex flex-col gap-1">
    <a href="#" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold bg-white text-black">
      <span class="flex-1 truncate">Healing Talismans</span>
    </a>
    <a href="#" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-white/70 hover:bg-white/10 transition">
      <span class="flex-1 truncate">Love Talismans</span>
    </a>
    <a href="#" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-white/70 hover:bg-white/10 transition">
      <span class="flex-1 truncate">Protection Talismans</span>
    </a>
    <a href="#" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-white/70 hover:bg-white/10 transition">
      <span class="flex-1 truncate">Success Talismans</span>
    </a>
    <a href="#" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-white/70 hover:bg-white/10 transition">
      <span class="flex-1 truncate">Wealth Talismans</span>
    </a>
  </nav>
</div>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Category Grid + CTA',
              data: {
                customHtml: `<div class="mb-6">
  <h2 class="text-2xl font-serif font-bold text-white mb-1">Our Categories</h2>
  <p class="text-sm text-white/50">Browse authentic, scholar-guided remedies.</p>
</div>
<div class="grid grid-cols-2 gap-4 mb-8">
  <div class="group bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] rounded-2xl px-4 py-7 flex flex-col items-center text-center gap-2.5 shadow-lg transition-all duration-300">
    <div class="w-11 h-11 rounded-xl bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center transition-colors duration-300">
      <span class="text-white group-hover:text-[#7d1139] transition-colors duration-300">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"></path>
        </svg>
      </span>
    </div>
    <span class="text-white group-hover:text-[#7d1139] font-sans font-bold text-sm transition-colors duration-300">Healing Talismans</span>
  </div>
  <div class="group bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] rounded-2xl px-4 py-7 flex flex-col items-center text-center gap-2.5 shadow-lg transition-all duration-300">
    <div class="w-11 h-11 rounded-xl bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center transition-colors duration-300">
      <span class="text-white group-hover:text-[#7d1139] transition-colors duration-300">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"></path>
          <path d="m18 15-2-2"></path>
          <path d="m15 18-2-2"></path>
        </svg>
      </span>
    </div>
    <span class="text-white group-hover:text-[#7d1139] font-sans font-bold text-sm transition-colors duration-300">Love Talismans</span>
  </div>
  <div class="group bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] rounded-2xl px-4 py-7 flex flex-col items-center text-center gap-2.5 shadow-lg transition-all duration-300">
    <div class="w-11 h-11 rounded-xl bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center transition-colors duration-300">
      <span class="text-white group-hover:text-[#7d1139] transition-colors duration-300">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
          <path d="m9 12 2 2 4-4"></path>
        </svg>
      </span>
    </div>
    <span class="text-white group-hover:text-[#7d1139] font-sans font-bold text-sm transition-colors duration-300">Protection Talismans</span>
  </div>
  <div class="group bg-[#2b0a16] hover:bg-[#ffd4df] border border-[#2b0a16] hover:border-[#9e164a] rounded-2xl px-4 py-7 flex flex-col items-center text-center gap-2.5 shadow-lg transition-all duration-300">
    <div class="w-11 h-11 rounded-xl bg-white/10 group-hover:bg-[#9e164a]/10 flex items-center justify-center transition-colors duration-300">
      <span class="text-white group-hover:text-[#7d1139] transition-colors duration-300">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
          <polyline points="16 7 22 7 22 13"></polyline>
        </svg>
      </span>
    </div>
    <span class="text-white group-hover:text-[#7d1139] font-sans font-bold text-sm transition-colors duration-300">Success Talismans</span>
  </div>
</div>
<div class="bg-gradient-to-r from-[#9e164a] to-[#7d1139] rounded-2xl shadow-xl p-6 flex flex-col sm:flex-row items-center gap-5">
  <div class="flex-1">
    <p class="text-[10px] font-bold uppercase tracking-wider text-white/70">Get a Free Consultation</p>
    <p class="text-sm text-white/85 mt-1">Speak directly with one of our verified scholars about your situation, in full confidence.</p>
  </div>
  <a href="/contact" class="shrink-0 bg-black hover:bg-white/10 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md transition whitespace-nowrap">Make Appointment</a>
</div>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { bgColor: '#000000', paddingY: 'lg', paddingX: 'lg', maxWidth: 'full' }
      }
    ]
  },
  {
    id: 'landing-sacred-solutions',
    name: 'Sacred Solutions Landing Page',
    category: 'Landing Page',
    description: 'Full homepage-style landing page: hero banner, trust stats bar, intro split section, and a 6-card grid of our core spiritual services with a closing consultation CTA.',
    thumbnail: 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Split Hero — Text + Image',
        columnsCount: 2,
        columnLayout: '50-50',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'heading',
              data: {
                subtext: '',
                text: 'Find Peace & Healing with Authentic Quranic Guidance',
                headingTag: 'h1'
              },
              styles: { align: 'left', fontFamily: 'serif', fontSize: '4xl', textColor: '#0f172a', paddingY: 'none' }
            },
            {
              id: generateBlockId(),
              type: 'text',
              data: {
                htmlContent: '<p>Empowering your life with sacred rohani ilaj, istikhara guidance, and protection rooted in the Quran and Sunnah.</p>'
              },
              styles: { align: 'left', fontSize: 'base', textColor: '#475569', paddingY: 'sm' }
            },
            {
              id: generateBlockId(),
              type: 'columns',
              title: 'Hero Buttons Row',
              columnsCount: 2,
              columnLayout: '50-50',
              columnsData: [
                [
                  {
                    id: generateBlockId(),
                    type: 'button',
                    data: {
                      buttonText: 'Get A Free Consultation',
                      buttonLink: '#contact',
                      buttonVariant: 'secondary',
                      buttonSize: 'md',
                      openInNewTab: false
                    },
                    styles: { align: 'left', paddingY: 'none', borderRadius: 'full' }
                  }
                ],
                [
                  {
                    id: generateBlockId(),
                    type: 'button',
                    data: {
                      buttonText: 'Learn More',
                      buttonLink: '/services',
                      buttonVariant: 'outline',
                      buttonSize: 'md',
                      openInNewTab: false
                    },
                    styles: { align: 'left', textColor: '#0f172a', paddingY: 'none', borderRadius: 'full' }
                  }
                ]
              ],
              data: {},
              styles: { paddingY: 'sm', maxWidth: 'full' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'image',
              data: {
                imageUrl: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=900&q=80',
                imageAlt: 'Holy Quran Kareem — Spiritual Guidance',
                imageCaption: '',
                imageRadius: 'rounded-3xl',
                imageSize: 'large'
              },
              styles: { align: 'center', paddingY: 'none', shadow: 'xl', borderRadius: 'xl' }
            }
          ]
        ],
        data: {},
        styles: { bgColor: '#eef4f8', paddingY: 'xl', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'stats',
        title: 'Trust Stats Bar',
        data: {
          statsItems: [
            { id: '1', number: '12+', label: 'Years Of Khidmat', icon: 'Clock' },
            { id: '2', number: '18,500+', label: 'Istikhara & Duas Done', icon: 'Heart' },
            { id: '3', number: '100%', label: 'Quranic & Sunnah Compliant', icon: 'ShieldCheck' },
            { id: '4', number: '50+', label: 'Countries Reached', icon: 'Globe' }
          ]
        },
        styles: {
          bgColor: '#0f172a',
          textColor: '#ffffff',
          paddingY: 'lg',
          borderRadius: 'none'
        }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Intro Split Section',
        columnsCount: 2,
        columnLayout: '50-50',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'heading',
              data: {
                subtext: '',
                text: 'Sacred Spiritual Solutions to Elevate Your Life',
                headingTag: 'h2'
              },
              styles: { align: 'left', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', paddingY: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'text',
              data: {
                htmlContent: '<p>At <strong>Improveaura</strong>, we offer comprehensive spiritual solutions designed to help you find peace at every stage of life. Whether it is healing through Dua and Wazaif, seeking clarity through Istikhara, or protection from black magic and the evil eye, we provide authentic, scholar-guided remedies rooted in the Quran and Sunnah that deliver real, measurable relief.</p>'
              },
              styles: { align: 'left', fontSize: 'base', textColor: '#475569', paddingY: 'sm' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'lg', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Services Row 1',
        columnsCount: 3,
        columnLayout: '33-33-33',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Moon',
                iconTitle: 'Dua',
                iconDescription: 'Personalized supplications to connect with the Divine and seek fulfillment of your deepest needs.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'BookOpen',
                iconTitle: 'Wazaif',
                iconDescription: 'Powerful spiritual recitations and litanies aimed at resolving specific life challenges.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Compass',
                iconTitle: 'Istikhara',
                iconDescription: 'Divine guidance for crucial life decisions, providing clarity on marriage, business, and future paths.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Services Row 2',
        columnsCount: 3,
        columnLayout: '33-33-33',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Sparkles',
                iconTitle: 'Rohani Ilaaj',
                iconDescription: 'Holistic spiritual healing for ailments of the heart, mind, and soul using ancient Quranic wisdom.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'ShieldCheck',
                iconTitle: 'Jadu Ki Kaat',
                iconDescription: 'Complete removal of black magic, evil eye, and spiritual blockages affecting your progress and peace.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'Briefcase',
                iconTitle: 'Job & Financial Success',
                iconDescription: 'Spiritual remedies to open doors of opportunity, career growth, and financial stability.',
                iconLink: '/services',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'button',
        title: 'Closing CTA Button',
        data: {
          buttonText: 'Get A Free Consultation',
          buttonLink: '#contact',
          buttonVariant: 'primary',
          buttonSize: 'lg',
          openInNewTab: false
        },
        styles: { align: 'center', paddingY: 'lg', borderRadius: 'full' }
      },
      {
        id: generateBlockId(),
        type: 'heading',
        title: 'Articles Section Heading',
        data: {
          subtext: 'FROM OUR BLOG',
          text: 'Insights for the Soul',
          headingTag: 'h2'
        },
        styles: { align: 'center', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', paddingY: 'sm' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Articles Row 1',
        columnsCount: 4,
        columnLayout: '25-25-25-25',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 1',
              data: {
                customHtml: `<a href="/blog/d1" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?auto=format&fit=crop&w=500&q=80" alt="Finding Stillness" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Mindfulness</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">Finding Stillness: The Power of a Silent Heart in a Noisy World</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Discover how cultivating inner silence through dhikr and mindful reflection brings true tranquility amid daily chaos.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 2',
              data: {
                customHtml: `<a href="/blog/d2" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=500&q=80" alt="The Alchemy of Dua" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Spirituality</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">The Alchemy of Dua: Turning Desires into Divine Connection</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Learn how sincere supplication transforms longing into a profound, trust-filled connection with the Divine.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 3',
              data: {
                customHtml: `<a href="/blog/d3" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1532325329166-d9b9333a469a?auto=format&fit=crop&w=500&q=80" alt="Decoding Dreams" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Wisdom</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">Decoding Dreams: A Spiritual Guide to Your Inner World</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">An introduction to the Islamic tradition of dream interpretation and what your subconscious may be revealing.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 4',
              data: {
                customHtml: `<a href="/blog/d4" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=500&q=80" alt="The Evil Eye" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Protection</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">The Evil Eye: Understanding and Protection in the Modern Age</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Authentic Quranic and Sunnah methods to recognize and guard yourself and your family against Nazar.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Articles Row 2',
        columnsCount: 4,
        columnLayout: '25-25-25-25',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 5',
              data: {
                customHtml: `<a href="/blog/d5" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=500&q=80" alt="Gratitude as a Gateway to Abundance" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Spirituality</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">Gratitude as a Gateway to Abundance</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">How the practice of shukr opens the heart to barakah and reshapes our relationship with what we are given.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 6',
              data: {
                customHtml: `<a href="/blog/d6" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1542382257-80ded14b0a88?auto=format&fit=crop&w=500&q=80" alt="Warding Off Whispers" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Protection</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">Warding Off Whispers: A Guide to Overcoming Waswasa</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Practical, Sunnah-based steps to silence satanic whispers and restore certainty and peace of mind.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 7',
              data: {
                customHtml: `<a href="/blog/d7" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1519415943484-2fa18734d0ac?auto=format&fit=crop&w=500&q=80" alt="The Healing Power of Forgiveness" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Wisdom</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">The Healing Power of Forgiveness</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Why letting go of resentment is an act of worship, and how it restores spiritual and emotional wellbeing.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Article Card 8',
              data: {
                customHtml: `<a href="/blog/d8" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden h-full">
  <div class="relative h-40 overflow-hidden">
    <img src="https://images.unsplash.com/photo-1543373014-cfe4f4bc1cdf?auto=format&fit=crop&w=500&q=80" alt="The Gentle Art of Sabr" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    <span class="absolute top-3 right-3 bg-white/90 text-accent-600 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">Wisdom</span>
  </div>
  <div class="p-5">
    <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 line-clamp-2 group-hover:text-accent-600 transition-colors">The Gentle Art of Sabr: Finding Strength in Patience</h3>
    <p class="text-slate-500 text-xs leading-relaxed line-clamp-3">Exploring patience not as passive waiting, but as an active, dignified trust in Allah's perfect timing.</p>
  </div>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'button',
        title: 'View All Articles Button',
        data: {
          buttonText: 'View All Articles',
          buttonLink: '/blog',
          buttonVariant: 'outline',
          buttonSize: 'md',
          openInNewTab: false
        },
        styles: { align: 'center', textColor: '#0f172a', paddingY: 'lg', borderRadius: 'full' }
      }
    ]
  },
  {
    id: 'siblings-love-landing',
    name: 'Siblings Love Remedies Page',
    category: 'Landing Page',
    description: 'Landing page for the Siblings Love sub-category (under Spiritual Services → Love Talismans): split hero with floating trust card, a 6-card grid of related love categories, and an 8-card grid of featured sibling-harmony remedies with a closing CTA.',
    thumbnail: 'https://images.unsplash.com/photo-1511895437553-ce45143dfbf3?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Split Hero — Text + Image',
        columnsCount: 2,
        columnLayout: '50-50',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'heading',
              data: {
                subtext: '',
                text: 'Restore Love & Harmony Between Siblings',
                headingTag: 'h1'
              },
              styles: { align: 'left', fontFamily: 'serif', fontSize: '4xl', textColor: '#0f172a', paddingY: 'none' }
            },
            {
              id: generateBlockId(),
              type: 'text',
              data: {
                htmlContent: '<p>Authentic Quranic duas and wazaif to heal rivalry, dissolve envy, and rebuild an unbreakable bond between brothers and sisters.</p>'
              },
              styles: { align: 'left', fontSize: 'base', textColor: '#475569', paddingY: 'sm' }
            },
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Related Love Categories Tags',
              data: {
                customHtml: `<div class="mb-2">
  <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Related Categories</span>
  <div class="flex flex-wrap gap-2 mt-2">
    <a href="/services?category=love-talismans&service=husband-wife-love" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">Husband Wife Love</a>
    <a href="/services?category=love-talismans&service=love-marriage" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">Love Marriage</a>
    <a href="/services?category=love-talismans&service=ex-love-back" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">Ex Love Back</a>
    <a href="/services?category=love-talismans&service=to-make-child-obedient" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">Child Obedience</a>
    <a href="/services?category=love-talismans&service=friend-s-love" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">Friend's Love</a>
  </div>
</div>`
              },
              styles: { paddingY: 'sm' }
            },
            {
              id: generateBlockId(),
              type: 'columns',
              title: 'Hero Buttons Row',
              columnsCount: 2,
              columnLayout: '50-50',
              columnsData: [
                [
                  {
                    id: generateBlockId(),
                    type: 'button',
                    data: {
                      buttonText: 'Get A Free Consultation',
                      buttonLink: '#contact',
                      buttonVariant: 'secondary',
                      buttonSize: 'md',
                      openInNewTab: false
                    },
                    styles: { align: 'left', paddingY: 'none', borderRadius: 'full' }
                  }
                ],
                [
                  {
                    id: generateBlockId(),
                    type: 'button',
                    data: {
                      buttonText: 'View All Love Remedies',
                      buttonLink: '/services?category=love-talismans',
                      buttonVariant: 'outline',
                      buttonSize: 'md',
                      openInNewTab: false
                    },
                    styles: { align: 'left', textColor: '#0f172a', paddingY: 'none', borderRadius: 'full' }
                  }
                ]
              ],
              data: {},
              styles: { paddingY: 'sm', maxWidth: 'full' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Hero Image + Floating Trust Card',
              data: {
                customHtml: `<div class="relative max-w-md mx-auto">
  <img src="https://images.unsplash.com/photo-1511895437553-ce45143dfbf3?auto=format&fit=crop&w=900&q=80" alt="Siblings sharing love and harmony" class="w-full h-[380px] object-cover rounded-3xl shadow-xl" />
  <div class="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-2xl border border-slate-100 px-5 py-4 w-56">
    <div class="flex items-center gap-2 mb-2">
      <span class="w-8 h-8 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center font-bold text-sm">★</span>
      <span class="text-xs font-bold text-slate-500 uppercase tracking-wide">Trusted Khidmat</span>
    </div>
    <p class="text-lg font-serif font-bold text-spirit-900 leading-tight">12+ Years</p>
    <p class="text-xs text-slate-500">Guiding families to harmony</p>
    <div class="h-px bg-slate-100 my-3"></div>
    <p class="text-lg font-serif font-bold text-spirit-900 leading-tight">100% Confidential</p>
    <p class="text-xs text-slate-500">Scholar-guided & Sunnah-compliant</p>
  </div>
</div>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { bgColor: '#fdf2f6', paddingY: 'xl', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'heading',
        title: 'Categories Section Heading',
        data: {
          subtext: 'BROWSE BY RELATIONSHIP',
          text: 'Explore Related Love Remedies',
          headingTag: 'h2'
        },
        styles: { align: 'center', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', paddingY: 'sm' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Love Categories Row 1',
        columnsCount: 3,
        columnLayout: '33-33-33',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: 'Siblings Love',
                iconDescription: 'Dua and wazifa to heal rivalry and restore warmth between brothers and sisters.',
                iconLink: '/services?category=love-talismans&service=siblings-love',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: 'Husband Wife Love',
                iconDescription: 'Heart-softening dua to rebuild affection and trust between spouses.',
                iconLink: '/services?category=love-talismans&service=husband-wife-love',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: 'Love Marriage',
                iconDescription: 'Spiritual guidance and istikhara for a blessed, family-approved union.',
                iconLink: '/services?category=love-talismans&service=love-marriage',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Love Categories Row 2',
        columnsCount: 3,
        columnLayout: '33-33-33',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: 'Ex Love Back',
                iconDescription: 'Permissible spiritual remedies to reconcile a broken relationship.',
                iconLink: '/services?category=love-talismans&service=ex-love-back',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: 'To Make Child Obedient',
                iconDescription: 'Dua for a respectful, obedient, and spiritually grounded child.',
                iconLink: '/services?category=love-talismans&service=to-make-child-obedient',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'iconbox',
              data: {
                iconName: 'HeartHandshake',
                iconTitle: "Friend's Love",
                iconDescription: 'Restore sincere friendship and resolve misunderstandings between close friends.',
                iconLink: '/services?category=love-talismans&service=friend-s-love',
                iconPosition: 'top'
              },
              styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
            }
          ]
        ],
        data: {},
        styles: { paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'heading',
        title: 'Featured Remedies Heading',
        data: {
          subtext: 'AUTHENTIC QURANIC SOLUTIONS',
          text: 'Featured Siblings Love Remedies',
          headingTag: 'h2'
        },
        styles: { align: 'center', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', bgColor: '#fdf6ec', paddingY: 'sm' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Featured Remedies Row 1',
        columnsCount: 4,
        columnLayout: '25-25-25-25',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 1',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Rohani Ilaj</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Dua for Sibling Unity & Affection</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Restore warmth and closeness between brothers and sisters through blessed daily supplications.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 2',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Protection</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Removing Jealousy Between Siblings</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Dissolve envy and rivalry rooted in Nazar or long-standing misunderstandings.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 3',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Spiritual Healing</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Healing Childhood Resentment</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Address deep-seated hurt from childhood that still strains adult sibling relationships.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 4',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Rohani Ilaj</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Wazifa for Family Harmony</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">A structured daily recitation plan to bring peace and cooperation across the whole household.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { bgColor: '#fdf6ec', paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'columns',
        title: 'Featured Remedies Row 2',
        columnsCount: 4,
        columnLayout: '25-25-25-25',
        columnsData: [
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 5',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Protection</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Protection From Envy Among Siblings</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Shield your family bond from the evil eye and ill-wishing from within or outside the home.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 6',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Istikhara & Guidance</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Restoring Broken Sibling Bonds</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Scholar-guided steps to reconcile siblings who have been estranged for months or years.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 7',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Rohani Ilaj</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Dua to Honor Elder Siblings</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Strengthen the Islamic values of respect and compassion between younger and older siblings.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ],
          [
            {
              id: generateBlockId(),
              type: 'html',
              title: 'Remedy Card 8',
              data: {
                customHtml: `<a href="/services?category=love-talismans&service=siblings-love" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">Istikhara & Guidance</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">Peaceful Resolution of Family Disputes</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">Spiritual guidance to de-escalate inheritance, property, or financial conflicts within the family.</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
              },
              styles: { paddingY: 'none' }
            }
          ]
        ],
        data: {},
        styles: { bgColor: '#fdf6ec', paddingY: 'sm', maxWidth: 'xl' }
      },
      {
        id: generateBlockId(),
        type: 'button',
        title: 'View All Love Remedies Button',
        data: {
          buttonText: 'View All Love Remedies',
          buttonLink: '/services?category=love-talismans',
          buttonVariant: 'primary',
          buttonSize: 'lg',
          openInNewTab: false
        },
        styles: { align: 'center', bgColor: '#fdf6ec', paddingY: 'lg', borderRadius: 'full' }
      }
    ]
  }
];

// ==========================================================================
// AURA HEALING LANDING PAGES (generated)
// One page per Aura Healing tab menu item, content/icon matched to that item.
// ==========================================================================

interface AuraRelatedItem {
  title: string;
  iconName: string;
  slug: string;
  description: string;
}

const AURA_RELATED_ITEMS: AuraRelatedItem[] = [
  { title: 'Emotional & Spiritual Aura Detox', iconName: 'Wind', slug: 'aura-emotional-detox', description: 'Release stored grief, anxiety, and spiritual fatigue.' },
  { title: 'Home & Workplace Aura Cleansing', iconName: 'Home', slug: 'aura-home-workplace-cleansing', description: 'Purify living and business spaces from heavy energy.' },
  { title: 'Aura Protection Talisman', iconName: 'ShieldCheck', slug: 'aura-protection-talisman', description: 'A personalized Naqsh that shields you wherever you go.' },
  { title: 'Positive Energy & Attraction Aura', iconName: 'Sun', slug: 'aura-positive-energy', description: 'Enhance natural charisma, warmth, and social harmony.' },
  { title: 'Remove Negative Energy from Aura', iconName: 'Eraser', slug: 'aura-remove-negative-energy', description: 'Clear lingering heaviness, bad luck, and exhaustion.' }
];

interface AuraRemedyCard {
  category: string;
  title: string;
  description: string;
}

interface AuraPageConfig {
  id: string;
  slug: string;
  name: string;
  title: string;
  subtitle: string;
  iconName: string;
  accentBg: string;
  heroImageUrl: string;
  trustTitle: string;
  trustNote: string;
  remedyCards: AuraRemedyCard[];
}

function buildAuraRemedyCard(card: AuraRemedyCard): any {
  return {
    id: generateBlockId(),
    type: 'html',
    data: {
      customHtml: `<a href="/contact" class="group block bg-white rounded-2xl border border-slate-100 hover:border-accent-200 shadow-sm hover:shadow-md transition-all duration-300 p-5 h-full">
  <span class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3">${card.category}</span>
  <h3 class="font-serif font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">${card.title}</h3>
  <p class="text-slate-500 text-xs leading-relaxed mb-4">${card.description}</p>
  <span class="inline-flex items-center text-xs font-bold text-spirit-900 group-hover:text-accent-600">Request This Remedy &rarr;</span>
</a>`
    },
    styles: { paddingY: 'none' }
  };
}

function buildAuraRelatedCard(item: AuraRelatedItem): any {
  return {
    id: generateBlockId(),
    type: 'iconbox',
    data: {
      iconName: item.iconName,
      iconTitle: item.title,
      iconDescription: item.description,
      iconLink: `/p/${item.slug}`,
      iconPosition: 'top'
    },
    styles: { align: 'center', bgColor: '#f8fafc', borderColor: '#f1f5f9', borderWidth: 'thin', borderRadius: 'xl', paddingY: 'md', paddingX: 'md', shadow: 'sm' }
  };
}

function buildAuraHealingPreset(cfg: AuraPageConfig): ElementorTemplatePreset {
  const related = AURA_RELATED_ITEMS.filter(r => r.slug !== cfg.slug);
  const relatedRow1 = related.slice(0, 3);
  const relatedRow2 = related.slice(3, 5);
  const remedyRow1 = cfg.remedyCards.slice(0, 4);
  const remedyRow2 = cfg.remedyCards.slice(4, 8);

  const blocks: any[] = [
    {
      id: generateBlockId(),
      type: 'columns',
      title: 'Split Hero — Text + Image',
      columnsCount: 2,
      columnLayout: '50-50',
      columnsData: [
        [
          {
            id: generateBlockId(),
            type: 'heading',
            data: { subtext: '', text: cfg.title, headingTag: 'h1' },
            styles: { align: 'left', fontFamily: 'serif', fontSize: '4xl', textColor: '#0f172a', paddingY: 'none' }
          },
          {
            id: generateBlockId(),
            type: 'text',
            data: { htmlContent: `<p>${cfg.subtitle}</p>` },
            styles: { align: 'left', fontSize: 'base', textColor: '#475569', paddingY: 'sm' }
          },
          {
            id: generateBlockId(),
            type: 'html',
            title: 'Related Aura Services Tags',
            data: {
              customHtml: `<div class="mb-2">
  <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Related Aura Services</span>
  <div class="flex flex-wrap gap-2 mt-2">
${related.map(r => `    <a href="/p/${r.slug}" class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:border-accent-400 hover:text-accent-600 transition">${r.title}</a>`).join('\n')}
  </div>
</div>`
            },
            styles: { paddingY: 'sm' }
          },
          {
            id: generateBlockId(),
            type: 'columns',
            title: 'Hero Buttons Row',
            columnsCount: 2,
            columnLayout: '50-50',
            columnsData: [
              [
                {
                  id: generateBlockId(),
                  type: 'button',
                  data: { buttonText: 'Get A Free Consultation', buttonLink: '/contact', buttonVariant: 'secondary', buttonSize: 'md', openInNewTab: false },
                  styles: { align: 'left', paddingY: 'none', borderRadius: 'full' }
                }
              ],
              [
                {
                  id: generateBlockId(),
                  type: 'button',
                  data: { buttonText: 'Book Your Session', buttonLink: '/contact', buttonVariant: 'outline', buttonSize: 'md', openInNewTab: false },
                  styles: { align: 'left', textColor: '#0f172a', paddingY: 'none', borderRadius: 'full' }
                }
              ]
            ],
            data: {},
            styles: { paddingY: 'sm', maxWidth: 'full' }
          }
        ],
        [
          {
            id: generateBlockId(),
            type: 'html',
            title: 'Hero Image + Floating Trust Card',
            data: {
              customHtml: `<div class="relative max-w-md mx-auto">
  <img src="${cfg.heroImageUrl}" alt="${cfg.title}" class="w-full h-[380px] object-cover rounded-3xl shadow-xl" />
  <div class="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-2xl border border-slate-100 px-5 py-4 w-56">
    <div class="flex items-center gap-2 mb-2">
      <span class="w-8 h-8 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center font-bold text-sm">★</span>
      <span class="text-xs font-bold text-slate-500 uppercase tracking-wide">Trusted Khidmat</span>
    </div>
    <p class="text-lg font-serif font-bold text-spirit-900 leading-tight">${cfg.trustTitle}</p>
    <p class="text-xs text-slate-500">${cfg.trustNote}</p>
    <div class="h-px bg-slate-100 my-3"></div>
    <p class="text-lg font-serif font-bold text-spirit-900 leading-tight">100% Confidential</p>
    <p class="text-xs text-slate-500">Scholar-guided & Sunnah-compliant</p>
  </div>
</div>`
            },
            styles: { paddingY: 'none' }
          }
        ]
      ],
      data: {},
      styles: { bgColor: cfg.accentBg, paddingY: 'xl', maxWidth: 'xl' }
    },
    {
      id: generateBlockId(),
      type: 'heading',
      title: 'Related Services Heading',
      data: { subtext: 'AURA & ENERGY HEALING', text: 'Explore Other Aura Services', headingTag: 'h2' },
      styles: { align: 'center', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', paddingY: 'sm' }
    },
    {
      id: generateBlockId(),
      type: 'columns',
      title: 'Related Aura Services Row 1',
      columnsCount: 3,
      columnLayout: '33-33-33',
      columnsData: relatedRow1.map(item => [buildAuraRelatedCard(item)]),
      data: {},
      styles: { paddingY: 'sm', maxWidth: 'xl' }
    },
    {
      id: generateBlockId(),
      type: 'columns',
      title: 'Related Aura Services Row 2',
      columnsCount: 2,
      columnLayout: '50-50',
      columnsData: relatedRow2.map(item => [buildAuraRelatedCard(item)]),
      data: {},
      styles: { paddingY: 'sm', maxWidth: 'xl' }
    },
    {
      id: generateBlockId(),
      type: 'heading',
      title: 'Featured Remedies Heading',
      data: { subtext: 'AUTHENTIC QURANIC SOLUTIONS', text: `Featured ${cfg.title} Remedies`, headingTag: 'h2' },
      styles: { align: 'center', fontFamily: 'serif', fontSize: '3xl', textColor: '#0f172a', bgColor: '#fdf6ec', paddingY: 'sm' }
    },
    {
      id: generateBlockId(),
      type: 'columns',
      title: 'Featured Remedies Row 1',
      columnsCount: 4,
      columnLayout: '25-25-25-25',
      columnsData: remedyRow1.map(card => [buildAuraRemedyCard(card)]),
      data: {},
      styles: { bgColor: '#fdf6ec', paddingY: 'sm', maxWidth: 'xl' }
    },
    {
      id: generateBlockId(),
      type: 'columns',
      title: 'Featured Remedies Row 2',
      columnsCount: 4,
      columnLayout: '25-25-25-25',
      columnsData: remedyRow2.map(card => [buildAuraRemedyCard(card)]),
      data: {},
      styles: { bgColor: '#fdf6ec', paddingY: 'sm', maxWidth: 'xl' }
    },
    {
      id: generateBlockId(),
      type: 'button',
      title: 'Closing CTA Button',
      data: { buttonText: 'Get A Free Aura Reading', buttonLink: '/contact', buttonVariant: 'primary', buttonSize: 'lg', openInNewTab: false },
      styles: { align: 'center', bgColor: '#fdf6ec', paddingY: 'lg', borderRadius: 'full' }
    }
  ];

  return {
    id: cfg.id,
    name: cfg.name,
    category: 'Landing Page',
    description: `Landing page for the "${cfg.title}" item under the Aura Healing tab.`,
    thumbnail: cfg.heroImageUrl,
    blocks
  };
}

const AURA_HEALING_PAGE_CONFIGS: AuraPageConfig[] = [
  {
    id: 'aura-home-workplace-cleansing-landing',
    slug: 'aura-home-workplace-cleansing',
    name: 'Aura: Home & Workplace Cleansing Page',
    title: 'Home & Workplace Aura Cleansing',
    subtitle: 'Purifying living spaces, bedrooms, or business premises from heavy energy, frequent arguments, and spiritual disturbances to restore harmony and barakah.',
    iconName: 'Home',
    accentBg: '#fff7ed',
    heroImageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
    trustTitle: '12+ Years',
    trustNote: 'Restoring barakah to homes & businesses',
    remedyCards: [
      { category: 'Rohani Ilaj', title: 'Dua for a Peaceful Household', description: 'Restore calm and reduce frequent arguments within the home.' },
      { category: 'Protection', title: 'Removing Black Magic from a Property', description: 'Locate and neutralize buried or hidden magic affecting a space.' },
      { category: 'Spiritual Healing', title: 'Business Premises Barakah Blessing', description: 'Invite blessing and steady customers into a struggling business.' },
      { category: 'Protection', title: 'Clearing Inherited Negative Energy', description: "Cleanse spaces affected by a property's troubled past or previous occupants." },
      { category: 'Protection', title: 'Protection for New Homes', description: 'Spiritual safeguarding rituals before or after moving into a new residence.' },
      { category: 'Rohani Ilaj', title: 'Workplace Harmony & Office Politics', description: 'Dissolve hostility, gossip, and tension among colleagues.' },
      { category: 'Rohani Ilaj', title: 'Nightly Home Protection Recitation', description: 'A short daily practice to keep your home spiritually secure.' },
      { category: 'Istikhara & Guidance', title: 'Full Property Spiritual Inspection', description: "A scholar-guided assessment of your home or workplace's spiritual state." }
    ]
  },
  {
    id: 'aura-protection-talisman-landing',
    slug: 'aura-protection-talisman',
    name: 'Aura: Protection Talisman Page',
    title: 'Aura Protection Talisman',
    subtitle: 'A personalized sacred Naqsh prepared with specific Quranic verses and your name to serve as a continuous spiritual shield wherever you go.',
    iconName: 'ShieldCheck',
    accentBg: '#eff6ff',
    heroImageUrl: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=900&q=80',
    trustTitle: '12+ Years',
    trustNote: 'Hand-preparing authentic Naqsh',
    remedyCards: [
      { category: 'Quranic Taweez', title: 'Personalized Quranic Naqsh', description: 'A hand-prepared taweez inscribed with verses chosen for your specific need.' },
      { category: 'Protection', title: 'Protection from Evil Eye (Nazar)', description: 'A continuous shield against envy and ill-wishing glances.' },
      { category: 'Protection', title: 'Travel Protection Talisman', description: 'Safeguard yourself during journeys, flights, and relocation.' },
      { category: 'Protection', title: "Children's Protection Amulet", description: 'Gentle, age-appropriate spiritual protection for young children.' },
      { category: 'Quranic Taweez', title: 'Business & Wealth Protection Naqsh', description: 'Shield your income and business dealings from hidden sabotage.' },
      { category: 'Protection', title: 'Marriage & Relationship Protection', description: 'Guard a marriage or relationship from outside interference.' },
      { category: 'Quranic Taweez', title: 'Renewal of an Existing Talisman', description: 'Refresh the spiritual potency of a talisman you already carry.' },
      { category: 'Istikhara & Guidance', title: 'Guidance on Authentic Talisman Use', description: 'Scholar advice on how to carry, store, and care for your Naqsh correctly.' }
    ]
  },
  {
    id: 'aura-positive-energy-landing',
    slug: 'aura-positive-energy',
    name: 'Aura: Positive Energy & Attraction Page',
    title: 'Positive Energy & Attraction Aura',
    subtitle: 'Spiritual alignment aimed at enhancing your natural charisma, warmth, and social harmony so people respond to you with respect and kindness.',
    iconName: 'Sun',
    accentBg: '#fefce8',
    heroImageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
    trustTitle: '12+ Years',
    trustNote: 'Aligning auras toward warmth & light',
    remedyCards: [
      { category: 'Rohani Ilaj', title: 'Dua for Natural Charisma', description: 'Supplications to soften your presence and draw genuine warmth from others.' },
      { category: 'Spiritual Healing', title: 'Removing Social Awkwardness Blockages', description: 'Dissolve spiritual knots that cause shyness or social discomfort.' },
      { category: 'Istikhara & Guidance', title: 'Attraction for Marriage Proposals', description: 'Align your aura to attract sincere, compatible marriage prospects.' },
      { category: 'Rohani Ilaj', title: 'Confidence Before Interviews & Meetings', description: 'Short-term recitations for high-stakes professional moments.' },
      { category: 'Protection', title: 'Removing Repulsion Caused by Black Magic', description: 'Address unnatural social rejection rooted in hidden sihr.' },
      { category: 'Rohani Ilaj', title: 'Barakah in Speech & First Impressions', description: 'Make your words carry more warmth, clarity, and acceptance.' },
      { category: 'Spiritual Healing', title: 'Daily Aura Brightening Routine', description: 'A simple morning practice to project calm, positive energy all day.' },
      { category: 'Istikhara & Guidance', title: 'Long-Term Social Harmony Plan', description: 'A personalized roadmap for sustained likability and ease with people.' }
    ]
  },
  {
    id: 'aura-remove-negative-energy-landing',
    slug: 'aura-remove-negative-energy',
    name: 'Aura: Remove Negative Energy Page',
    title: 'Remove Negative Energy from Aura',
    subtitle: 'Targeted spiritual clearing designed to extract lingering heaviness, bad luck, and emotional exhaustion absorbed from toxic people or stressful environments.',
    iconName: 'Eraser',
    accentBg: '#f8fafc',
    heroImageUrl: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=900&q=80',
    trustTitle: '12+ Years',
    trustNote: 'Clearing heaviness, restoring light',
    remedyCards: [
      { category: 'Spiritual Healing', title: 'Extracting Absorbed Toxic Energy', description: 'Clear heaviness picked up from draining people or environments.' },
      { category: 'Protection', title: 'Breaking a Run of Bad Luck', description: 'Targeted ruqyah to interrupt a persistent cycle of misfortune.' },
      { category: 'Protection', title: 'Removing Lingering Effects of Black Magic', description: 'Address residual symptoms after a prior spell has been broken.' },
      { category: 'Spiritual Healing', title: 'Clearing Energy After a Toxic Relationship', description: 'Release attachment and residue left by a harmful relationship.' },
      { category: 'Protection', title: 'Workplace Negative Energy Detox', description: 'Shield yourself from hostility or jealousy absorbed at work.' },
      { category: 'Spiritual Healing', title: 'Post-Illness Spiritual Recharge', description: 'Restore depleted aura following prolonged physical or mental illness.' },
      { category: 'Rohani Ilaj', title: 'Daily Negative Energy Shield', description: 'A short recitation to repel negativity before it takes hold.' },
      { category: 'Istikhara & Guidance', title: 'Full Aura Reading & Diagnosis', description: 'A scholar-guided reading to identify exactly what is affecting you.' }
    ]
  }
];

ELEMENTOR_PRESET_TEMPLATES.push(...AURA_HEALING_PAGE_CONFIGS.map(buildAuraHealingPreset));

// ==========================================================================
// Emotional & Spiritual Aura Detox — bespoke BLOG-style landing page
// (layout/structure matched to a reference real-estate-template image: full
// bleed photo hero, overlapping search card + category pills, a 3-card
// article grid, and a bottom spotlight block — content is the site's real
// blog articles from pages/Blog.tsx, colors strictly the site's rose scale)
// ==========================================================================

function buildAuraEmotionalDetoxBlogPreset(): ElementorTemplatePreset {
  // Strictly the site's own palette (index.html tailwind.config): spirit/accent
  // share one rose scale — 50/100 tints, 600 primary, 700/800/900/950 darks.
  const arrowIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;

  const pill = (icon: string, label: string, href: string) => `    <a href="${href}" class="bg-white rounded-xl p-3 sm:p-4 flex flex-col items-center gap-1.5 shadow-sm hover:shadow-md border border-accent-50 transition font-sans no-underline">
      <span class="w-9 h-9 rounded-full bg-accent-50 text-accent-600 flex items-center justify-center">${icon}</span>
      <span class="text-xs font-bold text-spirit-900 text-center">${label}</span>
    </a>`;

  const PILL_ICONS = {
    mindfulness: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`,
    spirituality: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/></svg>`,
    wisdom: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M4 6a2 2 0 0 1 2-2h5v16H6a2 2 0 0 1-2-2V6z"/><path d="M20 6a2 2 0 0 0-2-2h-5v16h5a2 2 0 0 0 2-2V6z"/></svg>`,
    protection: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z"/></svg>`,
    all: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`
  };

  const articleCard = (img: string, category: string, title: string, excerpt: string, author: string, date: string, link: string) => `  <a href="${link}" class="group block bg-white rounded-2xl shadow-sm hover:shadow-lg transition overflow-hidden border border-accent-50 no-underline">
    <div class="h-44 overflow-hidden">
      <img src="${img}" alt="${title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
    </div>
    <div class="p-5">
      <span class="inline-block text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-3 font-sans">${category}</span>
      <h3 class="font-sans font-bold text-spirit-900 text-base leading-snug mb-2 group-hover:text-accent-600 transition-colors">${title}</h3>
      <p class="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-3">${excerpt}</p>
      <div class="flex items-center justify-between pt-3 border-t border-accent-50 font-sans">
        <span class="text-[11px] text-slate-400">${author} &bull; ${date}</span>
        <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent-600 group-hover:bg-accent-500 text-white transition shrink-0">${arrowIcon}</span>
      </div>
    </div>
  </a>`;

  const heroHtml = `<div class="relative">
  <div class="relative h-[460px] sm:h-[500px] bg-cover bg-center" style="background-image: linear-gradient(180deg, rgba(44,7,20,0.25), rgba(44,7,20,0.8)), url('https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?auto=format&fit=crop&w=1600&q=80');">
    <div class="max-w-6xl mx-auto px-6 sm:px-10 h-full flex flex-col justify-center">
      <div class="max-w-xl">
        <h1 class="font-sans font-bold text-4xl sm:text-5xl text-white leading-tight mb-4">Find Wisdom &amp;<br/>Guidance For Your Soul</h1>
        <p class="text-white/85 text-sm sm:text-base mb-6 max-w-md">Real articles on spirituality, healing, and protection — written to bring clarity and peace to your everyday life.</p>
        <a href="/blog" class="inline-flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white font-bold text-sm px-6 py-3 rounded-full shadow-lg transition w-max no-underline font-sans">
          Explore Articles
          ${arrowIcon}
        </a>
      </div>
    </div>
  </div>

  <div class="max-w-5xl mx-auto px-6 -mt-10 sm:-mt-12 relative z-10">
    <form action="/blog" class="bg-white rounded-2xl shadow-xl border border-accent-50 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3">
      <div class="flex items-center flex-1 px-3">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-slate-400 shrink-0"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" placeholder="Search articles by topic, author, or keyword..." class="flex-1 text-sm text-spirit-900 placeholder-slate-400 outline-none py-2 px-3 font-sans bg-transparent" />
      </div>
      <button type="submit" class="bg-accent-600 hover:bg-accent-500 text-white font-bold text-sm px-6 py-3 rounded-xl transition font-sans shrink-0">Search Now</button>
    </form>

    <div class="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-5">
${pill(PILL_ICONS.mindfulness, 'Mindfulness', '/blog?category=Mindfulness')}
${pill(PILL_ICONS.spirituality, 'Spirituality', '/blog?category=Spirituality')}
${pill(PILL_ICONS.wisdom, 'Wisdom', '/blog?category=Wisdom')}
${pill(PILL_ICONS.protection, 'Protection', '/blog?category=Protection')}
${pill(PILL_ICONS.all, 'All Articles', '/blog')}
    </div>
  </div>
</div>`;

  const featuredHtml = `<div class="max-w-6xl mx-auto px-6 py-16 sm:py-20">
  <div class="mb-10 font-sans">
    <h2 class="text-2xl sm:text-3xl font-bold text-spirit-900">Featured Articles</h2>
    <p class="text-sm text-slate-500 mt-1">Fresh reflections on faith, healing, and everyday spiritual life</p>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
${articleCard('https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?auto=format&fit=crop&w=800&q=80', 'Mindfulness', 'Finding Stillness: The Power of a Silent Heart in a Noisy World', 'In an age of constant distraction, the ancient practice of cultivating inner silence offers a profound sanctuary. Discover how to quiet the mind and find unshakable peace.', 'Imam Al-Ghazali', 'July 28, 2024', '/blog/d1')}
${articleCard('https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=800&q=80', 'Spirituality', 'The Alchemy of Dua: Turning Desires into Divine Connection', 'Dua is not merely a list of requests; it is the soul\'s conversation with its Creator. Learn how to transform your supplications into a powerful tool for growth.', 'Rumi', 'July 22, 2024', '/blog/d2')}
${articleCard('https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=800&q=80', 'Protection', 'The Evil Eye: Understanding and Protection in the Modern Age', 'Explore the ancient concept of the \'evil eye\' (Nazar) and discover practical spiritual remedies to protect your energy and blessings from envy.', 'Improveaura', 'July 08, 2024', '/blog/d4')}
  </div>
</div>`;

  const spotlightHtml = `<div class="max-w-6xl mx-auto px-6 pb-16 sm:pb-24">
  <div class="bg-white rounded-3xl shadow-xl border border-accent-50 overflow-hidden grid grid-cols-1 lg:grid-cols-2">
    <div class="h-64 lg:h-auto">
      <img src="https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=900&q=80" alt="Gratitude as a Gateway to Abundance" class="w-full h-full object-cover" />
    </div>
    <div class="p-8 sm:p-10 flex flex-col justify-center font-sans">
      <span class="inline-block text-[10px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full mb-4 w-max">Spirituality</span>
      <h2 class="text-2xl sm:text-3xl font-bold text-spirit-900 leading-snug mb-3">Gratitude as a Gateway to Abundance</h2>
      <p class="text-slate-500 text-sm leading-relaxed mb-6">Shifting your focus from what's lacking to what you have is the first step towards attracting more blessings. Learn the spiritual mechanics of gratitude (Shukr).</p>
      <div class="flex items-center gap-3 mb-6">
        <span class="text-xs text-slate-400">By Yasmin Mogahed</span>
        <span class="text-accent-200">&bull;</span>
        <span class="text-xs text-slate-400">July 01, 2024</span>
      </div>
      <a href="/blog/d5" class="inline-flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white font-bold text-sm px-6 py-3 rounded-full shadow-md transition w-max no-underline">
        Read Full Article
        ${arrowIcon}
      </a>
    </div>
  </div>
</div>`;

  return {
    id: 'aura-emotional-detox-landing',
    name: 'Aura: Emotional & Spiritual Detox — Blog Page',
    category: 'Landing Page',
    description: 'Blog-style landing page (full-bleed photo hero, overlapping search + category pills, 3-card article grid, spotlight block) attached to Emotional & Spiritual Aura Detox, using the site\'s real blog articles.',
    thumbnail: 'https://images.unsplash.com/photo-1475113548554-5a36f1f523d6?auto=format&fit=crop&w=400&q=80',
    blocks: [
      {
        id: generateBlockId(),
        type: 'html',
        title: 'Hero — Photo + Search + Category Pills',
        data: { customHtml: heroHtml },
        styles: { paddingY: 'none', paddingX: 'none', maxWidth: 'full' }
      } as any,
      {
        id: generateBlockId(),
        type: 'html',
        title: 'Featured Articles — 3 Card Grid',
        data: { customHtml: featuredHtml },
        styles: { paddingY: 'none', paddingX: 'none', maxWidth: 'full', bgColor: '#ffffff' }
      } as any,
      {
        id: generateBlockId(),
        type: 'html',
        title: 'Spotlight Article',
        data: { customHtml: spotlightHtml },
        styles: { paddingY: 'none', paddingX: 'none', maxWidth: 'full', bgColor: '#fff4f7' }
      } as any
    ]
  };
}

{
  const idx = ELEMENTOR_PRESET_TEMPLATES.findIndex(t => t.id === 'aura-emotional-detox-landing');
  const bespoke = buildAuraEmotionalDetoxBlogPreset();
  if (idx >= 0) {
    ELEMENTOR_PRESET_TEMPLATES[idx] = bespoke;
  } else {
    ELEMENTOR_PRESET_TEMPLATES.push(bespoke);
  }
}

// ==========================================================================
// Attach the SAME blog-style page (identical content/layout to the one above
// on Emotional & Spiritual Aura Detox) to the remaining Aura Healing tab
// menu items too — not a themed variant, the exact same page.
// ==========================================================================

const AURA_SHARED_BLOG_TARGETS: { id: string; name: string }[] = [
  { id: 'aura-home-workplace-cleansing-landing', name: 'Aura: Home & Workplace Cleansing — Blog Page' },
  { id: 'aura-protection-talisman-landing', name: 'Aura: Protection Talisman — Blog Page' },
  { id: 'aura-positive-energy-landing', name: 'Aura: Positive Energy & Attraction — Blog Page' },
  { id: 'aura-remove-negative-energy-landing', name: 'Aura: Remove Negative Energy — Blog Page' }
];

AURA_SHARED_BLOG_TARGETS.forEach(target => {
  const preset = buildAuraEmotionalDetoxBlogPreset();
  preset.id = target.id;
  preset.name = target.name;
  preset.description = 'The same blog-style landing page used for Emotional & Spiritual Aura Detox, attached to this Aura Healing item.';

  const idx = ELEMENTOR_PRESET_TEMPLATES.findIndex(t => t.id === target.id);
  if (idx >= 0) {
    ELEMENTOR_PRESET_TEMPLATES[idx] = preset;
  } else {
    ELEMENTOR_PRESET_TEMPLATES.push(preset);
  }
});
