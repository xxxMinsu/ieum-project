// 마감일까지 남은 일수 (오늘이면 0, 지났으면 음수)
function getDday(deadline) {
  let today = new Date();
  today.setHours(0, 0, 0, 0);
  let end = new Date(deadline + "T00:00:00");
  return Math.round((end - today) / (1000 * 60 * 60 * 24));
}

// 장학금 1개 → 카드 HTML 문자열
function makeCard(s) {
  let place = s.region;
  if (s.sigungu != "" && s.sigungu != undefined) {
    place = s.region + " " + s.sigungu;
  }

  // 마감일: 날짜가 없으면(상시 모집 등) "상시"로 표시
  let color = "green";
  let dayText = "일정 확인";

  // 접수시작일이 아직 오지 않았으면(접수 예정) 파란색으로 예정일 표시
  let isUpcoming = s.startDate && getDday(s.startDate) > 0;

  if (isUpcoming) {
    color = "blue";
    let sd = s.startDate.split("-");
    dayText = Number(sd[1]) + "/" + Number(sd[2]) + " 예정";
  } else if (s.deadline != null && s.deadline != "") {

    let d = getDday(s.deadline);
    dayText = "D-" + d;

    if (d <= 30) {
      color = "yellow";
    }
    if (d <= 7) {
      color = "red";
    }
    if (d == 0) {
      dayText = "D-Day";
    }
    if (d < 0) {
      color = "gray";
      dayText = "마감";
    }
  }

  // 금액: 숫자가 있으면 "300만 원", 없으면 API가 준 글, 그것도 없으면 "공고 참고"
  let money = "공고 참고";
  if (s.amount != null) {
    money = s.amount + "만 원";
  } else if (s.amountText != undefined && s.amountText != "") {
    money = s.amountText;
  }

  let html = "";
  html += '<div class="scholarship-card card-' + color + '">';
  html += '  <div class="card-header">';
  html += '    <span class="card-tag">' + place + '</span>';
  html += '    <span class="d-day">' + dayText + '</span>';
  html += '  </div>';
  html += '  <div class="card-body">';
  html += '    <h3 class="card-title">' + s.name + '</h3>';
  html += '    <p class="card-org">' + s.org + '</p>';
  html += '    <p class="card-info">';
  html += '      ' + money;
  html += '    </p>';
  html += '  </div>';
  html += '  <div class="card-footer">';
  if (s.link) {
    html += '    <a class="detail-btn" href="' + s.link + '" target="_blank" rel="noopener">공식 사이트</a>';
  } else {
    html += '    <span class="detail-btn">공식 사이트</span>';
  }
  html += '  </div>';
  html += '</div>';

  return html;
}

// 페이지당 카드 수와 현재 목록/페이지
const ITEMS_PER_PAGE = 20;
let currentScholarshipList = [];
let currentPage = 1;

// 금액을 만 원 단위 숫자로 변환. 확인할 수 없는 금액은 -1
function getAmountValue(s) {
  if (s.amount !== null && s.amount !== undefined && Number.isFinite(Number(s.amount))) {
    return Number(s.amount);
  }

  const text = String(s.amountText || "").replace(/,/g, "");
  const match = text.match(/(\d+(?:\.\d+)?)\s*(억|만)\s*원/);
  if (!match) return -1;

  const value = Number(match[1]);
  return match[2] === "억" ? value * 10000 : value;
}

// 마감일 있는 장학금 → 예정일 있는 장학금 → 일정 확인 순으로 정렬
function compareDeadline(a, b) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function parseDate(value) {
    if (!value) return null;
    const date = new Date(value + "T00:00:00");
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function getRank(s) {
    const startDate = parseDate(s.startDate);
    if (startDate && startDate > today) {
      return { group: 1, date: startDate.getTime() };
    }

    const deadline = parseDate(s.deadline);
    if (!deadline) return { group: 3, date: Infinity };
    if (deadline >= today) return { group: 0, date: deadline.getTime() };
    return { group: 2, date: deadline.getTime() };
  }

  const first = getRank(a);
  const second = getRank(b);
  return first.group - second.group || first.date - second.date;
}

function getSortedScholarships(list) {
  const sorted = [...list];
  const sortOrder = document.getElementById("sort-order")?.value || "deadline";

  if (sortOrder === "deadline") {
    sorted.sort(compareDeadline);
  } else if (sortOrder === "amount") {
    sorted.sort((a, b) => {
      const amountA = getAmountValue(a);
      const amountB = getAmountValue(b);
      if (amountA < 0 && amountB < 0) return 0;
      if (amountA < 0) return 1;
      if (amountB < 0) return -1;
      return amountB - amountA;
    });
  }

  return sorted;
}

// 목록 표시: 필터 적용 직후에는 첫 페이지부터 보여줌
function showCards(list) {
  currentScholarshipList = [...list];
  currentPage = 1;
  renderCurrentPage();
}

function changeSort() {
  currentPage = 1;
  renderCurrentPage();
}

function changePage(page) {
  currentPage = page;
  renderCurrentPage();
  document.getElementById("card-list").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderCurrentPage() {
  const box = document.getElementById("card-list");
  const count = document.getElementById("result-count");
  const pagination = document.getElementById("pagination");
  const sorted = getSortedScholarships(currentScholarshipList);
  const totalPages = Math.ceil(sorted.length / ITEMS_PER_PAGE);

  count.textContent = "총 " + sorted.length + "개의 장학금을 찾았어요";

  if (sorted.length === 0) {
    box.innerHTML = '<p class="empty">조건에 맞는 장학금이 없어요.</p>';
    pagination.innerHTML = "";
    return;
  }

  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = sorted.slice(start, start + ITEMS_PER_PAGE);
  box.innerHTML = pageItems.map(makeCard).join("");

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  let buttons = '<button type="button" onclick="changePage(' + (currentPage - 1) +
    ')" ' + (currentPage === 1 ? "disabled" : "") + '>이전</button>';

  for (let page = 1; page <= totalPages; page++) {
    buttons += '<button type="button" class="' + (page === currentPage ? "active" : "") +
      '" onclick="changePage(' + page + ')">' + page + '</button>';
  }

  buttons += '<button type="button" onclick="changePage(' + (currentPage + 1) +
    ')" ' + (currentPage === totalPages ? "disabled" : "") + '>다음</button>';
  pagination.innerHTML = buttons;
}

