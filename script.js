const STORAGE_KEY = "ginny-growth-journal-v1";
const TASKS_KEY = "ginny-growth-tasks-v1";
const BIRTHDAY = "2026-02-04";

const defaultTasks = [
  "记录喂养情况",
  "记录白天小睡和夜间睡眠",
  "清醒时趴玩 2-3 次",
  "亲子说话、唱歌或读布书",
  "观察翻身、抓握和追视",
  "户外散步或窗边看光影",
  "记录便便、皮肤和情绪状态",
];

const seedRecords = [
  {
    id: "seed-1",
    title: "今天开始记录 Ginny 的 5 个月时光",
    category: "家庭",
    note: "这是一个测试印记。现在更适合记录喂养、睡眠、趴玩、翻身、表情、声音和家人的陪伴。等她长大后，这些细节会变成很珍贵的入口。",
    date: new Date().toISOString(),
    image: "",
  },
];

const state = {
  date: "",
  tasks: [],
  records: [],
  imageData: "",
};

const selectors = {
  year: document.querySelector("#year"),
  babyAge: document.querySelector("#babyAge"),
  planDate: document.querySelector("#planDate"),
  taskList: document.querySelector("#taskList"),
  taskForm: document.querySelector("#taskForm"),
  taskInput: document.querySelector("#taskInput"),
  progressRing: document.querySelector("#progressRing"),
  progressPercent: document.querySelector("#progressPercent"),
  progressTitle: document.querySelector("#progressTitle"),
  progressCopy: document.querySelector("#progressCopy"),
  recordForm: document.querySelector("#recordForm"),
  recordTitle: document.querySelector("#recordTitle"),
  recordCategory: document.querySelector("#recordCategory"),
  recordNote: document.querySelector("#recordNote"),
  recordImage: document.querySelector("#recordImage"),
  imagePreview: document.querySelector("#imagePreview"),
  timelineList: document.querySelector("#timelineList"),
  clearRecords: document.querySelector("#clearRecords"),
  exportData: document.querySelector("#exportData"),
  taskTemplate: document.querySelector("#taskTemplate"),
};

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function taskKey(date) {
  return `${TASKS_KEY}:${date}`;
}

function loadTasks(date) {
  return readJson(
    taskKey(date),
    defaultTasks.map((title) => ({
      id: crypto.randomUUID(),
      title,
      done: false,
    })),
  );
}

function saveTasks() {
  saveJson(taskKey(state.date), state.tasks);
}

function loadRecords() {
  state.records = readJson(STORAGE_KEY, seedRecords);
}

function saveRecords() {
  saveJson(STORAGE_KEY, state.records);
}

function updateProgress() {
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.done).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const degrees = Math.round((percent / 100) * 360);

  selectors.progressRing.style.background = `conic-gradient(var(--teal) ${degrees}deg, #d8ebe8 ${degrees}deg)`;
  selectors.progressPercent.textContent = `${percent}%`;
  selectors.progressTitle.textContent = total
    ? `${done} / ${total} 件已完成`
    : "今天还没有计划";
  selectors.progressCopy.textContent =
    percent === 100
      ? "今天的照护节奏已经完整留下来了。"
      : "一次回应、一次拥抱、一次观察，都值得被认真记住。";
}

function updateBabyAge() {
  const birth = new Date(`${BIRTHDAY}T00:00:00`);
  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    now.getMonth() -
    birth.getMonth();

  if (now.getDate() < birth.getDate()) {
    months -= 1;
  }

  const monthAnchor = new Date(birth);
  monthAnchor.setMonth(birth.getMonth() + months);
  const days = Math.max(
    0,
    Math.floor((now - monthAnchor) / (1000 * 60 * 60 * 24)),
  );

  selectors.babyAge.textContent = `${months} 个月 ${days} 天`;
}

function renderTasks() {
  selectors.taskList.innerHTML = "";

  state.tasks.forEach((task) => {
    const item = selectors.taskTemplate.content.firstElementChild.cloneNode(true);
    const checkbox = item.querySelector("input");
    const title = item.querySelector("span");
    const removeButton = item.querySelector("button");

    item.classList.toggle("is-done", task.done);
    checkbox.checked = task.done;
    title.textContent = task.title;

    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    removeButton.addEventListener("click", () => {
      state.tasks = state.tasks.filter((entry) => entry.id !== task.id);
      saveTasks();
      renderTasks();
    });

    selectors.taskList.append(item);
  });

  updateProgress();
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

function renderTimeline() {
  const records = [...state.records].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  selectors.timelineList.innerHTML = "";

  if (!records.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "还没有记录。今天写下第一条，未来的她会感谢现在的你。";
    selectors.timelineList.append(empty);
    return;
  }

  records.forEach((record) => {
    const card = document.createElement("article");
    card.className = `memory-card${record.image ? "" : " no-image"}`;

    const content = document.createElement("div");
    content.innerHTML = `
      <div class="memory-meta">
        <span>${record.category}</span>
        <span>${formatDate(record.date)}</span>
      </div>
      <h3></h3>
      <p></p>
    `;
    content.querySelector("h3").textContent = record.title;
    content.querySelector("p").textContent = record.note;
    card.append(content);

    if (record.image) {
      const image = document.createElement("img");
      image.src = record.image;
      image.alt = record.title;
      card.append(image);
    }

    selectors.timelineList.append(card);
  });
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const maxSize = 900;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.76));
      };

      image.onerror = reject;
      image.src = reader.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    records: state.records,
    tasksForSelectedDate: state.tasks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ginny-growth-journal-${todayString()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  selectors.planDate.addEventListener("change", () => {
    state.date = selectors.planDate.value;
    state.tasks = loadTasks(state.date);
    renderTasks();
  });

  selectors.taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = selectors.taskInput.value.trim();

    if (!title) {
      return;
    }

    state.tasks.push({ id: crypto.randomUUID(), title, done: false });
    selectors.taskInput.value = "";
    saveTasks();
    renderTasks();
  });

  selectors.recordImage.addEventListener("change", async () => {
    const file = selectors.recordImage.files?.[0];

    if (!file) {
      state.imageData = "";
      selectors.imagePreview.hidden = true;
      return;
    }

    state.imageData = await compressImage(file);
    selectors.imagePreview.src = state.imageData;
    selectors.imagePreview.hidden = false;
  });

  selectors.recordForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const record = {
      id: crypto.randomUUID(),
      title: selectors.recordTitle.value.trim(),
      category: selectors.recordCategory.value,
      note: selectors.recordNote.value.trim(),
      date: new Date().toISOString(),
      image: state.imageData,
    };

    state.records.unshift(record);

    try {
      saveRecords();
      selectors.recordForm.reset();
      selectors.imagePreview.hidden = true;
      selectors.imagePreview.removeAttribute("src");
      state.imageData = "";
      renderTimeline();
    } catch {
      state.records.shift();
      alert("这张图片太大了，测试版本地存储放不下。请换一张小图，或等我们接入云端相册。");
    }
  });

  selectors.clearRecords.addEventListener("click", () => {
    const confirmed = confirm("确认清空这个浏览器里的测试记录吗？");

    if (!confirmed) {
      return;
    }

    state.records = [];
    saveRecords();
    renderTimeline();
  });

  selectors.exportData.addEventListener("click", downloadData);

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));

      if (!target) {
        return;
      }

      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function init() {
  selectors.year.textContent = new Date().getFullYear();
  updateBabyAge();
  state.date = todayString();
  selectors.planDate.value = state.date;
  state.tasks = loadTasks(state.date);
  loadRecords();
  bindEvents();
  renderTasks();
  renderTimeline();
}

init();
