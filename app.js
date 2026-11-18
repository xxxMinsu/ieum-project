// 현재 선택한 조건 읽기
function getCond() {
  let cond = {};
  cond.gpa = document.getElementById("gpa").value;
  cond.income = document.getElementById("income").value;
  cond.major = document.getElementById("major").value;
  cond.region = document.getElementById("region").value;
  cond.children = document.getElementById("children").value;
  cond.schoolgrade = document.getElementById("schoolgrade").value;
  return cond;
}

// "필터 적용" 버튼
function search() {
  let result = filterScholarships(scholarships, getCond());   // 1. 거르기
  showCards(result);                                          // 2. 출력
}

// "초기화" 버튼
function resetFilter() {
  document.getElementById("gpa").value = "";
  document.getElementById("income").value = "";
  document.getElementById("major").value = "";
  document.getElementById("region").value = "";
  document.getElementById("children").value = "";
  document.getElementById("schoolgrade").value = "";
  showCards(scholarships);
}

// 메뉴 버튼을 눌렀을 때 해당 화면만 보여줌
function showPage(pageId) {
  // 마이페이지는 로그인해야 볼 수 있음 → 안 했으면 로그인 화면으로
  if (pageId === "page-mypage" && getLoginUser() == null) {
    alert("로그인이 필요해요.");
    pageId = "page-login";
  }

  document.querySelectorAll(".page-view").forEach((page) => {
    page.hidden = page.id !== pageId;
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  // 마이페이지가 열릴 때마다 캘린더를 새로 그림
  if (pageId === "page-mypage") {
    openMypage();
  }

  // 전체 장학금 마감일을 보여주는 공개 일정 페이지
  if (pageId === "page-calendar") {
    goToday();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

// 메뉴 접기/펼치기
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

// 페이지가 열리면 전체 장학금을 한 번 보여줌
showCards(scholarships);
showPage("page-home");
