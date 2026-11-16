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

    // 소득분위: 내 구간의 큰 값이 신청 상한보다 크면 제외
    if (cond.income != "" && Number(cond.income) > s.maxIncome) {
      ok = false;
    }

    // 성적: 내 성적이 필요 성적보다 낮으면 제외
    if (cond.gpa != "" && Number(cond.gpa) < s.minGpa) {
      ok = false;
    }

    // 자녀수: 내 자녀수가 필요 자녀수보다 적으면 제외
    if (cond.children != "" && Number(cond.children) < s.minChildren) {
      ok = false;
    }

    // 학년: 내 학년이 신청 가능한 최소 학년보다 낮으면 제외
    if (cond.schoolgrade != "" && Number(cond.schoolgrade) < s.minGrade) {
      ok = false;
    }

    if (ok == true) {
      result.push(s);
    }
  }

  return result;
}