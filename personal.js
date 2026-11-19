// 나의 맞춤 장학금: 질문, 성향 분석, 추천, 메뉴 연결을 이 파일에서 처리한다.
// data.js와 card.js, 기존 app.js 다음에 불러온다. 서버와 개인정보 저장은 사용하지 않는다.
(() => {
  'use strict';
  const types = {
    life: { name: '든든한 일상 설계형', description: '생활의 부담을 줄이고 안정적으로 대학 생활을 이어가는 지원을 중요하게 생각해요.', keywords: ['생활비', '주거', '등록금', '학자금', '저소득', '경제', '기초', '차상위', '복지'] },
    study: { name: '차근차근 학업 성장형', description: '꾸준한 공부와 학업 성취를 바탕으로 다음 목표에 도전하는 편이에요.', keywords: ['성적', '학업', '학술', '연구', '이공', '과학', '공학', '우수', '학습'] },
    talent: { name: '반짝이는 재능 도전형', description: '나만의 재능과 진로를 살려 새로운 기회를 경험하는 것을 좋아해요.', keywords: ['예술', '예체능', '음악', '체육', '특기', '재능', '창업', '글로벌', '해외', '진로', '멘토링'] },
    service: { name: '함께하는 나눔 실천형', description: '사람들과 협력하며 지역과 사회에 좋은 영향을 주는 활동에서 보람을 느껴요.', keywords: ['봉사', '사회공헌', '나눔', '리더', '멘토', '공익', '지역사회', '사회참여', '소셜'] }
  };
  // 각 선택지의 성향 순서는 문항마다 바꿔, 같은 위치만 고르는 편향을 줄였다.
  const questions = [
    { title: '장학금을 받는다면 가장 먼저 하고 싶은 일은?', options: [['life', '생활비와 등록금 걱정을 덜고 싶어요.'], ['study', '공부와 연구에 더 집중하고 싶어요.'], ['talent', '꿈꾸던 대회나 새로운 경험에 도전하고 싶어요.'], ['service', '봉사와 나눔 활동을 꾸준히 이어가고 싶어요.']] },
    { title: '바쁜 학기 중 자유 시간이 생겼어요. 나는?', options: [['talent', '관심 분야의 작품이나 프로젝트를 만들어요.'], ['service', '친구들과 의미 있는 활동을 계획해요.'], ['study', '어려웠던 과목을 복습하며 실력을 쌓아요.'], ['life', '이번 달 지출과 앞으로의 계획을 정리해요.']] },
    { title: '친구가 말하는 나의 강점과 가장 가까운 것은?', options: [['study', '꾸준히 노력해서 목표를 이루는 성실함'], ['life', '현실을 살피고 꼼꼼하게 준비하는 계획성'], ['service', '주변 사람을 챙기고 함께하는 따뜻함'], ['talent', '나만의 아이디어로 시도하는 도전 정신']] },
    { title: '다음 중 가장 끌리는 장학 프로그램은?', options: [['service', '봉사와 멘토링으로 지역사회와 연결되는 프로그램'], ['talent', '예술·체육·창업·해외 경험으로 진로를 넓히는 프로그램'], ['life', '생활비나 주거비를 지원해 주는 프로그램'], ['study', '성적과 학업 계획을 바탕으로 성장하는 프로그램']] },
    { title: '앞으로의 대학 생활에서 가장 지키고 싶은 가치는?', options: [['life', '경제적 부담을 줄이고 내 생활을 안정적으로 지키기'], ['service', '혼자보다 함께 성장하며 좋은 영향을 나누기'], ['talent', '실패를 두려워하지 않고 나만의 길을 찾기'], ['study', '깊이 배우고 실력을 쌓아 목표에 다가가기']] }
  ];
  const order = Object.keys(types);
  let step = 0;
  let answers = Array(questions.length).fill(null);
  let profile = null;
  let visibleCount = 9;
  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function renderQuestion(focus = false) {
    const q = questions[step];
    $('personal-step').textContent = `${step + 1} / ${questions.length}`;
    $('personal-progress').value = step + 1;
    $('personal-question').innerHTML = `<legend tabindex="-1">Q${step + 1}. ${q.title}</legend>` + q.options.map(([key, text], i) =>
      `<label class="personal-option"><input type="radio" name="personal-answer" value="${key}" ${answers[step] === key ? 'checked' : ''}><span><b>${i + 1}</b>${text}</span></label>`).join('');
    $('personal-prev').disabled = step === 0;
    $('personal-next').textContent = step === questions.length - 1 ? '검사 완료 · 추천 보기' : '다음 질문';
    $('personal-error').textContent = '';
    if (focus) $('personal-question').querySelector('legend').focus();
  }

  function getProfile() {
    const scores = Object.fromEntries(order.map(key => [key, 0]));
    answers.forEach(key => { if (key in scores) scores[key]++; });
    const highest = Math.max(...Object.values(scores));
    const leaders = order.filter(key => scores[key] === highest);
    return { scores, leaders };
  }

  // 숫자 확률을 만들어 내지 않고, 실제로 발견한 키워드를 근거로 순위를 정한다.
  function getRecommendation(s) {
    const text = [s.name, s.condition, s.major].filter(Boolean).join(' ');
    let score = 0;
    const reasons = [];
    order.forEach(key => {
      if (!profile.scores[key]) return;
      const matched = types[key].keywords.filter(word => text.includes(word));
      if (matched.length) {
        score += profile.scores[key] * Math.min(matched.length, 3);
        reasons.push({ key, words: matched.slice(0, 2), weight: profile.scores[key] });
      }
    });
    reasons.sort((a, b) => b.weight - a.weight);
    return { item: s, score, reasons };
  }

  function deadlineState(s) {
    // 날짜 없음 = 모집 중이 아니라 일정 미확인으로 구분한다.
    if (!s.deadline) return { group: 1, time: Infinity, label: '모집 일정 확인 필요' };
    const d = new Date(s.deadline + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return { group: 1, time: Infinity, label: '모집 일정 확인 필요' };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return d < today ? { group: 2, time: d.getTime(), label: '마감된 공고 · 다음 모집 참고용' } : { group: 0, time: d.getTime(), label: '데이터상 마감 전 · 모집 여부 확인' };
  }

  function renderRecommendations() {
    const box = $('personal-cards');
    if (typeof scholarships === 'undefined' || !Array.isArray(scholarships) || typeof makeCard !== 'function') {
      $('personal-count').textContent = '장학금 데이터를 불러오지 못했어요.';
      box.textContent = 'data.js와 card.js의 파일 경로와 로드 순서를 확인해 주세요.';
      $('personal-more').hidden = true;
      return;
    }
    const includeExpired = $('personal-expired').checked;
    const seen = new Set();
    const ranked = scholarships.filter(s => {
      if (!s || typeof s !== 'object') return false;
      const key = s.id || `${s.name}|${s.org}|${s.deadline}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return includeExpired || deadlineState(s).group !== 2;
    }).map(getRecommendation).filter(r => r.score > 0).sort((a, b) =>
      deadlineState(a.item).group - deadlineState(b.item).group || b.score - a.score ||
      deadlineState(a.item).time - deadlineState(b.item).time || String(a.item.name).localeCompare(String(b.item.name), 'ko'));
    $('personal-count').textContent = `관련 장학금 ${ranked.length}개 · ${Math.min(visibleCount, ranked.length)}개 표시`;
    box.replaceChildren();
    ranked.slice(0, visibleCount).forEach(result => {
      const wrap = document.createElement('article');
      wrap.className = 'personal-recommendation';
      const status = document.createElement('p');
      status.className = 'personal-status';
      status.textContent = deadlineState(result.item).label;
      const card = document.createElement('div');
      card.className = 'personal-card-slot';
      // 기존 카드 함수를 재사용하되 데이터 문자열은 HTML로 실행되지 않게 처리한다.
      const safe = {};
      Object.entries(result.item).forEach(([key, value]) => { safe[key] = typeof value === 'string' ? escapeHTML(value) : value; });
      try {
        const url = new URL(result.item.link);
        safe.link = ['http:', 'https:'].includes(url.protocol) ? escapeHTML(url.href) : '';
      } catch (_) { safe.link = ''; }
      card.innerHTML = makeCard(safe);
      wrap.append(reason, status, card);
      box.append(wrap);
    });
    if (!ranked.length) {
      const empty = document.createElement('p');
      empty.className = 'personal-empty';
      empty.textContent = includeExpired ? '현재 데이터에는 답변과 관련된 키워드를 가진 공고가 없어요. 다른 답변으로 다시 검사해 보세요.' : '현재 데이터에는 관련된 마감 전·일정 미확인 공고가 없어요. 마감된 장학금도 보기로 다음 모집을 참고할 수 있어요.';
      box.append(empty);
    }
    $('personal-more').hidden = visibleCount >= ranked.length;
  }

  function finish() {
    profile = getProfile();
    $('personal-test').hidden = true;
    $('personal-result').hidden = false;
    $('personal-type').textContent = profile.leaders.map(key => types[key].name).join(' + ');
    $('personal-description').textContent = profile.leaders.map(key => types[key].description).join(' ');
    $('personal-summary').textContent = (profile.leaders.length > 1 ? '동점인 성향을 함께 반영했어요. ' : '') + '답변 분포: ' + order.map(key => `${types[key].name} ${profile.scores[key]}개`).join(' / ');
    visibleCount = 9;
    renderRecommendations();
    $('personal-type').focus();
  }

  function init() {
    if (!$('page-personal')) return;
    const nav = document.querySelector('[data-page="page-personal"]');
    // 기존 app.js에 페이지 ID가 하드코딩되어 있어도 새 메뉴가 열리도록 연결한다.
    nav.addEventListener('click', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      document.querySelectorAll('.page-view').forEach(page => { page.hidden = page.id !== 'page-personal'; });
      document.querySelectorAll('.nav-btn').forEach(button => button.classList.toggle('active', button === nav));
    }, true);
    $('personal-question').addEventListener('change', event => {
      if (event.target.name === 'personal-answer') { answers[step] = event.target.value; $('personal-error').textContent = ''; }
    });
    $('personal-form').addEventListener('submit', event => {
      event.preventDefault();
      if (!answers[step]) { $('personal-error').textContent = '나와 가장 가까운 답변을 하나 골라 주세요.'; return; }
      if (step < questions.length - 1) { step++; renderQuestion(true); } else finish();
    });
    $('personal-prev').addEventListener('click', () => { if (step > 0) { step--; renderQuestion(true); } });
    $('personal-retry').addEventListener('click', () => {
      step = 0; answers = Array(questions.length).fill(null); profile = null;
      $('personal-result').hidden = true; $('personal-test').hidden = false;
      $('personal-expired').checked = false; $('personal-cards').replaceChildren();
      renderQuestion(true);
    });
    $('personal-expired').addEventListener('change', () => { visibleCount = 9; renderRecommendations(); });
    $('personal-more').addEventListener('click', () => { visibleCount += 9; renderRecommendations(); });
    renderQuestion();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
