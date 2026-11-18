// 서버가 없어서 회원 정보는 이 브라우저의 localStorage에 저장해요.
//   "users"     : 가입한 회원 목록  [{ id: "...", pw: "..." }, ...]
//   "loginUser" : 지금 로그인한 아이디 (없으면 로그아웃 상태)

// 회원 목록 읽기
function getUsers() {
  let text = localStorage.getItem("users");
  if (text == null) {
    return [];
  }
  return JSON.parse(text);
}

// 회원 목록 저장
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

// 지금 로그인한 아이디 (로그아웃 상태면 null)
function getLoginUser() {
  return localStorage.getItem("loginUser");
}

// "가입하기" 버튼
function signup() {
  let msg = document.getElementById("signup-msg");
  let id = document.getElementById("signup-id").value.trim();
  let pw = document.getElementById("signup-pw").value;
  let pw2 = document.getElementById("signup-pw2").value;

  if (id.length < 4) {
    msg.textContent = "아이디는 4글자 이상이어야 해요.";
    return;
  }
  if (pw.length < 4) {
    msg.textContent = "비밀번호는 4글자 이상이어야 해요.";
    return;
  }
  if (pw != pw2) {
    msg.textContent = "비밀번호가 서로 달라요.";
    return;
  }

  // 같은 아이디가 이미 있는지 확인
  let users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id == id) {
      msg.textContent = "이미 있는 아이디예요.";
      return;
    }
  }

  users.push({ id: id, pw: pw });
  saveUsers(users);

  // 입력칸 비우고 로그인 화면으로
  msg.textContent = "";
  document.getElementById("signup-id").value = "";
  document.getElementById("signup-pw").value = "";
  document.getElementById("signup-pw2").value = "";

  alert("가입이 완료됐어요! 로그인해 주세요.");
  showPage("page-login");
}

// "로그인" 버튼
function login() {
  let msg = document.getElementById("login-msg");
  let id = document.getElementById("login-id").value.trim();
  let pw = document.getElementById("login-pw").value;

  let users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id == id && users[i].pw == pw) {
      localStorage.setItem("loginUser", id);

      msg.textContent = "";
      document.getElementById("login-id").value = "";
      document.getElementById("login-pw").value = "";

      setupMenu();
      showPage("page-mypage");
      return;
    }
  }

  msg.textContent = "아이디 또는 비밀번호가 맞지 않아요.";
}

// 로그아웃
function logout() {
  localStorage.removeItem("loginUser");
  setupMenu();
  showPage("page-home");
}

// 로그인 상태에 맞게 우측 상단 버튼 바꾸기
//   로그아웃 상태: [로그인] [회원가입]
//   로그인 상태  : [로그아웃 (아이디)]
function setupMenu() {
  let user = getLoginUser();
  let loginMenu = document.getElementById("login-menu");
  let signupMenu = document.getElementById("signup-menu");

  if (user == null) {
    loginMenu.textContent = "로그인";
    loginMenu.onclick = function () {
      showPage("page-login");
    };
    signupMenu.style.display = "";
  } else {
    loginMenu.textContent = "로그아웃 (" + user + ")";
    loginMenu.onclick = logout;
    signupMenu.style.display = "none";
  }
}

setupMenu();
