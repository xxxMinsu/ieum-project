// check-api.js : API가 실제로 무엇을 돌려주는지 확인 (인증키는 출력하지 않아요)
const KEY = process.env.YOUTH_API_KEY;
if (!KEY) { console.error("YOUTH_API_KEY가 없어요."); process.exit(1); }

(async () => {
  const url = new URL("https://www.youthcenter.go.kr/go/ythip/getPlcy");
  url.searchParams.set("apiKeyNm", KEY);
  url.searchParams.set("pageNum", "1");
  url.searchParams.set("pageSize", "3");
  url.searchParams.set("rtnType", "json");
  url.searchParams.set("plcyNm", "장학");

  const res = await fetch(url);
  console.log("HTTP 상태:", res.status);

  const text = await res.text();
  console.log("\n[응답 앞부분]\n" + text.slice(0, 400));

  try {
    const data = JSON.parse(text);
    console.log("\n[맨 위 항목 이름]", Object.keys(data));
    if (data.result) console.log("[result 안 항목 이름]", Object.keys(data.result));
    const list = data.result && data.result.youthPolicyList;
    if (list && list.length > 0) {
      console.log("\n[정책 1건의 항목 이름]\n", Object.keys(list[0]));
      console.log("\n[정책 1건 내용]\n", JSON.stringify(list[0], null, 2).slice(0, 3000));
    } else {
      console.log("\n정책 목록이 비어 있어요.");
    }
  } catch (e) {
    console.log("\nJSON이 아니에요 (오류 메시지일 수 있어요).");
  }
})();