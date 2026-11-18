let calYear;
let calMonth;
let calSelected;

// 숫자를 두 자리 문자열로 변환
function twoDigit(n) {
  return n < 10 ? "0" + n : "" + n;
}

// "YYYY-MM-DD" 형식 날짜 생성
function makeDateText(year, month, day) {
  return year + "-" + twoDigit(month + 1) + "-" + twoDigit(day);
}

// HTML 특수문자 이스케이프
function escapeText(text) {
  let div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// 로그인 사용자 기준 일정 조회
function getMemos() {
  let text = localStorage.getItem("memos_" + getLoginUser());
  return text == null ? {} : JSON.parse(text);
}

// 일정 저장
function saveMemos(memos) {
  localStorage.setItem("memos_" + getLoginUser(), JSON.stringify(memos));
}

// 특정 날짜 마감 장학금 조회
function getDeadlines(dateText) {
  let result = [];
  for (let i = 0; i < scholarships.length; i++) {
    if (scholarships[i].deadline == dateText) {
      result.push(scholarships[i]);
    }
  }
  return result;
}

// 캘린더 렌더링
function drawCalendar() {
  document.getElementById("cal-title").textContent = calYear + "년 " + (calMonth + 1) + "월";

  let firstDay = new Date(calYear, calMonth, 1).getDay();
  let lastDate = new Date(calYear, calMonth + 1, 0).getDate();

  let now = new Date();
  let todayText = makeDateText(now.getFullYear(), now.getMonth(), now.getDate());
  let html = "<tr>";

  for (let i = 0; i < firstDay; i++) {
    html += '<td class="empty-day"></td>';
  }

  for (let day = 1; day <= lastDate; day++) {
    let dateText = makeDateText(calYear, calMonth, day);
    let week = (firstDay + day - 1) % 7;

    let cls = "day";
    if (week == 0) cls += " sun";
    if (week == 6) cls += " sat";
    if (dateText == todayText) cls += " today";
    if (dateText == calSelected) cls += " selected";

    html += '<td class="' + cls + '" onclick="selectDate(\'' + dateText + '\')">';
    html += '<span class="day-num">' + day + '</span>';

    let deadCount = getDeadlines(dateText).length;
    if (deadCount > 0) {
      html += '<span class="badge badge-dead">마감 ' + deadCount + '</span>';
    }

    html += '</td>';

    if (week == 6 && day != lastDate) {
      html += "</tr><tr>";
    }
  }

  html += "</tr>";
  document.getElementById("cal-body").innerHTML = html;
}

// 선택 날짜 상세 정보 렌더링
function drawDay() {
  document.getElementById("day-title").textContent = calSelected + " 일정";

  let html = "";

  let deads = getDeadlines(calSelected);
  for (let i = 0; i < deads.length; i++) {
    html += '<div class="day-item item-dead">';
    html += '  <span class="badge badge-dead">마감</span>';
    html += '  <span class="item-text">' + deads[i].name + ' <small>(' + deads[i].org + ')</small></span>';
    html += '</div>';
  }

  if (html == "") {
    html = '<p class="empty">이 날은 일정이 없어요.</p>';
  }
  document.getElementById("day-list").innerHTML = html;
}

// 날짜 선택
function selectDate(dateText) {
  calSelected = dateText;
  drawCalendar();
  drawDay();
}

// 월 이동
function moveMonth(step) {
  calMonth += step;
  if (calMonth < 0) {
    calMonth = 11;
    calYear--;
  }
  if (calMonth > 11) {
    calMonth = 0;
    calYear++;
  }
  drawCalendar();
}

// 오늘 날짜로 이동
function goToday() {
  let now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  selectDate(makeDateText(calYear, calMonth, now.getDate()));
}

// 일정 추가
function addMemo() {
  let input = document.getElementById("memo-input");
  let text = input.value.trim();
  if (text == "") return;

  let memos = getMemos();
  if (memos[calSelected] == undefined) {
    memos[calSelected] = [];
  }
  memos[calSelected].push(text);
  saveMemos(memos);

  input.value = "";
  drawCalendar();
  drawDay();
}

// 일정 삭제
function deleteMemo(index) {
  let memos = getMemos();
  memos[calSelected].splice(index, 1);
  if (memos[calSelected].length == 0) {
    delete memos[calSelected];
  }
  saveMemos(memos);

  drawCalendar();
  drawDay();
}

// 마이페이지 전용 캘린더 상태
let myCalYear;
let myCalMonth;
let myCalSelected;

// 로그인한 사용자가 찜한 장학금만 해당 날짜에 표시
function getMyFavoriteDeadlines(dateText) {
  const favoriteIds = typeof getFavoriteIds === "function" ? getFavoriteIds().map(String) : [];
  return scholarships.filter(function (s) {
    return s.deadline === dateText && favoriteIds.includes(String(s.id));
  });
}

function drawMyCalendar() {
  if (myCalYear == null || myCalMonth == null) return;
  document.getElementById("my-cal-title").textContent = myCalYear + "년 " + (myCalMonth + 1) + "월";

  const firstDay = new Date(myCalYear, myCalMonth, 1).getDay();
  const lastDate = new Date(myCalYear, myCalMonth + 1, 0).getDate();
  const now = new Date();
  const todayText = makeDateText(now.getFullYear(), now.getMonth(), now.getDate());
  const memos = getMemos();
  let html = "<tr>";

  for (let i = 0; i < firstDay; i++) html += '<td class="empty-day"></td>';

  for (let day = 1; day <= lastDate; day++) {
    const dateText = makeDateText(myCalYear, myCalMonth, day);
    const week = (firstDay + day - 1) % 7;
    let cls = "day";
    if (week === 0) cls += " sun";
    if (week === 6) cls += " sat";
    if (dateText === todayText) cls += " today";
    if (dateText === myCalSelected) cls += " selected";

    html += '<td class="' + cls + '" onclick="selectMyDate(\'' + dateText + '\')">';
    html += '<span class="day-num">' + day + '</span>';
    const count = getMyFavoriteDeadlines(dateText).length;
    if (count > 0) html += '<span class="badge badge-dead">마감 ' + count + '</span>';
    const memoCount = Array.isArray(memos[dateText]) ? memos[dateText].length : 0;
    if (memoCount > 0) html += '<span class="badge badge-memo">메모 ' + memoCount + '</span>';
    html += '</td>';
    if (week === 6 && day !== lastDate) html += "</tr><tr>";
  }

  html += "</tr>";
  document.getElementById("my-cal-body").innerHTML = html;
}

function drawMyDay() {
  if (!myCalSelected) return;
  document.getElementById("my-day-title").textContent = myCalSelected + " 찜한 장학금 마감";
  const items = getMyFavoriteDeadlines(myCalSelected);
  let html = items.map(function (s) {
    return '<div class="day-item item-dead"><span class="badge badge-dead">마감</span>' +
      '<span class="item-text">' + escapeText(s.name || "장학금") + ' <small>(' + escapeText(s.org || "기관 미상") + ')</small></span></div>';
  }).join("");

  const memos = getMemos();
  const notes = Array.isArray(memos[myCalSelected]) ? memos[myCalSelected] : [];
  for (let i = 0; i < notes.length; i++) {
    html += '<div class="day-item item-memo"><span class="badge badge-memo">메모</span>' +
      '<span class="item-text">' + escapeText(notes[i]) + '</span>' +
      '<button type="button" class="del-btn" onclick="deleteMyMemo(' + i + ')">삭제</button></div>';
  }

  if (html === "") html = '<p class="empty">이 날짜에 찜한 장학금 마감이나 메모가 없어요.</p>';
  document.getElementById("my-day-list").innerHTML = html;
}

function selectMyDate(dateText) {
  myCalSelected = dateText;
  drawMyCalendar();
  drawMyDay();
}

function moveMyMonth(step) {
  myCalMonth += step;
  if (myCalMonth < 0) { myCalMonth = 11; myCalYear--; }
  if (myCalMonth > 11) { myCalMonth = 0; myCalYear++; }
  drawMyCalendar();
}

function goMyToday() {
  const now = new Date();
  myCalYear = now.getFullYear();
  myCalMonth = now.getMonth();
  selectMyDate(makeDateText(myCalYear, myCalMonth, now.getDate()));
}

function addMyMemo() {
  const input = document.getElementById("my-memo-input");
  const text = input.value.trim();
  if (!text || !myCalSelected) return;

  const memos = getMemos();
  if (!Array.isArray(memos[myCalSelected])) memos[myCalSelected] = [];
  memos[myCalSelected].push(text);
  saveMemos(memos);
  input.value = "";
  drawMyCalendar();
  drawMyDay();
}

function deleteMyMemo(index) {
  const memos = getMemos();
  if (!Array.isArray(memos[myCalSelected])) return;
  memos[myCalSelected].splice(index, 1);
  if (memos[myCalSelected].length === 0) delete memos[myCalSelected];
  saveMemos(memos);
  drawMyCalendar();
  drawMyDay();
}

// 마이페이지 진입 시 로그인한 사용자의 찜 일정으로 초기화
function openMypage() {
  document.getElementById("mypage-title").textContent = getLoginUser() + "님의 마이페이지";
  goMyToday();
}


// --- [2] 메인 서비스 제어 로직 (필터, 페이지 전환 등) ---

// 필터 조건 객체 생성
function getCond() {
  return {
    gpa: document.getElementById("gpa").value,
    income: document.getElementById("income").value,
    major: document.getElementById("major").value,
    region: document.getElementById("region").value,
    children: document.getElementById("children").value,
    schoolgrade: document.getElementById("schoolgrade").value
  };
}

// 필터 적용
function search() {
  showCards(filterScholarships(scholarships, getCond()));
}

// 필터 초기화
function resetFilter() {
  document.querySelectorAll(".filter-select").forEach(el => el.value = "");
  showCards(scholarships);
}

// 페이지 전환
function showPage(pageId) {
  if (pageId === "page-mypage" && getLoginUser() == null) {
    alert("로그인이 필요해요.");
    pageId = "page-login";
  }

  document.querySelectorAll(".page-view").forEach(page => {
    page.hidden = page.id !== pageId;
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  if (pageId === "page-mypage") {
    openMypage();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// DOM 로드 후 초기 실행 및 이벤트 바인딩
document.addEventListener("DOMContentLoaded", () => {
  // 네비게이션 버튼 이벤트 바인딩
  document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });

  // 사이드바 토글
  const sidebar = document.querySelector(".sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const pageContainer = document.querySelector(".container");

  sidebarToggle.addEventListener("click", () => {
    const collapsed = sidebar.classList.toggle("collapsed");
    pageContainer.classList.toggle("sidebar-collapsed", collapsed);
    const label = collapsed ? "메뉴 열기" : "메뉴 접기";
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    sidebarToggle.setAttribute("aria-label", label);
    sidebarToggle.title = label;
  });

  // 초기 실행
  showCards(scholarships);
  showPage("page-home");
});
