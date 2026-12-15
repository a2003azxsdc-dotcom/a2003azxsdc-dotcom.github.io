// 資料面板的文字（五種語言）。
const bundle = {
  'zh-TW': { 'data.title': '資料', 'data.close': '關閉', 'data.passport': '護照資料', 'data.done': '已完成', 'data.todo': '未完成', 'data.name': '英文姓名', 'data.passportNo': '護照號碼', 'data.email': '退稅 Email', 'data.passportEmpty': '還沒存護照資料。', 'data.edit': '查看或修改', 'data.fill': '去填寫',
    'data.goods': '已購買商品', 'data.goodsCount': '{n} 張收據・{m} 件', 'data.goodsEmpty': '還沒有收據。', 'data.allReceipts': '看全部收據', 'data.noPlatform': '還沒認出平台',
    'data.accounts': '退稅平台帳號', 'data.accCount': '{n} / {total} 已註冊', 'data.register': '去註冊', 'data.notRegistered': '尚未註冊，註冊好後把帳號存到這裡', 'data.account': '帳號', 'data.pwSaved': '密碼已存（不顯示）', 'data.manageAccounts': '管理帳號',
    'data.other': '其他資料', 'data.flight': '離境航班', 'data.notFilled': '還沒填', 'data.privacy': '資料只存在這支手機裡，不會上傳。' },
  'zh-CN': { 'data.title': '资料', 'data.close': '关闭', 'data.passport': '护照资料', 'data.done': '已完成', 'data.todo': '未完成', 'data.name': '英文姓名', 'data.passportNo': '护照号码', 'data.email': '退税 Email', 'data.passportEmpty': '还没存护照资料。', 'data.edit': '查看或修改', 'data.fill': '去填写',
    'data.goods': '已购买商品', 'data.goodsCount': '{n} 张收据・{m} 件', 'data.goodsEmpty': '还没有收据。', 'data.allReceipts': '看全部收据', 'data.noPlatform': '还没认出平台',
    'data.accounts': '退税平台账号', 'data.accCount': '{n} / {total} 已注册', 'data.register': '去注册', 'data.notRegistered': '尚未注册，注册好后把账号存到这里', 'data.account': '账号', 'data.pwSaved': '密码已存（不显示）', 'data.manageAccounts': '管理账号',
    'data.other': '其他资料', 'data.flight': '离境航班', 'data.notFilled': '还没填', 'data.privacy': '资料只存在这部手机里，不会上传。' },
  en: { 'data.title': 'My data', 'data.close': 'Close', 'data.passport': 'Passport', 'data.done': 'Done', 'data.todo': 'Not done', 'data.name': 'Name', 'data.passportNo': 'Passport no.', 'data.email': 'Refund email', 'data.passportEmpty': 'No passport details saved yet.', 'data.edit': 'View or edit', 'data.fill': 'Fill in',
    'data.goods': 'Purchases', 'data.goodsCount': '{n} receipts · {m} items', 'data.goodsEmpty': 'No receipts yet.', 'data.allReceipts': 'All receipts', 'data.noPlatform': 'Platform not found',
    'data.accounts': 'Refund platform accounts', 'data.accCount': '{n} / {total} signed up', 'data.register': 'Sign up', 'data.notRegistered': 'Not signed up. Save the account here once you do.', 'data.account': 'Account', 'data.pwSaved': 'Password saved (hidden)', 'data.manageAccounts': 'Manage accounts',
    'data.other': 'Other', 'data.flight': 'Departure flight', 'data.notFilled': 'Not filled in', 'data.privacy': 'Your data stays on this phone and is never uploaded.' },
  ja: { 'data.title': 'データ', 'data.close': '閉じる', 'data.passport': '旅券情報', 'data.done': '完了', 'data.todo': '未完了', 'data.name': '英字氏名', 'data.passportNo': '旅券番号', 'data.email': '還付用メール', 'data.passportEmpty': '旅券情報はまだ保存されていません。', 'data.edit': '確認・修正', 'data.fill': '入力する',
    'data.goods': '購入した商品', 'data.goodsCount': 'レシート {n} 枚・{m} 点', 'data.goodsEmpty': 'レシートはまだありません。', 'data.allReceipts': 'すべてのレシート', 'data.noPlatform': 'サービス未判別',
    'data.accounts': '還付サービスのアカウント', 'data.accCount': '{n} / {total} 登録済み', 'data.register': '登録する', 'data.notRegistered': '未登録。登録したらここにアカウントを保存', 'data.account': 'アカウント', 'data.pwSaved': 'パスワード保存済み（非表示）', 'data.manageAccounts': 'アカウント管理',
    'data.other': 'その他', 'data.flight': '出国便', 'data.notFilled': '未入力', 'data.privacy': 'データはこのスマホの中だけ。アップロードされません。' },
  ko: { 'data.title': '내 정보', 'data.close': '닫기', 'data.passport': '여권 정보', 'data.done': '완료', 'data.todo': '미완료', 'data.name': '영문 이름', 'data.passportNo': '여권 번호', 'data.email': '환급용 이메일', 'data.passportEmpty': '아직 여권 정보를 저장하지 않았어요.', 'data.edit': '보기·수정', 'data.fill': '입력하기',
    'data.goods': '구매한 상품', 'data.goodsCount': '영수증 {n}장 · {m}개', 'data.goodsEmpty': '아직 영수증이 없어요.', 'data.allReceipts': '전체 영수증', 'data.noPlatform': '플랫폼 미확인',
    'data.accounts': '환급 플랫폼 계정', 'data.accCount': '{n} / {total} 가입', 'data.register': '가입하기', 'data.notRegistered': '미가입. 가입하면 여기에 계정을 저장하세요', 'data.account': '계정', 'data.pwSaved': '비밀번호 저장됨(숨김)', 'data.manageAccounts': '계정 관리',
    'data.other': '기타', 'data.flight': '출국 항공편', 'data.notFilled': '미입력', 'data.privacy': '데이터는 이 휴대폰에만 있고 업로드되지 않습니다.' }
};

// 第三批新文字：先只寫繁體中文（網站目前只顯示繁中），其他語言先沿用繁中。
const NEW_ZH = {
  "data.lead": "護照、Visit Japan Web 和四個退稅平台的帳號密碼都存在這裡。已完成的項目點一下，就能看當初登記了什麼。",
  "data.doneOpen": "已完成・點開看",
  "data.nationality": "國籍",
  "data.expiry": "有效期限",
  "data.addressEn": "英文地址",
  "data.edit": "修改護照資料",
  "data.fill": "去填寫護照資料",
  "data.f.login": "帳號（ID 或 Email）",
  "data.f.password": "密碼",
  "data.f.note": "備註",
  "data.f.save": "儲存",
  "data.vjwLead": "入境日本要用。日本海關公布：在成田、羽田、關西、中部、福岡、新千歲、那霸機場，出境退稅也可以用它在手機上辦。",
  "data.vjwGo": "去登記",
  "data.vjwMark": "我登記好了",
  "data.vjwSaveAcc": "把 Visit Japan Web 帳號密碼存進來",
  "data.vjwMarked": "已登記",
  "data.vjwNoAcc": "還沒存帳號密碼。可以在下面「修改帳號密碼」存進來。",
  "data.vjwUnmark": "改成還沒登記",
  "data.openSite": "打開官網",
  "data.editAcc": "修改帳號密碼",
  "data.saveAcc": "註冊好了？把帳號密碼存進來",
  "data.register": "去註冊",
  "data.triplaboNote": "「去註冊」會打開 Triplabo 旅客退稅服務的登入頁，用 Google 或 Email 登入就能開帳號。結帳時店家會給一張附 QR Code 的退稅通知單，要拍照留著。",
  "data.method": "退款方式（備忘）",
  "data.methodLead": "退款方式是在店裡結帳時登記的。在這裡記下你登記了哪一種，出境前比較好確認。",
  "data.m.cash": "現金",
  "data.m.card": "信用卡",
  "data.m.wallet": "電子錢包",
  "data.saved": "已存好",
  "data.privacy": "資料只存在這支手機裡，不會上傳。密碼會直接顯示，借別人看手機時請留意。"
};
for (const lang of Object.keys(bundle)) bundle[lang] = { ...bundle[lang], ...(lang === 'zh-TW' ? NEW_ZH : Object.fromEntries(Object.entries(NEW_ZH).filter(([k]) => !(k in bundle[lang])))) };

export default bundle;
