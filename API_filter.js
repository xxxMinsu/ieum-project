// scholarship-filter.js : API 응답에서 "장학제도"만 골라내는 필터 (Node.js용)
//
// 방식: 정책마다 점수를 매기고, 기준점(threshold) 이상이면 장학제도로 봐요.
// 틀린 선택이 보이면 아래 RULES의 단어와 점수만 고치면 돼요.
 
// ⚠️ 항목 이름은 추정값이에요. data.js의 FIELD_MAP과 같은 값으로 맞춰 주세요.
const FIELDS = {
  name: "plcyNm",          // 정책명
  explain: "plcyExplnCn",  // 정책 설명
  support: "plcySprtCn",   // 지원 내용
  keywords: "plcyKywdNm",  // 정책 키워드
  category: "lclsfNm",     // 대분류
  subCategory: "mclsfNm",  // 중분류
  agency: "sprvsnInstCdNm",// 주관기관
  period: "aplyYmd",       // 신청 기간
  url: "aplyUrlAddr",      // 신청 URL
  ageMin: "sprtTrgtMinAge",// 대상 최소 나이
  ageMax: "sprtTrgtMaxAge",// 대상 최대 나이
  regionCodes: "zipCd"     // 법정시군구 코드
};
 
const RULES = {
  threshold: 4,                         // 이 점수 이상이면 장학제도로 선택
  includeLoan: false,                   // true면 학자금 대출 이자 지원 같은 것도 포함
  nameStrong: ["장학"],                 // 정책명에 있으면 거의 확실 (+5)
  nameMedium: ["등록금", "학자금", "학비"], // 정책명에 있으면 가능성 높음 (+3)
  bodyStrong: ["장학"],                 // 설명·지원내용·키워드에 있으면 (+2)
  bodyMedium: ["등록금", "학비"],       // 설명·지원내용에 있으면 (+1)
  categoryHints: ["교육", "학업"],      // 분류에 있으면 (+1)
  loanWords: ["대출", "이자", "상환"],  // 대출 관련이면 감점 (-3)
  // "장학사업"도 "장학사"로 시작해 잘못 제외하므로, 교육전문직 문맥만 제외
  excludeWords: ["교육청 장학사", "교육청 장학관", "장학사 채용", "장학관 채용", "장학지도 담당"]
};
 
const text = (item, key) => String(item[FIELDS[key]] ?? "");
const has = (str, words) => words.some((w) => str.includes(w));
 
// 정책 1개의 점수와 이유를 돌려줘요
function scoreItem(item) {
  const name = text(item, "name");
  const body = text(item, "explain") + " " + text(item, "support");
  const kw = text(item, "keywords");
  const cat = text(item, "category") + " " + text(item, "subCategory");
 
  let score = 0;
  const reasons = [];
  const add = (n, why) => { score += n; reasons.push(`${n > 0 ? "+" : ""}${n} ${why}`); };
 
  if (has(name + body + kw, RULES.excludeWords)) {
    return { score: -99, reasons: ["제외 단어 포함"] };
  }
 
  if (has(name, RULES.nameStrong)) add(5, "정책명에 '장학'");
  else if (has(name, RULES.nameMedium)) add(3, "정책명에 등록금·학자금");
 
  if (has(body, RULES.bodyStrong)) add(2, "설명·지원내용에 '장학'");
  else if (has(body, RULES.bodyMedium)) add(1, "설명·지원내용에 등록금");
  if (has(kw, RULES.bodyStrong)) add(2, "키워드에 '장학'");
  if (has(cat, RULES.categoryHints)) add(1, "교육 분야 분류");
 
  if (!RULES.includeLoan && has(name + body, RULES.loanWords) && !has(name, RULES.nameStrong)) {
    add(-3, "대출 관련 정책");
  }
  return { score, reasons };
}
 
const isScholarship = (item) => scoreItem(item).score >= RULES.threshold;
 
module.exports = { FIELDS, RULES, scoreItem, isScholarship };
