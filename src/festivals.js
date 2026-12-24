// The festival collection, in calendar order from Christmas. `when` is either a fixed
// month and day or a list of published start dates; `days` is how long it is observed.
// Lunar dates follow Beijing time: ICU's Chinese calendar puts the 2027 and 2030 new
// years one day off, because both new moons fall within minutes of midnight there.
// Eid uses the Umm al-Qura calendar and can shift by a day with local moon sighting.
export const FESTIVAL_PRESETS = [
  {
    id: 'christmas', group: 'festival', tags: ['xmas', 'noel', 'snow', 'pine', '圣诞节', '平安夜', '雪'],
    when: { month: 12, day: 24, days: 3 },
    light: {
      bg: '#F3F5FA', surface: '#F9FAFD', raised: '#E5E9F4', overlay: '#FCFDFE', rail: '#DCE2F0',
      border: '#B6BFD6', edge: '#7C8BB0', ink: '#182440', muted: '#4D566D', accent: '#9C2B23',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#0C1730', surface: '#132140', raised: '#1C2D53', overlay: '#23355E', rail: '#080F22',
      border: '#34486F', edge: '#5C78AE', ink: '#EEF3FF', muted: '#BCC9E3', accent: '#FFC46B',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'White Christmas', description: 'A village under the aurora, one candlelit fir mirrored in the ice.' },
      zh: { name: '圣诞雪夜', description: '极光下的雪夜村庄，一树烛光倒映在冰湖上。' },
    },
  },
  {
    id: 'spring-festival-2027', group: 'festival', tags: ['spring festival', 'chinese new year', 'goat', 'sheep', 'tet', 'seollal', '春节', '羊年', '过年', '新年'],
    when: { dates: ['2027-02-06'], days: 15 },
    light: {
      bg: '#FDF2E1', surface: '#FEF9F0', raised: '#F9E3CB', overlay: '#FFFCF8', rail: '#F6D9BE',
      border: '#DEB192', edge: '#B9764F', ink: '#3B1410', muted: '#6A4942', accent: '#B01E1C',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#350B10', surface: '#451218', raised: '#581B22', overlay: '#642129', rail: '#26070B',
      border: '#75322E', edge: '#B5584C', ink: '#FFEEDB', muted: '#E6BBAA', accent: '#FFD067',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Lunar New Year 2027', description: 'Year of the Goat: a gilt-horned goat on the summit, a gold-leaf moon, and plum blossom.' },
      zh: { name: '丁未新春', description: '2027 丁未羊年：金羊立于山巅，鎏金圆月映着梅枝。' },
    },
  },
  {
    id: 'lantern-festival', group: 'festival', tags: ['yuanxiao', 'tangyuan', 'lantern', '元宵节', '花灯', '汤圆'],
    when: { dates: ['2027-02-20', '2028-02-09', '2029-02-27', '2030-02-17'], days: 1 },
    light: {
      bg: '#FBEFE8', surface: '#FDF7F4', raised: '#F6E1D6', overlay: '#FEFBFA', rail: '#F3D8CB',
      border: '#D9B2A3', edge: '#B27A66', ink: '#381C1E', muted: '#674F4E', accent: '#A83A17',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#171433', surface: '#201D41', raised: '#2B2753', overlay: '#332F5D', rail: '#0F0D26',
      border: '#454074', edge: '#736CB4', ink: '#F4EEFF', muted: '#C8C2E6', accent: '#FFB765',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Lantern Festival', description: 'Sky lanterns rising past the eaves of a water town toward the full moon.' },
      zh: { name: '元宵灯会', description: '天灯越过水乡屋檐，升向一轮满月。' },
    },
  },
  {
    id: 'new-year', group: 'festival', tags: ['countdown', 'fireworks', 'champagne', 'midnight', '元旦', '跨年', '烟花'],
    when: { month: 12, day: 31, days: 2 },
    light: {
      bg: '#F8F4E8', surface: '#FCFAF4', raised: '#EFE8D5', overlay: '#FDFDFA', rail: '#EAE1C9',
      border: '#CCC09E', edge: '#A08E5E', ink: '#241F3A', muted: '#575264', accent: '#45389A',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#120F1E', surface: '#1C182C', raised: '#28233D', overlay: '#302B47', rail: '#0B0916',
      border: '#403A58', edge: '#6E6592', ink: '#F7F1E3', muted: '#C8C1C7', accent: '#F2D9A0',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'New Year’s Eve', description: 'Golden willow fireworks falling slowly into the bay.' },
      zh: { name: '跨年烟火', description: '金色垂柳烟花，缓缓落进海湾。' },
    },
  },
  {
    id: 'valentines-day', group: 'festival', tags: ['love', 'heart', 'rose', 'romance', '爱心', '玫瑰'],
    when: { month: 2, day: 14, days: 1 },
    light: {
      bg: '#FDF0F2', surface: '#FEF8F9', raised: '#F9E2E7', overlay: '#FFFCFC', rail: '#F6D9E1',
      border: '#DFB3C1', edge: '#BC7A92', ink: '#3A1428', muted: '#694958', accent: '#B21A48',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#2A1028', surface: '#391836', raised: '#4B2247', overlay: '#552A52', rail: '#1D0A1D',
      border: '#65365A', edge: '#9F5C8C', ink: '#FFECF4', muted: '#DEBBD1', accent: '#FF98B4',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Valentine’s Day', description: 'A blossoming tree in the shape of a heart, alone on its island.' },
      zh: { name: '情人节', description: '湖心小岛上，一棵开成心形的花树。' },
    },
  },
  {
    id: 'carnival', group: 'festival', tags: ['samba', 'brazil', 'confetti', 'mardi gras', '狂欢节', '桑巴', '巴西'],
    when: { dates: ['2027-02-05', '2028-02-25', '2029-02-09', '2030-03-01'], days: 5 },
    light: {
      bg: '#F9F1FB', surface: '#FCF8FD', raised: '#EFE0F4', overlay: '#FEFCFE', rail: '#E9D6F0',
      border: '#C9ACD6', edge: '#9A6DAF', ink: '#2C1140', muted: '#5D476D', accent: '#7B1FA2',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#24103E', surface: '#2F184D', raised: '#3C2160', overlay: '#45296A', rail: '#190A2D',
      border: '#57367B', edge: '#8A5CB8', ink: '#F9EEFF', muted: '#D3BCE7', accent: '#FFDC4E',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Rio Carnival', description: 'A gilded mask and a crown of peacock plumes against the violet night.' },
      zh: { name: '里约狂欢', description: '鎏金面具与孔雀羽冠，沉进紫色的夜。' },
    },
  },
  {
    id: 'holi', group: 'festival', tags: ['color', 'india', 'spring', 'gulal', '胡里节', '印度', '彩粉'],
    when: { dates: ['2027-03-22', '2028-03-11', '2029-03-01', '2030-03-20'], days: 1 },
    light: {
      bg: '#FEF7EC', surface: '#FFFBF6', raised: '#F9EBEC', overlay: '#FFFDFB', rail: '#F6E3EC',
      border: '#DEB8CC', edge: '#B9779B', ink: '#33152E', muted: '#644B5C', accent: '#B01270',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#13202F', surface: '#1B2B3D', raised: '#26394F', overlay: '#2E4259', rail: '#0C1622',
      border: '#375069', edge: '#5B7FA2', ink: '#F2F4FF', muted: '#BFCCDF', accent: '#FF8ACB',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Holi', description: 'The first handful of spring color: magenta, turmeric, and peacock blue.' },
      zh: { name: '洒红节', description: '春天的第一把彩粉：洋红、姜黄、孔雀蓝。' },
    },
  },
  {
    id: 'st-patricks-day', group: 'festival', tags: ['shamrock', 'ireland', 'irish', 'clover', '三叶草', '爱尔兰'],
    when: { month: 3, day: 17, days: 1 },
    light: {
      bg: '#EBF6E8', surface: '#F5FBF4', raised: '#DAEDD7', overlay: '#FBFDFA', rail: '#D0E8CC',
      border: '#A6C7A5', edge: '#66966A', ink: '#12301D', muted: '#46604E', accent: '#17683A',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#0A2516', surface: '#113521', raised: '#1A482E', overlay: '#215337', rail: '#06190E',
      border: '#2D5A3C', edge: '#4F8F62', ink: '#E9F8EA', muted: '#B5D4BC', accent: '#83E296',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'St. Patrick’s Day', description: 'Dew on the shamrocks, light coming through every vein.' },
      zh: { name: '圣帕特里克节', description: '沾着露水的三叶草，叶脉透出光来。' },
    },
  },
  {
    id: 'eid', group: 'festival', tags: ['eid al-fitr', 'eid al-adha', 'ramadan', 'crescent', '开斋节', '宰牲节', '古尔邦节', '新月'],
    when: { dates: ['2027-03-09', '2027-05-16', '2028-02-26', '2028-05-05', '2029-02-14', '2029-04-24', '2030-02-04', '2030-04-13'], days: 3, sighted: true },
    light: {
      bg: '#F0F6F3', surface: '#F8FBF9', raised: '#E1EDE8', overlay: '#FCFDFC', rail: '#D7E8E1',
      border: '#ACC8BF', edge: '#6B988B', ink: '#10302A', muted: '#46605A', accent: '#0E6553',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#081F26', surface: '#0E2D37', raised: '#173E4A', overlay: '#1D4956', rail: '#05151A',
      border: '#2A555A', edge: '#4C8A8E', ink: '#EAF7F4', muted: '#B4D2D1', accent: '#80E0C6',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Eid', description: 'A crescent and pierced brass lanterns for Eid al-Fitr and Eid al-Adha.' },
      zh: { name: '尔德节', description: '新月与镂空铜灯，迎接开斋节和宰牲节。' },
    },
  },
  {
    id: 'nowruz', group: 'festival', tags: ['persian new year', 'iran', 'equinox', 'spring', '纳吾肉孜', '春分', '波斯新年'],
    when: { month: 3, day: 20, days: 2 },
    light: {
      bg: '#F5F8E8', surface: '#FAFCF4', raised: '#EAF1D4', overlay: '#FDFDFA', rail: '#E3ECC8',
      border: '#BFCC9D', edge: '#8A9C5C', ink: '#26301A', muted: '#58604B', accent: '#456E17',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#10262D', surface: '#18333C', raised: '#22434E', overlay: '#294D58', rail: '#0A1A20',
      border: '#355962', edge: '#5A8C96', ink: '#EFF7F0', muted: '#BCD3D1', accent: '#B8E07C',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Nowruz', description: 'A new year at the equinox: wheat sprouts, hyacinths, and goldfish before a turquoise niche.' },
      zh: { name: '诺鲁孜节', description: '春分新岁：青苗、风信子、金鱼与绿松石拱龛。' },
    },
  },
  {
    id: 'easter', group: 'festival', tags: ['egg', 'bunny', 'pastel', 'spring', '彩蛋', '兔子', '春天'],
    when: { dates: ['2027-03-28', '2028-04-16', '2029-04-01', '2030-04-21'], days: 2 },
    light: {
      bg: '#FDF6EB', surface: '#FEFBF5', raised: '#EEF0F2', overlay: '#FFFDFB', rail: '#E4ECF7',
      border: '#C1CADF', edge: '#8C97BC', ink: '#2F2540', muted: '#605769', accent: '#7C4597',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#241E34', surface: '#2F2841', raised: '#3C3451', overlay: '#443C5B', rail: '#1A1527',
      border: '#564B74', edge: '#8878B4', ink: '#F7F0FC', muted: '#D1C7E4', accent: '#F4BCE4',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Easter', description: 'Enamel eggs laced with gold among the flowers, and a porcelain rabbit keeping watch.' },
      zh: { name: '复活节', description: '金丝珐琅彩蛋散落花丛，瓷兔静坐其间。' },
    },
  },
  {
    id: 'songkran', group: 'festival', tags: ['thailand', 'water', 'splash', 'thai new year', '宋干节', '泰国', '泼水'],
    when: { month: 4, day: 13, days: 3 },
    light: {
      bg: '#E5F5FB', surface: '#F2FAFD', raised: '#D1EBF5', overlay: '#F9FDFE', rail: '#C5E5F1',
      border: '#9AC6D7', edge: '#5A97B0', ink: '#0E2C3A', muted: '#425C68', accent: '#07638A',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#07232F', surface: '#0D3140', raised: '#154154', overlay: '#1B4B60', rail: '#041821',
      border: '#27576A', edge: '#468BA5', ink: '#E7F6FC', muted: '#B0D2DE', accent: '#FFD965',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Songkran', description: 'A silver bowl of petals and cool water beneath golden shower blossoms.' },
      zh: { name: '泼水节', description: '银钵盛满花瓣与清水，金链花从枝头垂落。' },
    },
  },
  {
    id: 'vesak', group: 'festival', tags: ['lotus', 'buddha day', 'wesak', 'lantern', '浴佛节', '佛诞', '莲花'],
    when: { dates: ['2027-05-20', '2028-05-08', '2029-05-27', '2030-05-17'], days: 1 },
    light: {
      bg: '#FBF2EC', surface: '#FDF9F6', raised: '#F5E4E0', overlay: '#FEFCFB', rail: '#F1DBD9',
      border: '#D7B6B8', edge: '#B07E86', ink: '#371E2B', muted: '#665159', accent: '#A03A69',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#1D1A36', surface: '#272344', raised: '#332F54', overlay: '#3B375E', rail: '#141228',
      border: '#4D4673', edge: '#7C72B0', ink: '#F6F0FF', muted: '#CDC5E4', accent: '#FFCB94',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Vesak', description: 'Lotus in bloom as floating lanterns drift away under the moon.' },
      zh: { name: '卫塞节', description: '莲花初开，漂灯在月下的静水上远去。' },
    },
  },
  {
    id: 'dragon-boat', group: 'festival', tags: ['duanwu', 'zongzi', 'bamboo', 'river', '端午节', '粽子', '赛龙舟'],
    when: { dates: ['2027-06-09', '2028-05-28', '2029-06-16', '2030-06-05'], days: 1 },
    light: {
      bg: '#EFF5E4', surface: '#F7FAF2', raised: '#E0EBCF', overlay: '#FBFDF9', rail: '#D6E5C2',
      border: '#B0C498', edge: '#76935A', ink: '#1F2E16', muted: '#515E47', accent: '#9A3411',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#11261B', surface: '#1A3426', raised: '#244634', overlay: '#2C503D', rail: '#0A1A12',
      border: '#385B44', edge: '#5F8F6C', ink: '#EFF7E8', muted: '#BED4BE', accent: '#FFA778',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Dragon Boat', description: 'A vermilion dragon boat parting the mist between ink-wash peaks.' },
      zh: { name: '端午龙舟', description: '水墨山影间，一叶朱漆龙舟破开江雾。' },
    },
  },
  {
    id: 'midsummer', group: 'festival', tags: ['sweden', 'maypole', 'solstice', 'flower crown', '夏至', '瑞典', '花环'],
    when: { dates: ['2027-06-25', '2028-06-23', '2029-06-22', '2030-06-21'], days: 2 },
    light: {
      bg: '#EDF5F8', surface: '#F6FAFC', raised: '#DCEBF1', overlay: '#FBFDFD', rail: '#D2E5EC',
      border: '#A8C6D1', edge: '#6A97A8', ink: '#142C3A', muted: '#485C68', accent: '#1B5B8E',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#272643', surface: '#313050', raised: '#3E3C60', overlay: '#464569', rail: '#1C1B33',
      border: '#53527D', edge: '#7F7DB6', ink: '#F4F2FF', muted: '#CCCAE6', accent: '#FFE383',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Midsummer', description: 'Flower crowns, a maypole, and a sun that barely sets.' },
      zh: { name: '仲夏节', description: '花环、五月柱，和一整夜不落的太阳。' },
    },
  },
  {
    id: 'inti-raymi', group: 'festival', tags: ['peru', 'inca', 'andes', 'sun', '秘鲁', '印加', '安第斯'],
    when: { month: 6, day: 24, days: 1 },
    light: {
      bg: '#FCF1D6', surface: '#FEF8EB', raised: '#F5E3BA', overlay: '#FEFCF6', rail: '#F1DBA9',
      border: '#D6B87F', edge: '#AD8440', ink: '#3A2208', muted: '#695439', accent: '#984800',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#2D1809', surface: '#3E230F', raised: '#513018', overlay: '#5D381E', rail: '#1F1005',
      border: '#6B4522', edge: '#A8713A', ink: '#FFF0D8', muted: '#E1C5A2', accent: '#FFCB3D',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Inti Raymi', description: 'The Inca sun, beaten in gold, reborn above a sea of cloud.' },
      zh: { name: '太阳祭', description: '云海之上，印加人的金日轮在冬至重生。' },
    },
  },
  {
    id: 'qixi', group: 'festival', tags: ['tanabata', 'star festival', 'magpie', 'milky way', '七夕节', '乞巧', '银河', '牛郎织女'],
    when: { dates: ['2027-08-08', '2028-08-26', '2029-08-16', '2030-08-05'], days: 1 },
    light: {
      bg: '#F0EFFC', surface: '#F8F7FE', raised: '#E2E1F8', overlay: '#FCFBFE', rail: '#DAD8F5',
      border: '#B7B4E1', edge: '#827DC4', ink: '#1F1C45', muted: '#514F71', accent: '#5440AC',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#0F1136', surface: '#171945', raised: '#202358', overlay: '#272A63', rail: '#090B26',
      border: '#373C77', edge: '#5F66B8', ink: '#EFEFFF', muted: '#BEC0E7', accent: '#FFB6DC',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Qixi', description: 'Magpies arch across the Milky Way between two lovers on two summits.' },
      zh: { name: '七夕星桥', description: '喜鹊衔起银河，牛郎织女在两座山巅相望。' },
    },
  },
  {
    id: 'mid-autumn', group: 'festival', tags: ['moon', 'mooncake', 'chuseok', 'tsukimi', 'rabbit', '中秋节', '月饼', '玉兔', '桂花'],
    when: { dates: ['2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12'], days: 1 },
    light: {
      bg: '#F9F3E2', surface: '#FCF9F1', raised: '#F2E7CA', overlay: '#FEFCF9', rail: '#EDDFBC',
      border: '#D2BF93', edge: '#A98F55', ink: '#33270F', muted: '#635842', accent: '#825408',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#0F2437', surface: '#173046', raised: '#203E59', overlay: '#274764', rail: '#091828',
      border: '#355570', edge: '#5B85A8', ink: '#EEF4FA', muted: '#BCCEDE', accent: '#FFDE96',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Mid-Autumn Moon', description: 'The moon rises from the sea while a jade rabbit listens to the tide.' },
      zh: { name: '中秋月圆', description: '海上生明月，玉兔听潮，桂枝垂落。' },
    },
  },
  {
    id: 'diwali', group: 'festival', tags: ['deepavali', 'diya', 'rangoli', 'light', 'india', '屠妖节', '油灯', '印度'],
    when: { dates: ['2027-10-29', '2028-10-17', '2029-11-05', '2030-10-26'], days: 1 },
    light: {
      bg: '#FFF3E1', surface: '#FFF9F0', raised: '#FCE5C8', overlay: '#FFFCF8', rail: '#FADCB8',
      border: '#E3B88B', edge: '#C08347', ink: '#3D1A1E', muted: '#6C4E4D', accent: '#A63F08',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#300F27', surface: '#3F1734', raised: '#512144', overlay: '#5C284E', rail: '#22091B',
      border: '#6C335A', edge: '#A8568C', ink: '#FFEEF4', muted: '#E1BAD1', accent: '#FFC353',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Diwali', description: 'A rangoli of fresh petals ringed by oil lamps on the darkest night.' },
      zh: { name: '排灯节', description: '花瓣铺成兰果丽，一圈油灯照亮新月之夜。' },
    },
  },
  {
    id: 'halloween', group: 'festival', tags: ['pumpkin', 'spooky', 'bat', 'trick or treat', '万圣节', '南瓜', '蝙蝠'],
    when: { month: 10, day: 31, days: 1 },
    light: {
      bg: '#F8EFE4', surface: '#FCF7F2', raised: '#EFE1D0', overlay: '#FDFBF9', rail: '#EAD8C4',
      border: '#CEB49C', edge: '#A47F5F', ink: '#2B1A2C', muted: '#5C4D58', accent: '#9C4300',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#17111F', surface: '#221A2D', raised: '#30263D', overlay: '#392D47', rail: '#0F0A16',
      border: '#49385B', edge: '#7A5F96', ink: '#F6EEFA', muted: '#CCBDD8', accent: '#FF9F47',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Halloween', description: 'An amber moon behind the manor in the mist, and pumpkins up to no good.' },
      zh: { name: '万圣夜', description: '琥珀色的满月升在雾中庄园背后，南瓜灯不怀好意。' },
    },
  },
  {
    id: 'dia-de-muertos', group: 'festival', tags: ['day of the dead', 'mexico', 'marigold', 'papel picado', '墨西哥', '万寿菊', '寻梦'],
    when: { month: 11, day: 1, days: 2 },
    light: {
      bg: '#FDF0E0', surface: '#FEF8F0', raised: '#FAE2CC', overlay: '#FFFCF8', rail: '#F8D9C0',
      border: '#E0B596', edge: '#BC7E58', ink: '#351A2A', muted: '#654D56', accent: '#A5175F',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#10262E', surface: '#18333D', raised: '#22434F', overlay: '#294D59', rail: '#0A1A20',
      border: '#2F5762', edge: '#4E8896', ink: '#F0F8F8', muted: '#B9D2D7', accent: '#FFAE4A',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Día de Muertos', description: 'A marigold arch and a path of candles, lighting the way home.' },
      zh: { name: '亡灵节', description: '万寿菊拱门下烛光成路，为归来的人引航。' },
    },
  },
  {
    id: 'thanksgiving', group: 'festival', tags: ['turkey', 'harvest', 'maple', 'autumn', '火鸡', '丰收', '枫叶'],
    when: { dates: ['2027-11-25', '2028-11-23', '2029-11-22', '2030-11-28'], days: 1 },
    light: {
      bg: '#F8EFE1', surface: '#FCF7F0', raised: '#F0E0C8', overlay: '#FDFBF8', rail: '#EBD7B9',
      border: '#D0B592', edge: '#A78257', ink: '#35200F', muted: '#645241', accent: '#8D430E',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#251A10', surface: '#342518', raised: '#453323', overlay: '#4F3C2B', rail: '#1A1109',
      border: '#5C462D', edge: '#93724A', ink: '#F9EEDF', muted: '#D6C4AC', accent: '#F1AC69',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Thanksgiving', description: 'A long table under the golden maple, candles lit and seats waiting.' },
      zh: { name: '感恩节', description: '金枫树下一张长桌，烛光等着入座的人。' },
    },
  },
  {
    id: 'hanukkah', group: 'festival', tags: ['chanukah', 'menorah', 'dreidel', 'jewish', '犹太', '烛台'],
    when: { dates: ['2027-12-24', '2028-12-12', '2029-12-01', '2030-12-20'], days: 9 },
    light: {
      bg: '#EFF3FB', surface: '#F7F9FD', raised: '#DFE7F5', overlay: '#FBFCFE', rail: '#D5DFF2',
      border: '#ADBCDA', edge: '#7088B6', ink: '#14233F', muted: '#49556C', accent: '#1E4A9A',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#0B1B3B', surface: '#12254B', raised: '#1A315F', overlay: '#21396A', rail: '#07122A',
      border: '#304878', edge: '#5575B4', ink: '#EDF3FF', muted: '#B9C8E6', accent: '#AECBFF',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Hanukkah', description: 'A menorah in a snowy window, nine flames against the blue hour.' },
      zh: { name: '光明节', description: '雪窗前的烛台，九支烛光映着蓝调时分。' },
    },
  },
  {
    id: 'kwanzaa', group: 'festival', tags: ['kinara', 'harvest', 'african american', 'unity', '非裔', '烛光', '丰收'],
    when: { month: 12, day: 26, days: 7 },
    light: {
      bg: '#F7F1E2', surface: '#FBF8F1', raised: '#ECE3CC', overlay: '#FDFCF9', rail: '#E6DBBE',
      border: '#C8BB95', edge: '#9A8A58', ink: '#29220F', muted: '#5A5442', accent: '#971F1F',
      success: '#1E6A45', warn: '#7E5207', error: '#A9293A',
    },
    dark: {
      bg: '#1A170F', surface: '#282318', raised: '#383324', overlay: '#423C2C', rail: '#110F09',
      border: '#4D472F', edge: '#80764E', ink: '#F7F2E2', muted: '#CFC8B0', accent: '#8AD484',
      success: '#85D79F', warn: '#F3C46C', error: '#FF9A98',
    },
    copy: {
      en: { name: 'Kwanzaa', description: 'Seven candles in red, black, and green on carved wood before a low sun.' },
      zh: { name: '宽扎节', description: '木雕烛台上红、黑、绿七支烛光，身后落日正圆。' },
    },
  },
];

const DAY = 86400000;
const dayOf = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;

/** The current or next observance, or null once a list of published dates runs out. */
export function nextObservance(when, today = new Date()) {
  const now = dayOf(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const starts = when.dates
    ? when.dates.map(date => dayOf(...date.split('-').map(Number)))
    : [-1, 0, 1].map(offset => dayOf(today.getFullYear() + offset, when.month, when.day));
  const start = starts.find(day => day + when.days > now);
  if (start === undefined) return null;
  return { date: new Date(start * DAY), daysUntil: Math.max(0, start - now), active: start <= now };
}

/** Festivals from the nearest to the furthest; undated ones go last. */
export function upcomingFestivals(today = new Date()) {
  return FESTIVAL_PRESETS
    .map(preset => ({ preset, observance: nextObservance(preset.when, today) }))
    .sort((a, b) => (a.observance?.daysUntil ?? Infinity) - (b.observance?.daysUntil ?? Infinity) || Number(b.observance?.active ?? 0) - Number(a.observance?.active ?? 0));
}
