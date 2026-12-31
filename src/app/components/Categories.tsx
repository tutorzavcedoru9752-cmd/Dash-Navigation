import { useState, useEffect, useContext, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import { BookOpen, Sparkles, Plus, Edit2, Trash2, Copy, Save, X, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Settings, Library, GraduationCap, Microscope, BrainCircuit, Rocket, MessageSquare, Bookmark, Video, Link, Code, Terminal, Cloud, Database, Globe, Palette, Music, Camera, Gamepad2, UtensilsCrossed, Coffee, ShoppingCart, Plane, Car, Dumbbell, Eye, EyeOff, Mail, Share2, Download, Check, KeyRound, Clock3, UserRound, RefreshCw } from 'lucide-react';
import { fetchFaviconData, useCategories, type LinkItem, type NavShare } from '../hooks/useCategories';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { AuthContext, FREE_CATEGORY_LIMIT, FREE_LINK_LIMIT, LangContext, MembershipContext, ThemeContext, WallpaperContext } from '../App';
import { PreviewContext } from '../preview';
import { CUSTOM_WALLPAPER_ID, DEFAULT_WALLPAPER_ID, clampCardOpacity, getWallpaperById } from '../wallpapers';
import { sampleWallpaperContrast, toneForWallpaperLuminance, type WallpaperContrastSample } from '../lib/wallpaperContrast';
import { readUiDraft, removeUiDraft, UI_DRAFT_SCOPES, writeUiDraft } from '../lib/uiDrafts';
import LinkImportDialog from './LinkImportDialog';
import { MAX_BOOKMARK_IMPORT, bookmarkUrlKey, resolveBookmarkFavicons, type BrowserBookmark } from '../lib/bookmarks';
import { NavigationSkeleton } from './NavigationSkeleton';
import { newAnalyticsFlow, trackAnalytics, type FailureReason } from '../lib/analytics';
import { CircleAlert, GripVertical, ListChecks, Search } from 'lucide-react';

const ui = {
  en: {
    navigation: 'Navigation',
    showIcons: 'Show icons',
    hideIcons: 'Hide icons',
    createCategory: 'Create Category',
    editCategoryTitle: 'Edit Category',
    deleteCategoryConfirm: (t: string) => `Are you sure you want to delete "${t}"?`,
    deleteItemConfirm: (n: string) => `Delete "${n}"?`,
    editCategoryLabel: 'Edit category',
    deleteCategoryLabel: 'Delete category',
    addNewSite: 'Add new site',
    addNewSiteTo: (t: string) => `Add new site to ${t}`,
    configureHint: 'Configure title, description and URL',
    createNewCategory: 'Create New Category',
    categoryId: 'Category ID',
    categoryIdPlaceholder: 'e.g., productivity',
    categoryTitle: 'Category Title',
    categoryTitlePlaceholder: 'e.g., Productivity',
    category: 'Category',
    description: 'Description',
    descriptionPlaceholder: 'Brief description of the category',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    addSite: 'Add Site',
    editSite: 'Edit Site',
    siteTitle: 'Site Title',
    siteTitlePlaceholder: 'e.g., Khan Academy',
    destinationUrl: 'Destination URL',
    descriptionSitePlaceholder: 'Brief description of the site',
    copyLink: 'Copy link',
    toastCopied: 'Copied',
    toastSaving: 'Saving…',
    toastAdded: 'Added',
    toastUpdated: 'Updated',
    toastDeleted: 'Deleted',
    toastCreated: 'Created',
    toastRefreshed: 'Icons refreshed',
    toastReordered: 'Saved',
    importLinks: 'Import links',
    shareCategoryLabel: 'Share category links',
    shareCategory: 'Share Category',
    shareHint: 'Select sites from this category and create a share code that expires in 3 days.',
    shareCode: 'Share Code',
    shareExpires: 'Expires',
    generateCode: 'Generate Code',
    selectAtLeastOne: 'Select at least one site',
    loadShareCode: 'Load share code',
    importShare: 'Import Shared Links',
    shareCodePlaceholder: 'Enter share code',
    importTo: 'Import to',
    existingCategory: 'Existing category',
    newCategory: 'New category',
    importSelected: 'Import selected',
    noShareFound: 'No valid share code found.',
    toastShareCreated: 'Share code created',
    toastShareFailed: 'Could not create a share code. Try again.',
    toastShareCopied: 'Share code copied',
    toastShareLoaded: 'Share loaded',
    toastImported: 'Links imported',
    toastDuplicatesRemoved: (count: number) => `${count} duplicate ${count === 1 ? 'link was' : 'links were'} removed`,
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    docs: 'Documentation',
    help: 'Help Center',
    footer: '© 2024 Portal Navigation. All rights reserved.',
  },
  zh: {
    navigation: '导航',
    showIcons: '显示图标',
    hideIcons: '关闭图标',
    createCategory: '创建分类',
    editCategoryTitle: '编辑分类',
    deleteCategoryConfirm: (t: string) => `确定要删除分类 "${t}" 吗？`,
    deleteItemConfirm: (n: string) => `确定要删除 "${n}" 吗？`,
    editCategoryLabel: '编辑分类',
    deleteCategoryLabel: '删除分类',
    addNewSite: '添加新网站',
    addNewSiteTo: (t: string) => `向 ${t} 添加新网站`,
    configureHint: '配置标题、描述和链接',
    createNewCategory: '创建新分类',
    categoryId: '分类 ID',
    categoryIdPlaceholder: '例如：productivity',
    categoryTitle: '分类名称',
    categoryTitlePlaceholder: '例如：效率工具',
    category: '分类',
    description: '描述',
    descriptionPlaceholder: '分类的简短描述',
    cancel: '取消',
    saveChanges: '保存更改',
    addSite: '添加网站',
    editSite: '编辑网站',
    siteTitle: '网站名称',
    siteTitlePlaceholder: '例如：可汗学院',
    destinationUrl: '目标链接',
    descriptionSitePlaceholder: '网站的简短描述',
    copyLink: '复制链接',
    toastCopied: '已复制',
    toastSaving: '修改中…',
    toastAdded: '已添加',
    toastUpdated: '已更新',
    toastDeleted: '已删除',
    toastCreated: '已创建',
    toastRefreshed: '图标已刷新',
    toastReordered: '已保存',
    importLinks: '导入网址',
    shareCategoryLabel: '分享分类网址',
    shareCategory: '分享分类',
    shareHint: '选择这个分类下的网址，生成一个 3 天后过期的分享码。',
    shareCode: '分享码',
    shareExpires: '有效期至',
    generateCode: '生成分享码',
    selectAtLeastOne: '请至少选择一个网站',
    loadShareCode: '读取分享码',
    importShare: '导入分享的网址',
    shareCodePlaceholder: '输入分享码',
    importTo: '导入到',
    existingCategory: '已有分类',
    newCategory: '新建分类',
    importSelected: '导入选中网址',
    noShareFound: '没有找到有效的分享码。',
    toastShareCreated: '分享码已生成',
    toastShareFailed: '分享码生成失败，请重试。',
    toastShareCopied: '分享码已复制',
    toastShareLoaded: '分享内容已读取',
    toastImported: '网址已导入',
    toastDuplicatesRemoved: (count: number) => `已移除 ${count} 个重复网址`,
    privacy: '隐私政策',
    terms: '服务条款',
    docs: '文档',
    help: '帮助中心',
    footer: '© 2024 导航门户。保留所有权利。',
  },
} as const;

const categoryIconMap: Record<string, React.ReactNode> = {
  'Email': <Mail className="w-5 h-5" />,
  '邮箱': <Mail className="w-5 h-5" />,
  '邮件': <Mail className="w-5 h-5" />,
  'Learning': <GraduationCap className="w-5 h-5" />,
  'AI工具': <BrainCircuit className="w-5 h-5" />,
  'AI Tools': <BrainCircuit className="w-5 h-5" />,
  'AI 工具': <BrainCircuit className="w-5 h-5" />,
  'AI Assistant': <BrainCircuit className="w-5 h-5" />,
  'Entertainment': <Video className="w-5 h-5" />,
  '娱乐': <Video className="w-5 h-5" />,
  'Tools': <Settings className="w-5 h-5" />,
  'Productivity': <Settings className="w-5 h-5" />,
  '效率办公': <Rocket className="w-5 h-5" />,
  'Development': <Code className="w-5 h-5" />,
  'Social': <MessageSquare className="w-5 h-5" />,
  'Shopping': <ShoppingCart className="w-5 h-5" />,
  'Travel': <Plane className="w-5 h-5" />,
  'Music': <Music className="w-5 h-5" />,
  'Design': <Palette className="w-5 h-5" />,
  '设计灵感': <Palette className="w-5 h-5" />,
  '内容社区': <MessageSquare className="w-5 h-5" />,
  '常用邮箱': <Mail className="w-5 h-5" />,
  'Gaming': <Gamepad2 className="w-5 h-5" />,
  'Food': <UtensilsCrossed className="w-5 h-5" />,
  'Fitness': <Dumbbell className="w-5 h-5" />,
  'Photography': <Camera className="w-5 h-5" />,
  'Cloud': <Cloud className="w-5 h-5" />,
  'Database': <Database className="w-5 h-5" />,
  'Language': <Globe className="w-5 h-5" />,
  'Resources': <Library className="w-5 h-5" />,
  'Research': <Microscope className="w-5 h-5" />,
  '工具': <Settings className="w-5 h-5" />,
  '效率工具': <Settings className="w-5 h-5" />,
  '开发': <Code className="w-5 h-5" />,
  '社交': <MessageSquare className="w-5 h-5" />,
  '购物': <ShoppingCart className="w-5 h-5" />,
  '旅行': <Plane className="w-5 h-5" />,
  '音乐': <Music className="w-5 h-5" />,
  '设计': <Palette className="w-5 h-5" />,
  '游戏': <Gamepad2 className="w-5 h-5" />,
  '美食': <UtensilsCrossed className="w-5 h-5" />,
  '健身': <Dumbbell className="w-5 h-5" />,
  '摄影': <Camera className="w-5 h-5" />,
  '云服务': <Cloud className="w-5 h-5" />,
  '数据库': <Database className="w-5 h-5" />,
  '语言学习': <Globe className="w-5 h-5" />,
  '资源': <Library className="w-5 h-5" />,
  '科研': <Microscope className="w-5 h-5" />,
};

const itemIconMap: Record<string, React.ReactNode> = {
  'book': <Library className="w-6 h-6" />,
  'school': <GraduationCap className="w-6 h-6" />,
  'biotech': <Microscope className="w-6 h-6" />,
  'psychology': <BrainCircuit className="w-6 h-6" />,
  'relax': <Sparkles className="w-6 h-6" />,
  'robot_2': <Rocket className="w-6 h-6" />,
  'quiz': <MessageSquare className="w-6 h-6" />,
  'style': <Bookmark className="w-6 h-6" />,
  'movie': <Video className="w-6 h-6" />,
  'mail': <Mail className="w-6 h-6" />,
  'link': <Link className="w-6 h-6" />,
  'code': <Code className="w-6 h-6" />,
  'terminal': <Terminal className="w-6 h-6" />,
  'cloud': <Cloud className="w-6 h-6" />,
  'database': <Database className="w-6 h-6" />,
  'settings': <Settings className="w-6 h-6" />,
  'language': <Globe className="w-6 h-6" />,
  'palette': <Palette className="w-6 h-6" />,
  'music_note': <Music className="w-6 h-6" />,
  'photo_camera': <Camera className="w-6 h-6" />,
  'sports_esports': <Gamepad2 className="w-6 h-6" />,
  'restaurant': <UtensilsCrossed className="w-6 h-6" />,
  'local_cafe': <Coffee className="w-6 h-6" />,
  'shopping_cart': <ShoppingCart className="w-6 h-6" />,
  'flight': <Plane className="w-6 h-6" />,
  'directions_car': <Car className="w-6 h-6" />,
  'fitness_center': <Dumbbell className="w-6 h-6" />,
};

const primaryButtonClass = 'rounded-lg bg-gray-900 text-white transition hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-950 dark:text-white dark:hover:bg-blue-900 dark:focus-visible:ring-blue-700';
const selectControlClass = 'w-full appearance-none rounded-lg border-none py-3 pl-3 pr-3 text-base outline-none ring-1 ring-transparent transition focus:ring-2 focus:ring-gray-300 dark:focus:ring-zinc-600';
const selectionActionClass = 'min-h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-accent/50 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 motion-reduce:transition-none';
const selectedSiteBadgeClass = 'border-gray-900 bg-gray-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950';

function SiteFavicon({ item, showFavicon = true }: { item: Pick<LinkItem, 'name' | 'icon' | 'faviconUrl'>; showFavicon?: boolean }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.faviconUrl]);

  if (showFavicon && item.faviconUrl && !failed) {
    return (
      <img
        src={item.faviconUrl}
        alt={`${item.name} favicon`}
        className="h-full w-full object-contain"
        loading="lazy"
        decoding="async"
        fetchpriority="low"
        onError={() => setFailed(true)}
      />
    );
  }

  return itemIconMap[item.icon] || <BookOpen className="h-5 w-5 text-gray-700 dark:text-gray-300" />;
}

function ShareAuthor({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  return (
    <div className="flex min-w-0 flex-shrink-0 items-center gap-2.5 text-left">
      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-900 text-white dark:bg-blue-950">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <UserRound className="h-3 w-3" />
        )}
      </div>
      <p className="max-w-24 truncate text-xs font-medium text-gray-900 dark:text-gray-100">{name}</p>
    </div>
  );
}

function CategorySelect({
  categories,
  value,
  onChange,
}: {
  categories: Array<{ id: string; title: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  const { isDark } = useContext(ThemeContext);
  const { settings: wallpaperSettings } = useContext(WallpaperContext);
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = categories.find((category) => category.id === value);
  const wallpaper = getWallpaperById(wallpaperSettings.wallpaperId);
  const hasWallpaper = Boolean((wallpaper?.src || wallpaperSettings.customWallpaperUrl) && wallpaperSettings.wallpaperId !== DEFAULT_WALLPAPER_ID);
  const useDarkSurface = hasWallpaper && (isDark || wallpaper?.appearance?.lightSurface === 'dark');
  const controlSurfaceClass = hasWallpaper
    ? useDarkSurface ? 'bg-white/10 text-white' : 'bg-white/55 text-gray-900'
    : 'bg-gray-100 text-gray-900 dark:bg-zinc-700 dark:text-gray-100';
  const menuSurfaceClass = hasWallpaper
    ? useDarkSurface ? 'border-white/20 bg-zinc-900/75 backdrop-blur-lg' : 'border-white/40 bg-white/60 backdrop-blur-lg'
    : 'border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-800';

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative z-[70]">
      <button
        type="button"
        onClick={() => {
          if (!open && ref.current) {
            const rect = ref.current.getBoundingClientRect();
            setOpenUp(rect.bottom + 240 > window.innerHeight);
          }
          setOpen((next) => !next);
        }}
        className={`${selectControlClass} ${controlSurfaceClass} flex items-center justify-between text-left`}
      >
        <span className="truncate">{selected?.title ?? categories[0]?.title ?? ''}</span>
        <ChevronDown className={`h-4 w-4 flex-shrink-0 text-gray-500 transition-transform dark:text-gray-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
          <div className={`absolute left-0 right-0 z-[110] max-h-[92px] overflow-y-auto rounded-lg border py-1 shadow-lg dash-scrollbar ${menuSurfaceClass} ${
          openUp ? 'bottom-full mb-2' : 'top-full mt-2'
        }`}>
          {categories.map((category) => {
            const selectedOption = category.id === value;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  onChange(category.id);
                  setOpen(false);
                }}
                className={`w-full px-4 py-2.5 text-left text-base transition-colors ${
                  selectedOption
                    ? 'bg-gray-100 text-gray-900 dark:bg-zinc-700 dark:text-gray-100'
                    : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-zinc-700'
                }`}
              >
                {category.title}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OperationToast({ toast }: { toast: { status: 'saving' | 'done' | 'error'; msg: string } | null }) {
  if (!toast) return null;
  const Icon = toast.status === 'saving' ? RefreshCw : toast.status === 'error' ? CircleAlert : Check;
  return <div role={toast.status === 'error' ? 'alert' : 'status'} className={`pointer-events-none fixed bottom-6 right-6 z-[60] flex max-w-[min(26rem,calc(100vw-3rem))] items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium shadow-lg ${
    toast.status === 'error' ? 'border-red-100 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
      : toast.status === 'done' ? 'border-gray-200 bg-white text-green-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-green-400'
        : 'border-gray-200 bg-white text-gray-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-gray-400'
  }`}><Icon aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${toast.status === 'saving' ? 'motion-safe:animate-spin' : ''}`} /><span className="min-w-0 break-words">{toast.msg}</span></div>;
}

type CategoryEditorDraft = {
  mode: 'site-add' | 'site-edit' | 'category-create' | 'category-edit';
  selectedCategoryId: string;
  formData: { name: string; url: string; description: string; categoryId: string };
  categoryFormData: { id: string; title: string; description: string };
  editingItem: { id: string; name: string; url: string; description: string; categoryId: string } | null;
  editingCategory: { id: string; title: string; description: string } | null;
  updatedAt: number;
};

export default function Categories() {
  const { lang } = useContext(LangContext);
  const { isDark } = useContext(ThemeContext);
  const { profile } = useContext(AuthContext);
  const { settings: wallpaperSettings } = useContext(WallpaperContext);
  const t = ui[lang];
  const {
    categories,
    loading,
    error,
    addItem,
    updateItem,
    reorderItems,
    deleteItem,
    changeSelectedSites,
    deleteCategory,
    createCategory,
    createShare,
    getShare,
    deleteShare,
    importSharedLinks,
    refreshCategories,
  } = useCategories();
  const { summary, refreshMembership, openUpgradeDialog } = useContext(MembershipContext);
  const { isPreview, requestLogin } = useContext(PreviewContext);

  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [editingItem, setEditingItem] = useState<{ id: string; name: string; url: string; description: string; categoryId: string } | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ id: string; title: string; description: string } | null>(null);
  const [formData, setFormData] = useState({ name: '', url: '', description: '', categoryId: '' });
  const [categoryFormData, setCategoryFormData] = useState({ id: '', title: '', description: '' });
  const [showFavicons, setShowFavicons] = useState(() => {
    try { return sessionStorage.getItem('dash-category-favicons') !== 'hidden'; } catch { return true; }
  });
  const [toast, setToast] = useState<{ status: 'saving' | 'done' | 'error'; msg: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoredDraftOwnerRef = useRef<string | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const siteDrag = useRef<{ id: string; pointer: number; x: number; y: number; moved: boolean; target: string | null } | null>(null);
  const [draggedSiteId, setDraggedSiteId] = useState<string | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const sortingSites = useRef(false);
  const [siteOrderBusy, setSiteOrderBusy] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [batchSelected, setBatchSelected] = useState<Set<string>>(new Set());
  const [batchAction, setBatchAction] = useState<'move' | 'delete' | null>(null);
  const [batchDestination, setBatchDestination] = useState('');
  const [batchBusy, setBatchBusy] = useState(false);
  const batchDialog = useRef<HTMLDialogElement>(null);
  const batchOperation = useRef(false);
  const [isSharingCategory, setIsSharingCategory] = useState(false);
  const [shareSelectedIds, setShareSelectedIds] = useState<Set<string>>(new Set());
  const [shareResult, setShareResult] = useState<{ code: string; expiresAt: string; sharerName: string; sharerAvatarUrl?: string } | null>(null);
  const [isGeneratingShare, setIsGeneratingShare] = useState(false);
  const [isChoosingImport, setIsChoosingImport] = useState(false);
  const importFlow = useRef<string | undefined>(undefined);
  const addFlow = useRef<string | undefined>(undefined);
  const [loadedShare, setLoadedShare] = useState<NavShare | null>(null);
  const [importSelectedIds, setImportSelectedIds] = useState<Set<string>>(new Set());
  const [importTargetMode, setImportTargetMode] = useState<'existing' | 'new'>('existing');
  const [importCategoryId, setImportCategoryId] = useState('');
  const [importNewCategory, setImportNewCategory] = useState({ id: '', title: '', description: '' });
  const [importPage, setImportPage] = useState(0);
  const [importPageSize, setImportPageSize] = useState(1);
  const [importGrid, setImportGrid] = useState<HTMLDivElement | null>(null);
  const [importFilter, setImportFilter] = useState('');
  const [importSearchOpen, setImportSearchOpen] = useState(false);
  const importSearchButton = useRef<HTMLButtonElement>(null);
  const filteredImportLinks = loadedShare?.links.filter(item => `${item.name} ${item.url} ${item.description}`.toLocaleLowerCase().includes(importFilter.toLocaleLowerCase())) ?? [];
  const importPageCount = Math.max(1, Math.ceil(filteredImportLinks.length / importPageSize));
  const currentImportPage = Math.min(importPage, importPageCount - 1);
  const [wallpaperContrast, setWallpaperContrast] = useState<WallpaperContrastSample | null>(null);
  const selectedCategory = categories.find(c => c.id === selectedCategoryId);
  const batchItems = selectedCategory?.items.filter(item => batchSelected.has(item.id)) ?? [];
  const batchDestinations = categories.filter(category => category.id !== selectedCategoryId);

  useEffect(() => {
    setBatchMode(false);
    setBatchSelected(new Set());
  }, [selectedCategoryId]);
  const hasReachedCategoryLimit = summary.plan === 'free' && summary.categoryCount >= FREE_CATEGORY_LIMIT;
  const hasReachedLinkLimit = summary.plan === 'free' && summary.linkCount >= FREE_LINK_LIMIT;
  const builtInWallpaper = getWallpaperById(wallpaperSettings.wallpaperId);
  const wallpaperUrl = wallpaperSettings.wallpaperId === CUSTOM_WALLPAPER_ID
    ? wallpaperSettings.customWallpaperUrl
    : builtInWallpaper?.src;
  const hasWallpaper = Boolean(wallpaperUrl && wallpaperSettings.wallpaperId !== DEFAULT_WALLPAPER_ID);
  const useDarkGlassSurface = hasWallpaper && (isDark || (!isDark && builtInWallpaper?.appearance?.lightSurface === 'dark'));
  const darkOverlayMode = builtInWallpaper?.appearance?.darkOverlay ?? 'default';
  const showDarkWallpaperOverlay = isDark && darkOverlayMode !== 'none';
  const cardOpacity = clampCardOpacity(wallpaperSettings.cardOpacity);
  const topSurfaceOpacity = Math.min(0.9, cardOpacity + 0.15);
  const useDarkerMutedForeground = hasWallpaper && !isDark && builtInWallpaper?.appearance?.lightMutedForeground === 'dark';

  const clearCategoryEditorDraft = () => {
    if (profile?.id) removeUiDraft(UI_DRAFT_SCOPES.categoryEditor, profile.id);
  };
  const glassSurfaceStyle: CSSProperties | undefined = hasWallpaper
    ? {
        backgroundColor: useDarkGlassSurface ? `rgba(24, 24, 27, ${cardOpacity})` : `rgba(255, 255, 255, ${cardOpacity})`,
        backdropFilter: 'blur(20px) saturate(1.25)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.25)',
      }
    : undefined;
  const topGlassSurfaceStyle: CSSProperties | undefined = hasWallpaper
    ? {
        backgroundColor: useDarkGlassSurface ? `rgba(24, 24, 27, ${topSurfaceOpacity})` : `rgba(255, 255, 255, ${topSurfaceOpacity})`,
        backdropFilter: 'blur(18px) saturate(1.2)',
        WebkitBackdropFilter: 'blur(18px) saturate(1.2)',
      }
    : undefined;
  const reducedFillSurfaceStyle: CSSProperties | undefined = hasWallpaper
    ? {
        backgroundColor: useDarkGlassSurface
          ? `rgba(24, 24, 27, ${Math.max(0.05, cardOpacity - 0.1)})`
          : `rgba(255, 255, 255, ${Math.max(0.05, cardOpacity - 0.1)})`,
        backdropFilter: 'blur(10px) saturate(1.15)',
        WebkitBackdropFilter: 'blur(10px) saturate(1.15)',
      }
    : undefined;
  const categoryHeaderTone = toneForWallpaperLuminance(
    wallpaperContrast?.categoryHeaderLuminance,
    isDark,
    showDarkWallpaperOverlay,
    isDark ? 'light' : 'dark',
  );
  const footerTone = toneForWallpaperLuminance(
    wallpaperContrast?.footerLuminance,
    isDark,
    showDarkWallpaperOverlay,
    isDark ? 'light' : 'dark',
  );
  const categoryTextClass = categoryHeaderTone === 'light'
    ? 'text-white drop-shadow-sm'
    : 'text-gray-950 drop-shadow-sm';
  const mutedTextClass = categoryHeaderTone === 'light'
    ? 'text-white/80 drop-shadow-sm'
    : 'text-gray-800 drop-shadow-sm';
  const faintTextClass = hasWallpaper && useDarkGlassSurface
    ? 'text-white/68'
    : useDarkerMutedForeground ? 'text-gray-800' : 'text-gray-600 dark:text-gray-400';
  const cardPrimaryTextClass = hasWallpaper && useDarkGlassSurface
    ? 'text-white'
    : 'text-gray-900 dark:text-gray-100';
  const cardSecondaryTextClass = hasWallpaper && useDarkGlassSurface
    ? 'text-white/72'
    : 'text-gray-700 dark:text-gray-400';
  const navigationTextClass = useDarkGlassSurface ? 'text-white/85 drop-shadow-sm' : 'text-black dark:text-gray-100';
  const footerTextClass = hasWallpaper
    ? (footerTone === 'light' ? 'text-white drop-shadow-sm' : 'text-gray-950 drop-shadow-sm')
    : 'text-gray-600 dark:text-gray-400';
  const glassBorderClass = hasWallpaper
    ? 'border-white/45 shadow-[0_8px_24px_rgba(15,23,42,0.10)] dark:border-white/10 dark:shadow-[0_6px_18px_rgba(0,0,0,0.18)]'
    : 'border-gray-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-800';
  const glassHoverClass = hasWallpaper
    ? 'hover:border-white/70 dark:hover:border-white/20'
    : 'hover:border-gray-300 hover:shadow-lg dark:hover:border-gray-600';
  const addActionCardClass = hasWallpaper
    ? useDarkGlassSurface ? 'border-white/25 text-white/75 hover:border-white/45 hover:bg-white/10 hover:text-white' : 'border-gray-900/20 text-gray-800 hover:border-gray-900/35 hover:bg-white/40'
    : 'border-gray-300 text-gray-600 hover:border-gray-400 hover:bg-white dark:border-zinc-600 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:bg-zinc-800';
  const addActionIconClass = hasWallpaper
    ? useDarkGlassSurface ? 'bg-white/10 group-hover:bg-white/15' : 'bg-white/45 group-hover:bg-white/60'
    : 'bg-gray-100 group-hover:bg-gray-200 dark:bg-zinc-700 dark:group-hover:bg-zinc-600';
  const modalSurfaceClass = hasWallpaper
    ? 'border-white/35 dark:border-white/10'
    : 'bg-white dark:bg-zinc-800';
  const formFieldClass = hasWallpaper
    ? `${useDarkGlassSurface ? 'bg-white/10 text-white placeholder:text-white/55 focus:ring-white/30' : 'bg-white/55 text-gray-900 placeholder:text-gray-600 focus:ring-gray-400/70'} border border-white/35 shadow-sm`
    : 'bg-gray-100 dark:bg-zinc-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-gray-300 dark:focus:ring-zinc-600';
  const siteFieldClass = `${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-colors motion-reduce:transition-none ${
    hasWallpaper && useDarkGlassSurface ? 'focus:bg-white/15' : hasWallpaper ? 'focus:bg-white/65' : 'focus:bg-gray-50 dark:focus:bg-zinc-600'
  }`;
  const modalItemClass = hasWallpaper
    ? `${useDarkGlassSurface ? 'border-white/20 bg-white/8 hover:bg-white/14' : 'border-white/40 bg-white/35 hover:bg-white/55'}`
    : 'border-gray-200 bg-white hover:border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-zinc-500';
  const selectedSiteSurfaceClass = hasWallpaper
    ? (useDarkGlassSurface ? 'border-white/30 bg-white/12 shadow-sm' : 'border-white/65 bg-white/45 shadow-sm')
    : 'border-gray-900 bg-gray-50 shadow-sm dark:border-zinc-200 dark:bg-zinc-700';
  const modalLabelClass = hasWallpaper
    ? useDarkGlassSurface ? 'text-white/80' : 'text-gray-700'
    : 'text-gray-700 dark:text-gray-300';
  const cardActionClass = 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none';

  useEffect(() => {
    const body = importGrid?.closest<HTMLElement>('[data-import-body]');
    if (!importGrid || !body) return;
    const measure = () => {
      const style = getComputedStyle(importGrid);
      const columns = Math.max(1, style.gridTemplateColumns.trim().split(/\s+/).length);
      const rowHeight = parseFloat(style.getPropertyValue('--import-row-height')) || 88;
      const gap = parseFloat(style.rowGap) || 0;
      const gridTop = importGrid.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
      const rows = Math.max(1, Math.floor((body.clientHeight - gridTop + gap + 0.5) / (rowHeight + gap)));
      setImportPageSize(columns * rows);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    if (importGrid.previousElementSibling) observer.observe(importGrid.previousElementSibling);
    window.addEventListener('resize', measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [importGrid]);

  useEffect(() => {
    importGrid?.closest('[data-import-body]')?.scrollTo({ top: 0 });
  }, [currentImportPage, importGrid]);

  useEffect(() => {
    if (!hasWallpaper || !wallpaperUrl) {
      setWallpaperContrast(null);
      return;
    }
    let cancelled = false;
    sampleWallpaperContrast(wallpaperUrl, isDark)
      .then((sample) => {
        if (!cancelled) setWallpaperContrast(sample);
      })
      .catch(() => {
        if (!cancelled) setWallpaperContrast(null);
      });
    return () => {
      cancelled = true;
    };
  }, [hasWallpaper, isDark, wallpaperUrl]);

  const hostnameFor = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  };

  const normalizeUrlForCompare = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return '';

    try {
      const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      const path = parsed.pathname.replace(/\/+$/, '');
      return `${host}${path}${parsed.search}`.toLowerCase();
    } catch {
      return trimmed.replace(/\/+$/, '').toLowerCase();
    }
  };

  const createCategoryIdFromTitle = (title: string) => {
    const base = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `shared-${Date.now().toString(36)}`;
    let nextId = base;
    let suffix = 2;

    while (categories.some((category) => category.id === nextId)) {
      nextId = `${base}-${suffix}`;
      suffix += 1;
    }

    return nextId;
  };

  const toggleSetValue = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    return next;
  };

  const startToast = (msg: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ status: 'saving', msg });
  };
  const finishToast = (msg: string, status: 'done' | 'error' = 'done') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ status, msg });
    toastTimer.current = setTimeout(() => setToast(null), 1500);
  };

  useEffect(() => {
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
    if (categories.length > 0 && !importCategoryId) {
      setImportCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId, importCategoryId]);

  useEffect(() => {
    if (isPreview) {
      restoredDraftOwnerRef.current = null;
      setEditingItem(null);
      setIsAddingNew(false);
      setIsCreatingCategory(false);
      setEditingCategory(null);
      return;
    }

    const userId = profile?.id;
    if (!userId || categories.length === 0 || restoredDraftOwnerRef.current === userId) return;
    restoredDraftOwnerRef.current = userId;
    const draft = readUiDraft<CategoryEditorDraft>(UI_DRAFT_SCOPES.categoryEditor, userId);
    if (!draft) return;

    const selectedId = categories.some((category) => category.id === draft.selectedCategoryId)
      ? draft.selectedCategoryId
      : categories[0].id;
    const editingSiteStillExists = draft.editingItem
      ? categories.some((category) => category.id === draft.editingItem?.categoryId && category.items.some((item) => item.id === draft.editingItem?.id))
      : false;
    const editingCategoryStillExists = draft.editingCategory
      ? categories.some((category) => category.id === draft.editingCategory?.id)
      : false;

    setSelectedCategoryId(selectedId);
    if (draft.mode === 'site-add') {
      setIsAddingNew(true);
      setEditingItem(null);
      setFormData(draft.formData);
    } else if (draft.mode === 'site-edit' && draft.editingItem && editingSiteStillExists) {
      setEditingItem(draft.editingItem);
      setIsAddingNew(false);
      setFormData(draft.formData);
    } else if (draft.mode === 'category-create') {
      setIsCreatingCategory(true);
      setEditingCategory(null);
      setCategoryFormData(draft.categoryFormData);
    } else if (draft.mode === 'category-edit' && draft.editingCategory && editingCategoryStillExists) {
      setEditingCategory(draft.editingCategory);
      setIsCreatingCategory(false);
      setCategoryFormData(draft.categoryFormData);
    } else {
      removeUiDraft(UI_DRAFT_SCOPES.categoryEditor, userId);
    }
  }, [categories, isPreview, profile?.id]);

  useEffect(() => {
    const userId = profile?.id;
    if (isPreview || !userId) return;
    const mode = isAddingNew
      ? 'site-add'
      : editingItem
        ? 'site-edit'
        : isCreatingCategory
          ? 'category-create'
          : editingCategory
            ? 'category-edit'
            : null;
    if (!mode) return;

    writeUiDraft(UI_DRAFT_SCOPES.categoryEditor, userId, {
      mode,
      selectedCategoryId,
      formData,
      categoryFormData,
      editingItem,
      editingCategory,
    });
  }, [categoryFormData, editingCategory, editingItem, formData, isAddingNew, isCreatingCategory, isPreview, profile?.id, selectedCategoryId]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!(e.target as Element).closest('[data-card]')) {
        setActiveCardId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleAddItem = async () => {
    const flowId = addFlow.current;
    trackAnalytics('link_add_submit', { flowId });
    if (isPreview) {
      trackAnalytics('link_add_result', { flowId, status: 'failure', reason: 'sign_in_required' });
      requestLogin('save');
      return;
    }
    const targetCategoryId = formData.categoryId || selectedCategoryId;
    const targetCategory = categories.find((category) => category.id === targetCategoryId);
    if (!formData.name || !formData.url || !targetCategory) {
      trackAnalytics('link_add_result', { flowId, status: 'failure', reason: targetCategory ? 'validation' : 'missing_category' });
      return;
    }
    const iconOptions = [
      'book', 'school', 'biotech', 'psychology', 'relax', 'robot_2',
      'quiz', 'style', 'movie', 'link', 'code', 'terminal', 'cloud',
      'database', 'settings', 'language', 'palette', 'music_note',
      'photo_camera', 'sports_esports', 'restaurant', 'local_cafe',
      'shopping_cart', 'flight', 'directions_car', 'fitness_center'
    ];
    const randomIcon = iconOptions[Math.floor(Math.random() * iconOptions.length)];
    startToast(t.toastSaving);
    const faviconUrl = await fetchFaviconData(formData.url);
    let failureReason: FailureReason = hasReachedLinkLimit ? 'quota' : 'unknown';
    const added = await addItem(targetCategoryId, {
      name: formData.name,
      url: formData.url,
      description: formData.description,
      icon: randomIcon,
      faviconUrl,
    }, reason => { failureReason = reason; });
    trackAnalytics('link_add_result', added ? { flowId, status: 'success' } : { flowId, status: 'failure', reason: failureReason });
    if (!added) {
      finishToast(hasReachedLinkLimit ? '免费用户最多可保存 30 个网站，请升级会员后继续添加。' : (error ?? t.toastUpdated), 'error');
      if (hasReachedLinkLimit) openUpgradeDialog();
      return;
    }
    clearCategoryEditorDraft();
    setSelectedCategoryId(targetCategoryId);
    setFormData({ name: '', url: '', description: '', categoryId: targetCategoryId });
    setIsAddingNew(false);
    await refreshMembership();
    finishToast(t.toastAdded);
  };

  const handleEditItem = async () => {
    if (isPreview) { requestLogin('save'); return; }
    if (!editingItem || !formData.name || !formData.url) return;
    const targetCategoryId = formData.categoryId || editingItem.categoryId;
    startToast(t.toastSaving);
    const faviconUrl = await fetchFaviconData(formData.url);
    await updateItem(editingItem.categoryId, editingItem.id, {
      name: formData.name,
      url: formData.url,
      description: formData.description,
      faviconUrl,
      categoryId: targetCategoryId,
    });
    clearCategoryEditorDraft();
    setEditingItem(null);
    setSelectedCategoryId(targetCategoryId);
    setFormData({ name: '', url: '', description: '', categoryId: targetCategoryId });
    finishToast(t.toastUpdated);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (isPreview) { requestLogin('save'); return; }
    startToast(t.toastSaving);
      await deleteItem(selectedCategoryId, itemId);
      await refreshMembership();
      finishToast(t.toastDeleted);
  };

  const handleDeleteCategory = async () => {
    if (isPreview) { requestLogin('save'); return; }
    if (confirm(t.deleteCategoryConfirm(selectedCategory?.title ?? ''))) {
      startToast(t.toastSaving);
      await deleteCategory(selectedCategoryId);
      await refreshMembership();
      const remainingCategories = categories.filter(c => c.id !== selectedCategoryId);
      if (remainingCategories.length > 0) {
        setSelectedCategoryId(remainingCategories[0].id);
      }
      finishToast(t.toastDeleted);
    }
  };

  const startEdit = (item: LinkItem) => {
    if (isPreview) { requestLogin('save'); return; }
    setEditingItem({ ...item, categoryId: selectedCategoryId });
    setFormData({ name: item.name, url: item.url, description: item.description, categoryId: selectedCategoryId });
    setIsAddingNew(false);
  };

  const startAddNew = () => {
    if (isPreview) { requestLogin('save'); return; }
    if (hasReachedLinkLimit) {
      openUpgradeDialog();
      return;
    }
    addFlow.current = newAnalyticsFlow();
    trackAnalytics('link_add_open', { flowId: addFlow.current });
    setIsAddingNew(true);
    setEditingItem(null);
    setFormData({ name: '', url: '', description: '', categoryId: selectedCategoryId });
  };

  const cancelEdit = () => {
    clearCategoryEditorDraft();
    setEditingItem(null);
    setIsAddingNew(false);
    setFormData({ name: '', url: '', description: '', categoryId: selectedCategoryId });
  };

  const handleCreateCategory = async () => {
    if (isPreview) { requestLogin('save'); return; }
    if (!categoryFormData.id || !categoryFormData.title) return;
    startToast(t.toastSaving);
    const result = await createCategory({
      id: categoryFormData.id,
      title: categoryFormData.title,
      description: categoryFormData.description,
      order: categories.length,
    });

    if (result) {
      clearCategoryEditorDraft();
      setCategoryFormData({ id: '', title: '', description: '' });
      setIsCreatingCategory(false);
      setSelectedCategoryId(result.id);
      await refreshMembership();
      finishToast(t.toastCreated);
    } else {
      finishToast(hasReachedCategoryLimit ? '免费用户最多可创建 5 个分类，请升级会员后继续创建。' : (error ?? t.toastUpdated), 'error');
      if (hasReachedCategoryLimit) openUpgradeDialog();
    }
  };

  const cancelCreateCategory = () => {
    clearCategoryEditorDraft();
    setIsCreatingCategory(false);
    setCategoryFormData({ id: '', title: '', description: '' });
  };

  const startEditCategory = (category: any) => {
    if (isPreview) { requestLogin('save'); return; }
    setEditingCategory({
      id: category.id,
      title: category.title,
      description: category.description,
    });
    setCategoryFormData({
      id: category.id,
      title: category.title,
      description: category.description,
    });
  };

  const handleUpdateCategory = async () => {
    if (isPreview) { requestLogin('save'); return; }
    if (!editingCategory || !categoryFormData.title) return;
    startToast(t.toastSaving);
    const currentCategory = categories.find(c => c.id === editingCategory.id);
    const result = await createCategory({
      id: editingCategory.id,
      title: categoryFormData.title,
      description: categoryFormData.description,
      order: currentCategory?.order ?? 999,
      items: currentCategory?.items || [],
    });

    if (result) {
      clearCategoryEditorDraft();
      setEditingCategory(null);
      setCategoryFormData({ id: '', title: '', description: '' });
      await refreshMembership();
      finishToast(t.toastUpdated);
    }
  };

  const cancelEditCategory = () => {
    clearCategoryEditorDraft();
    setEditingCategory(null);
    setCategoryFormData({ id: '', title: '', description: '' });
  };

  const handleToggleFavicons = () => {
    setShowFavicons((current) => {
      const next = !current;
      try { sessionStorage.setItem('dash-category-favicons', next ? 'visible' : 'hidden'); } catch {}
      return next;
    });
  };

  const openShareModal = () => {
    if (!selectedCategory) return;
    setShareSelectedIds(new Set(selectedCategory.items.map((item) => item.id)));
    setShareResult(null);
    setIsSharingCategory(true);
  };

  const handleCreateShareCode = async () => {
    if (!selectedCategory || shareSelectedIds.size === 0) return;
    setIsGeneratingShare(true);
    startToast(t.toastSaving);
    const result = await createShare(selectedCategory, Array.from(shareSelectedIds));
    setIsGeneratingShare(false);

    if (result) {
      setShareResult(result);
      finishToast(t.toastShareCreated);
    } else {
      finishToast(t.toastShareFailed, 'error');
    }
  };

  const closeShareModal = async (keepShareCode = false) => {
    const codeToDelete = !keepShareCode ? shareResult?.code : undefined;
    setIsSharingCategory(false);
    setShareResult(null);
    setShareSelectedIds(new Set());

    if (codeToDelete) {
      await deleteShare(codeToDelete);
    }
  };

  const handleCopyShareCode = async () => {
    if (!shareResult) return;
    try {
      await navigator.clipboard.writeText(shareResult.code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareResult.code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    finishToast(t.toastShareCopied);
    await closeShareModal(true);
  };

  const openImportModal = () => {
    importFlow.current = newAnalyticsFlow();
    trackAnalytics('import_open', { flowId: importFlow.current });
    setToast(null);
    setLoadedShare(null);
    setImportSelectedIds(new Set());
    setImportTargetMode('existing');
    setImportCategoryId(selectedCategoryId || categories[0]?.id || '');
    setImportNewCategory({ id: '', title: '', description: '' });
    setImportPage(0);
    setImportFilter('');
    setImportSearchOpen(false);
    setIsChoosingImport(true);
  };

  const closeImportSearch = () => {
    setImportSearchOpen(false);
    setImportFilter('');
    setImportPage(0);
    importSearchButton.current?.focus();
  };

  const handleLoadShareCode = async (code: string) => {
    const context = { source: 'share_code' as const, flowId: importFlow.current };
    trackAnalytics('import_parse_submit', context);
    let failureReason: FailureReason = 'share_unavailable';
    const share = await getShare(code, reason => { failureReason = reason; });
    if (!share) {
      trackAnalytics('import_parse_result', { ...context, status: 'failure', reason: failureReason });
      return false;
    }

    const seenShareUrls = new Set<string>();
    let duplicateCount = 0;
    const uniqueLinks = share.links.filter((item) => {
      const key = normalizeUrlForCompare(item.url);
      if (!key || seenShareUrls.has(key)) {
        duplicateCount += 1;
        return false;
      }
      seenShareUrls.add(key);
      return true;
    });
    trackAnalytics('import_parse_result', { ...context, status: 'success', count: uniqueLinks.length });
    const dedupedShare = { ...share, links: uniqueLinks };

    setLoadedShare(dedupedShare);
    setImportSelectedIds(new Set(uniqueLinks.map((item) => item.id)));
    setImportNewCategory({
      id: createCategoryIdFromTitle(share.categoryTitle),
      title: share.categoryTitle,
      description: share.categoryDescription,
    });
    finishToast(duplicateCount > 0 ? t.toastDuplicatesRemoved(duplicateCount) : t.toastShareLoaded);
    return true;
  };

  const handleReadBookmarks = (rows: BrowserBookmark[], fileName: string) => {
    const seen = new Set<string>();
    const links: LinkItem[] = [];
    for (const row of rows) {
      const key = bookmarkUrlKey(row.url);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      links.push({ id: row.id, name: row.name, url: row.url, description: '', icon: 'link', faviconUrl: row.faviconUrl });
    }
    setLoadedShare({ code: '', categoryTitle: fileName, categoryDescription: '', links, expiresAt: '', sharerName: '' });
    setImportSelectedIds(new Set(links.length <= MAX_BOOKMARK_IMPORT ? links.map(item => item.id) : []));
    setImportPage(0);
    setImportFilter('');
    return links.length;
  };

  const handleImportSharedLinks = async (keepOpen: boolean) => {
    const source = keepOpen ? 'bookmarks' : 'share_code';
    const context = { source, flowId: importFlow.current } as const;
    trackAnalytics('import_submit', { ...context, count: importSelectedIds.size });
    const reportFailure = (reason: FailureReason) => {
      trackAnalytics('import_result', { ...context, status: 'failure', reason, count: 0 });
    };
    if (isPreview) { reportFailure('sign_in_required'); requestLogin('import'); return false; }
    if (!loadedShare || importSelectedIds.size === 0 || summary.loading) {
      reportFailure(summary.loading ? 'busy' : 'validation');
      return false;
    }
    if (importSelectedIds.size > MAX_BOOKMARK_IMPORT) {
      reportFailure('file_limit');
      finishToast(lang === 'zh' ? `每批最多导入 ${MAX_BOOKMARK_IMPORT} 个网址，请减少选择。` : `Select up to ${MAX_BOOKMARK_IMPORT} sites per batch.`, 'error');
      return false;
    }

    let targetCategoryId = importCategoryId;
    if (importTargetMode === 'new') {
      const title = importNewCategory.title.trim() || loadedShare.categoryTitle;
      targetCategoryId = importNewCategory.id.trim() || createCategoryIdFromTitle(title);
      const created = await createCategory({
        id: targetCategoryId,
        title,
        description: importNewCategory.description,
        order: categories.length,
      });
      if (!created) {
        reportFailure(hasReachedCategoryLimit ? 'quota' : 'not_confirmed');
        if (hasReachedCategoryLimit) openUpgradeDialog();
        return false;
      }
      setImportTargetMode('existing');
      setImportCategoryId(created.id);
      await refreshMembership();
    }

    const selectedLinks = loadedShare.links.filter((item) => importSelectedIds.has(item.id));
    const targetCategory = categories.find((category) => category.id === targetCategoryId);
    const existingUrls = new Set((targetCategory?.items ?? []).map((item) => bookmarkUrlKey(item.url)));
    let duplicateCount = 0;
    const links = selectedLinks.filter((item) => {
      const key = bookmarkUrlKey(item.url);
      if (!key || existingUrls.has(key)) {
        duplicateCount += 1;
        return false;
      }
      existingUrls.add(key);
      return true;
    });

    if (links.length === 0) {
      reportFailure(duplicateCount > 0 ? 'duplicate' : 'validation');
      finishToast(duplicateCount > 0 ? t.toastDuplicatesRemoved(duplicateCount) : t.selectAtLeastOne, 'error');
      return false;
    }

    if (!targetCategoryId) {
      reportFailure('missing_category');
      finishToast(lang === 'zh' ? '请选择目标分类。' : 'Choose a target category.', 'error');
      return false;
    }

    startToast(t.toastSaving);
    const linksToImport = keepOpen ? await resolveBookmarkFavicons(links, fetchFaviconData) : links;
    let failureReason: FailureReason = hasReachedLinkLimit ? 'quota' : 'not_confirmed';
    const imported = await importSharedLinks(targetCategoryId, linksToImport, reason => { failureReason = reason; });
    if (imported) {
      trackAnalytics('import_result', { ...context, status: 'success', count: links.length });
      setSelectedCategoryId(targetCategoryId);
      if (keepOpen) {
        const processed = new Set(importSelectedIds);
        setLoadedShare(current => current ? { ...current, links: current.links.filter(item => !processed.has(item.id)) } : current);
        setImportSelectedIds(new Set());
        setImportPage(0);
      } else setIsChoosingImport(false);
      await refreshMembership();
      finishToast(lang === 'zh' ? `导入成功，已保存 ${links.length} 个网址。` : `${links.length} sites imported successfully.`);
      return true;
    }
    reportFailure(failureReason);
    await refreshCategories();
    finishToast(lang === 'zh' ? '未能确认导入结果，已重新同步数据。请检查网络及会员额度后重试。' : 'Could not confirm the import. Data has been re-synced; check your connection and account limits, then retry.', 'error');
    if (hasReachedLinkLimit) openUpgradeDialog();
    return false;
  };

  const handleDeleteCategoryFromList = async (categoryId: string) => {
    if (isPreview) { requestLogin('save'); return; }
    const category = categories.find(c => c.id === categoryId);
    if (confirm(t.deleteCategoryConfirm(category?.title ?? ''))) {
      startToast(t.toastSaving);
      await deleteCategory(categoryId);
      if (selectedCategoryId === categoryId && categories.length > 1) {
        const remainingCategories = categories.filter(c => c.id !== categoryId);
        setSelectedCategoryId(remainingCategories[0].id);
      }
      finishToast(t.toastDeleted);
    }
  };

  const withReorderFeedback = async (fn: () => Promise<void>) => {
    if (isPreview) { requestLogin('save'); return; }
    startToast(t.toastSaving);
    await fn();
    finishToast(t.toastReordered);
  };

  const saveSiteOrder = async (sourceId: string, targetId: string) => {
    if (!selectedCategory || sortingSites.current || sourceId === targetId) return;
    if (isPreview) { requestLogin('save'); return; }
    sortingSites.current = true;
    setSiteOrderBusy(true);
    startToast(t.toastSaving);
    try {
      const saved = await reorderItems(selectedCategory.id, sourceId, targetId);
      if (saved) finishToast(t.toastReordered);
      else finishToast(lang === 'zh' ? '未能保存网址顺序，请重试。' : 'Could not save site order. Please try again.', 'error');
    } finally {
      sortingSites.current = false;
      setSiteOrderBusy(false);
    }
  };

  const toggleBatchMode = () => {
    setBatchSelected(new Set());
    setBatchMode(current => !current);
  };

  const toggleBatchSite = (id: string) => {
    setBatchSelected(current => toggleSetValue(current, id));
  };

  const openBatchAction = (action: 'move' | 'delete') => {
    if (isPreview) { requestLogin('save'); return; }
    setBatchAction(action);
    setBatchDestination(batchDestinations[0]?.id ?? '');
    batchDialog.current?.showModal();
  };

  const confirmBatchAction = async () => {
    if (!batchAction || batchOperation.current || !batchItems.length) return;
    const destination = batchAction === 'move' ? batchDestination : undefined;
    if (batchAction === 'move' && !destination) return;
    batchOperation.current = true;
    setBatchBusy(true);
    try {
      const saved = await changeSelectedSites(selectedCategoryId, batchItems.map(item => item.id), destination);
      batchDialog.current?.close();
      if (saved) {
        setBatchSelected(new Set());
        finishToast(lang === 'zh'
          ? (batchAction === 'move' ? `已移动 ${batchItems.length} 个网址` : `已删除 ${batchItems.length} 个网址`)
          : (batchAction === 'move' ? `Moved ${batchItems.length} sites` : `Deleted ${batchItems.length} sites`));
      } else {
        finishToast(lang === 'zh' ? '批量操作未全部完成，请查看剩余网址后重试。' : 'Some sites could not be updated. Review the remaining sites and try again.', 'error');
      }
      if (batchAction === 'delete') void refreshMembership();
    } finally {
      batchOperation.current = false;
      setBatchBusy(false);
    }
  };

  const trackSiteDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = siteDrag.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      setDraggedSiteId(drag.id);
    }
    dragX.set(x);
    dragY.set(y);
    const target = document.elementsFromPoint(event.clientX, event.clientY)
      .map(element => element.closest<HTMLElement>('[data-site-id]'))
      .find(card => card && card.dataset.siteId !== drag.id);
    drag.target = target?.dataset.siteId ?? null;
  };

  const finishSiteDrag = (target: string | null = null) => {
    const drag = siteDrag.current;
    if (!drag) return;
    siteDrag.current = null;
    if (target) void saveSiteOrder(drag.id, target);
    if (!drag.moved || reduceMotion) {
      dragX.jump(0);
      dragY.jump(0);
      setDraggedSiteId(null);
      return;
    }
    const settle = { duration: 0.2, ease: 'easeOut' as const };
    void Promise.all([animate(dragX, 0, settle), animate(dragY, 0, settle)]).then(() => {
      if (!siteDrag.current) setDraggedSiteId(null);
    });
  };

  const moveCategoryUp = async (index: number) => {
    if (index === 0) return;
    const newCategories = [...categories];
    [newCategories[index - 1], newCategories[index]] = [newCategories[index], newCategories[index - 1]];
    for (let i = 0; i < newCategories.length; i++) {
      await createCategory({
        id: newCategories[i].id,
        title: newCategories[i].title,
        description: newCategories[i].description,
        items: newCategories[i].items,
        order: i,
      });
    }
  };

  const moveCategoryDown = async (index: number) => {
    if (index === categories.length - 1) return;
    const newCategories = [...categories];
    [newCategories[index], newCategories[index + 1]] = [newCategories[index + 1], newCategories[index]];
    for (let i = 0; i < newCategories.length; i++) {
      await createCategory({
        id: newCategories[i].id,
        title: newCategories[i].title,
        description: newCategories[i].description,
        items: newCategories[i].items,
        order: i,
      });
    }
  };

  if (loading && categories.length === 0) {
    return <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-8 lg:px-20"><NavigationSkeleton variant="categories" label={lang === 'zh' ? '正在加载分类…' : 'Loading categories…'} /></main>;
  }

  return (
    <>
      {hasWallpaper && wallpaperUrl && (
        <>
          <div
            className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${wallpaperUrl})` }}
            aria-hidden="true"
          />
          <div
            className={`fixed inset-0 z-0 pointer-events-none ${
              showDarkWallpaperOverlay
                ? darkOverlayMode === 'subtle' ? 'bg-black/8' : 'bg-black/20'
                : 'bg-transparent'
            }`}
            aria-hidden="true"
          />
        </>
      )}
      <main className="relative z-10 flex-grow max-w-[1200px] mx-auto px-6 lg:px-20 py-8 w-full">
        <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Sidebar Navigation */}
        <motion.aside
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full md:w-64 flex-shrink-0"
        >
          <div
            style={glassSurfaceStyle}
            className={`flex max-h-[48vh] flex-col overflow-hidden rounded-xl border p-4 transition-colors duration-200 md:max-h-none md:p-5 ${glassBorderClass}`}
          >
            <div className="mb-3 flex flex-shrink-0 items-center px-0 md:px-2">
              <h2 className={`text-lg font-semibold ${navigationTextClass}`}>{t.navigation}</h2>
            </div>
            <ul className="dash-scrollbar flex-1 min-h-0 space-y-1 overflow-y-auto pr-1">
              {categories.map((category, index) => (
                <li key={category.id} className="group relative">
                  <button
                    onClick={() => setSelectedCategoryId(category.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors text-sm font-medium ${
                      selectedCategoryId === category.id
                        ? hasWallpaper
                          ? `${useDarkGlassSurface ? 'bg-white/16 text-white' : 'bg-white/55 text-gray-950'}`
                          : 'bg-gray-200 dark:bg-zinc-700 text-gray-900 dark:text-gray-100'
                        : hasWallpaper
                          ? `${useDarkGlassSurface ? 'text-white/72 hover:bg-white/10 hover:text-white' : 'text-gray-800 hover:bg-white/40'}`
                          : 'hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {categoryIconMap[category.title] || <BookOpen className="w-5 h-5" />}
                    <span className="flex-1">{category.title}</span>
                  </button>
                  <div className={`absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 transition-opacity ${selectedCategoryId === category.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    <button
                      onClick={() => withReorderFeedback(() => moveCategoryUp(index))}
                      disabled={index === 0 || toast?.status === 'saving'}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-zinc-600 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move up"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => withReorderFeedback(() => moveCategoryDown(index))}
                      disabled={index === categories.length - 1 || toast?.status === 'saving'}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-zinc-600 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move down"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>


                  </div>
                </li>
              ))}
            </ul>
            <hr className={`my-3 flex-shrink-0 md:my-4 ${hasWallpaper ? 'border-white/20 dark:border-white/10' : 'border-gray-200 dark:border-zinc-700'}`} />
            <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
              <button
                onClick={() => {
                  if (isPreview) {
                    requestLogin('save');
                    return;
                  }
                  if (hasReachedCategoryLimit) {
                    openUpgradeDialog();
                    return;
                  }
                  setIsCreatingCategory(true);
                }}
                className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-2 text-xs font-medium transition-all md:w-full md:gap-2 md:px-4 md:text-sm ${
                  hasWallpaper ? `${useDarkGlassSurface ? 'border-white/25 text-white/75 hover:border-white/45 hover:bg-white/10 hover:text-white' : 'border-gray-900/20 text-gray-800 hover:border-gray-900/35 hover:bg-white/40'}` : 'border-gray-300 text-gray-600 hover:border-gray-400 hover:bg-gray-50 dark:border-zinc-600 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:bg-zinc-700'
                }`}
              >
                <Plus className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{t.createCategory}</span>
              </button>
              <button
                onClick={handleToggleFavicons}
                aria-pressed={showFavicons}
                className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all active:scale-[0.98] md:w-full md:gap-2 md:px-4 md:text-sm ${
                  hasWallpaper ? `${useDarkGlassSurface ? 'bg-white/10 text-white/75 hover:bg-white/15 hover:text-white' : 'bg-white/45 text-gray-800 hover:bg-white/60'}` : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-600'
                }`}
                title={showFavicons ? t.hideIcons : t.showIcons}
              >
                {showFavicons ? <EyeOff className="h-4 w-4 flex-shrink-0" /> : <Eye className="h-4 w-4 flex-shrink-0" />}
                <span className="truncate">{showFavicons ? t.hideIcons : t.showIcons}</span>
              </button>
              <button
                onClick={openImportModal}
                data-onboarding="import-links"
                className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-all md:w-full md:gap-2 md:px-4 md:text-sm ${
                  hasWallpaper ? `${useDarkGlassSurface ? 'bg-white/10 text-white/75 hover:bg-white/15 hover:text-white' : 'bg-white/45 text-gray-800 hover:bg-white/60'}` : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-600'
                }`}
              >
                <Download className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{t.importLinks}</span>
              </button>
            </div>
          </div>
        </motion.aside>

        {/* Content Area */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
          className="flex-grow"
        >
          {/* Header Actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="mb-6 flex flex-wrap items-start justify-between gap-3"
          >
            <div>
              <h1 className={`text-2xl font-semibold ${categoryTextClass}`}>{selectedCategory?.title}</h1>
              <p className={`mt-1 text-sm ${mutedTextClass}`}>{selectedCategory?.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={openShareModal}
                data-onboarding="share-category"
                disabled={!selectedCategory || selectedCategory.items.length === 0}
                className={`rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${hasWallpaper ? `${mutedTextClass} ${useDarkGlassSurface ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-white/35 hover:text-gray-950'}` : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800'}`}
                title={t.shareCategoryLabel}
              >
                <Share2 className="w-5 h-5" />
              </button>
              <button
                onClick={() => selectedCategory && startEditCategory(selectedCategory)}
                className={`rounded-lg p-2 transition-colors ${hasWallpaper ? `${mutedTextClass} ${useDarkGlassSurface ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-white/35 hover:text-gray-950'}` : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-800'}`}
                title={t.editCategoryLabel}
              >
                <Edit2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label={lang === 'zh' ? '批量选择网址' : 'Select multiple sites'}
                aria-pressed={batchMode}
                title={lang === 'zh' ? '批量选择网址' : 'Select multiple sites'}
                disabled={siteOrderBusy || (!batchMode && !selectedCategory?.items.length)}
                onClick={toggleBatchMode}
                className={`rounded-lg p-2 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${mutedTextClass} ${batchMode ? 'bg-accent/70' : ''}`}
              >
                <ListChecks aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                onClick={handleDeleteCategory}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title={t.deleteCategoryLabel}
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </motion.div>

          {batchMode && (
            <div className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${glassBorderClass} ${cardSecondaryTextClass}`} style={glassSurfaceStyle}>
              <span role="status" className="text-sm font-semibold">{lang === 'zh' ? `已选 ${batchItems.length} 个网址` : `${batchItems.length} selected`}</span>
              <div className="flex flex-wrap items-center gap-1">
                <button type="button" className={selectionActionClass} disabled={!selectedCategory?.items.length || batchItems.length === selectedCategory.items.length} onClick={() => setBatchSelected(new Set(selectedCategory?.items.map(item => item.id)))}>{lang === 'zh' ? '全选' : 'Select all'}</button>
                <button type="button" className={selectionActionClass} disabled={!batchItems.length} onClick={() => setBatchSelected(new Set())}>{lang === 'zh' ? '清空选择' : 'Clear selection'}</button>
                <button type="button" className={selectionActionClass} disabled={!batchItems.length || !batchDestinations.length} onClick={() => openBatchAction('move')}>{lang === 'zh' ? '移动分类' : 'Move to category'}</button>
                <button type="button" className={selectionActionClass} disabled={!batchItems.length} onClick={() => openBatchAction('delete')}>{lang === 'zh' ? '删除所选' : 'Delete selected'}</button>
              </div>
            </div>
          )}

          {/* Links Grid */}
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-3 md:gap-4">
            {selectedCategory?.items.map((item, index) => {
              const selected = batchMode && batchSelected.has(item.id);
              return (
              <motion.div
                key={item.id}
                layout={reduceMotion ? false : 'position'}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + index * 0.05, duration: 0.3, layout: { duration: 0.2, ease: 'easeOut' } }}
                whileHover={reduceMotion || draggedSiteId || batchMode ? undefined : { scale: 1.02, y: -3 }}
                whileTap={reduceMotion || batchMode ? undefined : { scale: 0.98 }}
                data-card
                data-site-id={item.id}
                onClick={() => setActiveCardId(item.id)}
                style={draggedSiteId === item.id ? { ...glassSurfaceStyle, borderColor: 'transparent', x: dragX, y: dragY } : selected ? topGlassSurfaceStyle : glassSurfaceStyle}
                className={`group relative box-border flex min-h-[136px] min-w-0 cursor-pointer flex-col justify-between rounded-xl border p-3 transition-[background-color,border-color,box-shadow] duration-200 motion-reduce:transition-none md:min-h-[200px] md:p-5 ${selected ? selectedSiteSurfaceClass : `${glassBorderClass} ${glassHoverClass}`} ${draggedSiteId === item.id ? 'z-10 shadow-xl' : ''}`}
              >
                {batchMode && (
                  <button type="button" aria-label={item.name} aria-pressed={selected}
                    onClick={event => { event.stopPropagation(); toggleBatchSite(item.id); }}
                    className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {selected && <span aria-hidden="true" className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border md:right-5 md:top-5 ${selectedSiteBadgeClass}`}>
                      <Check className="h-3 w-3" />
                    </span>}
                  </button>
                )}
                <div>
                  <div className="flex justify-between items-start mb-2 md:mb-3">
                    <div className={`h-8 w-8 sm:h-9 sm:w-9 md:w-12 md:h-12 rounded-lg border flex items-center justify-center overflow-hidden p-1.5 md:p-2 flex-shrink-0 ${
                      hasWallpaper
                        ? 'border-white/55 bg-white/70 shadow-sm dark:border-white/10 dark:bg-white/10'
                        : 'bg-white dark:bg-zinc-700 border-gray-200 dark:border-zinc-600'
                    }`}>
                      <SiteFavicon item={item} showFavicon={showFavicons} />
                    </div>
                    {!batchMode && <div className={`ml-auto flex gap-0.5 transition-opacity motion-reduce:transition-none [@media(hover:none)]:opacity-100 ${activeCardId === item.id || draggedSiteId === item.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'}`}>
                    {selectedCategory.items.length > 1 && <button
                      type="button"
                      disabled={siteOrderBusy}
                      aria-label={lang === 'zh' ? `调整 ${item.name} 的顺序，可拖拽或使用方向键` : `Reorder ${item.name} by dragging or using arrow keys`}
                      title={lang === 'zh' ? '拖拽排序 · 方向键也可移动' : 'Drag to reorder · Arrow keys also work'}
                      onClick={event => event.stopPropagation()}
                      onPointerDown={event => {
                        event.stopPropagation();
                        if (event.button !== 0 || !event.isPrimary) return;
                        dragX.jump(0);
                        dragY.jump(0);
                        setDraggedSiteId(null);
                        siteDrag.current = { id: item.id, pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false, target: null };
                        event.currentTarget.setPointerCapture(event.pointerId);
                      }}
                      onPointerMove={trackSiteDrag}
                      onPointerUp={event => {
                        if (siteDrag.current?.pointer !== event.pointerId) return;
                        trackSiteDrag(event);
                        finishSiteDrag(siteDrag.current.target);
                      }}
                      onPointerCancel={() => finishSiteDrag()}
                      onLostPointerCapture={() => finishSiteDrag()}
                      onKeyDown={event => {
                        const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : 0;
                        if (!direction) return;
                        event.preventDefault();
                        const target = selectedCategory.items[index + direction];
                        if (target) void saveSiteOrder(item.id, target.id);
                      }}
                      className={`${cardActionClass} ${cardSecondaryTextClass} touch-none enabled:cursor-grab active:cursor-grabbing disabled:opacity-50 ${draggedSiteId === item.id ? 'bg-accent/60' : ''}`}
                    ><GripVertical aria-hidden="true" className="h-3.5 w-3.5" /></button>}
                      <button
                        onClick={() => startEdit(item)}
                        className={`${cardActionClass} ${cardSecondaryTextClass}`}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(t.deleteItemConfirm(item.name))) {
                            handleDeleteItem(item.id);
                          }
                        }}
                        className={`${cardActionClass} text-destructive`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>}
                  </div>
                  <h3 className={`mb-1 truncate text-sm font-semibold md:text-lg ${cardPrimaryTextClass}`} title={item.name}>{item.name}</h3>
                  <p className={`mb-2 break-words text-xs leading-relaxed md:mb-4 md:text-sm ${cardSecondaryTextClass}`} title={item.description}>{item.description}</p>
                </div>
                <div className="mt-1 flex min-w-0 items-center justify-between gap-2 md:mt-2">
                  <span className={`min-w-0 truncate rounded px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                    hasWallpaper && useDarkGlassSurface ? 'bg-white/10 text-white/65' : 'bg-gray-100 text-gray-500 dark:bg-zinc-700 dark:text-gray-400'
                  }`} title={new URL(item.url).hostname}>
                    {new URL(item.url).hostname}
                  </span>
                  {!batchMode && <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const textarea = document.createElement('textarea');
                      textarea.value = item.url;
                      textarea.style.position = 'fixed';
                      textarea.style.opacity = '0';
                      document.body.appendChild(textarea);
                      textarea.select();
                      document.execCommand('copy');
                      document.body.removeChild(textarea);
                      finishToast(t.toastCopied);
                    }}
                    className={`flex-shrink-0 rounded p-1 transition-colors ${hasWallpaper ? `${faintTextClass} ${useDarkGlassSurface ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-white/35 hover:text-gray-950'}` : 'hover:bg-gray-100 dark:hover:bg-zinc-700'}`}
                    title={t.copyLink}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>}
                </div>
              </motion.div>
              );
            })}

            {/* Add New Link Placeholder — always visible */}
            {!batchMode && <button
              onClick={startAddNew}
              data-onboarding="add-site"
              style={reducedFillSurfaceStyle ?? glassSurfaceStyle}
              className={`col-span-2 flex h-[136px] min-h-0 flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 transition-all group md:h-[170px] md:min-h-0 lg:col-span-3 ${addActionCardClass}`}
            >
              <div className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full transition-colors md:h-11 md:w-11 ${addActionIconClass}`}>
                <Plus className="w-5 h-5 md:w-6 md:h-6" />
              </div>
              <span className="font-semibold text-sm md:text-base">{t.addNewSite}</span>
              <span className={`mt-0.5 hidden text-xs md:mt-1 md:text-sm sm:block ${cardSecondaryTextClass}`}>{t.configureHint}</span>
            </button>}
          </div>

          {/* Edit Category Form */}


        </motion.section>
      </div>
    </main>

    <dialog ref={batchDialog} aria-labelledby="batch-site-title"
      onClose={() => setBatchAction(null)}
      onCancel={event => { if (batchOperation.current) event.preventDefault(); }}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!batchOperation.current && event.target === event.currentTarget &&
          (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) event.currentTarget.close();
      }}
      className="dash-scrollbar m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-2xl backdrop:bg-black/45 sm:p-6">
      <form onSubmit={event => { event.preventDefault(); void confirmBatchAction(); }} className="space-y-4">
        <h2 id="batch-site-title" className="text-lg font-semibold">{batchAction === 'move'
          ? (lang === 'zh' ? '移动所选网址' : 'Move selected sites')
          : (lang === 'zh' ? '删除所选网址' : 'Delete selected sites')}</h2>
        {batchAction === 'move' ? (
          <label className="block space-y-1.5">
            <span className="block text-sm font-semibold">{lang === 'zh' ? '目标分类' : 'Destination category'}</span>
            <select value={batchDestination} onChange={event => setBatchDestination(event.target.value)} disabled={batchBusy}
              className="w-full rounded-lg border border-border bg-muted px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {batchDestinations.map(category => <option key={category.id} value={category.id}>{category.title}</option>)}
            </select>
          </label>
        ) : <p className="text-sm leading-relaxed text-muted-foreground">{lang === 'zh'
          ? `将删除 ${batchItems.length} 个网址。此操作无法撤销。`
          : `${batchItems.length} sites will be deleted. This cannot be undone.`}</p>}
        <footer className="flex flex-wrap justify-end gap-2">
          <button autoFocus type="button" disabled={batchBusy} onClick={() => batchDialog.current?.close()} className={`${selectionActionClass} min-h-10 px-4 text-sm`}>{t.cancel}</button>
          <button type="submit" disabled={batchBusy || !batchItems.length || (batchAction === 'move' && !batchDestination)}
            className={`min-h-10 px-4 text-sm font-medium ${batchAction === 'delete'
              ? 'rounded-lg bg-destructive text-white transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'
              : primaryButtonClass}`}>
            {batchBusy ? (lang === 'zh' ? '处理中…' : 'Working…') : batchAction === 'move' ? (lang === 'zh' ? '确认移动' : 'Move sites') : (lang === 'zh' ? '确认删除' : 'Delete sites')}
          </button>
        </footer>
      </form>
    </dialog>

    {/* Create Category Modal */}
    {isCreatingCategory && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={cancelCreateCategory}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          style={topGlassSurfaceStyle}
          className={`dash-scrollbar relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${modalSurfaceClass}`}
        >
          <div className="flex items-center gap-2 mb-6">
            <Plus className="w-5 h-5 text-gray-900 dark:text-gray-100" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t.createNewCategory}</h2>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateCategory(); }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.categoryId}</label>
                <input
                  className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-all`}
                  type="text"
                  value={categoryFormData.id}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, id: e.target.value })}
                  placeholder={t.categoryIdPlaceholder}
                />
              </div>
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.categoryTitle}</label>
                <input
                  className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-all`}
                  type="text"
                  value={categoryFormData.title}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, title: e.target.value })}
                  placeholder={t.categoryTitlePlaceholder}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.description}</label>
              <textarea
                className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-all`}
                rows={2}
                value={categoryFormData.description}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                placeholder={t.descriptionPlaceholder}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={cancelCreateCategory}
                className="px-6 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                {t.cancel}
              </button>
              <button
                type="submit"
                className={`px-6 py-2 text-sm font-medium flex items-center gap-2 ${primaryButtonClass}`}
              >
                <Save className="w-4 h-4" />
                {t.createCategory}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    )}

    {/* Edit Category Modal */}
    {editingCategory && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={cancelEditCategory}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          style={topGlassSurfaceStyle}
          className={`dash-scrollbar relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${modalSurfaceClass}`}
        >
          <div className="flex items-center gap-2 mb-6">
            <Settings className="w-5 h-5 text-gray-900 dark:text-gray-100" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t.editCategoryTitle}</h2>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleUpdateCategory(); }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.categoryId}</label>
                <input
                  className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none cursor-not-allowed opacity-70`}
                  type="text"
                  value={categoryFormData.id}
                  disabled
                />
              </div>
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.categoryTitle}</label>
                <input
                  className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-all`}
                  type="text"
                  value={categoryFormData.title}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, title: e.target.value })}
                  placeholder={t.categoryTitlePlaceholder}
                  autoFocus
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.description}</label>
              <textarea
                className={`${formFieldClass} w-full rounded-lg p-3 text-base outline-none transition-all`}
                rows={2}
                value={categoryFormData.description}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                placeholder={t.descriptionPlaceholder}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={cancelEditCategory}
                className="px-6 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                {t.cancel}
              </button>
              <button
                type="submit"
                className={`px-6 py-2 text-sm font-medium flex items-center gap-2 ${primaryButtonClass}`}
              >
                <Save className="w-4 h-4" />
                {t.saveChanges}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    )}

    {/* Add / Edit Site Modal */}
    {(isAddingNew || editingItem) && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={cancelEdit}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          style={topGlassSurfaceStyle}
          className={`dash-scrollbar relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${modalSurfaceClass}`}
        >
          <div className="flex items-center gap-2 mb-6">
            {editingItem ? <Edit2 className="w-5 h-5 text-gray-900 dark:text-gray-100" /> : <Plus className="w-5 h-5 text-gray-900 dark:text-gray-100" />}
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{editingItem ? t.editSite : t.addNewSite}</h2>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); editingItem ? handleEditItem() : handleAddItem(); }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.siteTitle}</label>
                <input
                  className={siteFieldClass}
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={t.siteTitlePlaceholder}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.destinationUrl}</label>
                <input
                  className={siteFieldClass}
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  onInvalid={() => {
                    if (editingItem) return;
                    const flowId = addFlow.current;
                    trackAnalytics('link_add_submit', { flowId });
                    trackAnalytics('link_add_result', { flowId, status: 'failure', reason: 'validation' });
                  }}
                  placeholder="https://example.com"
                />
              </div>
            </div>
            <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.category}</label>
              <CategorySelect
                categories={categories}
                value={formData.categoryId || selectedCategoryId}
                onChange={(categoryId) => setFormData({ ...formData, categoryId })}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase px-1 tracking-wide ${modalLabelClass}`}>{t.description}</label>
              <textarea
                className={siteFieldClass}
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t.descriptionSitePlaceholder}
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-6 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                {t.cancel}
              </button>
              <button
                type="submit"
                className={`px-6 py-2 text-sm font-medium flex items-center gap-2 ${primaryButtonClass}`}
              >
                <Save className="w-4 h-4" />
                {editingItem ? t.saveChanges : t.addSite}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    )}

    {/* Share Category Modal */}
    {isSharingCategory && selectedCategory && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => { void closeShareModal(); }}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
          style={topGlassSurfaceStyle}
          className={`dash-scrollbar relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${modalSurfaceClass}`}
        >
          <div className="mb-6 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-gray-900 dark:text-gray-100" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t.shareCategory}</h2>
          </div>

          {!shareResult && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {selectedCategory.items.map((item) => {
                const selected = shareSelectedIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setShareSelectedIds((current) => toggleSetValue(current, item.id))}
                    className={`flex min-h-[88px] items-center gap-3 rounded-lg border py-3 pl-3 pr-3.5 text-left transition ${
                      selected ? selectedSiteSurfaceClass : modalItemClass
                    }`}
                  >
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white p-2 dark:border-zinc-600 dark:bg-zinc-700">
                      <SiteFavicon item={item} showFavicon={showFavicons} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{item.name}</p>
                      <p className="truncate text-xs tracking-wide text-gray-500 dark:text-gray-400">{item.description || hostnameFor(item.url)}</p>
                    </div>
                    <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border ${
                      selected ? selectedSiteBadgeClass : 'border-gray-300 dark:border-zinc-500'
                    }`}>
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {shareResult && (
            <div className={`mt-5 rounded-lg p-4 ${hasWallpaper ? (useDarkGlassSurface ? 'bg-white/10' : 'bg-white/35') : 'bg-gray-100 dark:bg-zinc-700'}`}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className={`text-xs font-semibold uppercase tracking-wide ${modalLabelClass}`}>{t.shareCode}</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tracking-widest text-gray-900 dark:text-gray-100">{shareResult.code}</p>
                </div>
                <ShareAuthor name={shareResult.sharerName} avatarUrl={profile?.avatar_url || shareResult.sharerAvatarUrl} />
              </div>
              <p className={`flex items-center gap-2 text-xs ${modalLabelClass}`}>
                <Clock3 className="h-3.5 w-3.5" />
                {t.shareExpires}: {new Date(shareResult.expiresAt).toLocaleString()}
              </p>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => { void closeShareModal(); }}
              className="flex h-10 items-center gap-2 rounded-lg px-6 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-zinc-700"
            >
              <X className="w-4 h-4" />
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={shareResult ? handleCopyShareCode : handleCreateShareCode}
              disabled={!shareResult && (shareSelectedIds.size === 0 || isGeneratingShare)}
              className={`flex h-10 items-center gap-2 px-6 text-sm font-medium ${primaryButtonClass}`}
            >
              {shareResult ? <Copy className="w-4 h-4" /> : isGeneratingShare ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {shareResult ? t.copyLink : shareSelectedIds.size === 0 ? t.selectAtLeastOne : t.generateCode}
            </button>
          </div>
        </motion.div>
      </div>
    )}

    {isChoosingImport && <LinkImportDialog
      surfaceStyle={topGlassSurfaceStyle}
      surfaceClass={modalSurfaceClass}
      fieldClass={siteFieldClass}
      labelClass={modalLabelClass}
      primaryClass={primaryButtonClass}
      darkSurface={useDarkGlassSurface}
      toastVisible={Boolean(toast)}
      uploadSurfaceStyle={reducedFillSurfaceStyle ?? glassSurfaceStyle}
      uploadCardClass={addActionCardClass}
      uploadIconClass={addActionIconClass}
      uploadCaptionClass={cardSecondaryTextClass}
      onClose={() => setIsChoosingImport(false)}
      analyticsFlowId={importFlow.current}
      onReadShareCode={handleLoadShareCode}
      onReadBookmarks={handleReadBookmarks}
      onImport={handleImportSharedLinks}
      selectedCount={importSelectedIds.size}
      pagination={filteredImportLinks.length > 0 ? <div role="navigation" aria-label={lang === 'zh' ? '导入网址分页' : 'Import pagination'} className="mb-2 flex items-center justify-between gap-3 text-sm">
                <button type="button" aria-label={lang === 'zh' ? '上一页' : 'Previous'} title={lang === 'zh' ? '上一页' : 'Previous'} disabled={currentImportPage === 0} onClick={() => setImportPage(currentImportPage - 1)} className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"><ChevronLeft aria-hidden="true" className="h-5 w-5" /></button>
                <span>{currentImportPage + 1} / {importPageCount}</span>
                <button type="button" aria-label={lang === 'zh' ? '下一页' : 'Next'} title={lang === 'zh' ? '下一页' : 'Next'} disabled={currentImportPage + 1 >= importPageCount} onClick={() => setImportPage(currentImportPage + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"><ChevronRight aria-hidden="true" className="h-5 w-5" /></button>
              </div> : null}
    >
          {loadedShare && (
            <div className="space-y-4 sm:space-y-5">
              <div className="space-y-3 sm:space-y-4">
              {loadedShare.links.length > 0 && <div className="space-y-3">
                <p className={`text-xs font-semibold uppercase tracking-wide ${modalLabelClass}`}>{t.importTo}</p>
                <div className="flex items-center gap-5 border-b border-gray-200 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => setImportTargetMode('existing')}
                    className={`pb-2 text-sm font-medium transition-colors ${
                      importTargetMode === 'existing'
                        ? 'border-b-2 border-gray-900 text-gray-900 dark:border-zinc-100 dark:text-gray-100'
                        : 'border-b-2 border-transparent text-gray-700 hover:text-gray-950 dark:text-gray-300 dark:hover:text-gray-100'
                    }`}
                  >
                    {t.existingCategory}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportTargetMode('new')}
                    className={`pb-2 text-sm font-medium transition-colors ${
                      importTargetMode === 'new'
                        ? 'border-b-2 border-gray-900 text-gray-900 dark:border-zinc-100 dark:text-gray-100'
                        : 'border-b-2 border-transparent text-gray-700 hover:text-gray-950 dark:text-gray-300 dark:hover:text-gray-100'
                    }`}
                  >
                    {t.newCategory}
                  </button>
                </div>

                {importTargetMode === 'existing' && (
                  <div className="min-w-0 sm:max-w-sm">
                    <CategorySelect
                      categories={categories}
                      value={importCategoryId}
                      onChange={setImportCategoryId}
                    />
                  </div>
                )}

                {importTargetMode === 'new' && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="block">
                      <span className={`text-xs font-semibold uppercase tracking-wide ${modalLabelClass}`}>{t.categoryId}</span>
                      <input
                        value={importNewCategory.id}
                        onChange={(e) => setImportNewCategory({ ...importNewCategory, id: e.target.value })}
                        placeholder={t.categoryIdPlaceholder}
                        className={`${formFieldClass} mt-1.5 w-full rounded-lg p-3 text-base outline-none transition`}
                      />
                    </label>
                    <label className="block">
                      <span className={`text-xs font-semibold uppercase tracking-wide ${modalLabelClass}`}>{t.categoryTitle}</span>
                      <input
                        value={importNewCategory.title}
                        onChange={(e) => setImportNewCategory({ ...importNewCategory, title: e.target.value })}
                        placeholder={t.categoryTitlePlaceholder}
                        className={`${formFieldClass} mt-1.5 w-full rounded-lg p-3 text-base outline-none transition`}
                      />
                    </label>
                    <label className="block md:col-span-2">
                      <span className={`text-xs font-semibold uppercase tracking-wide ${modalLabelClass}`}>{t.description}</span>
                      <textarea
                        value={importNewCategory.description}
                        onChange={(e) => setImportNewCategory({ ...importNewCategory, description: e.target.value })}
                        placeholder={t.descriptionPlaceholder}
                        rows={2}
                        className={`${formFieldClass} mt-1.5 w-full rounded-lg p-3 text-base outline-none transition`}
                      />
                    </label>
                  </div>
                )}
              </div>}
              {loadedShare.code && <div className={`flex items-start justify-between gap-4 rounded-lg p-4 ${formFieldClass}`}>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{loadedShare.categoryTitle}</p>
                  {loadedShare.categoryDescription && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{loadedShare.categoryDescription}</p>
                  )}
                </div>
                <ShareAuthor name={loadedShare.sharerName} avatarUrl={loadedShare.sharerAvatarUrl} />
              </div>}

              {loadedShare.links.length > 0 && <div className="space-y-3">
                <div className={`flex flex-wrap items-center justify-end gap-x-2 text-sm sm:gap-x-4 ${cardSecondaryTextClass}`}>
                  <button ref={importSearchButton} type="button" aria-label={lang === 'zh' ? '筛选导入网址' : 'Filter import sites'} aria-expanded={importSearchOpen} aria-controls="import-site-search" onClick={() => importSearchOpen ? closeImportSearch() : setImportSearchOpen(true)} className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none ${importSearchOpen ? 'bg-accent/60' : ''}`}><Search aria-hidden="true" className="h-4 w-4" /></button>
                  <button type="button" className={selectionActionClass} onClick={() => setImportSelectedIds(current => new Set([...current, ...filteredImportLinks.map(item => item.id)]))}>{lang === 'zh' ? '全选' : 'Select all'}</button>
                  <button type="button" className={selectionActionClass} onClick={() => setImportSelectedIds(new Set())}>{lang === 'zh' ? '清空选择' : 'Clear selection'}</button>
                </div>
                <div id="import-site-search" hidden={!importSearchOpen}>
                  {importSearchOpen && <input autoFocus type="search" aria-label={lang === 'zh' ? '搜索网站名称或网址' : 'Search site names or URLs'} placeholder={lang === 'zh' ? '搜索网站名称或网址' : 'Search site names or URLs'} value={importFilter} onChange={event => { setImportFilter(event.target.value); setImportPage(0); }} onKeyDown={event => {
                    if (event.key !== 'Escape') return;
                    event.preventDefault();
                    event.stopPropagation();
                    closeImportSearch();
                  }} className={siteFieldClass} />}
                </div>
              </div>}

              </div>
              <div ref={setImportGrid} className="grid grid-cols-1 gap-2 [--import-row-height:72px] sm:grid-cols-2 sm:gap-3 sm:[--import-row-height:88px]">
                {filteredImportLinks.slice(currentImportPage * importPageSize, (currentImportPage + 1) * importPageSize).map((item) => {
                  const selected = importSelectedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setImportSelectedIds((current) => toggleSetValue(current, item.id))}
                      className={`flex h-[var(--import-row-height)] min-w-0 items-center gap-3 rounded-lg border py-3 pl-3 pr-3.5 text-left transition ${
                        selected ? selectedSiteSurfaceClass : modalItemClass
                      }`}
                    >
                      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white p-2 dark:border-zinc-600 dark:bg-zinc-700">
                        <SiteFavicon item={item} showFavicon={showFavicons} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{item.name}</p>
                        <p className="truncate text-xs tracking-wide text-gray-500 dark:text-gray-400">{item.description || hostnameFor(item.url)}</p>
                      </div>
                      <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border ${
                        selected ? selectedSiteBadgeClass : 'border-gray-300 dark:border-zinc-500'
                      }`}>
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {!filteredImportLinks.length && <p className={`py-6 text-center text-sm ${modalLabelClass}`}>{loadedShare.links.length ? (lang === 'zh' ? '没有匹配的网址。' : 'No matching sites.') : (lang === 'zh' ? '所有网址已处理，可点击“完成导入”。' : 'All sites have been processed. Choose Finish importing.')}</p>}

            </div>
          )}

    </LinkImportDialog>}

    {/* Operation status toast */}
    <OperationToast toast={toast} />

    {/* 页脚 */}
    <footer className={`relative z-10 mt-auto border-t transition-colors duration-200 ${
      hasWallpaper
        ? 'border-transparent bg-transparent'
        : 'border-gray-200 bg-gray-100 dark:border-zinc-800 dark:bg-zinc-900'
    }`}>
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-5 px-5 py-8 sm:px-8 sm:py-12 md:flex-row md:gap-8">
        <p className={`text-center text-xs uppercase leading-5 tracking-widest md:text-left ${footerTextClass}`}>© 2024 Minimalist Dash. Designed for focus.</p>
        <div className="grid w-full grid-cols-3 items-center gap-2 text-center sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-x-8 sm:gap-y-3">
          <RouterLink to="/docs" className={`whitespace-nowrap text-[10px] uppercase tracking-[0.12em] transition-colors sm:text-xs sm:tracking-widest ${hasWallpaper ? `${footerTextClass} opacity-80 hover:opacity-100` : 'text-gray-500 hover:text-gray-900 dark:text-gray-500 dark:hover:text-gray-200'}`}>Documentation</RouterLink>
          <a href="https://github.com/tutorzavcedoru9752-cmd/Dash-Navigation" target="_blank" rel="noreferrer" className={`whitespace-nowrap text-[10px] uppercase tracking-[0.12em] transition-colors sm:text-xs sm:tracking-widest ${hasWallpaper ? `${footerTextClass} opacity-80 hover:opacity-100` : 'text-gray-500 hover:text-gray-900 dark:text-gray-500 dark:hover:text-gray-200'}`}>GitHub</a>
          <RouterLink to="/privacy" className={`whitespace-nowrap text-[10px] uppercase tracking-[0.12em] transition-colors sm:text-xs sm:tracking-widest ${hasWallpaper ? `${footerTextClass} opacity-80 hover:opacity-100` : 'text-gray-500 hover:text-gray-900 dark:text-gray-500 dark:hover:text-gray-200'}`}>Privacy Policy</RouterLink>
        </div>
      </div>
    </footer>
  </>
  );
}
