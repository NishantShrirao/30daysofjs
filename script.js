const STORAGE_KEY = "dsa-planner-45-days";
const MAX_DAYS = 45;

const form = document.getElementById("planner-form");
const entriesWrap = document.getElementById("entries");
const completedCount = document.getElementById("completed-count");
const progressBar = document.getElementById("progress-bar");
const entryTemplate = document.getElementById("entry-template");
const revisionBank = document.getElementById("revision-bank");
const downloadNotesButton = document.getElementById("download-notes");

const dayInput = document.getElementById("day");
const categoryInput = document.getElementById("category");
const customCategoryWrap = document.getElementById("custom-category-wrap");
const customCategoryInput = document.getElementById("custom-category");
const problemInput = document.getElementById("problem");
const algoInput = document.getElementById("algorithm");
const techniqueInput = document.getElementById("technique");
const logicInput = document.getElementById("logic");
const completedInput = document.getElementById("completed");

let entries = loadEntries();
render();

categoryInput.addEventListener("change", () => {
  const isOther = categoryInput.value === "Other";
  customCategoryWrap.classList.toggle("hidden", !isOther);
  customCategoryInput.required = isOther;
  if (!isOther) {
    customCategoryInput.value = "";
  }
});

downloadNotesButton.addEventListener("click", () => {
  if (entries.length === 0) {
    alert("No notes available yet. Add at least one entry first.");
    return;
  }

  const content = createRevisionText(entries);
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "dsa-45-day-revision-notes.md";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const category =
    categoryInput.value === "Other"
      ? customCategoryInput.value.trim()
      : categoryInput.value.trim();

  if (!category) {
    alert("Please select or enter a category.");
    return;
  }

  const newEntry = {
    id: crypto.randomUUID(),
    day: Number(dayInput.value),
    category,
    problem: problemInput.value.trim(),
    algorithm: algoInput.value.trim(),
    technique: techniqueInput.value.trim(),
    logic: logicInput.value.trim(),
    completed: completedInput.checked,
  };

  const hasDay = entries.some((entry) => entry.day === newEntry.day);
  if (hasDay) {
    alert("That day already has an entry. Edit or delete it first.");
    return;
  }

  entries.push(newEntry);
  entries.sort((a, b) => a.day - b.day);

  saveEntries();
  form.reset();
  customCategoryWrap.classList.add("hidden");
  customCategoryInput.required = false;
  render();
});

function render() {
  entriesWrap.innerHTML = "";

  if (entries.length === 0) {
    entriesWrap.innerHTML = '<p class="empty-msg">No entries yet. Start with Day 1.</p>';
    revisionBank.textContent = "Your day-wise logic notes and techniques will appear here.";
  }

  entries.forEach((entry) => {
    const node = entryTemplate.content.firstElementChild.cloneNode(true);

    node.querySelector(".entry-title").textContent = `Day ${entry.day}: ${entry.problem}`;
    node.querySelector(".entry-category").textContent = entry.category || "General";
    node.querySelector(".entry-algo").textContent = entry.algorithm;
    node.querySelector(".entry-technique").textContent = entry.technique;
    node.querySelector(".entry-logic").textContent = entry.logic;

    const completedToggle = node.querySelector(".entry-completed");
    completedToggle.checked = entry.completed;
    completedToggle.addEventListener("change", () => {
      updateEntry(entry.id, { completed: completedToggle.checked });
    });

    node.querySelector(".entry-delete").addEventListener("click", () => {
      entries = entries.filter((item) => item.id !== entry.id);
      saveEntries();
      render();
    });

    entriesWrap.appendChild(node);
  });

  revisionBank.textContent = createRevisionText(entries);

  const done = entries.filter((entry) => entry.completed).length;
  completedCount.textContent = String(done);
  const percent = Math.min(100, (done / MAX_DAYS) * 100);
  progressBar.style.width = `${percent}%`;
}

function updateEntry(id, patch) {
  entries = entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry));
  saveEntries();
  render();
}

function createRevisionText(data) {
  const grouped = groupByCategory(data);
  let text = "# 45-Day DSA Revision Pack\n\n";

  for (const [category, items] of Object.entries(grouped)) {
    text += `## ${category}\n\n`;
    for (const entry of items) {
      text += `### Day ${entry.day}: ${entry.problem}\n`;
      text += `- Algorithm: ${entry.algorithm}\n`;
      text += `- Technique: ${entry.technique}\n`;
      text += `- Status: ${entry.completed ? "Completed" : "Pending"}\n`;
      text += `- Logic Notes: ${entry.logic}\n\n`;
    }
  }

  return text;
}

function groupByCategory(data) {
  return data.reduce((acc, entry) => {
    const category = entry.category || "General";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(entry);
    return acc;
  }, {});
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((entry) => {
        return (
          entry &&
          Number.isFinite(entry.day) &&
          entry.day >= 1 &&
          entry.day <= MAX_DAYS &&
          typeof entry.problem === "string"
        );
      })
      .map((entry) => ({
        ...entry,
        category:
          typeof entry.category === "string" && entry.category.trim()
            ? entry.category.trim()
            : "General",
      }));
  } catch {
    return [];
  }
}
