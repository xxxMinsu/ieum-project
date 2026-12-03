// 메뉴(사이드바)를 처음부터 닫아 둡니다.
// 사용자가 ☰ 버튼을 누른 것처럼 한 번 눌러 주는 방식이라,
// 접히는 동작은 기존 코드를 그대로 쓰고 이 파일은 "처음에 한 번 누르기"만 해요.
(function () {
  var toggle = document.getElementById("sidebar-toggle");
  if (!toggle) { return; }

  function closeMenu() {
    // 아직 열려 있을 때만 눌러요 (이미 닫혔으면 아무 일도 하지 않아서, 다시 열릴 일이 없어요)
    if (toggle.getAttribute("aria-expanded") === "true") {
      toggle.click();
    }
  }

  closeMenu();                                               // 바로 시도
  document.addEventListener("DOMContentLoaded", closeMenu);  // 다른 JS 준비가 끝난 뒤 한 번 더
  window.addEventListener("load", closeMenu);                // 마지막으로 한 번 더
})();