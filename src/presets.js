import { FESTIVAL_PRESETS } from './festivals.js';

// The default swatches approximate the native DSH theme for preview; they are not an override.
export const PRESETS = [
  {
    id: 'default', group: 'native', tags: ['native', 'system', 'clean', '原生', '默认'],
    light: {
      bg: '#FFFFFF', surface: '#FFFFFF', raised: '#FFFFFF', overlay: '#E9ECF2', rail: '#F9FAFB',
      border: '#F5F5F5', edge: '#E6E6E6', ink: '#0F1115', muted: '#61666B', accent: '#0F1115',
      success: '#20633C', warn: '#81530F', error: '#B42126',
    },
    dark: {
      bg: '#151517', surface: '#232324', raised: '#2C2C2E', overlay: '#4F5358', rail: '#1B1B1C',
      border: '#242426', edge: '#313133', ink: '#F9FAFB', muted: '#CFD3D6', accent: '#F9FAFB',
      success: '#6BD087', warn: '#F8BB55', error: '#FF8888',
    },
    copy: {
      en: { name: 'Default', description: 'The familiar DSH light and dark appearance.' },
      zh: { name: '默认', description: '保留熟悉的 DSH 原生浅色与深色外观。' },
    },
  },
  {
    id: 'sunset', group: 'warm', tags: ['apricot', 'copper', 'amber', '夕阳', '杏橙'],
    light: {
      bg: '#FFF0E3', surface: '#FFF6EE', raised: '#FBE2CD', overlay: '#FFFAF4', rail: '#F4D5BB',
      border: '#E3BDA4', edge: '#AD7453', ink: '#351A13', muted: '#704431', accent: '#9F3C14',
      success: '#206442', warn: '#765008', error: '#9F2535',
    },
    dark: {
      bg: '#20120E', surface: '#2C1913', raised: '#3D2219', overlay: '#462B20', rail: '#301710',
      border: '#614031', edge: '#986449', ink: '#FFECDD', muted: '#D5AE96', accent: '#FFA571',
      success: '#7DCEA1', warn: '#F0C364', error: '#FF958F',
    },
    copy: {
      en: { name: 'Sunset Warm', description: 'Apricot panels by day, warm copper over ember brown at night.' },
      zh: { name: '暖阳橙', description: '白天是杏橙色，入夜是余烬般的棕底与暖铜色。' },
    },
  },
  {
    id: 'forest', group: 'cool', tags: ['green', 'moss', 'pine', 'calm', '护眼', '阅读'],
    light: {
      bg: '#EEF4E6', surface: '#F7FAF2', raised: '#E3EDDA', overlay: '#FAFCF7', rail: '#D9E8CE',
      border: '#BDCFB3', edge: '#77976E', ink: '#1C2B1F', muted: '#4E644E', accent: '#26653C',
      success: '#1E684F', warn: '#735416', error: '#A2343D',
    },
    dark: {
      bg: '#142419', surface: '#1E3123', raised: '#293D2A', overlay: '#304533', rail: '#1A2C1E',
      border: '#3B5340', edge: '#6C8E70', ink: '#E7F1DC', muted: '#B5C8AD', accent: '#83CE94',
      success: '#8BE0B8', warn: '#EDC774', error: '#FF9DA1',
    },
    copy: {
      en: { name: 'Forest Calm', description: 'Soft moss and shaded pine for long reading sessions.' },
      zh: { name: '森林静绿', description: '苔藓浅绿与松林深绿，适合长时间阅读。' },
    },
  },
  {
    id: 'neon', group: 'expressive', tags: ['cyber', 'cyan', 'navy', 'glow', '赛博', '青色'],
    light: {
      bg: '#E7EAFC', surface: '#F3F6FF', raised: '#D7DFF7', overlay: '#F8FDFF', rail: '#C9D5F1',
      border: '#B2C2E5', edge: '#6383BD', ink: '#172347', muted: '#45577C', accent: '#006477',
      success: '#136449', warn: '#765012', error: '#A62F59',
    },
    dark: {
      bg: '#080C22', surface: '#121631', raised: '#1A2341', overlay: '#202B4C', rail: '#0D132A',
      border: '#34436A', edge: '#5877B0', ink: '#E7F9FF', muted: '#AEC4EB', accent: '#44DFF2',
      success: '#65DBA4', warn: '#F6C36B', error: '#FF8FA8',
    },
    copy: {
      en: { name: 'Midnight Neon', description: 'Cyan signals on periwinkle by day and midnight navy after dark.' },
      zh: { name: '午夜霓虹', description: '白天在淡蓝紫上点一抹青色，入夜则是深海蓝与亮青色。' },
    },
  },
  {
    id: 'pixel', group: 'expressive', tags: ['retro', 'arcade', 'mono', '8bit', '复古', '等宽'],
    light: {
      bg: '#F6EFE2', surface: '#FFF9E9', raised: '#E8DFCC', overlay: '#FFFEF8', rail: '#EAE9D9',
      border: '#515043', edge: '#241D16', ink: '#221F17', muted: '#574F42', accent: '#A50024',
      success: '#24570A', warn: '#734A00', error: '#9F194C',
    },
    dark: {
      bg: '#151710', surface: '#1F2419', raised: '#303326', overlay: '#363524', rail: '#1C1D0E',
      border: '#6F794E', edge: '#98AD62', ink: '#F4F5D8', muted: '#BFC89B', accent: '#A0F459',
      success: '#5BDEA1', warn: '#FFDE75', error: '#FF8D93',
    },
    copy: {
      en: { name: 'Pixel Arcade', description: 'Bold outlines, cabinet-red controls, and a lime-green night mode.' },
      zh: { name: '像素街机', description: '醒目的描边、街机红按钮，入夜换成荧屏般的青柠绿。' },
    },
  },
  {
    id: 'parchment', group: 'warm', tags: ['paper', 'book', 'sepia', 'reading', '纸质', '书卷'],
    light: {
      bg: '#F5EBD0', surface: '#FAF3DF', raised: '#EEE0BA', overlay: '#FFF8E7', rail: '#E5D9B8',
      border: '#D2C19A', edge: '#AB8E61', ink: '#312719', muted: '#66543B', accent: '#68452A',
      success: '#26633A', warn: '#735016', error: '#A03632',
    },
    dark: {
      bg: '#2A2519', surface: '#373021', raised: '#473D29', overlay: '#4C422F', rail: '#312B1D',
      border: '#695B40', edge: '#A28453', ink: '#F4E8CB', muted: '#CDBB96', accent: '#F2D491',
      success: '#90D09D', warn: '#FFD175', error: '#FF988E',
    },
    copy: {
      en: { name: 'Parchment', description: 'Sepia ink on old paper, with candlelit browns in dark mode.' },
      zh: { name: '羊皮书', description: '旧纸上的深褐墨迹，入夜如烛光照亮的书页。' },
    },
  },
  {
    id: 'enamel', group: 'cool', tags: ['porcelain', 'cobalt', 'blue', '瓷白', '钴蓝'],
    light: {
      bg: '#F5F6F0', surface: '#FBFCF8', raised: '#DFE8FF', overlay: '#FFFFFF', rail: '#DAE3F6',
      border: '#B9C8E2', edge: '#6888CB', ink: '#162543', muted: '#465878', accent: '#2147AE',
      success: '#206348', warn: '#78510F', error: '#9E2D3D',
    },
    dark: {
      bg: '#111C3A', surface: '#182956', raised: '#203367', overlay: '#243D72', rail: '#1B2A55',
      border: '#3A5290', edge: '#6687CC', ink: '#F0F2FF', muted: '#BCC9EF', accent: '#A7B7FF',
      success: '#85DDB7', warn: '#F5CA75', error: '#FFA0AA',
    },
    copy: {
      en: { name: 'Enamel Blue', description: 'Porcelain whites and cobalt trim, reversed into deep blue glaze at night.' },
      zh: { name: '珐琅蓝', description: '白瓷底衬着钴蓝边，入夜像一层深蓝釉。' },
    },
  },
  {
    id: 'rose-ink', group: 'studio', tags: ['rose', 'berry', 'editorial', 'wine', '莓红', '酒红'],
    light: {
      bg: '#F2E4E9', surface: '#FAEEF1', raised: '#E8CDD9', overlay: '#FFF5F7', rail: '#E5CDDB',
      border: '#CDAABE', edge: '#A5728C', ink: '#38232D', muted: '#695062', accent: '#882E57',
      success: '#29654A', warn: '#775016', error: '#AB2C39',
    },
    dark: {
      bg: '#2A1722', surface: '#3A1F2D', raised: '#4A283A', overlay: '#522F42', rail: '#341B29',
      border: '#694458', edge: '#A8718C', ink: '#FCEAF0', muted: '#DAB6C7', accent: '#F4A6C3',
      success: '#91D2A9', warn: '#F0C16B', error: '#FF938F',
    },
    copy: {
      en: { name: 'Rose Ink', description: 'Pressed-rose paper and berry ink, with wine-colored shadows.' },
      zh: { name: '玫瑰墨', description: '干玫瑰色纸面蘸着莓红墨，暗处带一点酒红。' },
    },
  },
  {
    id: 'glacier', group: 'cool', tags: ['aqua', 'teal', 'ice', 'crisp', '冰青', '清透'],
    light: {
      bg: '#E9F7F8', surface: '#F3FBFA', raised: '#DFF1F0', overlay: '#FAFEFD', rail: '#D2E9EB',
      border: '#B3D2D5', edge: '#689A9F', ink: '#183237', muted: '#435F64', accent: '#176471',
      success: '#206D50', warn: '#78541A', error: '#A73244',
    },
    dark: {
      bg: '#12272D', surface: '#19343A', raised: '#254148', overlay: '#2A4B51', rail: '#172F35',
      border: '#41656A', edge: '#6F9C9F', ink: '#E8F7F4', muted: '#B4D1D1', accent: '#8CDDD8',
      success: '#99DCAB', warn: '#F2C975', error: '#FFA2A5',
    },
    copy: {
      en: { name: 'Glacier', description: 'Frosted aqua, blue-green slate, and clear glacial teal.' },
      zh: { name: '冰川', description: '浅冰青与蓝绿板岩，点缀清透的冰川蓝。' },
    },
  },
  {
    id: 'graphite', group: 'studio', tags: ['gray', 'steel', 'minimal', 'neutral', '极简', '冷灰'],
    light: {
      bg: '#E6E8EB', surface: '#EEF0F2', raised: '#CDD2D7', overlay: '#F3F4F4', rail: '#C8CDD3',
      border: '#AEB5BD', edge: '#7B8896', ink: '#20262D', muted: '#4D5661', accent: '#394B60',
      success: '#225D42', warn: '#724E15', error: '#A12F3A',
    },
    dark: {
      bg: '#26292C', surface: '#303438', raised: '#393D42', overlay: '#45494E', rail: '#2B3035',
      border: '#515962', edge: '#7D8994', ink: '#ECEEF1', muted: '#BDC5CE', accent: '#CAD7E4',
      success: '#87D3A4', warn: '#ECC67C', error: '#F99AA1',
    },
    copy: {
      en: { name: 'Graphite', description: 'Low-saturation grays with a soft, brushed-steel accent.' },
      zh: { name: '石墨', description: '低饱和的石墨灰，点缀柔和的钢蓝色。' },
    },
  },
  {
    id: 'deep-space', group: 'cool', tags: ['oled', 'black', 'indigo', 'night', '纯黑', '星夜'],
    light: {
      bg: '#ECEDF3', surface: '#F7F7FC', raised: '#E1E3EF', overlay: '#FFFFFF', rail: '#DFE2EB',
      border: '#C7C9DF', edge: '#8589AB', ink: '#22223B', muted: '#51546B', accent: '#4543A0',
      success: '#215F48', warn: '#775014', error: '#A42F50',
    },
    dark: {
      bg: '#000000', surface: '#0C0D15', raised: '#141623', overlay: '#1E2032', rail: '#000000',
      border: '#292C42', edge: '#52577D', ink: '#EFEFFF', muted: '#B9B9CB', accent: '#ABA4FF',
      success: '#78D7A5', warn: '#F6C96D', error: '#FF8FAD',
    },
    copy: {
      en: { name: 'Deep Space OLED', description: 'Starlight and indigo by day; a true-black canvas and rail after dark.' },
      zh: { name: '深空 OLED', description: '白天是星光白与靛蓝，深色模式的底色与侧栏用纯黑。' },
    },
  },
  {
    id: 'aurora', group: 'expressive', tags: ['lilac', 'mint', 'northern', '紫绿', '极光'],
    light: {
      bg: '#E5F4EB', surface: '#F1FAF4', raised: '#D8EEE4', overlay: '#F8FCF6', rail: '#CFE5DE',
      border: '#B2CEC3', edge: '#729E92', ink: '#19352D', muted: '#436159', accent: '#593C90',
      success: '#20654A', warn: '#785012', error: '#A73454',
    },
    dark: {
      bg: '#101F23', surface: '#182C30', raised: '#263839', overlay: '#293B43', rail: '#162930',
      border: '#36565A', edge: '#658F91', ink: '#E6F4EB', muted: '#AFCDC4', accent: '#C6ABFF',
      success: '#85DDB1', warn: '#F0C96E', error: '#FF9DB4',
    },
    copy: {
      en: { name: 'Aurora', description: 'Lilac light over mint by day and a blue-green sky at night.' },
      zh: { name: '北极光', description: '丁香紫落在白天的薄荷绿里，入夜映在蓝绿色天空上。' },
    },
  },
  {
    id: 'amber-terminal', group: 'expressive', tags: ['crt', 'phosphor', 'terminal', 'gold', '复古终端', '琥珀'],
    light: {
      bg: '#FFF6CD', surface: '#FFFAE5', raised: '#F5E8B4', overlay: '#FFFDEF', rail: '#F1E0AA',
      border: '#D8BF78', edge: '#A37A33', ink: '#362713', muted: '#634E26', accent: '#875003',
      success: '#265F36', warn: '#784516', error: '#A32B32',
    },
    dark: {
      bg: '#171308', surface: '#221B0B', raised: '#31250F', overlay: '#382B14', rail: '#1B1709',
      border: '#55431F', edge: '#956F30', ink: '#FFE8AA', muted: '#D9BA82', accent: '#FFBC43',
      success: '#A0CD7A', warn: '#F6D078', error: '#FF9182',
    },
    copy: {
      en: { name: 'Amber Terminal', description: 'Golden paper in daylight and an amber phosphor glow on dark brown.' },
      zh: { name: '琥珀终端', description: '白天像金黄纸页，入夜像深棕屏幕上的琥珀色荧光。' },
    },
  },
  {
    id: 'high-contrast', group: 'studio', tags: ['aaa', 'accessible', 'monochrome', 'bw', '无障碍', '高对比'],
    light: {
      bg: '#FFFFFF', surface: '#FAFAFA', raised: '#E1E1E1', overlay: '#FDFDFD', rail: '#EBEBEB',
      border: '#393939', edge: '#000000', ink: '#000000', muted: '#424242', accent: '#101010',
      success: '#175839', warn: '#694100', error: '#991D2D',
    },
    dark: {
      bg: '#090909', surface: '#151515', raised: '#212121', overlay: '#252525', rail: '#101010',
      border: '#A8A8A8', edge: '#FFFFFF', ink: '#F9F9F9', muted: '#D7D7D7', accent: '#FFFFFF',
      success: '#86E0A3', warn: '#FFD385', error: '#FF9E9E',
    },
    copy: {
      en: { name: 'High Contrast', description: 'Black and white with clear borders and stronger contrast for secondary text.' },
      zh: { name: '黑白高对比', description: '黑白底色、清晰边框，连次要文字也保持高对比。' },
    },
  },
  {
    id: 'sakura', group: 'warm', tags: ['blossom', 'pink', 'violet', 'spring', '樱粉', '丁香'],
    light: {
      bg: '#F5EBF5', surface: '#FDF4FA', raised: '#ECDCEF', overlay: '#FFF7FB', rail: '#EBD8F0',
      border: '#D7BDDA', edge: '#AA83B0', ink: '#382942', muted: '#66506F', accent: '#754487',
      success: '#29644F', warn: '#785318', error: '#A6314F',
    },
    dark: {
      bg: '#231D30', surface: '#2E253D', raised: '#3E3051', overlay: '#493855', rail: '#2B2039',
      border: '#634B72', edge: '#9A76A7', ink: '#F5E9F8', muted: '#CAB3D3', accent: '#DAB3EC',
      success: '#87D3AB', warn: '#F6C97C', error: '#FF9DAE',
    },
    copy: {
      en: { name: 'Sakura Mist', description: 'Pale blossom pink lifts into lilac, then settles into violet haze.' },
      zh: { name: '樱花雾', description: '浅浅的樱粉透出丁香紫，入夜像一层紫色薄雾。' },
    },
  },
  {
    id: 'desert-dusk', group: 'warm', tags: ['sand', 'mauve', 'twilight', '砂岩', '暮色'],
    light: {
      bg: '#EFE5D6', surface: '#F8F1E7', raised: '#E7D7C4', overlay: '#FCF5E9', rail: '#DFD2CE',
      border: '#C8B1A4', edge: '#9B796F', ink: '#392A28', muted: '#66524E', accent: '#714A56',
      success: '#2A6046', warn: '#785019', error: '#A12C37',
    },
    dark: {
      bg: '#2A2024', surface: '#392C2D', raised: '#4C3A36', overlay: '#50413E', rail: '#302537',
      border: '#694F49', edge: '#AA8375', ink: '#F7E8DE', muted: '#D4B9AA', accent: '#E9BCAC',
      success: '#91D0A1', warn: '#F3CB7F', error: '#FF9795',
    },
    copy: {
      en: { name: 'Desert Dusk', description: 'Sandstone and dusty rose shaded by a mauve twilight.' },
      zh: { name: '沙漠暮色', description: '砂岩色与灰玫瑰色相衬，笼在淡紫暮光里。' },
    },
  },
  {
    id: 'kyoto-matcha', group: 'cool', tags: ['matcha', 'tea', 'washi', 'zen', '抹茶', '日式', '禅意'],
    light: {
      bg: '#F3F2E7', surface: '#FAF9F1', raised: '#E7E8D5', overlay: '#FDFDF8', rail: '#E2E4CF',
      border: '#C4C9AE', edge: '#808F67', ink: '#232B1D', muted: '#515E46', accent: '#3F6A2E',
      success: '#1E6947', warn: '#765111', error: '#A53139',
    },
    dark: {
      bg: '#181E16', surface: '#222A1E', raised: '#2E3828', overlay: '#35402F', rail: '#1D241A',
      border: '#46553E', edge: '#7A916E', ink: '#ECF1E4', muted: '#BFCBAE', accent: '#A2D87C',
      success: '#83DEA6', warn: '#EFCB74', error: '#FF9B9B',
    },
    copy: {
      en: { name: 'Kyoto Matcha', description: 'Washi ivory and ceremonial matcha green by day; cedar shade and jade leaf at night.' },
      zh: { name: '京都抹茶', description: '和纸米白配仪式感抹茶绿，入夜沉入杉木暗绿与玉芽青。' },
    },
  },
  {
    id: 'nordic-fjord', group: 'cool', tags: ['nord', 'arctic', 'slate', 'frost', '北欧', '冰蓝', '极地'],
    light: {
      bg: '#ECEFF4', surface: '#F6F8FB', raised: '#E0E6F0', overlay: '#FFFFFF', rail: '#D8E0EC',
      border: '#BCC7D8', edge: '#7289AB', ink: '#202938', muted: '#49586E', accent: '#2D5E8E',
      success: '#22654A', warn: '#7B5112', error: '#A82F42',
    },
    dark: {
      bg: '#1C222D', surface: '#242C3A', raised: '#2E3849', overlay: '#354154', rail: '#1F2632',
      border: '#43516A', edge: '#6F86AA', ink: '#ECEFF4', muted: '#B8C6DA', accent: '#88C0D0',
      success: '#8FD9A8', warn: '#EBCB8B', error: '#F29BA3',
    },
    copy: {
      en: { name: 'Nordic Fjord', description: 'Polar snow and crisp slate blue by day; Arctic twilight and frost cyan after dark.' },
      zh: { name: '北欧峡湾', description: '极地雪白与清冽石板蓝，入夜化作北境深蓝与霜青色。' },
    },
  },
  {
    id: 'terracotta', group: 'warm', tags: ['clay', 'linen', 'editorial', 'claude', '赤陶', '亚麻', '温暖'],
    light: {
      bg: '#F7F1E8', surface: '#FCF8F2', raised: '#ECE1D2', overlay: '#FFFDF9', rail: '#EAE0D2',
      border: '#D5C3AE', edge: '#A48265', ink: '#2C211B', muted: '#614F43', accent: '#9B4222',
      success: '#246542', warn: '#784E0E', error: '#A32A38',
    },
    dark: {
      bg: '#1F1916', surface: '#2A221E', raised: '#372D27', overlay: '#40352E', rail: '#241D1A',
      border: '#57473E', edge: '#927464', ink: '#F5ECE4', muted: '#CCBAAC', accent: '#E89572',
      success: '#85D4A2', warn: '#F0C56E', error: '#FF9490',
    },
    copy: {
      en: { name: 'Terracotta', description: 'Warm linen paper and burnt sienna clay; kiln-fired espresso at night.' },
      zh: { name: '赤陶暖泥', description: '温润亚麻纸底配焦赭赤陶，入夜是窑火烘焙般的深咖色。' },
    },
  },
  {
    id: 'lavender-dusk', group: 'studio', tags: ['mocha', 'iris', 'plum', 'catppuccin', '薰衣草', '微醺紫'],
    light: {
      bg: '#F1EFFA', surface: '#F9F8FE', raised: '#E4E0F5', overlay: '#FFFFFF', rail: '#DFDAF3',
      border: '#C5BDE4', edge: '#8577B8', ink: '#241E3A', muted: '#534A70', accent: '#5D40A6',
      success: '#20664D', warn: '#7A5114', error: '#A72E56',
    },
    dark: {
      bg: '#1B1829', surface: '#242036', raised: '#302B47', overlay: '#393354', rail: '#1F1B2F',
      border: '#4E4670', edge: '#8478B3', ink: '#F0EDFC', muted: '#C4BCE0', accent: '#C4A7FF',
      success: '#86DDB2', warn: '#F4CB7A', error: '#FF98B4',
    },
    copy: {
      en: { name: 'Lavender Dusk', description: 'Iris milk and plum ink by day; velvety mocha-violet and soft lilac glow at night.' },
      zh: { name: '薰衣草暮', description: '鸢尾乳白配李子墨，入夜则是天鹅绒般的深紫摩卡与淡丁香光。' },
    },
  },
  {
    id: 'monokai-craft', group: 'expressive', tags: ['code', 'dev', 'charcoal', 'coral', '开发者', '代码', '焦糖'],
    light: {
      bg: '#F7F5EE', surface: '#FCFBF7', raised: '#EBE7DA', overlay: '#FFFFFF', rail: '#E7E3D4',
      border: '#CCC6B2', edge: '#8E866F', ink: '#272620', muted: '#575447', accent: '#A1265C',
      success: '#266533', warn: '#774F09', error: '#A8263A',
    },
    dark: {
      bg: '#1E1F1A', surface: '#282923', raised: '#34362E', overlay: '#3D3F35', rail: '#22231D',
      border: '#525547', edge: '#848872', ink: '#F6F5E8', muted: '#C7C6B0', accent: '#FF7EB6',
      success: '#A2E06B', warn: '#FFD866', error: '#FF8A8A',
    },
    copy: {
      en: { name: 'Monokai Craft', description: 'Warm studio cream with magenta ink by day; iconic olive-charcoal and coral rose at night.' },
      zh: { name: '焦糖代码', description: '白天是暖白工作室与洋红墨点，入夜重现经典橄榄炭黑与珊瑚粉。' },
    },
  },
  {
    id: 'cyber-jade', group: 'expressive', tags: ['matrix', 'emerald', 'carbon', 'hacker', '翡翠', '极客', '暗黑'],
    light: {
      bg: '#E8F5F0', surface: '#F4FBF8', raised: '#D6ECE3', overlay: '#FAFEFC', rail: '#CCE6DC',
      border: '#A7CEBE', edge: '#5A947E', ink: '#122E24', muted: '#3B5E51', accent: '#0C6B4B',
      success: '#176A49', warn: '#79520E', error: '#A82F44',
    },
    dark: {
      bg: '#09110E', surface: '#101D18', raised: '#182A23', overlay: '#1F342C', rail: '#0C1612',
      border: '#2B4B3F', edge: '#4D826E', ink: '#E6FBF2', muted: '#A9CFC0', accent: '#4CE8A8',
      success: '#6AEAA8', warn: '#F5CB6B', error: '#FF8F9E',
    },
    copy: {
      en: { name: 'Cyber Jade', description: 'Misty jade-pearl and deep emerald by day; carbon black and luminous jade at night.' },
      zh: { name: '赛博翡翠', description: '白天是雾面玉珠与深祖母绿，入夜切换为碳黑底色与电光翡翠。' },
    },
  },
  {
    id: 'blueprint', group: 'cool', tags: ['architect', 'drafting', 'technical', 'cyan', '蓝图', '工程', '建筑'],
    light: {
      bg: '#EDF3FA', surface: '#F6FAFF', raised: '#DDE9F7', overlay: '#FFFFFF', rail: '#D3E2F4',
      border: '#B1C9E6', edge: '#5B84BC', ink: '#122640', muted: '#3F5878', accent: '#12559C',
      success: '#1B664B', warn: '#7B510E', error: '#A62D3E',
    },
    dark: {
      bg: '#0C1D33', surface: '#122845', raised: '#19355A', overlay: '#20406B', rail: '#0F223B',
      border: '#2E5382', edge: '#5885BF', ink: '#ECF5FF', muted: '#B4CCE8', accent: '#6CC4FF',
      success: '#7CE0B3', warn: '#F5CB71', error: '#FF98A3',
    },
    copy: {
      en: { name: 'Blueprint', description: 'Drafting vellum and technical blue by day; Prussian blueprint navy and chalk cyan at night.' },
      zh: { name: '建筑蓝图', description: '制图硫酸纸与工程钴蓝，入夜展开普鲁士蓝图底与粉笔青线。' },
    },
  },
  {
    id: 'ink-wash', group: 'studio', tags: ['chinese', 'xuan', 'vermilion', 'seal', '水墨', '宣纸', '朱砂', '国风'],
    light: {
      bg: '#F4F1EA', surface: '#FAF8F3', raised: '#E9E4D8', overlay: '#FDFCF9', rail: '#E4DFD3',
      border: '#CAC3B4', edge: '#8C8475', ink: '#1E1D1B', muted: '#524F48', accent: '#A62B24',
      success: '#256343', warn: '#7A4F10', error: '#A62B24',
    },
    dark: {
      bg: '#191A1C', surface: '#232427', raised: '#2E3034', overlay: '#36383D', rail: '#1E1F22',
      border: '#484B52', edge: '#7A7E87', ink: '#F2EFE9', muted: '#C4C0B7', accent: '#F28579',
      success: '#83D6A4', warn: '#F0C674', error: '#FF928B',
    },
    copy: {
      en: { name: 'Ink Wash', description: 'Rice paper and pine-soot ink with a vermilion seal accent; deep inkstone slate at night.' },
      zh: { name: '水墨宣纸', description: '素雅宣纸与松烟墨韵，点一抹朱砂印泥红；入夜如端砚石青。' },
    },
  },
  {
    id: 'dunhuang', group: 'warm', tags: ['mural', 'turquoise', 'ochre', 'silk road', '壁画', '飞天', '石青'],
    light: {
      bg: '#F5EBDA', surface: '#FBF5EA', raised: '#EADBC2', overlay: '#FEFAF2', rail: '#E6D3B6',
      border: '#CDB592', edge: '#9A7B55', ink: '#33241A', muted: '#684E3A', accent: '#0E6561',
      success: '#28643F', warn: '#7E5209', error: '#A0322A',
    },
    dark: {
      bg: '#231A15', surface: '#2F241D', raised: '#413229', overlay: '#4A392E', rail: '#2A1E17',
      border: '#634C3B', edge: '#A37F60', ink: '#F8EADA', muted: '#D5BBA3', accent: '#74D6C6',
      success: '#92CF97', warn: '#F0C267', error: '#FF9A88',
    },
    copy: {
      en: { name: 'Dunhuang Mural', description: 'Cave-wall plaster and ochre earth, lit by mineral turquoise.' },
      zh: { name: '敦煌飞天', description: '洞窟灰泥与赭石为底，一抹石青石绿点亮壁画。' },
    },
  },
  {
    id: 'celadon', group: 'cool', tags: ['porcelain', 'glaze', 'ceramic', 'song dynasty', '青瓷', '天青', '宋韵'],
    light: {
      bg: '#EAF1EE', surface: '#F5F9F7', raised: '#DBE7E2', overlay: '#FAFCFB', rail: '#D3E2DD',
      border: '#B0C6BF', edge: '#6F8F87', ink: '#1B2B29', muted: '#47605B', accent: '#27685F',
      success: '#216843', warn: '#74540C', error: '#A33440',
    },
    dark: {
      bg: '#172220', surface: '#1F2D2A', raised: '#2B3C38', overlay: '#32453F', rail: '#131C1B',
      border: '#405550', edge: '#78968E', ink: '#E8F3EF', muted: '#AFC8C1', accent: '#9FD8CB',
      success: '#8AD6A0', warn: '#EBCB7C', error: '#FF9C9C',
    },
    copy: {
      en: { name: 'Celadon Glaze', description: 'Rain-washed sky glaze over cool porcelain, quiet as Song ware.' },
      zh: { name: '雨过天青', description: '雨后天色凝成釉，清润安静如宋瓷。' },
    },
  },
  {
    id: 'palace-gold', group: 'warm', tags: ['cinnabar', 'imperial', 'lacquer', 'gold', '故宫', '朱墙', '鎏金'],
    light: {
      bg: '#F8F0DE', surface: '#FDF8EC', raised: '#F0E2C4', overlay: '#FFFCF4', rail: '#EED9BE',
      border: '#D6BE94', edge: '#A0814A', ink: '#32190F', muted: '#6A4530', accent: '#9B2A22',
      success: '#2C6440', warn: '#805107', error: '#AE1F3D',
    },
    dark: {
      bg: '#260F11', surface: '#341719', raised: '#482225', overlay: '#52292B', rail: '#1E0A0C',
      border: '#6C3B39', edge: '#AE7657', ink: '#FBEBD6', muted: '#DDB9A2', accent: '#F4C552',
      success: '#95D09A', warn: '#FFB770', error: '#FF9A95',
    },
    copy: {
      en: { name: 'Palace Gold', description: 'Vermilion walls by day, gilded eaves over crimson lacquer by night.' },
      zh: { name: '朱墙金瓦', description: '白天是朱红宫墙，入夜是绛漆上的一线鎏金。' },
    },
  },
  {
    id: 'navy-brass', group: 'studio', tags: ['navy', 'brass', 'nautical', 'library', '藏蓝', '黄铜', '航海'],
    light: {
      bg: '#EDF1F7', surface: '#F8FAFD', raised: '#DEE5F0', overlay: '#FCFDFF', rail: '#D5DEEC',
      border: '#B4C1D6', edge: '#7487A6', ink: '#131F36', muted: '#47566F', accent: '#1F3F7C',
      success: '#1D6749', warn: '#7A5410', error: '#A72E3C',
    },
    dark: {
      bg: '#0D1526', surface: '#151F34', raised: '#202D47', overlay: '#27354F', rail: '#0A101E',
      border: '#3A4A68', edge: '#7285A8', ink: '#ECF1FA', muted: '#AFBCD4', accent: '#E6BD67',
      success: '#7FD3A4', warn: '#FFB37A', error: '#FF959C',
    },
    copy: {
      en: { name: 'Navy & Brass', description: 'Crisp naval blues with the warm glint of polished brass.' },
      zh: { name: '藏蓝黄铜', description: '利落的藏蓝打底，深色里透出黄铜的暖光。' },
    },
  },
  {
    id: 'cherry-cola', group: 'expressive', tags: ['cherry', 'cola', 'diner', 'retro', '樱桃', '可乐', '复古'],
    light: {
      bg: '#FBEDEE', surface: '#FFF7F7', raised: '#F3DADD', overlay: '#FFFBFB', rail: '#F0D0D4',
      border: '#DAB0B6', edge: '#A56F79', ink: '#34151C', muted: '#6E414B', accent: '#A11C41',
      success: '#266545', warn: '#7E500E', error: '#A5311C',
    },
    dark: {
      bg: '#1F0E12', surface: '#2B151A', raised: '#3C2026', overlay: '#45262D', rail: '#180A0D',
      border: '#5C343C', edge: '#A0646F', ink: '#FBE9EB', muted: '#D8B1B8', accent: '#FF7D93',
      success: '#8FD3A0', warn: '#F4C56C', error: '#FFA078',
    },
    copy: {
      en: { name: 'Cherry Cola', description: 'Soda-shop pinks that settle into a dark, fizzy cherry red.' },
      zh: { name: '樱桃可乐', description: '汽水店的浅粉，沉进冒着气泡的樱桃深红。' },
    },
  },
  {
    id: 'lemon-soda', group: 'expressive', tags: ['lemon', 'citrus', 'olive', 'fresh', '柠檬', '汽水', '清爽'],
    light: {
      bg: '#FBF8DF', surface: '#FFFDF0', raised: '#F2EDBF', overlay: '#FFFEF7', rail: '#EDE8AF',
      border: '#CFC985', edge: '#8C8640', ink: '#28280F', muted: '#57562B', accent: '#5C5B07',
      success: '#1E6843', warn: '#865006', error: '#A93329',
    },
    dark: {
      bg: '#17180E', surface: '#212316', raised: '#2F3220', overlay: '#373A26', rail: '#11120A',
      border: '#4A4E32', edge: '#868B5C', ink: '#F7F7E2', muted: '#C6C8A6', accent: '#ECE75F',
      success: '#86D898', warn: '#FFBE6B', error: '#FF9A8C',
    },
    copy: {
      en: { name: 'Lemon Soda', description: 'Citrus paper and olive ink, with neon lemon after dark.' },
      zh: { name: '柠檬汽水', description: '柠檬黄的纸配橄榄绿的墨，入夜亮起荧光柠檬。' },
    },
  },
  {
    id: 'synthwave', group: 'expressive', tags: ['vaporwave', 'fuchsia', '80s', 'retro', '蒸汽波', '品红', '八十年代'],
    light: {
      bg: '#F8EBF9', surface: '#FDF6FE', raised: '#EDD9F1', overlay: '#FFFBFF', rail: '#E8CFEE',
      border: '#CFADD8', edge: '#966EA3', ink: '#2A1335', muted: '#5F3F6C', accent: '#8D1F8F',
      success: '#19674F', warn: '#7D5210', error: '#AD2448',
    },
    dark: {
      bg: '#1A0F31', surface: '#251742', raised: '#342358', overlay: '#3D2A64', rail: '#130A26',
      border: '#523C7C', edge: '#8E72C0', ink: '#F6ECFF', muted: '#CBB6E6', accent: '#FF7FE9',
      success: '#74E0B8', warn: '#FFC86B', error: '#FF8FA0',
    },
    copy: {
      en: { name: 'Synthwave', description: 'Fuchsia sunsets over an ultraviolet grid from 1985.' },
      zh: { name: '蒸汽波', description: '品红落日坠入 1985 年的紫外线网格。' },
    },
  },
  {
    id: 'coral-reef', group: 'cool', tags: ['coral', 'lagoon', 'teal', 'ocean', '珊瑚', '泻湖', '海水'],
    light: {
      bg: '#E5F3F2', surface: '#F3FAF9', raised: '#D3E8E6', overlay: '#F9FDFC', rail: '#C9E2E0',
      border: '#A3C7C4', edge: '#5F918D', ink: '#0F2C2E', muted: '#3D5F60', accent: '#A23A28',
      success: '#17684A', warn: '#765407', error: '#A32A4B',
    },
    dark: {
      bg: '#0C2127', surface: '#132D34', raised: '#1D3D45', overlay: '#24464E', rail: '#08191E',
      border: '#335861', edge: '#6A98A0', ink: '#E6F6F6', muted: '#A9CACD', accent: '#FF9F8A',
      success: '#7FD9AD', warn: '#F3CB74', error: '#FF98B0',
    },
    copy: {
      en: { name: 'Coral Reef', description: 'Lagoon teal set off by living coral, from shallows to deep.' },
      zh: { name: '珊瑚礁', description: '泻湖青绿衬着鲜活珊瑚，由浅滩潜入深海。' },
    },
  },
  ...FESTIVAL_PRESETS,
];
