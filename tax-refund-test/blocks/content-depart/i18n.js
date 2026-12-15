// 內容區｜我要出境 的文字（五種語言）。
const bundle = {
  'zh-TW': {
    'dep.title': '出境退稅流程', 'dep.lead': '一張圖看懂，照順序走',
    'dep.s1': '退稅品集中，和託運行李分開', 'dep.s1.sub': '帶著護照、收據和所有退稅商品',
    'dep.s2': '到海關退稅機台，掃護照', 'dep.s2.sub': '託運行李之前完成',
    'dep.green': '綠色：完成', 'dep.green.sub': '不用檢查，直接去託運', 'dep.red': '紅色：人工檢查', 'dep.red.sub': '帶全部商品給海關看，查完再去託運',
    'dep.s3': '託運行李、登機', 'dep.s3.sub': '退稅商品可託運，也可隨身帶',
    'dep.s4': '退款方式（依你登錄的方式）',
    'dep.m.cash': '現金', 'dep.m.cash.hint': '機場現金退稅機', 'dep.m.card': '信用卡', 'dep.m.card.hint': '線上入帳', 'dep.m.wallet': '電子錢包', 'dep.m.wallet.hint': '線上入帳',
    'dep.time': '海關確認完成後才退款。退款時間依平台不同：最快 24 小時，有些店要 1 個月以上。',
    'dep.choose': '點一下，選你打算用的退款方式，網站會依這個提醒你。', 'dep.chosen': '已記下你的退款方式，可以隨時改。',
    'dep.more': '更多說明',
    'dep.more1': '一定要先到海關退稅機台確認，再託運行李；已託運的行李不能拿回來檢查。', 'dep.more2': '同一張收據的商品要全部帶著，少一件整張不能退。', 'dep.more3': '消耗品不能提前拆用；已經用掉的，不要用機台，直接跟海關人員說明。', 'dep.more4': '手續和紅色檢查都要在登機手續前完成，請提早到機場。', 'dep.more5': '要在買完 90 天內出境。', 'dep.more6': '成田、羽田、關西、中部、福岡、新千歲、那霸，也可以用 Visit Japan Web 在手續專用 Wi-Fi 辦理（要在安檢前）。',
    'dep.airport': '打開離境模式（到機場用）', 'dep.trip': '填離境日期與航班', 'dep.paste': '快速貼上資料'
  },
  'zh-CN': {
    'dep.title': '出境退税流程', 'dep.lead': '一张图看懂，按顺序走',
    'dep.s1': '退税品集中，和托运行李分开', 'dep.s1.sub': '带着护照、收据和所有退税商品',
    'dep.s2': '到海关退税机台，扫护照', 'dep.s2.sub': '托运行李之前完成',
    'dep.green': '绿色：完成', 'dep.green.sub': '不用检查，直接去托运', 'dep.red': '红色：人工检查', 'dep.red.sub': '带全部商品给海关看，查完再去托运',
    'dep.s3': '托运行李、登机', 'dep.s3.sub': '退税商品可托运，也可随身带',
    'dep.s4': '退款方式（按你登记的方式）',
    'dep.m.cash': '现金', 'dep.m.cash.hint': '机场现金退税机', 'dep.m.card': '信用卡', 'dep.m.card.hint': '线上入账', 'dep.m.wallet': '电子钱包', 'dep.m.wallet.hint': '线上入账',
    'dep.time': '海关确认完成后才退款。退款时间依平台不同：最快 24 小时，有些店要 1 个月以上。',
    'dep.choose': '点一下，选你打算用的退款方式，网站会据此提醒你。', 'dep.chosen': '已记下你的退款方式，可以随时改。',
    'dep.more': '更多说明',
    'dep.more1': '一定要先到海关退税机台确认，再托运行李；已托运的行李不能拿回来检查。', 'dep.more2': '同一张收据的商品要全部带着，少一件整张不能退。', 'dep.more3': '消耗品不能提前拆用；已经用掉的，不要用机台，直接跟海关人员说明。', 'dep.more4': '手续和红色检查都要在值机前完成，请提早到机场。', 'dep.more5': '要在购买后 90 天内出境。', 'dep.more6': '成田、羽田、关西、中部、福冈、新千岁、那霸，也可以用 Visit Japan Web 在手续专用 Wi-Fi 办理（要在安检前）。',
    'dep.airport': '打开离境模式（到机场用）', 'dep.trip': '填离境日期与航班', 'dep.paste': '快速粘贴资料'
  },
  en: {
    'dep.title': 'Departure refund steps', 'dep.lead': 'One picture, in order',
    'dep.s1': 'Gather tax-free items apart from checked bags', 'dep.s1.sub': 'Bring passport, receipts and every tax-free item',
    'dep.s2': 'Scan your passport at the customs kiosk', 'dep.s2.sub': 'Before you check in your bags',
    'dep.green': 'Green: done', 'dep.green.sub': 'No inspection, go check in', 'dep.red': 'Red: inspection', 'dep.red.sub': 'Show all items to customs, then check in',
    'dep.s3': 'Check in bags and board', 'dep.s3.sub': 'Items can go in checked or carry-on bags',
    'dep.s4': 'Refund method (as you registered)',
    'dep.m.cash': 'Cash', 'dep.m.cash.hint': 'Airport cash refund machine', 'dep.m.card': 'Card', 'dep.m.card.hint': 'Paid online', 'dep.m.wallet': 'E-wallet', 'dep.m.wallet.hint': 'Paid online',
    'dep.time': 'Refunds are paid only after customs confirms. Timing depends on the platform: from 24 hours to over a month at some shops.',
    'dep.choose': 'Tap the refund method you plan to use; reminders will follow it.', 'dep.chosen': 'Refund method saved. You can change it anytime.',
    'dep.more': 'More details',
    'dep.more1': 'Do the customs kiosk before checking bags; checked bags can\'t be pulled back for inspection.', 'dep.more2': 'Carry every item on a receipt; one missing voids the whole receipt.', 'dep.more3': 'Don\'t use consumables early; if you did, skip the kiosk and tell a customs officer.', 'dep.more4': 'Finish the steps, including any red inspection, before airline check-in. Arrive early.', 'dep.more5': 'Leave Japan within 90 days of purchase.', 'dep.more6': 'At Narita, Haneda, Kansai, Chubu, Fukuoka, New Chitose and Naha you can also use Visit Japan Web on the procedure Wi-Fi (before security).',
    'dep.airport': 'Open airport mode', 'dep.trip': 'Departure date and flight', 'dep.paste': 'Quick paste'
  },
  ja: {
    'dep.title': '出国時の還付の流れ', 'dep.lead': '図で確認、順番どおりに',
    'dep.s1': '免税品をまとめ、預け荷物と分ける', 'dep.s1.sub': '旅券・レシート・すべての免税品を持つ',
    'dep.s2': '税関の手続き端末で旅券をスキャン', 'dep.s2.sub': '荷物を預ける前に',
    'dep.green': '緑：完了', 'dep.green.sub': '検査なし、そのまま預けへ', 'dep.red': '赤：検査', 'dep.red.sub': '全商品を税関に見せてから預けへ',
    'dep.s3': '荷物を預けて搭乗', 'dep.s3.sub': '免税品は預けても機内持ち込みでも可',
    'dep.s4': '還付方法（登録した方法で）',
    'dep.m.cash': '現金', 'dep.m.cash.hint': '空港の現金還付機', 'dep.m.card': 'クレジットカード', 'dep.m.card.hint': 'オンライン入金', 'dep.m.wallet': '電子マネー', 'dep.m.wallet.hint': 'オンライン入金',
    'dep.time': '税関確認の後に還付されます。時期はサービスによって異なり、早くて24時間、1か月以上かかる店もあります。',
    'dep.choose': '使う予定の還付方法をタップ。それに合わせてお知らせします。', 'dep.chosen': '還付方法を記録しました。いつでも変更できます。',
    'dep.more': '詳しい説明',
    'dep.more1': '必ず税関の端末で確認してから荷物を預けること。預けた荷物は検査のために戻せません。', 'dep.more2': '同じレシートの商品はすべて持参。1点欠けるとレシート全体が対象外。', 'dep.more3': '消耗品は先に使わないこと。使った場合は端末を使わず税関職員に申し出てください。', 'dep.more4': '手続き（赤の検査を含む）は搭乗手続きの前に。早めに空港へ。', 'dep.more5': '購入から90日以内に出国。', 'dep.more6': '成田・羽田・関西・中部・福岡・新千歳・那覇では、手続き専用 Wi-Fi で Visit Japan Web も使えます（保安検査の前）。',
    'dep.airport': '空港モードを開く', 'dep.trip': '出国日と便名を入力', 'dep.paste': 'クイック貼り付け'
  },
  ko: {
    'dep.title': '출국 환급 순서', 'dep.lead': '한눈에 보고 순서대로',
    'dep.s1': '면세품을 모아 위탁 수하물과 분리', 'dep.s1.sub': '여권, 영수증, 모든 면세품을 지참',
    'dep.s2': '세관 환급 기기에서 여권 스캔', 'dep.s2.sub': '짐을 부치기 전에',
    'dep.green': '초록: 완료', 'dep.green.sub': '검사 없음, 바로 짐 부치기', 'dep.red': '빨강: 검사', 'dep.red.sub': '모든 물건을 세관에 보여 준 뒤 짐 부치기',
    'dep.s3': '짐 부치고 탑승', 'dep.s3.sub': '면세품은 부쳐도, 들고 타도 됩니다',
    'dep.s4': '환급 방법(등록한 방법대로)',
    'dep.m.cash': '현금', 'dep.m.cash.hint': '공항 현금 환급기', 'dep.m.card': '신용카드', 'dep.m.card.hint': '온라인 입금', 'dep.m.wallet': '전자지갑', 'dep.m.wallet.hint': '온라인 입금',
    'dep.time': '세관 확인이 끝나야 환급됩니다. 시기는 플랫폼마다 달라 빠르면 24시간, 1개월 넘게 걸리는 가게도 있습니다.',
    'dep.choose': '쓸 환급 방법을 눌러 두면 그에 맞춰 알려 드립니다.', 'dep.chosen': '환급 방법을 저장했습니다. 언제든 바꿀 수 있어요.',
    'dep.more': '자세한 설명',
    'dep.more1': '반드시 세관 환급 기기 확인 후 짐을 부치세요. 부친 짐은 검사를 위해 되찾을 수 없습니다.', 'dep.more2': '같은 영수증의 물건은 모두 지참. 하나라도 빠지면 영수증 전체가 안 됩니다.', 'dep.more3': '소모품은 미리 쓰지 마세요. 썼다면 기기를 쓰지 말고 세관 직원에게 말하세요.', 'dep.more4': '절차(빨강 검사 포함)는 탑승 수속 전에 끝내야 합니다. 일찍 공항에 가세요.', 'dep.more5': '구매 후 90일 안에 출국하세요.', 'dep.more6': '나리타, 하네다, 간사이, 주부, 후쿠오카, 신치토세, 나하에서는 절차 전용 Wi-Fi로 Visit Japan Web도 쓸 수 있습니다(보안 검색 전).',
    'dep.airport': '공항 모드 열기', 'dep.trip': '출국 날짜와 항공편', 'dep.paste': '빠른 붙여넣기'
  }
};

// 第二批新版說明頁的文字：先只寫繁體中文，其他語言先沿用繁中，之後再翻。
const GUIDE_ZH = {
  "dep.g.title": "出境退稅流程",
  "dep.g.lead": "分 3 步，照順序走：先退稅確認，再託運行李。",
  "dep.g.s1.t": "先到出發大廳，行李先不要託運",
  "dep.g.s1.p": "到機場後，先到國際線出發大廳，找「Tax Refund」標示的海關退稅機台。身上帶好護照，和這趟買的全部退稅商品。",
  "dep.g.cap.lobby": "例：成田機場第 1 航廈 4 樓，國際線出發入口（暫用照片）",
  "dep.g.cap.sign": "「Tax Refund」標示（暫用照片）",
  "dep.g.s2.t": "在機台掃護照，看綠色還是紅色",
  "dep.g.s2.p": "把護照放在機台上讀取，幾秒內就會出結果。這一步要帶著全部退稅商品。",
  "dep.g.cap.kiosk": "例：成田機場第 1 航廈的退稅機台（暫用照片）",
  "dep.g.cap.green": "綠色：完成並通過（暫用照片）",
  "dep.g.cap.red": "紅色：請帶商品去海關檢查（暫用照片）",
  "dep.g.green.p": "不用檢查，這一步就完成了。",
  "dep.g.red.p": "到出發大廳的海關檢查處，把全部退稅商品給海關人員看，查完才算完成。",
  "dep.g.s3.t": "完成後，才託運行李、過安檢出境",
  "dep.g.s3.p": "綠色就完成；紅色要檢查完才算完成。行李一旦託運，就不能拿回來檢查；過了出境審查，也不能回頭辦退稅。所以一定要先做第 2 步。",
  "dep.g.refund.t": "退款怎麼拿？（這不是機場要做的步驟）",
  "dep.g.refund.p1": "海關確認完成後，由店家用你購物時登記的方式退款，例如現金、信用卡或轉帳。",
  "dep.g.refund.p2": "想在機場領現金的話，要看店家：只有部分店家、部分機場可以，而且只付日圓。時間和方式請以店家說明為準。",
  "dep.g.cap.cash": "例：成田機場第 1 航廈的現金退款標示（只付日圓，暫用照片）",
  "dep.g.vjw.t": "也可以用 Visit Japan Web 在手機上辦",
  "dep.g.vjw.p": "成田、羽田、關西、中部、福岡、新千歲、那霸機場，可以在國際線出發大廳（安檢之前）連上海關專用 Wi-Fi，用 Visit Japan Web 辦理。要先把 Visit Japan Web 準備好；辦不成就改用機台。即使已有日本網路卡或 eSIM，也要切到海關專用 Wi-Fi。",
  "dep.g.cap.wifi": "手機要連到海關專用 Wi-Fi（暫用照片）",
  "dep.g.notes.t": "要注意",
  "dep.g.n6": "商品要自己帶出境，不能事先寄回國。海關確認過的商品如果沒帶出境，會被補收稅金，也可能受罰。",
  "dep.g.n7": "搭國內線轉國際線時，要在最後離開日本的機場辦。",
  "dep.g.n8": "單價（未稅）100 萬日圓以上的商品，海關可能要看鑑定書或保證書，先準備好。",
  "dep.g.src": "資料來源：日本觀光廳「旅客專用頁面」與常見問題、日本海關「外國旅客免稅制度」說明、中部國際機場退稅說明（2026 年 11 月新制）。照片為成田機場第 1 航廈，只是暫時排版用，之後換成自己拍的。"
};
for (const lang of Object.keys(bundle)) bundle[lang] = { ...GUIDE_ZH, ...bundle[lang] };

export default bundle;
