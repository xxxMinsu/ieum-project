
// 장학금마다 서로 다른 ID 부여
// API 장학금 중에는 ID가 없는 항목이 있으므로
// 기존 ID가 없거나 중복되면 별도의 ID를 만든다.
const usedScholarshipIds = new Set();

scholarships.forEach(function (s) {
  let id = "";

  if (s.id != null) {
    id = String(s.id).trim();
  }

  if (
    id == "" ||
    id == "undefined" ||
    id == "null" ||
    usedScholarshipIds.has(id)
  ) {
    let baseId = "auto:" + JSON.stringify([
      s.source || "",
      s.name || "",
      s.org || "",
      s.region || "",
      s.sigungu || "",
      s.link || ""
    ]);

    id = baseId;

    let number = 2;

    while (usedScholarshipIds.has(id)) {
      id = baseId + ":" + number;
      number++;
    }
  }

  s.id = id;
  usedScholarshipIds.add(id);
});



//로그인한 사용자의 찜 목록 읽기


function getFavoriteIds() {
  let user = getLoginUser();

  if (user == null) {
    return [];
  }

  try {
    let text = localStorage.getItem("favorites_" + user);
    let ids = JSON.parse(text || "[]");

    if (Array.isArray(ids)) {
      // 이전 오류로 저장된 잘못된 값은 제외한다.
      return ids.map(String).filter(function (id) {
        return id != "undefined" && id != "null" && id != "";
      });
    }
  } catch (error) {
    console.log("찜 목록을 읽지 못했어요.");
  }

  return [];
}



//하트 버튼 만들기


function makeFavoriteButton(id) {
  let saved = getFavoriteIds().includes(String(id));
  let label = saved ? "찜 취소" : "찜하기";

  // HTML 속성에 들어갈 특수문자를 변환한다.
  let safeId = String(id)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  let html = "";

  html += '<button type="button"';
  html += ' class="favorite-btn' + (saved ? " is-favorite" : "") + '"';
  html += ' data-favorite-id="' + safeId + '"';
  html += ' aria-pressed="' + saved + '"';
  html += ' aria-label="' + label + '"';
  html += ' title="' + label + '">';
  html += '<span aria-hidden="true">';
  html += saved ? "♥" : "♡";
  html += "</span>";
  html += "</button>";

  return html;
}



//기존 카드에 하트 버튼 추가


//card.js의 기존 카드 만드는 기능은 그대로 사용
const originalMakeCard = makeCard;

makeCard = function (s) {
  let html = originalMakeCard(s);

  return html.replace(
    '<div class="card-footer">',
    '<div class="card-footer">' + makeFavoriteButton(s.id)
  );
};



//마이페이지에 찜 목록 영역 만들기


function setupFavoriteSection() {
  if (document.getElementById("favorite-list") != null) {
    return;
  }

  let description = document.querySelector("#page-mypage .mypage-description");
  let title = document.getElementById("mypage-title");
  let section = document.createElement("section");

  section.className = "favorites-section";
  section.setAttribute("aria-labelledby", "favorites-title");

  section.innerHTML =
    '<div class="favorites-heading">' +
      '<h3 id="favorites-title">내가 찜한 장학금</h3>' +
      '<span id="favorite-count" aria-live="polite">0개</span>' +
    "</div>" +
    '<div class="scholarship-grid" id="favorite-list"></div>';

  // 설명 아래, 마이페이지 캘린더 위에 찜 목록을 둔다.
  (description || title).insertAdjacentElement("afterend", section);
}



//찜한 장학금 표시


function renderFavoriteScholarships() {
  let box = document.getElementById("favorite-list");
  let count = document.getElementById("favorite-count");

  let ids = getFavoriteIds();

  let list = scholarships.filter(function (s) {
    return ids.includes(String(s.id));
  });

  count.textContent = list.length + "개";

  if (list.length == 0) {
    box.innerHTML =
      '<p class="empty">' +
      "아직 찜한 장학금이 없어요. 메인 홈에서 하트를 눌러보세요." +
      "</p>";

    return;
  }

  box.innerHTML = list.map(makeCard).join("");
}



//화면에 있는 하트 상태 갱신


function refreshFavoriteButtons() {
  let ids = getFavoriteIds();

  document.querySelectorAll("[data-favorite-id]").forEach(function (button) {
    let saved = ids.includes(button.dataset.favoriteId);
    let label = saved ? "찜 취소" : "찜하기";

    button.classList.toggle("is-favorite", saved);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", label);
    button.title = label;

    button.querySelector("span").textContent = saved ? "♥" : "♡";
  });
}



//선택한 장학금만 찜 등록 / 취소


function toggleFavorite(id) {
  let user = getLoginUser();

  if (user == null) {
    alert("로그인이 필요합니다");
    return;
  }

  id = String(id);

  let ids = getFavoriteIds();
  let index = ids.indexOf(id);

  if (index == -1) {
    ids.push(id);
  } else {
    ids.splice(index, 1);
  }

  try {
    localStorage.setItem("favorites_" + user, JSON.stringify(ids));
  } catch (error) {
    alert("찜 목록을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");
    return;
  }

  renderFavoriteScholarships();
  refreshFavoriteButtons();
  if (typeof drawMyCalendar === "function") drawMyCalendar();
  if (typeof drawMyDay === "function") drawMyDay();
}



//하트 클릭 처리


// 필터나 페이지 이동 후 새로 만들어진 카드도 처리한다.
document.addEventListener("click", function (event) {
  let button = event.target.closest("button[data-favorite-id]");

  if (button != null) {
    toggleFavorite(button.dataset.favoriteId);
  }
});



//로그인 / 로그아웃 시 찜 상태 반영


const originalSetupMenu = setupMenu;

setupMenu = function () {
  originalSetupMenu();
  renderFavoriteScholarships();
  refreshFavoriteButtons();
};



// 11. 마이페이지를 열 때 찜 목록 표시


const originalOpenMypage = openMypage;

openMypage = function () {
  originalOpenMypage();
  renderFavoriteScholarships();
};



//처음 실행


setupFavoriteSection();
renderFavoriteScholarships();
