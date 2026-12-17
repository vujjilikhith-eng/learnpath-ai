// =====================================
// LEARNPATH AI - EXTRA FEATURES
// (loads AFTER script.js)
// =====================================

// ---------- QUIZ HISTORY (fixes "only recent score") ----------

const HISTORY_KEY = "learnpathHistory";
let history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

const nameOf = (id) => concepts.find((c) => c.id === id).name;

// Wrap submitQuiz: run the old code, then save this attempt in history
const originalSubmitQuiz = submitQuiz;

submitQuiz = function () {
  const topic = document.getElementById("quizTopic").value;
  originalSubmitQuiz();
  history.push({ topic: topic, score: scores[topic], time: Date.now() });
  saveHistory();
  renderFeatures();
};

// ---------- CREATE THE 4 NEW PANELS ----------

function addPanel(id, title, text) {
  const section = document.createElement("section");
  section.className = "panel";
  section.innerHTML = `<h2>${title}</h2>
    <p class="description">${text}</p>
    <div id="${id}"></div>`;
  document.querySelector(".reset-btn").before(section);
}

addPanel("analytics", "📈 Learning Analytics", "All your quiz attempts and how you are improving.");
addPanel("achievements", "🏆 Achievements", "Earn badges for progress.");
addPanel("planner", "📅 Smart Study Planner", "A daily revision plan made from your weak concepts.");
addPanel("tutor", "🤖 AI Tutor", "Choose a concept. The tutor explains why you struggle and gives practice questions.");

// small styles for the new panels
const style = document.createElement("style");
style.textContent = `
.an-row{padding:12px 0;border-bottom:1px solid #e2e8f0}
.an-row small{display:block;color:#64748b;margin-top:5px}
.an-bar{height:10px;background:#e2e8f0;border-radius:6px;margin-top:6px}
.an-bar div{height:100%;background:#2563eb;border-radius:6px}
.badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.badge{padding:15px;border-radius:9px;background:#f8fafc;border:1px solid #e2e8f0;text-align:center}
.badge.earned{background:#ecfdf5;border-color:#16a34a}
.badge.locked{opacity:.45}
.badge span{font-size:30px;display:block}
.badge small{color:#64748b}
.plan-day{padding:13px;margin-top:10px;background:#f8fafc;border-left:5px solid #16a34a;border-radius:7px}
.plan-day.weak{border-color:#dc2626}
.tutor-controls{display:flex;gap:10px;margin:15px 0}
.tutor-controls select{flex:1}
.tutor-controls button{padding:0 22px}
.pq{display:block;width:100%;text-align:left;margin-top:8px;background:white;color:#263445;border:1px solid #cbd5e1}
.pq:hover{background:#eff6ff}
.pq.right{background:#dcfce7;border-color:#16a34a}
.pq.wrong{background:#fee2e2;border-color:#dc2626}
`;
document.head.appendChild(style);

// ---------- FEATURE 1: LEARNING ANALYTICS ----------

function renderAnalytics() {
  const box = document.getElementById("analytics");

  if (history.length === 0) {
    box.innerHTML = "<p>No quizzes taken yet. Take a quiz to see your progress.</p>";
    return;
  }

  const overall = Math.round(
    history.reduce((sum, h) => sum + h.score, 0) / history.length,
  );

  let html = `<p><b>Total quizzes:</b> ${history.length} &nbsp; | &nbsp; <b>Overall average:</b> ${overall}%</p>`;

  concepts.forEach((c) => {
    const list = history.filter((h) => h.topic === c.id).map((h) => h.score);
    if (list.length === 0) return;

    const first = list[0];
    const last = list[list.length - 1];
    const best = Math.max(...list);
    const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
    const change = last - first;

    let trend = "First attempt";
    if (list.length > 1) {
      trend = change > 0 ? "📈 +" + change + "%" : change < 0 ? "📉 " + change + "%" : "➡️ No change";
    }

    html += `<div class="an-row">
      <b>${c.name}</b>
      <div class="an-bar"><div style="width:${last}%"></div></div>
      <small>Attempts: ${list.length} | Latest: ${last}% | Best: ${best}% | Average: ${avg}% | ${trend}</small>
      <small>History: ${list.join("% → ")}%</small>
    </div>`;
  });

  box.innerHTML = html;
}

// ---------- FEATURE 2: SMART STUDY PLANNER ----------

function renderPlanner() {
  const box = document.getElementById("planner");
  const weak = concepts.filter((c) => scores[c.id] < 60);

  if (weak.length === 0) {
    box.innerHTML = "<p>🎉 No weak concepts. No revision needed.</p>";
    return;
  }

  // prerequisites come first, then the weak concept
  const order = new Set();
  weak.forEach((c) => getPrerequisitePath(c.id).forEach((id) => order.add(id)));

  let day = 1;
  let html = "";

  order.forEach((id) => {
    const isWeak = scores[id] < 60;
    const days = isWeak ? 2 : 1;
    const label = days === 1 ? "Day " + day : "Day " + day + "-" + (day + days - 1);

    html += `<div class="plan-day ${isWeak ? "weak" : ""}">
      <b>${label}: ${nameOf(id)}</b> (now ${scores[id]}%)<br>
      ${isWeak ? "Learn the concept again, then take a quiz." : "Quick revision, then take a quiz."}
    </div>`;

    day += days;
  });

  box.innerHTML = html + `<p style="margin-top:12px"><b>Total: ${day - 1} days</b></p>`;
}

// ---------- FEATURE 3: AI TUTOR ----------

function setupTutor() {
  const box = document.getElementById("tutor");

  box.innerHTML = `
    <div class="tutor-controls">
      <select id="tutorTopic"></select>
      <button type="button" id="tutorBtn">Explain</button>
    </div>
    <div id="tutorOutput"></div>`;

  const select = document.getElementById("tutorTopic");
  concepts.forEach((c) => {
    const option = document.createElement("option");
    option.value = c.id;
    option.textContent = c.name;
    select.appendChild(option);
  });

  document.getElementById("tutorBtn").addEventListener("click", () => {
    runTutor(select.value);
  });

  // answer buttons inside practice questions
  box.addEventListener("click", (e) => {
    if (!e.target.classList.contains("pq")) return;
    const group = e.target.parentElement.querySelectorAll(".pq");
    const correct = Number(e.target.dataset.answer);
    group.forEach((b) => (b.disabled = true));
    group[correct].classList.add("right");
    if (Number(e.target.dataset.i) !== correct) e.target.classList.add("wrong");
  });
}

function runTutor(id) {
  const out = document.getElementById("tutorOutput");
  const score = scores[id];

  // weak concepts behind this concept
  const roots = getPrerequisitePath(id).filter((x) => x !== id && scores[x] < 60);

  let message;
  if (score >= 80) {
    message = `You are strong in <b>${nameOf(id)}</b> (${score}%). Try the practice questions to stay sharp.`;
  } else if (roots.length > 0) {
    const list = roots.map((r) => `${nameOf(r)} (${scores[r]}%)`).join(", ");
    message = `Your <b>${nameOf(id)}</b> score is ${score}%. The main reason is that you are weak in <b>${list}</b>, which ${nameOf(id)} needs. Revise ${roots.length > 1 ? "these" : "this"} first, then come back.`;
  } else {
    message = `Your <b>${nameOf(id)}</b> score is ${score}%. Its prerequisites look fine, so the problem is in ${nameOf(id)} itself. Revise it and practise below.`;
  }

  // practice questions from this concept and its weak prerequisites
  const topics = [...roots, id];
  let html = `<div class="recommendation"><h3>Why you are struggling</h3><p>${message}</p></div>
    <h3 style="margin-top:18px">Practice questions</h3>`;

  topics.forEach((t) => {
    questionBank[t].forEach((q) => {
      html += `<div class="question-card"><h3>${nameOf(t)}: ${q.question}</h3>`;
      q.options.forEach((o, i) => {
        html += `<button type="button" class="pq" data-i="${i}" data-answer="${q.answer}">${o}</button>`;
      });
      html += "</div>";
    });
  });

  out.innerHTML = html;
}

// ---------- FEATURE 4: ACHIEVEMENT SYSTEM ----------

const badges = [
  { icon: "🚀", name: "First Step", desc: "Complete your first quiz", ok: () => history.length >= 1 },
  { icon: "🔥", name: "Practice Habit", desc: "Take 5 quizzes", ok: () => history.length >= 5 },
  { icon: "💯", name: "Perfect Score", desc: "Score 100% in a quiz", ok: () => history.some((h) => h.score === 100) },
  {
    icon: "🔗",
    name: "Prerequisite Master",
    desc: "Quiz a concept at 80%+ with all its prerequisites at 80%+",
    ok: () =>
      concepts.some(
        (c) =>
          c.prerequisites.length > 0 &&
          history.some((h) => h.topic === c.id) &&
          [c.id, ...c.prerequisites].every((i) => scores[i] >= 80),
      ),
  },
  {
    icon: "📈",
    name: "Comeback",
    desc: "Improve one concept by 30% or more",
    ok: () =>
      concepts.some((c) => {
        const list = history.filter((h) => h.topic === c.id).map((h) => h.score);
        return list.length > 1 && Math.max(...list) - list[0] >= 30;
      }),
  },
  { icon: "🧠", name: "Concept Master", desc: "Have 5 strong concepts", ok: () => concepts.filter((c) => scores[c.id] >= 80).length >= 5 },
  { icon: "🌟", name: "All Green", desc: "All concepts at 80%+", ok: () => concepts.every((c) => scores[c.id] >= 80) },
];

function renderAchievements() {
  const earned = badges.filter((b) => b.ok()).length;

  let html = `<p><b>${earned} of ${badges.length} badges earned</b></p><div class="badges">`;

  badges.forEach((b) => {
    html += `<div class="badge ${b.ok() ? "earned" : "locked"}">
      <span>${b.icon}</span><b>${b.name}</b><br><small>${b.desc}</small>
    </div>`;
  });

  document.getElementById("achievements").innerHTML = html + "</div>";
}

// ---------- REFRESH EVERYTHING ----------

function renderFeatures() {
  renderAnalytics();
  renderAchievements();
  renderPlanner();
}

// refresh after manual form / reset too
document.getElementById("quizForm").addEventListener("submit", renderFeatures);

document.getElementById("resetProgress").addEventListener("click", function () {
  // old code already reset scores if the user pressed OK
  if (JSON.stringify(scores) === JSON.stringify(initialScores)) {
    history = [];
    saveHistory();
  }
  renderFeatures();
});

setupTutor();
renderFeatures();
