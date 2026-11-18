// 마이페이지 캘린더
//   - 장학금 마감일(data.js의 deadline)을 날짜 칸에 표시
//   - 날짜를 누르면 그날 마감인 장학금 + 내가 적은 일정이 아래에 나옴
//   - 내 일정은 아이디별로 localStorage에 저장  ("memos_아이디" : { "2026-11-20": ["서류 준비", ...] })

let calYear;         // 지금 보고 있는 연도
let calMonth;        // 지금 보고 있는 달 (0 = 1월)
let calSelected;     // 선택한 날짜 "2026-11-16"

// 숫자를 두 자리로 (3 → "03")
function twoDigit(n) {
  if (n < 10) {
    return "0" + n;
  }
  return "" + n;
}

// 연, 월(0부터), 일 → "2026-11-16"
function makeDateText(year, month, day) {
  return year + "-" + twoDigit(month + 1) + "-" + twoDigit(day);
}

// 사용자가 입력한 글자를 HTML에 안전하게 넣기 위한 변환
function escapeText(text) {
  let div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// 내 일정 전체 읽기
function getMemos() {
  let text = localStorage.getItem("memos_" + getLoginUser());
  if (text == null) {
    return {};
  }
  return JSON.parse(text);
}

// 내 일정 전체 저장
function saveMemos(memos) {
  localStorage.setItem("memos_" + getLoginUser(), JSON.stringify(memos));
}

// 그 날짜가 마감인 장학금 목록
function getDeadlines(dateText) {
  let result = [];
  for (let i = 0; i < scholarships.length; i++) {
    if (scholarships[i].deadline == dateText) {
      result.push(scholarships[i]);
    }
  }
  return result;
}

// 달력 그리기
function drawCalendar() {
  document.getElementById("cal-title").textContent = calYear + "년 " + (calMonth + 1) + "월";

  let firstDay = new Date(calYear, calMonth, 1).getDay();        // 1일의 요일 (0 = 일요일)
  let lastDate = new Date(calYear, calMonth + 1, 0).getDate();   // 이번 달 마지막 날짜

  let now = new Date();
  let todayText = makeDateText(now.getFullYear(), now.getMonth(), now.getDate());
  let memos = getMemos();

  let html = "<tr>";

  // 1일 앞의 빈 칸
  for (let i = 0; i < firstDay; i++) {
    html += '<td class="empty-day"></td>';
  }

  for (let day = 1; day <= lastDate; day++) {
    let dateText = makeDateText(calYear, calMonth, day);
    let week = (firstDay + day - 1) % 7;   // 요일

    let cls = "day";
    if (week == 0) {
      cls += " sun";
    }
    if (week == 6) {
      cls += " sat";
    }
    if (dateText == todayText) {
      cls += " today";
    }
    if (dateText == calSelected) {
      cls += " selected";
    }

    html += '<td class="' + cls + '" onclick="selectDate(\'' + dateText + '\')">';
    html += '<span class="day-num">' + day + '</span>';

    // 마감 장학금 개수
    let deadCount = getDeadlines(dateText).length;
    if (deadCount > 0) {
      html += '<span class="badge badge-dead">마감 ' + deadCount + '</span>';
    }

    // 내 일정 개수
    if (memos[dateText] != undefined && memos[dateText].length > 0) {
      html += '<span class="badge badge-memo">일정 ' + memos[dateText].length + '</span>';
    }

    html += '</td>';

    // 토요일이면 줄 바꿈
    if (week == 6 && day != lastDate) {
      html += "</tr><tr>";
    }
  }

  html += "</tr>";
  document.getElementById("cal-body").innerHTML = html;
}

// 선택한 날짜의 내용(아래 상자) 그리기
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

  let memos = getMemos();
  let list = memos[calSelected];
  if (list != undefined) {
    for (let i = 0; i < list.length; i++) {
      html += '<div class="day-item item-memo">';
      html += '  <span class="badge badge-memo">일정</span>';
      html += '  <span class="item-text">' + escapeText(list[i]) + '</span>';
      html += '  <button type="button" class="del-btn" onclick="deleteMemo(' + i + ')">삭제</button>';
      html += '</div>';
    }
  }

  if (html == "") {
    html = '<p class="empty">이 날은 일정이 없어요.</p>';
  }
  document.getElementById("day-list").innerHTML = html;
}

// 날짜 칸을 눌렀을 때
function selectDate(dateText) {
  calSelected = dateText;
  drawCalendar();
  drawDay();
}

// ◀ ▶ 버튼 (step: -1 또는 1)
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

// "오늘" 버튼
function goToday() {
  let now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  selectDate(makeDateText(calYear, calMonth, now.getDate()));
}

// 일정 "추가" 버튼
function addMemo() {
  let input = document.getElementById("memo-input");
  let text = input.value.trim();
  if (text == "") {
    return;
  }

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

// 일정 "삭제" 버튼 (index: 그 날짜의 몇 번째 일정인지)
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

// 마이페이지 화면이 열릴 때 app.js의 showPage()가 불러줌
function openMypage() {
  document.getElementById("mypage-title").textContent = "📅 " + getLoginUser() + "님의 마이페이지";
  goToday();
}
