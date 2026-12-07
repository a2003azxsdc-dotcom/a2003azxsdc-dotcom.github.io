const TW_CITIES = [
  ['臺北市', 'Taipei City'], ['新北市', 'New Taipei City'], ['桃園市', 'Taoyuan City'],
  ['臺中市', 'Taichung City'], ['臺南市', 'Tainan City'], ['高雄市', 'Kaohsiung City'],
  ['基隆市', 'Keelung City'], ['新竹市', 'Hsinchu City'], ['嘉義市', 'Chiayi City'],
  ['新竹縣', 'Hsinchu County'], ['苗栗縣', 'Miaoli County'], ['彰化縣', 'Changhua County'],
  ['南投縣', 'Nantou County'], ['雲林縣', 'Yunlin County'], ['嘉義縣', 'Chiayi County'],
  ['屏東縣', 'Pingtung County'], ['宜蘭縣', 'Yilan County'], ['花蓮縣', 'Hualien County'],
  ['臺東縣', 'Taitung County'], ['澎湖縣', 'Penghu County'], ['金門縣', 'Kinmen County'],
  ['連江縣', 'Lienchiang County']
];

const TW_DISTRICTS = {
  '臺北市': ['中正 Zhongzheng', '大同 Datong', '中山 Zhongshan', '松山 Songshan', '大安 Da\'an', '萬華 Wanhua', '信義 Xinyi', '士林 Shilin', '北投 Beitou', '內湖 Neihu', '南港 Nangang', '文山 Wenshan'],
  '新北市': ['板橋 Banqiao', '三重 Sanchong', '中和 Zhonghe', '永和 Yonghe', '新莊 Xinzhuang', '新店 Xindian', '樹林 Shulin', '鶯歌 Yingge', '三峽 Sanxia', '淡水 Tamsui', '汐止 Xizhi', '瑞芳 Ruifang', '土城 Tucheng', '蘆洲 Luzhou', '五股 Wugu', '泰山 Taishan', '林口 Linkou', '深坑 Shenkeng', '石碇 Shiding', '坪林 Pinglin', '三芝 Sanzhi', '石門 Shimen', '八里 Bali', '平溪 Pingxi', '雙溪 Shuangxi', '貢寮 Gongliao', '金山 Jinshan', '萬里 Wanli', '烏來 Wulai'],
  '桃園市': ['桃園 Taoyuan', '中壢 Zhongli', '平鎮 Pingzhen', '八德 Bade', '楊梅 Yangmei', '蘆竹 Luzhu', '大溪 Daxi', '龍潭 Longtan', '龜山 Guishan', '大園 Dayuan', '觀音 Guanyin', '新屋 Xinwu', '復興 Fuxing'],
  '臺中市': ['中區 Central', '東區 East', '南區 South', '西區 West', '北區 North', '西屯 Xitun', '南屯 Nantun', '北屯 Beitun', '豐原 Fengyuan', '大里 Dali', '太平 Taiping', '清水 Qingshui', '沙鹿 Shalu', '大甲 Dajia', '東勢 Dongshi', '梧棲 Wuqi', '烏日 Wuri', '神岡 Shengang', '大肚 Dadu', '大雅 Daya', '后里 Houli', '霧峰 Wufeng', '潭子 Tanzi', '龍井 Longjing', '外埔 Waipu', '和平 Heping', '石岡 Shigang', '大安 Da\'an', '新社 Xinshe'],
  '臺南市': ['中西 West Central', '東 East', '南 South', '北 North', '安平 Anping', '安南 Annan', '永康 Yongkang', '歸仁 Guiren', '新化 Xinhua', '左鎮 Zuozhen', '玉井 Yujing', '楠西 Nanxi', '南化 Nanhua', '仁德 Rende', '關廟 Guanmiao', '龍崎 Longqi', '官田 Guantian', '麻豆 Madou', '佳里 Jiali', '西港 Xigang', '七股 Qigu', '將軍 Jiangjun', '學甲 Xuejia', '北門 Beimen', '新營 Xinying', '後壁 Houbi', '白河 Baihe', '東山 Dongshan', '六甲 Liujia', '下營 Xiaying', '柳營 Liuying', '鹽水 Yanshui', '善化 Shanhua', '大內 Danei', '山上 Shanshang', '新市 Xinshi', '安定 Anding'],
  '高雄市': ['新興 Xinxing', '前金 Qianjin', '苓雅 Lingya', '鹽埕 Yancheng', '鼓山 Gushan', '旗津 Qijin', '前鎮 Qianzhen', '三民 Sanmin', '楠梓 Nanzi', '小港 Xiaogang', '左營 Zuoying', '仁武 Renwu', '大社 Dashe', '岡山 Gangshan', '路竹 Luzhu', '阿蓮 Alian', '田寮 Tianliao', '燕巢 Yanchao', '橋頭 Qiaotou', '梓官 Ziguan', '彌陀 Mituo', '永安 Yong\'an', '湖內 Hunei', '鳳山 Fengshan', '大寮 Daliao', '林園 Linyuan', '鳥松 Niaosong', '大樹 Dashu', '旗山 Qishan', '美濃 Meinong', '六龜 Liugui', '內門 Neimen', '杉林 Shanlin', '甲仙 Jiaxian', '桃源 Taoyuan', '那瑪夏 Namasia', '茂林 Maolin', '茄萣 Qieding']
};

const JP_PREFS = [
  ['北海道', 'Hokkaido'], ['青森県', 'Aomori'], ['岩手県', 'Iwate'], ['宮城県', 'Miyagi'],
  ['秋田県', 'Akita'], ['山形県', 'Yamagata'], ['福島県', 'Fukushima'], ['茨城県', 'Ibaraki'],
  ['栃木県', 'Tochigi'], ['群馬県', 'Gunma'], ['埼玉県', 'Saitama'], ['千葉県', 'Chiba'],
  ['東京都', 'Tokyo'], ['神奈川県', 'Kanagawa'], ['新潟県', 'Niigata'], ['富山県', 'Toyama'],
  ['石川県', 'Ishikawa'], ['福井県', 'Fukui'], ['山梨県', 'Yamanashi'], ['長野県', 'Nagano'],
  ['岐阜県', 'Gifu'], ['静岡県', 'Shizuoka'], ['愛知県', 'Aichi'], ['三重県', 'Mie'],
  ['滋賀県', 'Shiga'], ['京都府', 'Kyoto'], ['大阪府', 'Osaka'], ['兵庫県', 'Hyogo'],
  ['奈良県', 'Nara'], ['和歌山県', 'Wakayama'], ['鳥取県', 'Tottori'], ['島根県', 'Shimane'],
  ['岡山県', 'Okayama'], ['広島県', 'Hiroshima'], ['山口県', 'Yamaguchi'], ['徳島県', 'Tokushima'],
  ['香川県', 'Kagawa'], ['愛媛県', 'Ehime'], ['高知県', 'Kochi'], ['福岡県', 'Fukuoka'],
  ['佐賀県', 'Saga'], ['長崎県', 'Nagasaki'], ['熊本県', 'Kumamoto'], ['大分県', 'Oita'],
  ['宮崎県', 'Miyazaki'], ['鹿児島県', 'Kagoshima'], ['沖縄県', 'Okinawa']
];

const CN_PROVINCES = [
  ['北京市', 'Beijing'], ['天津市', 'Tianjin'], ['上海市', 'Shanghai'], ['重慶市', 'Chongqing'],
  ['河北省', 'Hebei'], ['山西省', 'Shanxi'], ['遼寧省', 'Liaoning'], ['吉林省', 'Jilin'],
  ['黑龍江省', 'Heilongjiang'], ['江蘇省', 'Jiangsu'], ['浙江省', 'Zhejiang'], ['安徽省', 'Anhui'],
  ['福建省', 'Fujian'], ['江西省', 'Jiangxi'], ['山東省', 'Shandong'], ['河南省', 'Henan'],
  ['湖北省', 'Hubei'], ['湖南省', 'Hunan'], ['廣東省', 'Guangdong'], ['海南省', 'Hainan'],
  ['四川省', 'Sichuan'], ['貴州省', 'Guizhou'], ['雲南省', 'Yunnan'], ['陝西省', 'Shaanxi'],
  ['甘肅省', 'Gansu'], ['青海省', 'Qinghai'], ['內蒙古自治區', 'Inner Mongolia'],
  ['廣西壯族自治區', 'Guangxi'], ['西藏自治區', 'Tibet'], ['寧夏回族自治區', 'Ningxia'],
  ['新疆維吾爾自治區', 'Xinjiang'], ['香港特別行政區', 'Hong Kong'], ['澳門特別行政區', 'Macao'],
  ['臺灣省', 'Taiwan']
];

const HANGUL_CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const HANGUL_JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const HANGUL_JONG = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 'h'];

const KANA = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o',
  カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
  サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so',
  タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to',
  ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho',
  マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
  ヤ: 'ya', ユ: 'yu', ヨ: 'yo', ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro',
  ワ: 'wa', ヲ: 'o', ン: 'n',
  ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go',
  ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo',
  ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do',
  バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po',
  ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o', ャ: 'ya', ュ: 'yu', ョ: 'yo', ッ: 'tsu', ー: ''
};

function hasCjk(value) {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(String(value || ''));
}

function hasHan(value) {
  return /[\u3400-\u9fff]/.test(String(value || ''));
}

function clean(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function joinParts(parts) {
  return parts.map(clean).filter(Boolean).join(', ').replace(/\s+,/g, ',').replace(/,{2,}/g, ',');
}

export function hangulToRoman(text) {
  let out = '';
  const chars = [...String(text || '')];
  for (let i = 0; i < chars.length; i += 1) {
    const code = chars[i].codePointAt(0);
    if (code < 0xac00 || code > 0xd7a3) {
      out += chars[i];
      continue;
    }
    const syllable = code - 0xac00;
    const cho = Math.floor(syllable / 588);
    const jung = Math.floor((syllable % 588) / 28);
    let jong = syllable % 28;
    const next = chars[i + 1] ? chars[i + 1].codePointAt(0) : 0;
    const nextHangul = next >= 0xac00 && next <= 0xd7a3;
    const nextCho = nextHangul ? Math.floor((next - 0xac00) / 588) : -1;
    if (nextHangul && nextCho === 11 && [1, 7, 17].includes(jong)) {
      jong = { 1: -1, 7: -2, 17: -3 }[jong];
    }
    let lead = HANGUL_CHO[cho];
    let tail = jong < 0 ? { '-1': 'g', '-2': 'd', '-3': 'b' }[String(jong)] : HANGUL_JONG[jong];
    if (lead === 'r' && /[aeiou]$/.test(out)) lead = 'r';
    if (tail === 'l' && nextHangul && nextCho === 11) tail = 'r';
    out += `${lead}${HANGUL_JUNG[jung]}${tail}`;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function toKatakana(text) {
  return [...String(text || '')].map((ch) => {
    const code = ch.codePointAt(0);
    if (code >= 0x3041 && code <= 0x3096) return String.fromCodePoint(code + 0x60);
    return ch;
  }).join('');
}

export function kanaToHepburn(text) {
  const src = toKatakana(text);
  let out = '';
  let kanji = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    const next = src[i + 1] || '';
    if (ch === 'ッ') {
      const nxt = KANA[next] || '';
      const consonant = nxt.startsWith('ch') ? 't' : nxt[0];
      if (consonant && /[a-z]/.test(consonant)) out += consonant;
      continue;
    }
    if ((next === 'ャ' || next === 'ュ' || next === 'ョ') && KANA[ch]) {
      const base = KANA[ch];
      const y = { 'ャ': 'ya', 'ュ': 'yu', 'ョ': 'yo' }[next];
      const head = base.endsWith('i') ? base.slice(0, -1) : base;
      const mapped = head === 'sh' ? `sh${y.slice(1)}` : head === 'ch' ? `ch${y.slice(1)}` : head === 'j' ? `j${y.slice(1)}` : `${head}${y}`;
      out += mapped;
      i += 1;
      continue;
    }
    if (KANA[ch] != null) {
      let piece = KANA[ch];
      if (ch === 'ン') {
        const nxt = KANA[next] || '';
        piece = /^[bmp]/.test(nxt) ? 'm' : 'n';
        if (/^[aeiouy]/.test(nxt)) piece = "n'";
      }
      if (ch === 'ウ' && /o$/.test(out)) continue;
      out += piece;
      continue;
    }
    if (/[\u4e00-\u9fff]/.test(ch)) kanji = true;
    out += ch;
  }
  out = out.replace(/oo/g, 'o').replace(/\s+/g, ' ').trim();
  return { text: out, kanji };
}

function titleLatin(value) {
  return clean(value).replace(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g, (word) => {
    if (word === word.toUpperCase() && word.length <= 3) return word;
    return word[0].toUpperCase() + word.slice(1).toLowerCase();
  });
}

function localizeFree(value, mode) {
  const text = clean(value);
  if (!text) return { text: '', warn: false };
  if (mode === 'ko') return { text: titleLatin(hangulToRoman(text)), warn: hasHan(text) };
  if (mode === 'ja') {
    const converted = kanaToHepburn(text);
    return { text: titleLatin(converted.text), warn: converted.kanji || hasHan(text) };
  }
  return { text, warn: hasCjk(text) };
}

let pinyinMap = {};

export function setPinyinMap(map) {
  pinyinMap = map || {};
}

const HAN_SUFFIXES = [
  ['特別行政區', ' SAR'], ['特别行政区', ' SAR'],
  ['自治區', ''], ['自治区', ''],
  ['大道', ' Blvd.'], ['胡同', ' Hutong'],
  ['省', ' Province'], ['市', ' City'],
  ['區', ' District'], ['区', ' District'],
  ['縣', ' County'], ['县', ' County'],
  ['路', ' Rd.'], ['街', ' St.'],
  ['巷', ' Ln.'], ['弄', ' Aly.'],
  ['號', ''], ['号', ''],
  ['樓', ' F'], ['楼', ' F'],
  ['段', ' Sec.']
];

const CN_DIGITS = { 〇: '0', 零: '0', 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9', 十: '10' };

function applyHanAddress(raw) {
  let text = clean(raw);
  if (!text) return { text: '', warn: false };
  let warn = false;
  HAN_SUFFIXES.forEach(([han, en]) => {
    text = text.split(han).join(en);
  });
  let out = '';
  for (const ch of text) {
    if (pinyinMap[ch]) out += pinyinMap[ch];
    else if (CN_DIGITS[ch]) out += CN_DIGITS[ch];
    else if (/[\u3400-\u9fff]/.test(ch)) {
      warn = true;
      out += ch;
    } else out += ch;
  }
  const titled = out.replace(/[A-Za-z]+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1));
  return { text: titled.replace(/\s+/g, ' ').trim(), warn };
}

function districtEnglish(token) {
  const text = clean(token);
  if (!text) return { text: '', warn: false };
  const latin = text.replace(/^[\u3400-\u9fff\u30a0-\u30ff\u3040-\u309f'’\-]+\s*/, '');
  const picked = latin && latin !== text ? latin : text;
  return { text: picked.replace(/District$/i, '').trim(), warn: hasCjk(picked) };
}

export function addressCatalog() {
  return {
    twCities: TW_CITIES,
    twDistricts: Object.fromEntries(Object.entries(TW_DISTRICTS).map(([city, rows]) => [city, rows.filter((row) => !row.includes('skip'))])),
    jpPrefs: JP_PREFS,
    cnProvinces: CN_PROVINCES
  };
}

function zhInt(token) {
  if (/^\d+$/.test(token)) return token;
  const map = { 零: 0, 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (token === '十') return '10';
  const ten = token.indexOf('十');
  if (ten >= 0) {
    const left = ten === 0 ? 1 : (map[token[ten - 1]] ?? 0);
    const right = token[ten + 1] ? (map[token[ten + 1]] ?? 0) : 0;
    return String(left * 10 + right);
  }
  if (token.length === 1 && map[token] != null) return String(map[token]);
  return token;
}

function pinyinWord(han) {
  let out = '';
  let warn = false;
  for (const ch of han) {
    if (pinyinMap[ch]) out += pinyinMap[ch];
    else if (/[\u3400-\u9fff]/.test(ch)) {
      warn = true;
      out += ch;
    } else out += ch;
  }
  if (!out) return { text: '', warn };
  return { text: out.charAt(0).toUpperCase() + out.slice(1), warn };
}

export function parseTaiwanAddress(raw) {
  let text = String(raw || '').replace(/\s+/g, '');
  const warnings = [];
  let postal = '';
  const lead = text.match(/^(\d{3,6})/);
  if (lead) {
    postal = lead[1].slice(0, 3);
    text = text.slice(lead[1].length);
  }
  text = text.replace(/^(台灣|臺灣|台湾)/, '');
  let city = null;
  for (const row of TW_CITIES) {
    const forms = [row[0], row[0].replace(/臺/g, '台'), row[0].replace(/台/g, '臺')];
    const hit = forms.find((form) => text.startsWith(form));
    if (hit) {
      city = row;
      text = text.slice(hit.length);
      break;
    }
  }
  if (!city) warnings.push('city');
  let districtEn = '';
  if (city) {
    const rows = (TW_DISTRICTS[city[0]] || []).map((row) => {
      const zh = row.split(' ')[0];
      return { zh, en: row.slice(zh.length).trim() };
    }).sort((a, b) => b.zh.length - a.zh.length);
    const found = rows.find((row) => text.startsWith(row.zh));
    if (found) {
      districtEn = found.en;
      text = text.slice(found.zh.length);
      if (!/[區区鄉鎮镇市]$/.test(found.zh)) text = text.replace(/^[區区鄉鎮镇市]/, '');
    } else {
      const loose = text.match(/^(.{1,5})[區区鄉鎮镇市]/);
      if (loose) {
        const name = pinyinWord(loose[1]);
        districtEn = name.text;
        if (name.warn) warnings.push('cjk');
        text = text.slice(loose[0].length);
      }
      warnings.push('district');
    }
  }
  let floor = '';
  let no = '';
  let alley = '';
  let lane = '';
  let section = '';
  const take = (re) => {
    const match = text.match(re);
    if (!match) return '';
    text = text.slice(0, match.index);
    return zhInt(match[1]);
  };
  floor = take(/(\d+|[〇零一二三四五六七八九十]+)[樓楼]$/);
  const noMatch = text.match(/(\d+|[〇零一二三四五六七八九十]+)(?:之(\d+))?[號号]$/);
  if (noMatch) {
    no = zhInt(noMatch[1]) + (noMatch[2] ? `-${noMatch[2]}` : '');
    text = text.slice(0, noMatch.index);
  }
  alley = take(/(\d+|[〇零一二三四五六七八九十]+)弄$/);
  lane = take(/(\d+|[〇零一二三四五六七八九十]+)巷$/);
  section = take(/(\d+|[〇零一二三四五六七八九十]+)段$/);
  let suffix = 'Rd.';
  if (text.endsWith('大道')) {
    suffix = 'Blvd.';
    text = text.slice(0, -2);
  } else if (text.endsWith('路')) text = text.slice(0, -1);
  else if (text.endsWith('街')) {
    suffix = 'St.';
    text = text.slice(0, -1);
  }
  const road = pinyinWord(text);
  if (road.warn) warnings.push('cjk');
  const parts = [];
  if (floor) parts.push(`Fl. ${floor}`);
  if (no) parts.push(`No. ${no}`);
  if (alley) parts.push(`Aly. ${alley}`);
  if (lane) parts.push(`Ln. ${lane}`);
  if (section) parts.push(`Sec. ${section}`);
  if (road.text) parts.push(`${road.text} ${suffix}`);
  if (districtEn) parts.push(`${districtEn} Dist.`);
  if (city) parts.push(city[1]);
  let english = parts.join(', ');
  if (postal) english = `${english} ${postal}`.trim();
  if (english) english += ', Taiwan';
  return { english: english.replace(/\s+,/g, ', ').replace(/ {2,}/g, ' ').trim(), warnings, postal };
}

export function convertAddress(lang, fields) {
  const f = fields || {};
  const warnings = [];
  let english = '';
  if (lang === 'zh-TW') {
    const city = TW_CITIES.find((row) => row[0] === f.city);
    const district = districtEnglish(f.district);
    const road = applyHanAddress(f.road || '');
    if (!city && f.city) warnings.push('city');
    if (district.warn || road.warn) warnings.push('cjk');
    const line = [
      f.room ? `Rm. ${clean(f.room)}` : '',
      f.floor ? `${clean(f.floor)}F` : '',
      f.number ? `No. ${clean(f.number)}` : '',
      f.alley ? `Aly. ${clean(f.alley)}` : '',
      f.lane ? `Ln. ${clean(f.lane)}` : '',
      f.section ? `Sec. ${clean(f.section)}` : '',
      road.text
    ].filter(Boolean).join(', ');
    english = joinParts([line, district.text ? `${district.text} Dist.` : '', city ? city[1] : '', clean(f.postal), 'Taiwan']);
  } else if (lang === 'zh-CN') {
    const province = CN_PROVINCES.find((row) => row[0] === f.province);
    const city = applyHanAddress(f.city || '');
    const district = applyHanAddress(f.district || '');
    const street = applyHanAddress(f.street || '');
    if (city.warn || district.warn || street.warn) warnings.push('cjk');
    const line = [f.room ? `Rm. ${clean(f.room)}` : '', f.number ? `No. ${clean(f.number)}` : '', street.text].filter(Boolean).join(', ');
    english = joinParts([line, district.text, city.text, province ? province[1] : '', clean(f.postal), 'China']);
  } else if (lang === 'ja') {
    const pref = JP_PREFS.find((row) => row[0] === f.prefecture);
    const city = localizeFree(f.city, 'ja');
    const town = localizeFree(f.town, 'ja');
    if (city.warn || town.warn) warnings.push('kanji');
    const block = [f.chome, f.ban, f.go].map(clean).filter(Boolean).join('-');
    english = joinParts([
      [block, town.text].filter(Boolean).join(' '),
      city.text,
      pref ? pref[1] : '',
      clean(f.postal),
      'Japan'
    ]);
  } else if (lang === 'ko') {
    const bits = ['number', 'street', 'dong', 'gu', 'si', 'do'].map((key) => localizeFree(f[key], 'ko'));
    if (bits.some((bit) => bit.warn)) warnings.push('han');
    english = joinParts([...bits.map((bit) => bit.text), clean(f.postal), 'Republic of Korea']);
  } else {
    english = clean(f.line).replace(/\s+,/g, ',').replace(/,{2,}/g, ',');
    if (english && !/,\s*(Japan|Taiwan|Korea|China|Republic of Korea|[A-Za-z .]+)$/.test(english) && f.country) {
      english = `${english}, ${clean(f.country)}`;
    }
    if (hasCjk(english)) warnings.push('cjk');
  }
  return { english: english.replace(/\s+,/g, ',').replace(/,\s*,/g, ', ').trim(), warnings };
}
