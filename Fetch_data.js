// Fetch_data.js : API 호출 → 장학제도만 선택 → data.js 파일 생성 (Node.js 18+)
//
// 실행: node --env-file=.env Fetch_data.js   (환경변수에 이미 등록했다면: node Fetch_data.js)
// 인증키는 이 파일을 실행하는 내 컴퓨터에서만 쓰이고, 만들어지는 data.js에는 들어가지 않아요.

const fs = require("fs");
const { FIELDS, RULES, scoreItem } = require("./API_filter");

const KEY = process.env.YOUTH_API_KEY;
if (!KEY) { console.error("YOUTH_API_KEY 환경변수를 먼저 설정하세요."); process.exit(1); }

const KEYWORDS = ["장학", "등록금", "학자금"];   // 정책명 검색어 (넓게 받고 점수 필터로 거름)
const PAGE_SIZE = 100;
const MAX_PAGES = 5;
const ID_FIELD = "plcyNo";                       // 정책 고유번호 항목 이름 (확인 필요)

// 법정시군구 코드 앞 2자리 → 시·도 이름 (main.html 선택 상자의 값과 같은 짧은 이름)
const SIDO = { "11": "서울", "26": "부산", "27": "대구", "28": "인천", "29": "광주",
  "30": "대전", "31": "울산", "36": "세종", "41": "경기", "42": "강원", "51": "강원",
  "43": "충북", "44": "충남", "45": "전북", "52": "전북", "46": "전남",
  "47": "경북", "48": "경남", "50": "제주" };

// 전공 이름은 main.html의 select 값(공학계열, 인문계열, 예체능계열)과 같게
const MAJOR_WORDS = { "공학계열": ["이공계", "공학", "과학"], "인문계열": ["인문", "사회과학"], "예체능계열": ["예체능", "예술", "체육"] };

async function fetchPage(keyword, page) {
  const url = new URL("https://www.youthcenter.go.kr/go/ythip/getPlcy");
  url.searchParams.set("apiKeyNm", KEY);
  url.searchParams.set("pageNum", String(page));
  url.searchParams.set("pageSize", String(PAGE_SIZE));
  url.searchParams.set("rtnType", "json");
  url.searchParams.set("plcyNm", keyword);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const cut = (t, n) => (t.length > n ? t.slice(0, n) + "…" : t);

// 카드에는 긴 지원내용 대신 개인별 금액만 짧게 표시
function summarizeAmount(value) {
  const text = String(value ?? "").replace(/\s+/g, " ");
  if (!text) return "금액 공고 확인";
  if (text.includes("등록금 전액")) return "등록금 전액";
  if (text.includes("등록금 범위")) return "등록금 범위 내";
  if (/총\s*[\d,.]+\s*억/.test(text) && !/(1인|1인당|1명당|개인별)/.test(text)) {
    return "금액 공고 확인";
  }
  const m = text.match(/(최대\s*)?(\d[\d,]*(?:\.\d+)?)\s*(억|만)\s*원?/);
  if (!m) return "금액 공고 확인";
  const prefix = m[1] ? "최대 " : "";
  return prefix + m[2].replace(/,/g, "") + m[3] + " 원";
}

function parseDeadline(text) {
  const dates = String(text).replace(/[-./]/g, "").match(/\d{8}/g);
  if (!dates) return null;                         // 상시 모집 등 → null
  const d = dates[dates.length - 1];
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
}

// API 정책 1개 → card.js, filter.js가 쓰는 형식으로 변환
function toScholarship(item) {
  const get = (k) => String(item[FIELDS[k]] ?? "");
  const regions = [...new Set(get("regionCodes").split(",").map((c) => SIDO[c.trim().slice(0, 2)]).filter(Boolean))];
  const kw = get("name") + get("keywords") + get("explain");
  const majors = Object.keys(MAJOR_WORDS).filter((m) => MAJOR_WORDS[m].some((w) => kw.includes(w)));

  const notes = [];
  const ageMin = Number(get("ageMin")), ageMax = Number(get("ageMax"));
  if (ageMin || ageMax) notes.push(`대상 연령 만 ${ageMin || "?"}~${ageMax || "?"}세`);
  if (!regions.length) notes.push("대상 지역은 공고에서 확인하세요");
  notes.push("학년·소득 조건은 공고에서 확인하세요");

  const eligibilityText = get("name") + " " + get("keywords") + " " + get("explain");

  return {
    scholarshipType: "national",
    lowIncome: /저소득|기초\s*생활|차상위|교육급여|수급자/.test(eligibilityText),
    region: regions.length === 0 ? "전국" : regions.length === 1 ? regions[0] : regions[0] + " 외",
    regions: regions.length ? regions : ["전국"],  // 필터가 지역을 비교할 때 쓰는 목록
    sigungu: "",
    deadline: parseDeadline(get("period")),
    name: get("name") || "이름 없음",
    org: get("agency"),
    amount: null,                                  // API는 금액이 글이라 숫자로 못 바꿔요
    amountText: summarizeAmount(get("support")),
    condition: cut(get("explain"), 60),
    link: get("url") || String(item.refUrlAddr1 ?? ""),
    minGrade: 1, maxIncome: 10, minGpa: 0, minChildren: 0,   // API로 알 수 없는 조건은 "제한 없음"으로
    major: majors.length === 1 ? majors[0] : "전체",          // 전공이 하나로 정해질 때만 그 전공
    note: notes.join(" · "),
    source: "api"
  };
}

(async () => {
  // 1) 받아오기
  const byId = new Map();
  for (const keyword of KEYWORDS) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = await fetchPage(keyword, page);
      const items = data?.result?.youthPolicyList ?? [];
      const total = data?.result?.pagging?.totCount ?? 0;
      items.forEach((it) => byId.set(it[ID_FIELD] ?? JSON.stringify(it), it));
      console.log(`"${keyword}" ${page}페이지: ${items.length}건 (전체 ${total}건)`);
      if (items.length === 0 || page * PAGE_SIZE >= total) break;
    }
  }

  // 2) 장학제도만 선택
  const scored = [...byId.values()].map((item) => ({ item, ...scoreItem(item) }));
  const picked = scored.filter((x) => x.score >= RULES.threshold);
  console.log(`\n전체 ${scored.length}건 중 장학제도 ${picked.length}건 선택`);
  scored.filter((x) => x.score < RULES.threshold).slice(0, 10)
    .forEach((x) => console.log(`  제외 [${x.score}점] ${x.item[FIELDS.name]}`));

  // 3) 직접 입력한 장학금(민간 재단 등)이 있으면 합치기: manual-data.json
  //    (항목 이름은 이 파일의 toScholarship 결과와 똑같이: region, sigungu, major, minGpa, maxIncome, minChildren, minGrade, amount, deadline, name, org, condition, link)
  let manual = [];
  if (fs.existsSync("manual-data.json")) manual = JSON.parse(fs.readFileSync("manual-data.json", "utf-8"));
  const all = [];
  const seen = new Set();
  for (const scholarship of [...manual, ...picked.map((x) => toScholarship(x.item))]) {
    const key = [scholarship.name, scholarship.region, scholarship.org]
      .map((v) => String(v ?? "").replace(/\s+/g, "").toLowerCase()).join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(scholarship);
  }

  // 4) data.js 생성
  const date = new Date().toISOString().slice(0, 10);
  fs.writeFileSync("data.js",
`// 이 파일은 Fetch_data.js가 자동으로 만들어요. 직접 고치지 마세요. (갱신일 ${date})
let DATA_UPDATED = "${date}";
let scholarships = ${JSON.stringify(all, null, 2)};
`);
  fs.writeFileSync("filter-report.json", JSON.stringify(
    scored.map((x) => ({ name: x.item[FIELDS.name], score: x.score, picked: x.score >= RULES.threshold, reasons: x.reasons })), null, 2));
  console.log(`\ndata.js 생성 완료 (엑셀 ${manual.length}건 + API 선별 ${picked.length}건, 중복 제거 후 총 ${all.length}건)`);
  console.log("filter-report.json: 각 정책의 점수와 이유 (점검용)");
})();
