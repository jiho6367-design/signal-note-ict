"use strict";

const search = document.querySelector("#search");
const year = document.querySelector("#year");
const noteList = document.querySelector("#note-list");
const paperList = document.querySelector("#paper-list");
const results = document.querySelector("#results");
const paperKey = (paper) => `${paper.year}-${paper.round}`;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, url, className) {
  const anchor = element("a", text, className);
  anchor.href = url;
  return anchor;
}

function paperLabel(paper) {
  return `${paper.year}년 ${paper.round}회`;
}

function createNote(note) {
  const paper = papers.find((item) => paperKey(item) === note.paper);
  const article = element("article", "", "note");
  article.id = note.id;
  const trail = element("p", `${note.subject} / ${paperLabel(paper)} ${note.number}번 관련`, "trail");
  const details = element("details");
  details.append(element("summary", "단계별 풀이"));
  const steps = element("ol");
  for (const step of note.steps) steps.append(element("li", step));
  details.append(steps);
  if (note.visual) details.append(createVisual(note.visual));
  article.append(trail, element("h3", note.title), element("p", note.core, "core"), details,
    link(`${paperLabel(paper)} 문제 보기`, paper.url, "source-link"));
  return article;
}

const noteCards = notes.map(createNote);
noteList.append(...noteCards);

function filterNotes() {
  const query = search.value.trim().toLocaleLowerCase("ko").replace(/\s/g, "");
  let visible = 0;
  for (const card of noteCards) {
    card.hidden = !card.textContent.toLocaleLowerCase("ko").replace(/\s/g, "").includes(query);
    if (!card.hidden) visible += 1;
  }
  results.textContent = visible ? `풀이 ${visible}개` : "일치하는 풀이가 없어요. 다른 개념으로 찾아보세요.";
}

for (const value of new Set(papers.map((paper) => paper.year))) {
  year.add(new Option(`${value}년`, value));
}

function renderPapers() {
  const current = papers.filter((paper) => !year.value || String(paper.year) === year.value);
  paperList.replaceChildren();
  for (const paper of current) {
    const row = element("article", "", "paper");
    const info = element("div");
    info.append(element("h3", paperLabel(paper)), element("p", paper.source));
    const actions = element("div", "", "paper-actions");
    for (const note of notes.filter((item) => item.paper === paperKey(paper))) {
      const jump = link(`${note.number}번 풀이`, `#${note.id}`);
      jump.addEventListener("click", () => {
        search.value = "";
        filterNotes();
        const card = document.getElementById(note.id);
        card.querySelector("details").open = true;
        card.tabIndex = -1;
        card.focus({ preventScroll: true });
      });
      actions.append(jump);
    }
    actions.append(link("출처에서 문제 풀기", paper.url, "paper-link"));
    row.append(info, actions);
    paperList.append(row);
  }
}

search.addEventListener("input", filterNotes);
year.addEventListener("change", renderPapers);
filterNotes();
renderPapers();

function createVisual(kind) {
  const figure = element("figure", "", "visual");
  const caption = element("figcaption");
  figure.append(caption);
  if (kind === "sampling") {
    caption.textContent = "표본화 실험";
    const rate = element("select");
    rate.add(new Option("6 Hz로 읽기", "6"));
    rate.add(new Option("12 Hz로 읽기", "12"));
    rate.setAttribute("aria-label", "표본화 주파수");
    const canvas = element("canvas");
    canvas.width = 540;
    canvas.height = 170;
    canvas.setAttribute("role", "img");
    const legend = element("div", "", "legend");
    legend.append(element("span", "4 Hz 파형", "frequency-high"), element("span", "2 Hz 파형", "frequency-low"));
    const output = element("p", "", "visual-status");
    output.setAttribute("aria-live", "polite");
    figure.append(rate, legend, canvas, output);
    const redraw = () => {
      const sampleRate = Number(rate.value);
      drawSampling(canvas, sampleRate);
      output.textContent = sampleRate === 6
        ? "6 Hz에서는 파형이 달라도 표본이 겹쳐요."
        : "12 Hz에서는 두 파형의 표본이 다른 지점이 보여요.";
      canvas.setAttribute("aria-label", `파랑 4 Hz, 주황 2 Hz. ${output.textContent}`);
    };
    rate.addEventListener("change", redraw);
    redraw();
    return figure;
  }

  const symbol = kind === "symbols";
  caption.textContent = symbol ? "심볼이 비트를 나르는 과정" : "소프트 핸드오프의 연결 변화";
  const frames = symbol ? [
    ["001", "첫 번째 심볼이 3비트 001을 보내요."],
    ["101", "두 번째 심볼이 3비트 101을 보내요."],
    ["010", "세 번째 심볼이 3비트 010을 보내요."],
  ] : [
    ["단말 ↔ A", "먼저 기지국 A와 통신해요."],
    ["A ↔ 단말 ↔ B", "B와 새로 연결해 A와 B의 연결이 잠시 겹쳐요."],
    ["단말 ↔ B", "B와 통신하면서 A의 연결을 해제해요."],
  ];
  const display = element("div", "", "frame");
  const output = element("p", "", "visual-status");
  output.setAttribute("aria-live", "polite");
  const controls = element("div", "", "controls");
  const prev = element("button", "이전");
  const play = element("button", "재생");
  const next = element("button", "다음");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let timer = null;
  function update() {
    display.textContent = frames[frame][0];
    output.textContent = `${frame + 1}/${frames.length} · ${frames[frame][1]}`;
    prev.disabled = frame === 0;
    next.disabled = frame === frames.length - 1;
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "재생";
  }
  prev.addEventListener("click", () => { stop(); frame -= 1; update(); });
  next.addEventListener("click", () => { stop(); frame += 1; update(); });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) stop();
    play.hidden = reducedMotion.matches;
  });
  play.hidden = reducedMotion.matches;
  play.addEventListener("click", () => {
    if (timer !== null) { stop(); return; }
    frame = 0;
    update();
    play.textContent = "정지";
    timer = setInterval(() => {
      if (!figure.getClientRects().length || frame === frames.length - 1) { stop(); return; }
      frame += 1;
      update();
    }, 1150);
  });
  controls.append(prev, play, next);
  figure.append(display, controls, output);
  update();
  return figure;
}

function drawSampling(canvas, rate) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const left = 20;
  const span = canvas.width - left * 2;
  const mid = canvas.height / 2;
  const samples = (frequency, time) => mid - 59 * Math.cos(2 * Math.PI * frequency * time);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#9aaac1";
  ctx.beginPath();
  ctx.moveTo(left, mid);
  ctx.lineTo(left + span, mid);
  ctx.stroke();
  for (const [frequency, color] of [[4, "#15469e"], [2, "#a44418"]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= span; x++) {
      const y = samples(frequency, x / span);
      if (x === 0) ctx.moveTo(left, y);
      else ctx.lineTo(left + x, y);
    }
    ctx.stroke();
    for (let i = 0; i <= rate; i++) {
      ctx.beginPath();
      ctx.arc(left + span * i / rate, samples(frequency, i / rate), frequency === 4 ? 6 : 3, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
}
