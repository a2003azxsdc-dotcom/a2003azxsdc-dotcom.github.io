/**
 * Taiwan Chinese Address -> Chunghwa Post (中華郵政) English Address Converter
 *
 * Example:
 * Input:  "110臺北市大安區信義路五段7號3樓"
 * Output: "Fl. 3, No. 7, Sec. 5, Xinyi Rd., Da'an Dist., Taipei City 110, Taiwan"
 *
 * Any segment not found in the official dictionary is romanized via fallback
 * and explicitly returned in `fallbackSegments` so the user can review & edit it.
 */

const CITIES = {
  '臺北市': 'Taipei City',
  '台北市': 'Taipei City',
  '新北市': 'New Taipei City',
  '桃園市': 'Taoyuan City',
  '臺中市': 'Taichung City',
  '台中市': 'Taichung City',
  '臺南市': 'Tainan City',
  '台南市': 'Tainan City',
  '高雄市': 'Kaohsiung City',
  '基隆市': 'Keelung City',
  '新竹市': 'Hsinchu City',
  '嘉義市': 'Chiayi City',
  '新竹縣': 'Hsinchu County',
  '苗栗縣': 'Miaoli County',
  '彰化縣': 'Changhua County',
  '南投縣': 'Nantou County',
  '雲林縣': 'Yunlin County',
  '嘉義縣': 'Chiayi County',
  '屏東縣': 'Pingtung County',
  '宜蘭縣': 'Yilan County',
  '花蓮縣': 'Hualien County',
  '臺東縣': 'Taitung County',
  '台東縣': 'Taitung County',
  '澎湖縣': 'Penghu County',
  '金門縣': 'Kinmen County',
  '連江縣': 'Lienchiang County'
};

// Official Chunghwa Post spellings for districts, townships & cities
const DISTRICTS = {
  // Taipei
  '中正區': 'Zhongzheng Dist.',
  '大同區': 'Datong Dist.',
  '中山區': 'Zhongshan Dist.',
  '松山區': 'Songshan Dist.',
  '大安區': "Da'an Dist.",
  '萬華區': 'Wanhua Dist.',
  '信義區': 'Xinyi Dist.',
  '士林區': 'Shilin Dist.',
  '北投區': 'Beitou Dist.',
  '內湖區': 'Neihu Dist.',
  '南港區': 'Nangang Dist.',
  '文山區': 'Wenshan Dist.',
  // New Taipei
  '板橋區': 'Banqiao Dist.',
  '三重區': 'Sanchong Dist.',
  '中和區': 'Zhonghe Dist.',
  '永和區': 'Yonghe Dist.',
  '新莊區': 'Xinzhuang Dist.',
  '新店區': 'Xindian Dist.',
  '樹林區': 'Shulin Dist.',
  '鶯歌區': 'Yingge Dist.',
  '三峽區': 'Sanxia Dist.',
  '淡水區': 'Tamsui Dist.',
  '汐止區': 'Xizhi Dist.',
  '瑞芳區': 'Ruifang Dist.',
  '土城區': 'Tucheng Dist.',
  '蘆洲區': 'Luzhou Dist.',
  '五股區': 'Wugu Dist.',
  '泰山區': 'Taishan Dist.',
  '林口區': 'Linkou Dist.',
  '深坑區': 'Shenkeng Dist.',
  '八里區': 'Bali Dist.',
  '金山區': 'Jinshan Dist.',
  '萬里區': 'Wanli Dist.',
  '烏來區': 'Wulai Dist.',
  // Keelung
  '仁愛區': "Ren'ai Dist.",
  '安樂區': 'Anle Dist.',
  '暖暖區': 'Nuannuan Dist.',
  '七堵區': 'Qidu Dist.',
  // Taoyuan
  '桃園區': 'Taoyuan Dist.',
  '中壢區': 'Zhongli Dist.',
  '大溪區': 'Daxi Dist.',
  '楊梅區': 'Yangmei Dist.',
  '蘆竹區': 'Luzhu Dist.',
  '大園區': 'Dayuan Dist.',
  '龜山區': 'Guishan Dist.',
  '八德區': 'Bade Dist.',
  '龍潭區': 'Longtan Dist.',
  '平鎮區': 'Pingzhen Dist.',
  '新屋區': 'Xinwu Dist.',
  '觀音區': 'Guanyin Dist.',
  '復興區': 'Fuxing Dist.',
  // Hsinchu
  '東區': 'East Dist.',
  '北區': 'North Dist.',
  '香山區': 'Xiangshan Dist.',
  '竹北市': 'Zhubei City',
  '竹東鎮': 'Zhudong Township',
  '新豐鄉': 'Xinfeng Township',
  '湖口鄉': 'Hukou Township',
  // Taichung
  '中區': 'Central Dist.',
  '南區': 'South Dist.',
  '西區': 'West Dist.',
  '西屯區': 'Xitun Dist.',
  '南屯區': 'Nantun Dist.',
  '北屯區': 'Beitun Dist.',
  '豐原區': 'Fengyuan Dist.',
  '大里區': 'Dali Dist.',
  '太平區': 'Taiping Dist.',
  '清水區': 'Qingshui Dist.',
  '沙鹿區': 'Shalu Dist.',
  '大甲區': 'Dajia Dist.',
  '烏日區': 'Wuri Dist.',
  '霧峰區': 'Wufeng Dist.',
  '潭子區': 'Tanzi Dist.',
  '大雅區': 'Daya Dist.',
  '龍井區': 'Longjing Dist.',
  // Tainan
  '中西區': 'West Central Dist.',
  '安平區': 'Anping Dist.',
  '安南區': 'Annan Dist.',
  '永康區': 'Yongkang Dist.',
  '歸仁區': 'Guiren Dist.',
  '新營區': 'Xinying Dist.',
  '善化區': 'Shanhua Dist.',
  '新市區': 'Xinshi Dist.',
  '仁德區': 'Rende Dist.',
  // Kaohsiung
  '新興區': 'Xinxing Dist.',
  '前金區': 'Qianjin Dist.',
  '苓雅區': 'Lingya Dist.',
  '鹽埕區': 'Yancheng Dist.',
  '鼓山區': 'Gushan Dist.',
  '旗津區': 'Qijin Dist.',
  '前鎮區': 'Qianzhen Dist.',
  '三民區': 'Sanmin Dist.',
  '楠梓區': 'Nanzi Dist.',
  '小港區': 'Xiaogang Dist.',
  '左營區': 'Zuoying Dist.',
  '仁武區': 'Renwu Dist.',
  '岡山區': 'Gangshan Dist.',
  '鳳山區': 'Fengshan Dist.',
  '大寮區': 'Daliao Dist.',
  '路竹區': 'Luzhu Dist.',
  // Other major cities/townships
  '彰化市': 'Changhua City',
  '員林市': 'Yuanlin City',
  '斗六市': 'Douliu City',
  '苗栗市': 'Miaoli City',
  '頭份市': 'Toufen City',
  '南投市': 'Nantou City',
  '草屯鎮': 'Caotun Township',
  '埔里鎮': 'Puli Township',
  '屏東市': 'Pingtung City',
  '宜蘭市': 'Yilan City',
  '羅東鎮': 'Luodong Township',
  '花蓮市': 'Hualien City',
  '吉安鄉': "Ji'an Township",
  '臺東市': 'Taitung City',
  '台東市': 'Taitung City',
  '馬公市': 'Magong City',
  '金城鎮': 'Jincheng Township'
};

// Official Chunghwa Post common road/boulevard names
const ROADS = {
  '信義路': 'Xinyi Rd.',
  '忠孝東路': 'Zhongxiao E. Rd.',
  '忠孝西路': 'Zhongxiao W. Rd.',
  '忠孝路': 'Zhongxiao Rd.',
  '仁愛路': "Ren'ai Rd.",
  '和平東路': 'Heping E. Rd.',
  '和平西路': 'Heping W. Rd.',
  '和平路': 'Heping Rd.',
  '南京東路': 'Nanjing E. Rd.',
  '南京西路': 'Nanjing W. Rd.',
  '民生東路': 'Minsheng E. Rd.',
  '民生西路': 'Minsheng W. Rd.',
  '民生路': 'Minsheng Rd.',
  '民權東路': 'Minquan E. Rd.',
  '民權西路': 'Minquan W. Rd.',
  '民權路': 'Minquan Rd.',
  '民族東路': 'Minzu E. Rd.',
  '民族西路': 'Minzu W. Rd.',
  '民族路': 'Minzu Rd.',
  '敦化南路': 'Dunhua S. Rd.',
  '敦化北路': 'Dunhua N. Rd.',
  '復興南路': 'Fuxing S. Rd.',
  '復興北路': 'Fuxing N. Rd.',
  '復興路': 'Fuxing Rd.',
  '建國南路': 'Jianguo S. Rd.',
  '建國北路': 'Jianguo N. Rd.',
  '建國路': 'Jianguo Rd.',
  '新生南路': 'Xinsheng S. Rd.',
  '新生北路': 'Xinsheng N. Rd.',
  '中山北路': 'Zhongshan N. Rd.',
  '中山南路': 'Zhongshan S. Rd.',
  '中山東路': 'Zhongshan E. Rd.',
  '中山西路': 'Zhongshan W. Rd.',
  '中山路': 'Zhongshan Rd.',
  '中正路': 'Zhongzheng Rd.',
  '中正東路': 'Zhongzheng E. Rd.',
  '中正西路': 'Zhongzheng W. Rd.',
  '中正南路': 'Zhongzheng S. Rd.',
  '中正北路': 'Zhongzheng N. Rd.',
  '中華路': 'Zhonghua Rd.',
  '承德路': 'Chengde Rd.',
  '羅斯福路': 'Roosevelt Rd.',
  '市民大道': 'Civic Blvd.',
  '臺灣大道': 'Taiwan Blvd.',
  '台灣大道': 'Taiwan Blvd.',
  '凱達格蘭大道': 'Ketagalan Blvd.',
  '光復南路': 'Guangfu S. Rd.',
  '光復北路': 'Guangfu N. Rd.',
  '光復路': 'Guangfu Rd.',
  '松仁路': 'Songren Rd.',
  '松壽路': 'Songshou Rd.',
  '松高路': 'Songgao Rd.',
  '松智路': 'Songzhi Rd.',
  '松江路': 'Songjiang Rd.',
  '基隆路': 'Keelung Rd.',
  '八德路': 'Bade Rd.',
  '長安東路': "Chang'an E. Rd.",
  '長安西路': "Chang'an W. Rd.",
  '長春路': 'Changchun Rd.',
  '重慶北路': 'Chongqing N. Rd.',
  '重慶南路': 'Chongqing S. Rd.',
  '延平北路': 'Yanping N. Rd.',
  '延平南路': 'Yanping S. Rd.',
  '館前路': 'Guanqian Rd.',
  '衡陽路': 'Hengyang Rd.',
  '內湖路': 'Neihu Rd.',
  '瑞光路': 'Ruiguang Rd.',
  '成功路': 'Chenggong Rd.',
  '文林路': 'Wenlin Rd.',
  '天母東路': 'Tianmu E. Rd.',
  '天母西路': 'Tianmu W. Rd.',
  '天母北路': 'Tianmu N. Rd.',
  '辛亥路': 'Xinhai Rd.',
  '木柵路': 'Muzha Rd.',
  '文化路': 'Wenhua Rd.',
  '縣民大道': 'Xianmin Blvd.',
  '中港路': 'Zhonggang Rd.',
  '公益路': 'Gongyi Rd.',
  '文心路': 'Wenxin Rd.',
  '五權西路': 'Wuquan W. Rd.',
  '五權路': 'Wuquan Rd.',
  '博愛路': "Bo'ai Rd.",
  '自由路': 'Ziyou Rd.',
  '三多路': 'Sanduo Rd.',
  '五福路': 'Wufu Rd.',
  '七賢路': 'Qixian Rd.',
  '九如路': 'Jiuru Rd.',
  '明誠路': 'Mingcheng Rd.',
  '林森北路': 'Linsen N. Rd.',
  '林森南路': 'Linsen S. Rd.',
  '林森路': 'Linsen Rd.',
  '大業路': 'Daye Rd.',
  '經國路': 'Jingguo Rd.',
  '大學路': 'Daxue Rd.',
  '西門路': 'Ximen Rd.',
  '東門路': 'Dongmen Rd.',
  '北門路': 'Beimen Rd.',
  '南門路': 'Nanmen Rd.',
  '永康街': 'Yongkang St.',
  '迪化街': 'Dihua St.',
  '西寧南路': 'Xining S. Rd.',
  '金山南路': 'Jinshan S. Rd.',
  '杭州南路': 'Hangzhou S. Rd.',
  '紹興南街': 'Shaoxing S. St.',
  '濟南路': 'Jinan Rd.',
  '徐州路': 'Xuzhou Rd.',
  '青島東路': 'Qingdao E. Rd.',
  '大安路': "Da'an Rd.",
  '安和路': 'Anhe Rd.',
  '通化街': 'Tonghua St.',
  '臨江街': 'Linjiang St.',
  '樂利路': 'Leli Rd.',
  '師大路': 'Shida Rd.',
  '汀州路': 'Tingzhou Rd.',
  '景美街': 'Jingmei St.',
  '興隆路': 'Xinglong Rd.',
  '莊敬路': 'Zhuangjing Rd.',
  '吳興街': 'Wuxing St.',
  '虎林街': 'Hulin St.',
  '永吉路': 'Yongji Rd.'
};

// Fallback Hanyu Pinyin table for common Traditional Chinese characters used in Taiwan addresses
const FALLBACK_CHAR_PINYIN = {
  '一': 'Yi', '二': 'Er', '三': 'San', '四': 'Si', '五': 'Wu', '六': 'Liu', '七': 'Qi', '八': 'Ba', '九': 'Jiu', '十': 'Shi',
  '大': 'Da', '小': 'Xiao', '中': 'Zhong', '東': 'Dong', '西': 'Xi', '南': 'Nan', '北': 'Bei', '上': 'Shang', '下': 'Xia',
  '新': 'Xin', '舊': 'Jiu', '老': 'Lao', '長': 'Chang', '永': 'Yong', '安': 'An', '平': 'Ping', '和': 'He', '民': 'Min',
  '國': 'Guo', '華': 'Hua', '仁': 'Ren', '愛': 'Ai', '信': 'Xin', '義': 'Yi', '忠': 'Zhong', '孝': 'Xiao', '禮': 'Li',
  '廉': 'Lian', '恥': 'Chi', '正': 'Zheng', '光': 'Guang', '復': 'Fu', '興': 'Xing', '建': 'Jian', '生': 'Sheng', '活': 'Huo',
  '明': 'Ming', '德': 'De', '智': 'Zhi', '慧': 'Hui', '文': 'Wen', '化': 'Hua', '武': 'Wu', '成': 'Cheng', '功': 'Gong',
  '自': 'Zi', '由': 'You', '博': 'Bo', '林': 'Lin', '森': 'Sen', '松': 'Song', '竹': 'Zhu', '梅': 'Mei', '蘭': 'Lan', '菊': 'Ju',
  '山': 'Shan', '水': 'Shui', '海': 'Hai', '河': 'He', '溪': 'Xi', '湖': 'Hu', '港': 'Gang', '灣': 'Wan', '洲': 'Zhou', '島': 'Dao',
  '田': 'Tian', '園': 'Yuan', '林': 'Lin', '木': 'Mu', '花': 'Hua', '草': 'Cao', '青': 'Qing', '紅': 'Hong', '白': 'Bai', '黑': 'Hei',
  '金': 'Jin', '銀': 'Yin', '玉': 'Yu', '寶': 'Bao', '龍': 'Long', '鳳': 'Feng', '虎': 'Hu', '獅': 'Shi', '馬': 'Ma', '牛': 'Niu',
  '天': 'Tian', '地': 'Di', '日': 'Ri', '月': 'Yue', '星': 'Xing', '雲': 'Yun', '風': 'Feng', '雨': 'Yu', '春': 'Chun', '夏': 'Xia',
  '秋': 'Qiu', '冬': 'Dong', '福': 'Fu', '祿': 'Lu', '壽': 'Shou', '喜': 'Xi', '吉': 'Ji', '祥': 'Xiang', '瑞': 'Rui', '豐': 'Feng',
  '富': 'Fu', '貴': 'Gui', '榮': 'Rong', '昌': 'Chang', '盛': 'Sheng', '隆': 'Long', '泰': 'Tai', '康': 'Kang', '寧': 'Ning', '順': 'Shun',
  '利': 'Li', '達': 'Da', '通': 'Tong', '進': 'Jin', '步': 'Bu', '高': 'Gao', '升': 'Sheng', '發': 'Fa', '財': 'Cai', '萬': 'Wan',
  '千': 'Qian', '百': 'Bai', '雙': 'Shuang', '連': 'Lian', '合': 'He', '同': 'Tong', '共': 'Gong', '公': 'Gong', '益': 'Yi', '群': 'Qun',
  '美': 'Mei', '麗': 'Li', '佳': 'Jia', '好': 'Hao', '樂': 'Le', '歡': 'Huan', '慶': 'Qing', '賀': 'He', '景': 'Jing', '觀': 'Guan',
  '陽': 'Yang', '朝': 'Chao', '清': 'Qing', '淨': 'Jing', '雅': 'Ya', '靜': 'Jing', '雅': 'Ya', '秀': 'Xiu', '英': 'Ying', '雄': 'Xiong',
  '豪': 'Hao', '傑': 'Jie', '賢': 'Xian', '聖': 'Sheng', '仙': 'Xian', '佛': 'Fo', '神': 'Shen', '慈': 'Ci', '悲': 'Bei', '善': 'Shan',
  '良': 'Liang', '誠': 'Cheng', '實': 'Shi', '敬': 'Jing', '崇': 'Chong', '尊': 'Zun', '貴': 'Gui', '重': 'Chong', '莊': 'Zhuang', '嚴': 'Yan',
  '學': 'Xue', '校': 'Xiao', '書': 'Shu', '院': 'Yuan', '館': 'Guan', '堂': 'Tang', '宮': 'Gong', '廟': 'Miao', '寺': 'Si', '橋': 'Qiao',
  '門': 'Men', '城': 'Cheng', '堡': 'Bao', '鎮': 'Zhen', '鄉': 'Xiang', '村': 'Cun', '里': 'Li', '社': 'She', '區': 'Qu', '府': 'Fu',
  '縣': 'Xian', '市': 'Shi', '省': 'Sheng', '站': 'Zhan', '前': 'Qian', '後': 'Hou', '左': 'Zuo', '右': 'You', '內': 'Nei', '外': 'Wai',
  '環': 'Huan', '球': 'Qiu', '世': 'Shi', '界': 'Jie', '宇': 'Yu', '宙': 'Zhou', '太': 'Tai', '空': 'Kong', '飛': 'Fei', '翔': 'Xiang',
  '工': 'Gong', '業': 'Ye', '商': 'Shang', '農': 'Nong', '漁': 'Yu', '牧': 'Mu', '科': 'Ke', '技': 'Ji', '創': 'Chuang', '意': 'Yi',
  '臺': 'Tai', '台': 'Tai', '桃': 'Tao', '基': 'Ji', '苗': 'Miao', '栗': 'Li', '彰': 'Zhang', '投': 'Tou', '嘉': 'Jia', '屏': 'Ping',
  '宜': 'Yi', '澎': 'Peng', '江': 'Jiang', '板': 'Ban', '蘆': 'Lu', '汐': 'Xi', '止': 'Zhi', '淡': 'Dan', '土': 'Tu', '樹': 'Shu',
  '鶯': 'Ying', '歌': 'Ge', '峽': 'Xia', '股': 'Gu', '口': 'Kou', '坑': 'Keng', '坪': 'Ping', '頂': 'Ding', '底': 'Di', '頭': 'Tou',
  '尾': 'Wei', '腳': 'Jiao', '埔': 'Pu', '寮': 'Liao', '厝': 'Cuo', '庄': 'Zhuang', '埤': 'Pi', '潭': 'Tan', '溝': 'Gou', '圳': 'Zhen',
  '坑': 'Keng', '嶺': 'Ling', '坡': 'Po', '岡': 'Gang', '崙': 'Lun', '岩': 'Yan', '石': 'Shi', '沙': 'Sha', '礁': 'Jiao', '岸': 'An',
  '濱': 'Bin', '邊': 'Bian', '角': 'Jiao', '尖': 'Jian', '圓': 'Yuan', '方': 'Fang', '直': 'Zhi', '橫': 'Heng', '斜': 'Xie', '彎': 'Wan',
  '承': 'Cheng', '敦': 'Dun', '瑞': 'Rui', '延': 'Yan', '吉': 'Ji', '吳': 'Wu', '陳': 'Chen', '王': 'Wang', '李': 'Li', '張': 'Zhang',
  '劉': 'Liu', '楊': 'Yang', '黃': 'Huang', '趙': 'Zhao', '周': 'Zhou', '徐': 'Xu', '孫': 'Sun', '馬': 'Ma', '朱': 'Zhu', '胡': 'Hu',
  '郭': 'Guo', '何': 'He', '羅': 'Luo', '鄭': 'Zheng', '梁': 'Liang', '謝': 'Xie', '宋': 'Song', '唐': 'Tang', '許': 'Xu', '韓': 'Han',
  '馮': 'Feng', '鄧': 'Deng', '曹': 'Cao', '彭': 'Peng', '曾': 'Zeng', '蕭': 'Xiao', '蔡': 'Cai', '潘': 'Pan', '袁': 'Yuan', '于': 'Yu',
  '余': 'Yu', '葉': 'Ye', '杜': 'Du', '蘇': 'Su', '魏': 'Wei', '程': 'Cheng', '呂': 'Lyu', '丁': 'Ding', '沈': 'Shen', '姚': 'Yao',
  '盧': 'Lu', '傅': 'Fu', '鍾': 'Zhong', '姜': 'Jiang', '崔': 'Cui', '譚': 'Tan', '廖': 'Liao', '范': 'Fan', '汪': 'Wang', '陸': 'Lu',
  '夏': 'Xia', '韋': 'Wei', '賈': 'Jia', '鄒': 'Zou', '熊': 'Xiong', '孟': 'Meng', '秦': 'Qin', '閻': 'Yan', '薛': 'Xue', '侯': 'Hou',
  '雷': 'Lei', '龍': 'Long', '段': 'Duan', '郝': 'Hao', '孔': 'Kong', '邵': 'Shao', '史': 'Shi', '毛': 'Mao', '常': 'Chang', '顧': 'Gu',
  '賴': 'Lai', '武': 'Wu', '康': 'Kang', '賀': 'He', '嚴': 'Yan', '尹': 'Yin', '錢': 'Qian', '施': 'Shi', '洪': 'Hong', '龔': 'Gong',
  '育': 'Yu', '才': 'Cai', '英': 'Ying', '才': 'Cai', '松': 'Song', '柏': 'Bai', '楓': 'Feng', '榕': 'Rong', '柳': 'Liu', '桂': 'Gui',
  '梧': 'Wu', '桐': 'Tong', '楠': 'Nan', '梓': 'Zi', '樟': 'Zhang', '椰': 'Ye', '蓮': 'Lian', '荷': 'He', '茉': 'Mo', '莉': 'Li',
  '芝': 'Zhi', '芝': 'Zhi', '蘭': 'Lan', '苓': 'Ling', '鹽': 'Yan', '埕': 'Cheng', '鼓': 'Gu', '旗': 'Qi', '津': 'Jin', '苓': 'Ling',
  '左': 'Zuo', '營': 'Ying', '屯': 'Tun', '豐': 'Feng', '原': 'Yuan', '潭': 'Tan', '子': 'Zi', '霧': 'Wu', '峰': 'Feng', '烏': 'Wu',
  '鹿': 'Lu', '甲': 'Jia', '清': 'Qing', '井': 'Jing', '壢': 'Li', '溪': 'Xi', '梅': 'Mei', '龜': 'Gui', '觀': 'Guan', '音': 'Yin',
  '屋': 'Wu', '壢': 'Li', '員': 'Yuan', '斗': 'Dou', '虎': 'Hu', '尾': 'Wei', '朴': 'Pu', '布': 'Bu', '袋': 'Dai', '恆': 'Heng',
  '潮': 'Chao', '東': 'Dong', '港': 'Gang', '羅': 'Luo', '礁': 'Jiao', '蘇': 'Su', '澳': 'Ao', '頭': 'Tou', '玉': 'Yu', '鳳': 'Feng',
  '關': 'Guan', '池': 'Chi', '知': 'Zhi', '本': 'Ben', '綠': 'Lyu', '蘭': 'Lan', '嶼': 'Yu', '馬': 'Ma', '祖': 'Zu', '湖': 'Hu',
  '慈': 'Ci', '濟': 'Ji', '惠': 'Hui', '澤': 'Ze', '恩': 'En', '典': 'Dian', '愛': 'Ai', '河': 'He', '博': 'Bo', '物': 'Wu',
  '環': 'Huan', '中': 'Zhong', '河': 'He', '堤': 'Di', '濱': 'Bin', '江': 'Jiang', '健': 'Jian', '行': 'Xing', '崇': 'Chong', '德': 'De',
  '漢': 'Han', '口': 'Kou', '青': 'Qing', '海': 'Hai', '逢': 'Feng', '甲': 'Jia', '精': 'Jing', '誠': 'Cheng', '向': 'Xiang', '上': 'Shang',
  '美': 'Mei', '村': 'Cun', '英': 'Ying', '才': 'Cai', '學': 'Xue', '士': 'Shi', '進': 'Jin', '德': 'De', '力': 'Li', '行': 'Xing',
  '雙': 'Shuang', '十': 'Shi', '精': 'Jing', '武': 'Wu', '振': 'Zhen', '興': 'Xing', '建': 'Jian', '成': 'Cheng', '大': 'Da', '雅': 'Ya',
  '黎': 'Li', '明': 'Ming', '惠': 'Hui', '中': 'Zhong', '市政': 'Shizheng', '歌劇': 'Geju', '府': 'Fu', '會': 'Hui'
};

const CN_NUMS = {
  '零': 0, '〇': 0, '一': 1, '二': 2, '兩': 2, '三': 3, '四': 4,
  '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10
};

function toHalfWidth(str) {
  return String(str || '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/\u3000/g, ' ')
    .replace(/[－—–﹣]/g, '-');
}

function parseChineseOrArabicNumber(raw) {
  const s = toHalfWidth(raw).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  if (s === '十') return 10;
  let total = 0;
  if (s.includes('十')) {
    const [tens, ones] = s.split('十');
    total += (tens ? (CN_NUMS[tens] || 0) : 1) * 10;
    if (ones) total += CN_NUMS[ones] || 0;
    return total || null;
  }
  if (s.length === 1 && CN_NUMS[s] !== undefined) return CN_NUMS[s];
  return null;
}

function ordinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

/**
 * Fallback character-by-character Mandarin romanizer for names not in dictionary.
 * Always returns { text, hadUnknownChar }.
 */
function fallbackRomanize(zhText) {
  const syllables = [];
  let hadUnknownChar = false;
  for (const ch of zhText) {
    if (/[A-Za-z0-9]/.test(ch)) {
      syllables.push(ch);
      continue;
    }
    const py = FALLBACK_CHAR_PINYIN[ch];
    if (py) {
      syllables.push(py);
    } else {
      hadUnknownChar = true;
      syllables.push(ch);
    }
  }
  if (!syllables.length) return { text: zhText, hadUnknownChar: true };
  // Join Chinese syllables into Title Case word (e.g., Yun + Lin -> Yunlin)
  const joined = syllables
    .map((s, idx) => (idx === 0 ? s : s.toLowerCase()))
    .join('');
  return { text: joined, hadUnknownChar };
}

function translateRoadName(roadRaw, fallbackSegments) {
  if (ROADS[roadRaw]) {
    return ROADS[roadRaw];
  }

  // Handle numbered roads like 中正一路, 民權二路, 三多三路
  const numRoadMatch = roadRaw.match(/^(.+?)([一二三四五六七八九十\d]+)([路街大道]+)$/);
  if (numRoadMatch) {
    const [, base, numStr, suffix] = numRoadMatch;
    const num = parseChineseOrArabicNumber(numStr);
    const suffixEn = suffix === '大道' ? 'Blvd.' : suffix === '街' ? 'St.' : 'Rd.';
    const baseLookup = ROADS[`${base}路`] || ROADS[`${base}街`] || ROADS[`${base}大道`];
    let baseEn;
    if (baseLookup) {
      baseEn = baseLookup.replace(/\s+(E\.|W\.|N\.|S\.)?\s*(Rd\.|St\.|Blvd\.)$/, '');
    } else {
      const fb = fallbackRomanize(base);
      baseEn = fb.text;
      fallbackSegments.push({ original: roadRaw, romanized: `${baseEn} ${num ? ordinal(num) : numStr} ${suffixEn}`, part: 'road' });
    }
    return `${baseEn} ${num ? ordinal(num) : numStr} ${suffixEn}`;
  }

  // Handle directional suffix + road type (e.g. XX東路, XX北街, XX大道)
  const dirMatch = roadRaw.match(/^(.+?)(東|西|南|北)?(大道|路|街)$/);
  if (dirMatch) {
    const [, base, dir, suffix] = dirMatch;
    const dirMap = { '東': 'E.', '西': 'W.', '南': 'S.', '北': 'N.' };
    const suffixEn = suffix === '大道' ? 'Blvd.' : suffix === '街' ? 'St.' : 'Rd.';
    const fb = fallbackRomanize(base);
    const romanized = [fb.text, dir ? dirMap[dir] : null, suffixEn].filter(Boolean).join(' ');
    fallbackSegments.push({ original: roadRaw, romanized, part: 'road' });
    return romanized;
  }

  const fb = fallbackRomanize(roadRaw);
  fallbackSegments.push({ original: roadRaw, romanized: fb.text, part: 'road' });
  return fb.text;
}

/**
 * Convert a full Taiwan Chinese address into Chunghwa Post English format.
 *
 * Returns:
 * {
 *   english: string,
 *   postalCode: string,
 *   fallbackSegments: Array<{ original: string, romanized: string, part: string }>,
 *   parsed: object
 * }
 */
export function convertTaiwanAddress(input) {
  const raw = toHalfWidth(String(input || '')).trim();
  if (!raw) {
    return { english: '', postalCode: '', fallbackSegments: [], parsed: {} };
  }

  // If already predominantly Latin/English, return as-is without forcing translation
  if (!/[\u4e00-\u9fff]/.test(raw)) {
    return { english: raw, postalCode: '', fallbackSegments: [], parsed: { alreadyEnglish: true } };
  }

  let rest = raw.replace(/\s+/g, '');
  const fallbackSegments = [];

  // 1. Optional "台灣" / "臺灣" prefix
  rest = rest.replace(/^(中華民國)?(臺灣|台灣)(省)?/, '');

  // 2. Postal code (3, 5, or 6 digits at beginning or end)
  let postalCode = '';
  const leadZip = rest.match(/^(\d{3,6})/);
  if (leadZip) {
    postalCode = leadZip[1];
    rest = rest.slice(postalCode.length);
  } else {
    const trailZip = rest.match(/(\d{3,6})$/);
    if (trailZip) {
      postalCode = trailZip[1];
      rest = rest.slice(0, -postalCode.length);
    }
  }

  // 3. City / County
  let cityEn = '';
  for (const [zhCity, enCity] of Object.entries(CITIES)) {
    if (rest.startsWith(zhCity)) {
      cityEn = enCity;
      rest = rest.slice(zhCity.length);
      break;
    }
  }

  // 4. District / Township / County-administered City
  let distEn = '';
  const distKeys = Object.keys(DISTRICTS).sort((a, b) => b.length - a.length);
  for (const zhDist of distKeys) {
    if (rest.startsWith(zhDist)) {
      distEn = DISTRICTS[zhDist];
      rest = rest.slice(zhDist.length);
      break;
    }
  }
  if (!distEn) {
    const genericDist = rest.match(/^([\u4e00-\u9fff]{1,4})(區|鄉|鎮|市)/);
    if (genericDist) {
      const fullDist = genericDist[0];
      const base = genericDist[1];
      const type = genericDist[2];
      const typeMap = { '區': 'Dist.', '鄉': 'Township', '鎮': 'Township', '市': 'City' };
      const fb = fallbackRomanize(base);
      distEn = `${fb.text} ${typeMap[type]}`;
      fallbackSegments.push({ original: fullDist, romanized: distEn, part: 'district' });
      rest = rest.slice(fullDist.length);
    }
  }

  // 5. Optional Village / Neighborhood (里/村, 鄰)
  let villageEn = '';
  const vilMatch = rest.match(/^([\u4e00-\u9fff]{1,4})(里|村)/);
  if (vilMatch) {
    const fb = fallbackRomanize(vilMatch[1]);
    villageEn = `${fb.text} Vil.`;
    fallbackSegments.push({ original: vilMatch[0], romanized: villageEn, part: 'village' });
    rest = rest.slice(vilMatch[0].length);
  }
  const linMatch = rest.match(/^([一二三四五六七八九十\d]+)鄰/);
  if (linMatch) {
    rest = rest.slice(linMatch[0].length);
  }

  // 6. Road / Street / Boulevard
  let roadEn = '';
  const roadMatch = rest.match(/^([\u4e00-\u9fff0-9]{1,10}?(?:大道|路|街))/);
  if (roadMatch) {
    roadEn = translateRoadName(roadMatch[1], fallbackSegments);
    rest = rest.slice(roadMatch[1].length);
  }

  // 7. Section (段)
  let secEn = '';
  const secMatch = rest.match(/^([一二三四五六七八九十\d]+)段/);
  if (secMatch) {
    const secNum = parseChineseOrArabicNumber(secMatch[1]);
    secEn = `Sec. ${secNum !== null ? secNum : secMatch[1]}`;
    rest = rest.slice(secMatch[0].length);
  }

  // 8. Lane (巷)
  let laneEn = '';
  const laneMatch = rest.match(/^(\d+(?:之\d+|-\d+)?)巷/);
  if (laneMatch) {
    laneEn = `Ln. ${laneMatch[1].replace('之', '-')}`;
    rest = rest.slice(laneMatch[0].length);
  }

  // 9. Alley (弄)
  let alleyEn = '';
  const alleyMatch = rest.match(/^(\d+(?:之\d+|-\d+)?)弄/);
  if (alleyMatch) {
    alleyEn = `Aly. ${alleyMatch[1].replace('之', '-')}`;
    rest = rest.slice(alleyMatch[0].length);
  }

  // 10. Number (號, including 之X)
  let noEn = '';
  const noMatch = rest.match(/^(\d+(?:之\d+|-\d+)?)號(?:之(\d+))?/);
  if (noMatch) {
    const mainNo = noMatch[1].replace('之', '-');
    noEn = noMatch[2] ? `No. ${mainNo}-${noMatch[2]}` : `No. ${mainNo}`;
    rest = rest.slice(noMatch[0].length);
  }

  // 11. Floor (樓 / F / 地下X樓 / B1)
  let floorEn = '';
  const basementMatch = rest.match(/^(?:地下([一二三四五六七八九十\d]+)樓?|B(\d+))/i);
  if (basementMatch) {
    const bNum = basementMatch[1] ? parseChineseOrArabicNumber(basementMatch[1]) : basementMatch[2];
    floorEn = `B${bNum}`;
    rest = rest.slice(basementMatch[0].length);
  } else {
    const flMatch = rest.match(/^([一二三四五六七八九十\d]+)(?:樓|F)(?:之([一二三四五六七八九十\d]+)|-(\d+))?/i);
    if (flMatch) {
      const flNum = parseChineseOrArabicNumber(flMatch[1]);
      const subFl = flMatch[2] ? parseChineseOrArabicNumber(flMatch[2]) : flMatch[3];
      floorEn = subFl ? `Fl. ${flNum}-${subFl}` : `Fl. ${flNum}`;
      rest = rest.slice(flMatch[0].length);
    }
  }

  // 12. Room (室) or trailing 之X
  let roomEn = '';
  const rmMatch = rest.match(/^([A-Za-z0-9]+)室/);
  if (rmMatch) {
    roomEn = `Rm. ${rmMatch[1]}`;
    rest = rest.slice(rmMatch[0].length);
  } else if (rest.startsWith('之')) {
    const dashMatch = rest.match(/^之(\d+)/);
    if (dashMatch && floorEn) {
      floorEn = `${floorEn}-${dashMatch[1]}`;
      rest = rest.slice(dashMatch[0].length);
    }
  }

  // 13. Any leftover unrecognized Chinese characters
  let leftoverEn = '';
  if (rest.length > 0) {
    const fb = fallbackRomanize(rest);
    leftoverEn = fb.text;
    fallbackSegments.push({ original: rest, romanized: leftoverEn, part: 'other' });
  }

  // Assemble in Chunghwa Post order (small -> large):
  // [Rm.], [Fl.], [No.], [Aly.], [Ln.], [Sec.], [Rd.], [Vil.], [Dist.], [City PostalCode], Taiwan
  const cityWithZip = [cityEn, postalCode].filter(Boolean).join(' ');
  const parts = [
    roomEn,
    floorEn,
    leftoverEn,
    noEn,
    alleyEn,
    laneEn,
    secEn,
    roadEn,
    villageEn,
    distEn,
    cityWithZip,
    'Taiwan'
  ].filter(Boolean);

  return {
    english: parts.join(', '),
    postalCode,
    fallbackSegments,
    parsed: {
      roomEn,
      floorEn,
      noEn,
      alleyEn,
      laneEn,
      secEn,
      roadEn,
      villageEn,
      distEn,
      cityEn,
      postalCode
    }
  };
}
