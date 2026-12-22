"use strict";
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

if (location.protocol === "file:") {
  for (const link of all('a[download="index.html"]')) {
    link.removeAttribute("download");
    link.target = "_blank";
    link.rel = "noopener";
  }
  one(".download span").textContent = "시작 파일 열기";
  one(".preview").hidden = true;
  one(".footer a[href='../starter/index.html']").textContent = "시작 파일 열기";
}

function selectButton(selector, selected) {
  for (const item of all(selector)) item.setAttribute("aria-pressed", item === selected ? "true" : "false");
}

const minutes = one("#minutes");
function changeMinutes() {
  const value = Number(minutes.value);
  one("#last-column").style.setProperty("--minutes", value);
  one("#last-column b").textContent = value;
  one("#last-value").textContent = value + "분";
  minutes.setAttribute("aria-valuetext", value + "분");
  minutes.style.setProperty("--percent", ((value - 6) / 20) * 100 + "%");
  one("#mean").textContent = (14 + value) / 5 + "분";
  one("#experiment-hint").textContent = value === 26
    ? "월~목은 2, 3, 4, 5분이에요. 금요일을 6분으로 줄여 보세요."
    : "평균은 (14 + " + value + ") ÷ 5 = " + (14 + value) / 5 + "분. 가운데 값은 계속 4분이에요.";
}
minutes.addEventListener("input", changeMinutes);
changeMinutes();

for (const button of all("[data-sheet]")) {
  button.addEventListener("click", () => {
    selectButton("[data-sheet]", button);
    for (const panel of all(".lesson")) panel.hidden = panel.id !== button.dataset.sheet;
  });
}
const answers = [
  "누가 읽나요? 읽는 사람인 Mina가 주어예요.",
  "무엇을 하나요? 읽는다는 동작을 나타내는 reads가 동사예요.",
  "무엇을 읽나요? 읽는 대상인 books가 목적어예요."
];
for (const button of all("[data-word]")) {
  button.addEventListener("click", () => {
    selectButton("[data-word]", button);
    one("#word-info").textContent = answers[Number(button.dataset.word)];
  });
}

function showView(view) {
  selectButton("[data-view]", one('[data-view="' + view + '"]'));
  one("#complete").hidden = view !== "complete";
  one("#fields").hidden = view !== "fields";
}
for (const button of all("[data-view]")) button.addEventListener("click", () => showView(button.dataset.view));
one("#show-fields").addEventListener("click", () => {
  showView("fields");
  one('[data-view="fields"]').focus({ preventScroll: true });
  one(".example").scrollIntoView({ block: "start" });
});
showView("complete");

const course = one("#course");
const topic = one("#topic");
const material = one("[data-material]");
const sample = material.textContent;
function updatePrompts() {
  const subject = course.value.trim();
  const title = topic.value.trim();
  for (const field of all("[data-course]")) field.textContent = subject || "[과목]";
  for (const field of all("[data-topic]")) field.textContent = title || "[주제]";
  material.textContent = (subject === course.defaultValue && title === topic.defaultValue)
    ? sample
    : "[여기에 공유 가능한 학습 자료나 직접 만든 예시를 넣고, 참고 자료명과 쪽수 또는 공개 원문 링크를 적기]";
}
course.addEventListener("input", updatePrompts);
topic.addEventListener("input", updatePrompts);
one("#reset-prompt").addEventListener("click", () => {
  course.value = course.defaultValue;
  topic.value = topic.defaultValue;
  updatePrompts();
  course.focus();
});
updatePrompts();

function selectPrompt(id) {
  selectButton("[data-prompt]", one('[data-prompt="' + id + '"]'));
  for (const item of all(".prompt-content .snippet")) item.hidden = item.id !== "panel-" + id;
}
for (const button of all("[data-prompt]")) {
  button.addEventListener("click", () => selectPrompt(button.dataset.prompt));
}
one("[data-jump-prompt]").addEventListener("click", event => selectPrompt(event.currentTarget.dataset.jumpPrompt));
selectPrompt("prompt-note");

const feedback = one("#copy-status");
let dismiss;
function say(message) {
  clearTimeout(dismiss);
  feedback.textContent = message;
  dismiss = setTimeout(() => { feedback.textContent = ""; }, 3400);
}

for (const [index, row] of all(".sample > div").entries()) {
  const value = row.querySelector("dd");
  value.id = "field-" + index;
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "button copy";
  copy.title = row.querySelector("dt").textContent + " 복사";
  copy.setAttribute("aria-label", copy.title);
  copy.dataset.copy = value.id;
  copy.append(one(".snippet .copy svg").cloneNode(true));
  row.querySelector("dt").append(copy);
}
for (const button of all("[data-copy]")) {
  let reset;
  button.addEventListener("click", async () => {
    const content = document.getElementById(button.dataset.copy);
    const caption = button.querySelector("span");
    try {
      const text = content.tagName === "DD" ? content.innerText : content.textContent;
      await navigator.clipboard.writeText(text);
      clearTimeout(reset);
      button.classList.add("success");
      if (caption) caption.textContent = "복사됨";
      button.querySelector("use").setAttribute("href", "#i-check");
      reset = setTimeout(() => {
        button.classList.remove("success");
        if (caption) caption.textContent = "복사";
        button.querySelector("use").setAttribute("href", "#i-copy");
      }, 1700);
      say("복사했어요. 사용할 곳에 붙여 넣으세요.");
    } catch {
      window.getSelection().selectAllChildren(content);
      say("글을 선택했어요. 브라우저의 복사 메뉴나 Ctrl+C, ⌘C를 사용하세요.");
    }
  });
}
one("#save-instructions").addEventListener("click", () => {
  const instructions = one("#instructions").textContent + "\n";
  const url = URL.createObjectURL(new Blob([instructions], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "AGENTS.md";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});
const checks = all(".checklist input");
function updateChecklist() {
  const count = checks.filter(item => item.checked).length;
  one("#progress").textContent = count + " / " + checks.length;
  one(".checklist progress").value = count;
}
for (const check of checks) check.addEventListener("change", updateChecklist);
updateChecklist();

const links = all(".section-links a");
const panels = all(".chapters > section");
function showSection() {
  const index = Math.max(0, links.findIndex(link => link.hash === location.hash));
  const active = panels[index];
  for (const panel of panels) panel.hidden = panel !== active;
  for (const link of links) {
    if (link === links[index]) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const next = links[(index + 1) % links.length];
  one("#next-part").href = next.hash;
  one("#next-part span").textContent = next.textContent;
  if (location.hash === links[index].hash) {
    active.scrollIntoView({ block: "start" });
  } else if (location.hash === "#top") window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showSection);
document.documentElement.classList.add("js");
showSection();
for (const control of all("button[disabled], input[disabled]")) control.disabled = false;

let folded = [];
let omitted = [];
window.addEventListener("beforeprint", () => {
  folded = all("details:not([open])");
  omitted = all(".chapters [hidden]");
  for (const item of folded) item.open = true;
  for (const item of omitted) item.hidden = false;
});
window.addEventListener("afterprint", () => {
  for (const item of folded) item.open = false;
  for (const item of omitted) item.hidden = true;
  folded = [];
  omitted = [];
});
