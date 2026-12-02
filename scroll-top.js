// 맨 위로 올라가기 버튼 동작
// 아래로 스크롤하면 버튼이 나타나고, 누르면 맨 위로 올라가요.
(function () {
  var btn = document.getElementById("scroll-top-btn");
  if (!btn) { return; }

  var SHOW_AFTER = 100;   // 이만큼(px) 내려오면 버튼이 나타나요 (더 빨리 보이려면 줄이세요)
  var scroller = document; // 실제로 스크롤되는 곳 (페이지 전체 또는 안쪽 영역)

  // 지금 스크롤된 위치(px)
  function currentTop() {
    if (scroller !== document) { return scroller.scrollTop; }
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  function toggleButton() {
    btn.classList.toggle("show", currentTop() > SHOW_AFTER);
  }

  // 세 번째 값을 true(capture)로 두면, 페이지 전체뿐 아니라
  // 안쪽 영역(overflow: auto)이 스크롤될 때도 감지할 수 있어요.
  document.addEventListener("scroll", function (e) {
    var t = e.target;
    // 화면의 절반보다 작은 영역(달력 목록 등)이 스크롤될 때는 무시
    if (t !== document && t.clientHeight < window.innerHeight * 0.5) { return; }
    scroller = t;
    toggleButton();
  }, { passive: true, capture: true });

  // 클릭하면 맨 위로 (움직임 줄이기 설정이면 부드러운 효과 없이 바로 이동)
  btn.addEventListener("click", function () {
    var smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var options = { top: 0, behavior: smooth ? "smooth" : "auto" };
    if (scroller !== document && scroller.scrollTo) { scroller.scrollTo(options); }
    window.scrollTo(options);
  });

  toggleButton();         // 처음 열었을 때(새로고침 후 중간 위치일 때)도 맞게 표시
})();