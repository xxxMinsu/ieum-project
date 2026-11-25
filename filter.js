// 지역이 맞는지 확인 (직접 입력: region 한 개 / API: regions 목록)
function matchRegion(s, region) {
  if (region == "") {
    return true;
  }
  if (s.region == "전국") {
    return true;
  }
  if (s.regions != undefined) {
    for (let i = 0; i < s.regions.length; i++) {
      if (s.regions[i] == "전국" || s.regions[i] == region) {
        return true;
      }
    }
    return false;
  }
  return s.region == region;
}

// 공고 설명에서 저소득층 대상 여부를 확인
function isLowIncomeScholarship(s) {
  if (typeof s.lowIncome === "boolean") return s.lowIncome;
  const text = String(s.name || "") + " " + String(s.condition || "");
  return /저소득|기초\s*생활|차상위|교육급여|수급자/.test(text);
}

// 선택한 장학금 구분과 데이터의 구분이 같은지 확인
function matchesScholarshipType(s, type) {
  if (type == "") return true;
  const actualType = s.scholarshipType || (s.source == "api" ? "national" : "private");
  return actualType == type;
}

// 조건에 맞는 장학금만 골라서 새 배열로 돌려줌
function filterScholarships(list, cond) {
  let result = [];

  for (let i = 0; i < list.length; i++) {
    let s = list[i];
    let ok = true;   // 처음엔 통과라고 가정하고, 안 맞으면 false로 바꿈

    // 지역
    if (matchRegion(s, cond.region) == false) {
      ok = false;
    }

    // 전공: 전체이거나 내 전공과 같아야 함
    if (cond.major != "" && s.major != "전체" && s.major != cond.major) {
      ok = false;
    }

    // 저소득층 여부
    if (cond.income == "low-income" && isLowIncomeScholarship(s) == false) {
      ok = false;
    }
    if (cond.income == "exclude-low-income" && isLowIncomeScholarship(s) == true) {
      ok = false;
    }

    // 장학금 구분
    if (matchesScholarshipType(s, cond.scholarshipType) == false) {
      ok = false;
    }

    // 자녀수: 내 자녀수가 필요 자녀수보다 적으면 제외
    if (cond.children != "" && Number(cond.children) < s.minChildren) {
      ok = false;
    }

    if (ok == true) {
      result.push(s);
    }
  }

  return result;
}
