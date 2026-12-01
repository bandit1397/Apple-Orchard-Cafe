/**
 * 그해사과 — 구글 설문지·스프레드시트 자동 설정 스크립트
 *
 * 쓰는 법은 같은 폴더의 「구글설정_방법.md」를 보세요. 요약:
 *   1) 구글 드라이브에서 빈 스프레드시트를 하나 만든다 (이름: 그해사과_주문장부_2026)
 *   2) 메뉴 [확장 프로그램] → [Apps Script] → 이 파일 내용을 통째로 붙여 넣고 저장
 *   3) 아래 CONFIG(상품·가격·수량 등)를 실제 값으로 고친다
 *   4) 함수 목록에서 「처음설정」을 골라 [실행] → 구글 권한 허용 (내 계정 안에서만 동작)
 *   5) 스프레드시트를 새로 고치면 위쪽에 [그해사과] 메뉴가 생긴다
 *
 * 만들어지는 것 (모두 내 구글 드라이브, 나만 보기):
 *   - 설문지 3개: 주문서 / 구매 후기 / 다음 판매 알림 신청
 *   - 시트 탭: 안내 · 주문 · 상품·재고 · 손님 · 후기 · 후기 글 초안 · 월별 정리 (+ 설문 원본 응답 탭)
 *   - 주문이 들어오면 「주문」 탭에 주문번호(YYMMDD-NN)·상태(접수)·금액이 자동으로 채워진다
 *   - 후기가 들어오면 「후기」 탭에 쌓이고, 블로그 소개 동의 여부와 가린 이름이 함께 적힌다
 *
 * 하지 않는 것:
 *   - 블로그에 글을 자동으로 올리지 않는다 (네이버 정책·운영자 확인 원칙)
 *   - 문자·카톡을 자동으로 보내지 않는다 (문자 양식은 order-management 스킬 5장)
 *   - 시트를 다른 사람과 공유하지 않는다 (개인정보)
 */

/* ===================== 1. 여기만 고치세요 ===================== */
const CONFIG = {
  brand: '그해사과',
  year: 2026,
  variety: '부사',            // [확인 필요] 판매 품종
  products: [                 // [확인 필요] 이름·가격(택배비 포함)·준비 수량. 2~3개 권장
    { name: '가정용 5kg', price: 0, stock: 0 },
    { name: '선물용 5kg', price: 0, stock: 0 },
  ],
  maxQtyPerOrder: 5,          // 한 주문서에서 고를 수 있는 최대 박스 수 (상품별)
  replyHours: 12,             // 주문 후 몇 시간 안에 입금 안내 문자를 보내는지
  payHours: 24,               // 입금 기한 (시간)
  keepMonths: 3,              // 발송 완료 후 개인정보 보관 개월 수
  replyTime: '오전 9시~오후 7시', // 카톡 답변 가능 시간
  giftCard: true,             // 선물 메시지 카드를 넣어 줄 수 있으면 true
};
/* ============================================================ */

const TZ = 'Asia/Seoul';
const STATUSES = ['접수', '입금대기', '입금확인', '발송완료', '후기요청', '완료', '취소'];
const REVIEW_STATES = ['확인 전', '블로그에 올림', '올리지 않음'];

// 설문 문항 제목 (응답을 읽을 때 이 제목으로 찾는다 — 설문지에서 문항 제목을 바꾸면 여기도 같이 바꿔야 함)
const Q = {
  agree: '개인정보 수집·이용 동의',
  name: '주문자 성함',
  phone: '주문자 연락처',
  same: '받는 분이 주문자와 같나요?',
  rname: '받는 분 성함 (선물일 때)',
  rphone: '받는 분 연락처 (선물일 때)',
  addr: '받는 분 주소 (우편번호 포함)',
  memo: '배송 요청사항',
  card: '선물 메시지 카드',
  news: '다음 판매 소식 받기 (선택)',
  // 후기
  rvName: '성함',
  rvRef: '주문번호 또는 연락처 뒷자리 4자리',
  rvRegion: '사시는 지역',
  rvText: '사과는 어떠셨어요?',
  rvBad: '아쉬웠던 점',
  rvConsent: '블로그에 후기를 소개해도 될까요?',
  // 알림 신청
  alName: '성함',
  alPhone: '연락처',
};
const qtyTitle = p => `${p.name} 수량`;

const ORDER_COLS = () => ['주문번호', '접수 시각', '상태', '주문자', '연락처']
  .concat(CONFIG.products.map(p => p.name))
  .concat(['박스 수', '주문 금액', '받는 분', '받는 분 연락처', '주소', '배송 요청', '메시지 카드', '소식 동의',
           '입금 확인일', '입금자명', '발송일', '택배사', '송장번호', '후기 요청일', '메모']);
const REVIEW_COLS = ['받은 시각', '성함', '블로그 표시 이름', '확인용(주문번호/뒷자리)', '지역', '후기', '아쉬웠던 점',
                     '블로그 소개 동의', '게시 상태', '게시일', '메모'];
const CUSTOMER_COLS = ['이름', '연락처', '첫 접수일', '경로', '소식 수신 동의', '메모'];

/* ---------------- 메뉴 ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('그해사과')
    .addItem('처음 설정 (한 번만)', '처음설정')
    .addSeparator()
    .addItem('후기 모음 글 초안 만들기', '후기글초안만들기')
    .addSeparator()
    .addItem('주문 마감하기 (주문서 응답 받기 끄기)', '주문마감')
    .addItem('주문 다시 열기', '주문다시열기')
    .addSeparator()
    .addItem('보관 기간 지난 개인정보 지우기', '개인정보정리')
    .addToUi();
}

/* ---------------- 처음 설정 ---------------- */
function 처음설정() {
  const props = PropertiesService.getDocumentProperties();
  const ui = SpreadsheetApp.getUi();
  if (props.getProperty('orderFormId')) {
    ui.alert('이미 설정되어 있어요. 「안내」 탭에서 설문지 링크를 확인하세요.\n(다시 만들려면 새 스프레드시트에서 시작하세요.)');
    return;
  }
  const missing = CONFIG.products.filter(p => !p.price || !p.stock).map(p => p.name);
  if (missing.length) {
    const r = ui.alert('가격 또는 준비 수량이 비어 있어요: ' + missing.join(', ') +
      '\n\n테스트용으로 그냥 만들까요? (나중에 「상품·재고」 탭에서 고칠 수 있어요. 설문지의 상품 이름은 다시 만들어야 바뀝니다.)', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);

  // 1) 시트 탭
  const sh = name => ss.getSheetByName(name) || ss.insertSheet(name);
  const guide = sh('안내'), order = sh('주문'), stock = sh('상품·재고'), cust = sh('손님'),
        review = sh('후기'), draft = sh('후기 글 초안'), monthly = sh('월별 정리');
  ss.getSheets().forEach(s => { if (/^시트\d*$|^Sheet\d*$/.test(s.getName()) && s.getLastRow() === 0) ss.deleteSheet(s); });

  setupOrderSheet_(order);
  setupStockSheet_(stock);
  header_(cust, CUSTOMER_COLS);
  setupReviewSheet_(review);
  draft.getRange('A1').setValue('메뉴 [그해사과] → [후기 모음 글 초안 만들기]를 누르면 여기에 글 초안이 만들어져요.');
  draft.setColumnWidth(1, 720);
  header_(monthly, ['월', '주문 수', '박스 수', '매출', '택배비', '포장비', '대략 남은 금액', '재구매 주문 수', '메모']);

  // 2) 설문지 3개
  const orderForm = makeOrderForm_();
  const reviewForm = makeReviewForm_();
  const alertForm = makeAlertForm_();
  [orderForm, reviewForm, alertForm].forEach(f => f.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId()));
  SpreadsheetApp.flush();
  Utilities.sleep(2000);
  renameResponseSheet_(ss, orderForm, '원본_주문서');
  renameResponseSheet_(ss, reviewForm, '원본_후기');
  renameResponseSheet_(ss, alertForm, '원본_알림신청');

  props.setProperties({ orderFormId: orderForm.getId(), reviewFormId: reviewForm.getId(), alertFormId: alertForm.getId() });

  // 3) 응답이 들어오면 정리하는 트리거
  ScriptApp.newTrigger('주문들어옴').forForm(orderForm).onFormSubmit().create();
  ScriptApp.newTrigger('후기들어옴').forForm(reviewForm).onFormSubmit().create();
  ScriptApp.newTrigger('알림신청들어옴').forForm(alertForm).onFormSubmit().create();

  // 4) 안내 탭
  writeGuide_(guide, orderForm, reviewForm, alertForm);
  ss.setActiveSheet(guide);
  ss.moveActiveSheet(1);
  ui.alert('설정이 끝났어요.\n\n「안내」 탭에 설문지 링크 3개가 있어요.\n판매 전에 가족 휴대폰으로 테스트 주문 2건을 넣어 보고, 「주문」 탭에 잘 들어오는지 확인한 뒤 테스트 행은 지워 주세요.');
}

function header_(sheet, cols) {
  sheet.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#F7F3E9');
  sheet.setFrozenRows(1);
}

function setupOrderSheet_(sheet) {
  const cols = ORDER_COLS();
  header_(sheet, cols);
  const st = cols.indexOf('상태') + 1;
  const range = sheet.getRange(2, st, 999, 1);
  range.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  const colors = { '접수': '#EFEFEF', '입금대기': '#FFF6CC', '입금확인': '#E5F3D8', '발송완료': '#DDEBFA', '후기요청': '#EEE3F5', '취소': '#F6E0DD' };
  const all = sheet.getRange(2, 1, 999, cols.length);
  sheet.setConditionalFormatRules(Object.keys(colors).map(s =>
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=$${colLetter_(st)}2="${s}"`)
      .setBackground(colors[s]).setRanges([all]).build()));
  sheet.setColumnWidth(cols.indexOf('주소') + 1, 260);
}

function setupStockSheet_(sheet) {
  header_(sheet, ['상품', '가격(택배비 포함)', '준비 수량', '판매 수량', '남은 수량']);
  const cols = ORDER_COLS();
  const stCol = colLetter_(cols.indexOf('상태') + 1);
  CONFIG.products.forEach((p, i) => {
    const r = i + 2, qc = colLetter_(cols.indexOf(p.name) + 1);
    sheet.getRange(r, 1, 1, 5).setValues([[p.name, p.price, p.stock,
      `=SUMIFS('주문'!${qc}:${qc}, '주문'!${stCol}:${stCol}, "<>취소")`, `=C${r}-D${r}`]]);
  });
  const left = sheet.getRange(2, 5, CONFIG.products.length, 1);
  sheet.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule()
    .whenNumberLessThanOrEqualTo(3).setBackground('#F6E0DD').setFontColor('#A43D32').setRanges([left]).build()]);
  sheet.getRange(2, 2, CONFIG.products.length, 1).setNumberFormat('#,##0"원"');
  sheet.getRange(CONFIG.products.length + 3, 1).setValue('남은 수량이 3박스 이하면 빨갛게 바뀌어요 → 블로그 판매 공지의 남은 수량을 고치고, 0이 되면 메뉴 [주문 마감하기].');
}

function setupReviewSheet_(sheet) {
  header_(sheet, REVIEW_COLS);
  const c = REVIEW_COLS.indexOf('게시 상태') + 1;
  sheet.getRange(2, c, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(REVIEW_STATES, true).build());
  sheet.setColumnWidth(REVIEW_COLS.indexOf('후기') + 1, 320);
  sheet.setColumnWidth(REVIEW_COLS.indexOf('아쉬웠던 점') + 1, 220);
}

function renameResponseSheet_(ss, form, name) {
  const id = form.getId();
  const s = ss.getSheets().find(x => { const u = x.getFormUrl(); return u && u.indexOf(id) >= 0; });
  if (s) { s.setName(name); s.hideSheet(); }
}

function colLetter_(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

/* ---------------- 설문지 만들기 ---------------- */
const PHONE_RULE = () => FormApp.createTextValidation()
  .requireTextMatchesPattern('^0\\d{1,2}-?\\d{3,4}-?\\d{4}$')
  .setHelpText('예) 010-1234-5678').build();

function makeOrderForm_() {
  const f = FormApp.create(`${CONFIG.brand} ${CONFIG.year} ${CONFIG.variety} 주문서`);
  const list = CONFIG.products.map(p => `· ${p.name} — ${p.price ? p.price.toLocaleString('ko-KR') + '원 (택배비 포함)' : '가격 안내 예정'}`).join('\n');
  f.setDescription(`경북 안동 녹전면 가족 과수원 ${CONFIG.brand}입니다.\n\n${list}\n\n` +
    `주문서를 보내 주시면 ${CONFIG.replyHours}시간 안에 주문번호와 입금 안내를 문자로 보내 드려요.\n` +
    `입금은 주문 후 ${CONFIG.payHours}시간 안에 부탁드려요. 여러 곳으로 보내실 때는 주소마다 한 번씩 작성해 주세요.\n` +
    `문의: 카카오톡 채널 (${CONFIG.replyTime})`);
  f.setCollectEmail(false);
  f.setAllowResponseEdits(false);
  f.setConfirmationMessage(`주문이 접수되었어요. ${CONFIG.replyHours}시간 안에 주문번호와 입금 안내를 문자로 보내 드릴게요. 고맙습니다.`);

  f.addCheckboxItem().setTitle(Q.agree).setRequired(true)
    .setHelpText(`· 수집 항목: 주문자 이름·연락처, 받는 분 이름·연락처·주소\n· 목적: 주문 확인, 입금 안내, 상품 배송, 배송 관련 연락\n` +
      `· 보관 기간: 발송 완료 후 ${CONFIG.keepMonths}개월, 이후 삭제 (소식 받기에 따로 동의하시면 동의를 거두실 때까지 연락처 보관)\n` +
      `· 동의를 거부하실 수 있으나, 이 경우 주문이 어렵습니다.`)
    .setChoiceValues(['위 내용에 동의합니다']);
  f.addTextItem().setTitle(Q.name).setHelpText('입금자명과 같게 적어 주세요').setRequired(true);
  f.addTextItem().setTitle(Q.phone).setValidation(PHONE_RULE()).setRequired(true);
  const qtys = Array.from({ length: CONFIG.maxQtyPerOrder + 1 }, (_, i) => `${i}박스`);
  CONFIG.products.forEach(p => f.addListItem().setTitle(qtyTitle(p)).setChoiceValues(qtys).setRequired(true)
    .setHelpText(p.price ? `${p.price.toLocaleString('ko-KR')}원 (택배비 포함)` : ''));
  f.addMultipleChoiceItem().setTitle(Q.same).setChoiceValues(['예', '아니요 (선물로 보내기)']).setRequired(true);
  f.addTextItem().setTitle(Q.rname).setHelpText('주문자와 다를 때만 적어 주세요');
  f.addTextItem().setTitle(Q.rphone).setHelpText('주문자와 다를 때만 적어 주세요');
  f.addParagraphTextItem().setTitle(Q.addr).setHelpText('예) 04500 서울시 ○○구 ○○로 00, 000동 000호').setRequired(true);
  f.addTextItem().setTitle(Q.memo).setHelpText('예) 문 앞에 놓아 주세요');
  if (CONFIG.giftCard) f.addParagraphTextItem().setTitle(Q.card).setHelpText('선물로 보내실 때만 적어 주세요. 손으로 옮겨 적어 넣어 드려요.');
  f.addCheckboxItem().setTitle(Q.news).setChoiceValues(['다음 판매 소식을 문자/카톡으로 받겠습니다']);
  return f;
}

function makeReviewForm_() {
  const f = FormApp.create(`${CONFIG.brand} 구매 후기`);
  f.setDescription('사과는 잘 받으셨나요? 좋았던 점도, 아쉬웠던 점도 편하게 적어 주세요. 아쉬운 말씀은 다음 판매 때 꼭 고치겠습니다.\n사진도 보내 주실 분은 카카오톡 채널로 보내 주세요.');
  f.setCollectEmail(false);
  f.setConfirmationMessage('후기 고맙습니다. 보내 주신 이야기는 가족이 함께 읽어요.');
  f.addCheckboxItem().setTitle(Q.agree).setRequired(true)
    .setHelpText(`· 수집 항목: 성함, 주문번호 또는 연락처 뒷자리(선택), 후기 내용\n· 목적: 후기 확인과 답변, 동의하신 경우 블로그 '구매 후기' 소개\n` +
      `· 보관 기간: 블로그 소개에 동의하시면 동의를 거두실 때까지, 아니면 확인 후 ${CONFIG.keepMonths}개월 뒤 삭제\n· 동의를 거부하실 수 있으나, 이 경우 후기를 받을 수 없습니다.`)
    .setChoiceValues(['위 내용에 동의합니다']);
  f.addTextItem().setTitle(Q.rvName).setHelpText('블로그에는 김○○처럼 일부를 가려서 올려요').setRequired(true);
  f.addTextItem().setTitle(Q.rvRef).setHelpText('실제 주문하신 분인지 확인하는 데만 써요');
  f.addTextItem().setTitle(Q.rvRegion).setHelpText('예) 서울, 경기 성남');
  f.addParagraphTextItem().setTitle(Q.rvText).setRequired(true);
  f.addParagraphTextItem().setTitle(Q.rvBad).setHelpText('상자 상태, 크기, 배송 등 무엇이든 괜찮아요');
  f.addMultipleChoiceItem().setTitle(Q.rvConsent).setRequired(true)
    .setChoiceValues(['네, 소개해도 좋아요 (이름은 일부 가려 주세요)', '아니요, 가족분들만 봐 주세요']);
  return f;
}

function makeAlertForm_() {
  const f = FormApp.create(`${CONFIG.brand} 다음 판매 알림 신청`);
  f.setDescription('다음 판매를 시작할 때 문자나 카톡으로 한 번 알려 드려요. 광고 문자는 보내지 않아요.');
  f.setCollectEmail(false);
  f.setConfirmationMessage('신청되었어요. 다음 판매 때 알려 드릴게요.');
  f.addCheckboxItem().setTitle(Q.agree).setRequired(true)
    .setHelpText('· 수집 항목: 성함, 연락처\n· 목적: 다음 판매 시작 알림\n· 보관 기간: 알림을 그만 받겠다고 하실 때까지\n· 동의를 거부하실 수 있으나, 이 경우 알림을 보내 드릴 수 없습니다.')
    .setChoiceValues(['위 내용에 동의합니다']);
  f.addTextItem().setTitle(Q.alName).setRequired(true);
  f.addTextItem().setTitle(Q.alPhone).setValidation(PHONE_RULE()).setRequired(true);
  return f;
}

function writeGuide_(sheet, orderForm, reviewForm, alertForm) {
  sheet.clear();
  const rows = [
    [`${CONFIG.brand} 주문장부 — 안내`, ''],
    ['', ''],
    ['블로그·카톡에 넣는 링크 (손님용)', ''],
    ['주문서', orderForm.getPublishedUrl()],
    ['구매 후기', reviewForm.getPublishedUrl()],
    ['다음 판매 알림 신청', alertForm.getPublishedUrl()],
    ['', ''],
    ['설문지 고치는 곳 (가족만)', ''],
    ['주문서 편집', orderForm.getEditUrl()],
    ['후기 편집', reviewForm.getEditUrl()],
    ['알림 신청 편집', alertForm.getEditUrl()],
    ['', ''],
    ['하루 두 번 (아침·저녁 10분)', '① 「주문」 탭 새 줄 확인 → 입금 안내 문자 → 상태 「입금대기」\n② 은행 앱에서 입금 확인 → 상태 「입금확인」 + 확정 문자\n③ 「상품·재고」 남은 수량 확인 → 블로그 판매 공지 고치기'],
    ['후기', '「후기」 탭에서 동의한 후기만 게시 상태를 「블로그에 올림」으로 → 메뉴 [후기 모음 글 초안 만들기] → 복사해서 블로그에 직접 올리기. 내용은 고치지 않아요.'],
    ['지키기', '이 파일은 가족만 보기. 「링크가 있는 모든 사용자」로 공유하지 않기. 발송 후 ' + CONFIG.keepMonths + '개월 지나면 메뉴 [보관 기간 지난 개인정보 지우기].'],
  ];
  sheet.getRange(1, 1, rows.length, 2).setValues(rows).setVerticalAlignment('top').setWrap(true);
  sheet.getRange('A1').setFontSize(16).setFontWeight('bold');
  [3, 8].forEach(r => sheet.getRange(r, 1).setFontWeight('bold').setFontColor('#48563C'));
  sheet.setColumnWidth(1, 220); sheet.setColumnWidth(2, 620);
}

/* ---------------- 응답이 들어올 때 ---------------- */
function answers_(e) {
  const a = {};
  e.response.getItemResponses().forEach(r => { a[r.getItem().getTitle()] = r.getResponse(); });
  return a;
}
const str_ = v => Array.isArray(v) ? v.join(', ') : (v == null ? '' : String(v));

function 주문들어옴(e) {
  const lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(e.source.getDestinationId());
    const sheet = ss.getSheetByName('주문');
    const a = answers_(e);
    const when = e.response.getTimestamp();
    const prefix = Utilities.formatDate(when, TZ, 'yyMMdd') + '-';
    const used = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat().filter(v => String(v).indexOf(prefix) === 0).length : 0;
    const no = prefix + String(used + 1).padStart(2, '0');

    const prices = readPrices_(ss);
    const qtys = CONFIG.products.map(p => parseInt(str_(a[qtyTitle(p)]), 10) || 0);
    const boxes = qtys.reduce((s, q) => s + q, 0);
    const amount = CONFIG.products.reduce((s, p, i) => s + qtys[i] * (prices[p.name] || 0), 0);
    const gift = str_(a[Q.same]).indexOf('아니요') === 0;
    const memo = [];
    if (!boxes) memo.push('수량 0박스 — 손님께 확인 필요');
    if (gift && !str_(a[Q.rname])) memo.push('선물인데 받는 분 성함 없음');

    const row = [no, when, '접수', str_(a[Q.name]), str_(a[Q.phone])].concat(qtys)
      .concat([boxes, amount || '', gift ? str_(a[Q.rname]) : str_(a[Q.name]), gift ? str_(a[Q.rphone]) : str_(a[Q.phone]),
               str_(a[Q.addr]), str_(a[Q.memo]), str_(a[Q.card]), a[Q.news] ? '동의' : '',
               '', '', '', '', '', '', memo.join(' / ')]);
    sheet.appendRow(row);
    sheet.getRange(sheet.getLastRow(), 2).setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange(sheet.getLastRow(), ORDER_COLS().indexOf('주문 금액') + 1).setNumberFormat('#,##0');

    if (a[Q.news]) addCustomer_(ss, str_(a[Q.name]), str_(a[Q.phone]), when, '주문서', '');
  } finally { lock.releaseLock(); }
}

function readPrices_(ss) {
  const s = ss.getSheetByName('상품·재고'), out = {};
  if (s.getLastRow() < 2) return out;
  s.getRange(2, 1, s.getLastRow() - 1, 2).getValues().forEach(r => { if (r[0]) out[r[0]] = Number(r[1]) || 0; });
  return out;
}

function addCustomer_(ss, name, phone, when, route, memo) {
  const s = ss.getSheetByName('손님');
  const norm = p => String(p).replace(/\D/g, '');
  const exists = s.getLastRow() > 1 && s.getRange(2, 2, s.getLastRow() - 1, 1).getValues().flat().some(p => norm(p) === norm(phone));
  if (!exists) s.appendRow([name, phone, Utilities.formatDate(when, TZ, 'yyyy-MM-dd'), route, '동의', memo]);
}

const mask_ = n => { n = String(n || '').trim(); return n ? n[0] + '○'.repeat(Math.max(1, n.length - 1)) : '익명'; };

function 후기들어옴(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(e.source.getDestinationId());
  const s = ss.getSheetByName('후기');
  const a = answers_(e);
  const ok = str_(a[Q.rvConsent]).indexOf('네') === 0;
  s.appendRow([e.response.getTimestamp(), str_(a[Q.rvName]), mask_(a[Q.rvName]), str_(a[Q.rvRef]), str_(a[Q.rvRegion]),
               str_(a[Q.rvText]), str_(a[Q.rvBad]), ok ? '동의' : '동의 안 함', ok ? '확인 전' : '올리지 않음', '', '']);
  s.getRange(s.getLastRow(), 1).setNumberFormat('yyyy-mm-dd hh:mm');
}

function 알림신청들어옴(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(e.source.getDestinationId());
  const a = answers_(e);
  addCustomer_(ss, str_(a[Q.alName]), str_(a[Q.alPhone]), e.response.getTimestamp(), '알림 신청', '대기자');
}

/* ---------------- 메뉴 기능 ---------------- */
function 후기글초안만들기() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s = ss.getSheetByName('후기');
  const rows = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, REVIEW_COLS.length).getValues() : [];
  const idx = n => REVIEW_COLS.indexOf(n);
  const pick = rows.filter(r => r[idx('게시 상태')] === '블로그에 올림' && r[idx('블로그 소개 동의')] === '동의');
  const ui = SpreadsheetApp.getUi();
  if (!pick.length) { ui.alert('「후기」 탭에서 게시 상태가 「블로그에 올림」이고 손님이 동의한 후기가 아직 없어요.'); return; }
  let t = `[구매 후기] ${CONFIG.year} ${CONFIG.variety} 사과를 받아 보신 분들의 이야기\n\n`;
  t += `보내 주신 후기 중 ${pick.length}분의 이야기를 소개해요.\n(모두 동의를 받고 소개합니다. 이름은 일부 가렸어요.)\n\n`;
  pick.forEach(r => { t += `${r[idx('지역')] ? r[idx('지역')] + ' ' : ''}${r[idx('블로그 표시 이름')]}님\n"${r[idx('후기')]}"\n\n`; });
  const bad = pick.filter(r => r[idx('아쉬웠던 점')]);
  if (bad.length) {
    t += '아쉬웠다는 말씀도 있었어요\n';
    bad.forEach(r => { t += `"${r[idx('아쉬웠던 점')]}"\n→ 다음 판매부터는 [고친 점을 직접 적어 주세요]\n\n`; });
  }
  t += `──────────────\n${CONFIG.brand} | 경북 안동 녹전면 가족 과수원\n· 후기 남기기 → [구매 후기 설문지 링크]\n· 문의 → [카카오톡 채널 링크]`;
  const d = ss.getSheetByName('후기 글 초안');
  d.clear(); d.getRange('A1').setValue(t).setWrap(true).setVerticalAlignment('top');
  ss.setActiveSheet(d);
  ui.alert('「후기 글 초안」 탭에 만들었어요. A1 칸을 복사해서 블로그 \'구매 후기\'에 새 글로 붙여 넣으세요.\n[ ] 안의 내용은 직접 고쳐 주세요. 올린 뒤에는 「후기」 탭의 게시일을 적어 두세요.');
}

function 주문마감() { setAccepting_(false); }
function 주문다시열기() { setAccepting_(true); }
function setAccepting_(on) {
  const id = PropertiesService.getDocumentProperties().getProperty('orderFormId');
  const ui = SpreadsheetApp.getUi();
  if (!id) { ui.alert('먼저 [처음 설정]을 해 주세요.'); return; }
  const f = FormApp.openById(id);
  f.setAcceptingResponses(on);
  if (!on) f.setCustomClosedFormMessage('이번 판매는 마감되었어요. 고맙습니다. 다음 판매 소식은 블로그나 카카오톡 채널에서 알려 드릴게요.');
  ui.alert(on ? '주문서를 다시 열었어요.' : '주문서를 마감했어요. 블로그 판매 공지 제목 앞에 [마감]을 붙여 주세요.');
}

function 개인정보정리() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s = ss.getSheetByName('주문');
  const cols = ORDER_COLS(), c = n => cols.indexOf(n);
  if (s.getLastRow() < 2) return;
  const data = s.getRange(2, 1, s.getLastRow() - 1, cols.length).getValues();
  const limit = new Date(); limit.setMonth(limit.getMonth() - CONFIG.keepMonths);
  const targets = [];
  data.forEach((r, i) => {
    const sent = r[c('발송일')], st = r[c('상태')];
    const old = (sent instanceof Date && sent < limit) || (st === '취소' && r[c('접수 시각')] instanceof Date && r[c('접수 시각')] < limit);
    if (old && (r[c('주문자')] || r[c('주소')])) targets.push(i + 2);
  });
  const ui = SpreadsheetApp.getUi();
  if (!targets.length) { ui.alert(`보관 기간(${CONFIG.keepMonths}개월)이 지난 주문이 없어요.`); return; }
  const ok = ui.alert(`${targets.length}건의 주문에서 이름·연락처·주소·받는 분 정보·메시지 카드를 지웁니다.\n주문번호·수량·금액·날짜는 매출 정리를 위해 남겨요.\n\n지운 정보는 되돌릴 수 없어요. 진행할까요?`, ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const wipe = ['주문자', '연락처', '받는 분', '받는 분 연락처', '주소', '배송 요청', '메시지 카드', '입금자명', '송장번호'];
  targets.forEach(row => wipe.forEach(n => s.getRange(row, c(n) + 1).setValue('(삭제)')));
  ui.alert(`${targets.length}건 정리했어요. 숨겨진 「원본_주문서」 탭에도 같은 정보가 남아 있으니, 설문지 [응답] 탭에서 오래된 응답을 함께 지워 주세요.`);
}
