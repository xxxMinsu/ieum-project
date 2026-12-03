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

// 마이페이지 전용 캘린더 상태
let myCalYear;
let myCalMonth;
let myCalSelected;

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
    const deadlineCount = getMyFavoriteDeadlines(dateText).length;
    if (deadlineCount > 0) html += '<span class="badge badge-dead">마감 ' + deadlineCount + '</span>';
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
  document.getElementById("my-day-title").textContent = myCalSelected + " 일정";
  const deadlines = getMyFavoriteDeadlines(myCalSelected);
  let html = deadlines.map(function (s) {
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

function openMypage() {
  document.getElementById("mypage-title").textContent = getLoginUser() + "님의 마이페이지";
  goMyToday();
}

// 소득분위 (로그인 사용자 기준 저장)
function showIncomeEdit() {
  document.getElementById("income-edit").hidden = false;
  document.getElementById("income-view").hidden = true;
  document.getElementById("income-msg").hidden = true;
}

function showIncomeView(value) {
  const noSuffix = value === "기초·차상위";
  document.getElementById("income-result").textContent = noSuffix ? value : value + " 구간";
  document.getElementById("income-edit").hidden = true;
  document.getElementById("income-view").hidden = false;
}

function confirmIncome() {
  const value = document.getElementById("income-select").value;
  const msg = document.getElementById("income-msg");
  if (!value) {
    msg.textContent = "구간을 선택해주세요.";
    msg.hidden = false;
    return;
  }
  localStorage.setItem("income_" + getLoginUser(), value);
  showIncomeView(value);
}

function editIncome() {
  document.getElementById("income-select").value =
    localStorage.getItem("income_" + getLoginUser()) || "";
  showIncomeEdit();
}

function loadIncome() {
  const saved = localStorage.getItem("income_" + getLoginUser());
  document.getElementById("income-select").value = saved || "";
  if (saved) showIncomeView(saved);
  else showIncomeEdit();
}

function openMypage() {
  document.getElementById("mypage-title").textContent = getLoginUser() + "님의 마이페이지";
  loadIncome();
  goMyToday();
}
