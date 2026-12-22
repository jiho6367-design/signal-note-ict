"use strict";

// A local copy already has the starter beside the guide. File links can ignore "download".
if (location.protocol === "file:") {
  for (const link of document.querySelectorAll('a[download="index.html"]')) {
    link.removeAttribute("download");
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.querySelector(".download").textContent = "시작 파일 열기 ↗";
  document.querySelector(".preview").hidden = true;
  document.querySelector(".footer a[href='../starter/index.html']").textContent = "시작 파일 열기 ↗";
}

const minutes = document.querySelector("#minutes");
const friday = document.querySelector("#last-column");
const last = document.querySelector("#last-value");
const mean = document.querySelector("#mean");

function changeMinutes() {
  const value = Number(minutes.value);
  friday.style.setProperty("--minutes", value);
  friday.querySelector("b").textContent = value;
  last.textContent = value + "분";
  minutes.setAttribute("aria-valuetext", last.textContent);
  mean.textContent = (2 + 3 + 4 + 5 + value) / 5 + "분";
}
minutes.addEventListener("input", changeMinutes);
changeMinutes();

const course = document.querySelector("#course");
const topic = document.querySelector("#topic");
const material = document.querySelector("[data-material]");
const sample = material.textContent;

function updatePrompts() {
  const subject = course.value.trim();
  const title = topic.value.trim();
  for (const field of document.querySelectorAll("[data-course]")) field.textContent = subject || "[과목]";
  for (const field of document.querySelectorAll("[data-topic]")) field.textContent = title || "[주제]";
  material.textContent = (subject === course.defaultValue && title === topic.defaultValue)
    ? sample
    : "[여기에 공유 가능한 학습 자료나 직접 만든 예시를 넣고, 참고 자료명과 쪽수 또는 공개 원문 링크를 적기]";
}
course.addEventListener("input", updatePrompts);
topic.addEventListener("input", updatePrompts);
updatePrompts();

const feedback = document.querySelector("#copy-status");
let dismiss;
function say(message) {
  clearTimeout(dismiss);
  feedback.textContent = message;
  dismiss = setTimeout(() => { feedback.textContent = ""; }, 3600);
}

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const content = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(content.textContent);
      say("복사했어요. 사용할 곳에 붙여 넣으세요.");
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(content);
      say("글을 선택했어요. 브라우저의 복사 메뉴나 Ctrl+C, ⌘C를 사용하세요.");
    }
  });
}

document.getElementById("save-instructions").addEventListener("click", () => {
  const instructions = document.getElementById("instructions").textContent + "\n";
  const url = URL.createObjectURL(new Blob([instructions], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "AGENTS.md";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});

const entries = [...document.querySelectorAll(".contents a")].map(link => ({
  link, section: document.querySelector(link.hash)
}));
let active;
function markSection() {
  const reachedEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
  const current = reachedEnd ? entries.at(-1)
    : entries.filter(item => item.section.getBoundingClientRect().top <= 80).at(-1) || entries[0];
  if (current === active) return;
  if (active) active.link.removeAttribute("aria-current");
  current.link.setAttribute("aria-current", "location");
  active = current;
}
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
markSection();

let folded = [];
window.addEventListener("beforeprint", () => {
  folded = [...document.querySelectorAll("details:not([open])")];
  for (const item of folded) item.open = true;
});
window.addEventListener("afterprint", () => {
  for (const item of folded) item.open = false;
  folded = [];
});
