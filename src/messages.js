import { PRESETS } from './presets.js';

export const STUDIO_NS = 'themeStudio';
export const PANEL_ID = 'theme-studio';
export const GROUPS = ['native', 'warm', 'cool', 'studio', 'expressive'];

const messages = {
  en: {
    panel: 'Themes', heading: 'Theme studio', lead: 'Find your palette. Compare both modes before changing DSH.', browse: 'Browse themes',
    applied: 'Applied', adjusted: '· tuned', restore: 'Restore DSH default', preview: 'Preview',
    mode: 'Preview appearance', compare: 'Compare', light: 'Light', dark: 'Dark',
    customize: 'Tune this theme', accent: 'Accent color', pick: 'Open the color picker', seed: 'Hex color',
    baseAccent: 'Use preset color', hexError: 'Enter a six-digit hex color, like #4176E6.',
    colorHelp: 'The light and dark shades are adjusted for readability.',
    radius: 'Corners', 'radius.auto': 'Inherit', 'radius.square': 'Square',
    'radius.soft': 'Soft', 'radius.round': 'Round',
    density: 'Spacing in Studio', 'density.compact': 'Compact', 'density.balanced': 'Balanced', 'density.spacious': 'Spacious',
    apply: 'Apply theme', appliedButton: 'Already applied', trial: 'Try across DSH', switchTrial: 'Try this theme instead', cancelTrial: 'End trial',
    draft: 'Preview only', discard: 'Discard draft', saved: 'Theme applied.', restored: 'DSH default restored.', ended: 'Trial ended. Your applied theme is back.',
    trialBadge: 'Trial active', trialActive: 'Trying {name} across DSH. End the trial or leave this panel to revert.',
    storageWarning: 'Some changes could not be saved and will be lost when you refresh.',
    'error.restore': 'The saved theme could not be restored. Your saved choice has not changed.',
    'error.trial': 'Could not start the trial. Your applied theme has not changed.',
    'error.apply': 'Could not apply this theme. Your saved choice has not changed.',
    'error.revert': 'Could not end the trial. Try again, or refresh to restore the saved theme.',
    gallery: 'Theme library', search: 'Search themes', searchPrompt: 'Search themes…', category: 'Theme category',
    all: 'All styles', 'group.native': 'Original', 'group.warm': 'Warm', 'group.cool': 'Cool',
    'group.studio': 'Editorial', 'group.expressive': 'Expressive', favorites: 'Favorites',
    noFavorites: 'Save a theme with its star to see it here.', noMatches: 'No themes match these filters.', clear: 'Clear filters',
    libraryCount: '{count} of {total} styles', currentPreview: 'Back to preview', previewNamed: 'Preview {name}', selected: 'Previewing',
    star: 'Favorite', railHome: 'Home', railNotes: 'Notes', sampleLabel: 'Sample conversation',
    sampleProject: 'Field notes', samplePrompt: 'What’s the plan for today?',
    sampleAnswer: 'Start with the next small step.', sampleStatus: 'Ready', sampleAction: 'Continue',
    surface: 'Surface', canvas: 'Canvas', sampleAccent: 'Accent',
    settingsHint: 'This preview doesn’t change the app’s light/dark setting.',
  },
  zh: {
    panel: '主题', heading: '主题工作室', lead: '先对照浅色与深色，再决定 DSH 今天穿什么。', browse: '浏览主题库',
    applied: '已应用', adjusted: '· 已自定义', restore: '恢复 DSH 默认', preview: '外观样张',
    mode: '样张外观', compare: '双色对照', light: '浅色', dark: '深色',
    customize: '调色与样式', accent: '强调色', pick: '打开颜色选择器', seed: '十六进制颜色',
    baseAccent: '使用预设颜色', hexError: '请输入六位十六进制颜色，例如 #4176E6。',
    colorHelp: '浅色和深色分别微调色值，以保持文字可读。',
    radius: '圆角', 'radius.auto': '沿用', 'radius.square': '直角',
    'radius.soft': '柔和', 'radius.round': '饱满',
    density: '工作室间距', 'density.compact': '紧凑', 'density.balanced': '标准', 'density.spacious': '宽松',
    apply: '应用主题', appliedButton: '已应用', trial: '试用到全局', switchTrial: '改试此主题', cancelTrial: '结束试用',
    draft: '仅预览', discard: '放弃草稿', saved: '主题已应用。', restored: '已恢复 DSH 默认外观。', ended: '试用已结束，已恢复原先应用的主题。',
    trialBadge: '全局试用中', trialActive: '正在全局试用「{name}」。离开工作室或结束试用，即可恢复原先的主题。',
    storageWarning: '有些改动未能保存，刷新后会丢失。',
    'error.restore': '未能恢复上次应用的主题，保存的选择没有被改动。',
    'error.trial': '未能开始试用，当前应用的主题没有改变。',
    'error.apply': '未能应用此主题，保存的选择没有改变。',
    'error.revert': '未能结束试用。请再试一次，或刷新以恢复保存的主题。',
    gallery: '主题库', search: '搜索主题', searchPrompt: '搜索主题…', category: '主题分类',
    all: '所有风格', 'group.native': '原生', 'group.warm': '暖色', 'group.cool': '冷色',
    'group.studio': '编辑风', 'group.expressive': '个性风格', favorites: '收藏',
    noFavorites: '点主题旁的星标，即可在这里找到它。', noMatches: '没有找到符合条件的主题。', clear: '清除筛选',
    libraryCount: '共 {total} 款，显示 {count} 款', currentPreview: '回到样张', previewNamed: '查看{name}样张', selected: '预览中',
    star: '收藏', railHome: '首页', railNotes: '笔记', sampleLabel: '会话样例',
    sampleProject: '工作笔记', samplePrompt: '今天从哪里开始？',
    sampleAnswer: '先做一件能推进工作的事。', sampleStatus: '就绪', sampleAction: '继续',
    surface: '面板色', canvas: '底色', sampleAccent: '强调色',
    settingsHint: '切换样张不会改变 DSH 的浅深色设置。',
  },
};

export const studioDictionaries = Object.fromEntries(Object.entries(messages).map(([lang, dictionary]) => [
  lang, { ...dictionary, ...Object.fromEntries(PRESETS.flatMap(({ id, copy }) => [
    [`name.${id}`, copy[lang].name], [`description.${id}`, copy[lang].description],
  ])) },
]));
