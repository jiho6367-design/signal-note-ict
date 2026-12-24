"use strict";

const search = document.querySelector("#search");
const guidePaper = document.querySelector("#guide-paper");
const subject = document.querySelector("#subject");
const artFilter = document.querySelector("#art-filter");
const clearFilters = document.querySelector("#reset-filters");
// Keep the filter available offline without loading all five diagram collections.
const animated = new Set([
  "2022-1-2", "2022-1-13", "2022-1-14", "2022-1-15", "2022-1-48", "2022-1-65",
  "2022-2-4", "2022-2-14", "2022-2-26", "2022-2-33", "2022-2-34", "2022-2-47",
  "2022-3-17", "2022-3-22", "2022-3-28", "2022-3-54",
  "2023-1-4", "2023-1-5", "2023-1-8", "2023-1-15", "2023-1-18", "2023-1-29", "2023-1-81",
  "2023-2-2", "2023-2-9", "2023-2-13", "2023-2-16", "2023-2-17", "2023-2-23", "2023-2-84"
]);
const year = document.querySelector("#year");
const noteList = document.querySelector("#note-list");
const paperList = document.querySelector("#paper-list");
const results = document.querySelector("#results");
const pagination = document.querySelector("#pagination");
const prevPage = document.querySelector("#prev-page");
const nextPage = document.querySelector("#next-page");
const pageNumber = document.querySelector("#page-number");
const guideDiagrams = Object.create(null);
const diagramLoads = new Map();
const pageSize = 20;
const paperKey = (paper) => `${paper.year}-${paper.round}`;
const paperByKey = new Map(papers.map((paper) => [paperKey(paper), paper]));
const guideById = new Map(guideNotes.map((note) => [note.id, note]));
const guideCounts = new Map();
const earlierLinks = {
  "symbol-rate": "2023-2-1", sampling: "2023-2-2", wavelength: "2023-1-9",
  handoff: "2022-3-22", shannon: "2022-2-9", "sample-period": "2022-1-8",
};
let page = 0;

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

// Source prose is rendered as text with a small subset of the original study notation.
function prose(tag, text, className) {
  const node = element(tag, "", className);
  for (const [index, piece] of text.split("**").entries()) {
    const target = index % 2 ? element("strong") : node;
    const parts = piece.split(/(\[\[[^\[\]|\n]+\|[^\[\]|\n]+\]\])/g);
    for (const [partIndex, part] of parts.entries()) {
      if (partIndex % 2 === 0) {
        target.append(document.createTextNode(part));
        continue;
      }
      const [numerator, denominator] = part.slice(2, -2).split("|");
      const fraction = element("span", "", "fraction");
      fraction.setAttribute("aria-label", `${numerator} 나누기 ${denominator}`);
      fraction.append(element("span", numerator), element("span", denominator));
      target.append(fraction);
    }
    if (target !== node) node.append(target);
  }
  return node;
}

function createNote(note) {
  const paper = paperByKey.get(note.paper);
  const article = element("article", "", "note");
  article.id = "q-" + note.id;
  const trail = element("p", `${paperLabel(paper)} ${note.number}번 · ${note.subject}`, "trail");
  const details = element("details");
  details.append(element("summary", "부가 설명"));
  if (animated.has(note.id)) trail.append(element("span", "재생 도식", "art-tag"));
  if (note.concept) details.append(prose("p", note.concept, "concept"));
  const steps = element("ol");
  for (const step of note.steps) steps.append(prose("li", step));
  details.append(steps);
  if (note.tip) details.append(prose("p", note.tip, "tip"));
  if (note.reviewed) details.append(element("p", "신호노트에서 교정한 풀이입니다. 출처 페이지의 문제 표기나 답과 차이가 있을 수 있어요.", "reviewed"));
  if (note.diagram) {
    const art = element("div", "", "guide-art");
    details.append(art);
    details.addEventListener("toggle", () => {
      if (details.open && !art.hasChildNodes()) showDiagram(note, art);
    });
  }
  article.append(trail, element("h3", note.title), prose("p", note.core, "core"), details,
    link(`${paperLabel(paper)} 출처에서 ${note.number}번 찾기`, paper.url, "source-link"));
  return article;
}

const normalize = (value) => value.toLocaleLowerCase("ko").replace(/\s/g, "");

function getMatches() {
  const query = normalize(search.value);
  const number = /^([0-9]{1,3})(?:번)?$/.exec(query);
  return guideNotes.filter((note) => {
    if (guidePaper.value && note.paper !== guidePaper.value) return false;
    if (subject.value && note.subject !== subject.value) return false;
    if (artFilter.value === "diagram" && !note.diagram) return false;
    if (artFilter.value === "motion" && !animated.has(note.id)) return false;
    if (number) return note.number === Number(number[1]);
    const label = paperLabel(paperByKey.get(note.paper));
    return normalize(`${label} ${note.number}번 ${note.title} ${note.subject} ${note.core} ${note.concept ?? ""}`).includes(query);
  });
}

function renderNotes() {
  clearFilters.hidden = !(search.value || guidePaper.value || subject.value || artFilter.value);
  const matches = getMatches();
  const count = Math.ceil(matches.length / pageSize);
  page = Math.min(page, Math.max(0, count - 1));
  const first = page * pageSize;
  const shown = matches.slice(first, first + pageSize);
  noteList.replaceChildren(...shown.map(createNote));
  results.textContent = matches.length
    ? `해설 ${matches.length}개 · ${first + 1}–${first + shown.length}번째 표시`
    : "일치하는 풀이가 없어요. 회차나 과목을 바꾸거나 다른 개념으로 찾아보세요.";
  pagination.hidden = count < 2;
  prevPage.disabled = page <= 0;
  nextPage.disabled = page + 1 >= count;
  pageNumber.textContent = `${page + 1} / ${count}`;
}

function resetPage() {
  page = 0;
  renderNotes();
}

function movePage(direction) {
  page += direction;
  renderNotes();
  document.querySelector("#notes-title").focus();
}

for (const note of guideNotes) guideCounts.set(note.paper, (guideCounts.get(note.paper) ?? 0) + 1);
for (const paper of papers) {
  const key = paperKey(paper);
  if (guideCounts.has(key)) guidePaper.add(new Option(paperLabel(paper), key));
}
for (const value of new Set(guideNotes.map((note) => note.subject))) subject.add(new Option(value, value));
for (const value of new Set(papers.map((paper) => paper.year))) year.add(new Option(`${value}년`, value));

function renderPapers() {
  const current = papers.filter((paper) => !year.value || String(paper.year) === year.value);
  paperList.replaceChildren();
  for (const paper of current) {
    const row = element("article", "", "paper");
    const info = element("div");
    info.append(element("h3", paperLabel(paper)), element("p", paper.source));
    const actions = element("div", "", "paper-actions");
    const key = paperKey(paper);
    if (guideCounts.has(key)) {
      const jump = link(`해설 ${guideCounts.get(key)}개 보기`, "#notes");
      jump.addEventListener("click", () => {
        guidePaper.value = key;
        artFilter.value = "";
        subject.value = "";
        search.value = "";
        resetPage();
      });
      actions.append(jump);
    }
    actions.append(link("출처에서 문제 풀기", paper.url, "paper-link"));
    row.append(info, actions);
    paperList.append(row);
  }
}

function openNoteFromHash() {
  const hash = location.hash.slice(1);
  const id = hash.startsWith("q-") ? hash.slice(2) : earlierLinks[hash];
  const note = guideById.get(id);
  if (!note) return;
  guidePaper.value = note.paper;
  artFilter.value = "";
  subject.value = "";
  search.value = "";
  page = Math.floor(getMatches().findIndex((item) => item.id === id) / pageSize);
  renderNotes();
  const article = document.getElementById("q-" + id);
  article.querySelector("details").open = true;
  article.tabIndex = -1;
  article.focus();
}

function loadDiagrams(paper) {
  if (!diagramLoads.has(paper)) {
    const promise = new Promise((resolve, reject) => {
      const script = element("script");
      script.src = `diagrams/${paper}.js`;
      script.addEventListener("load", () => {
        if (guideDiagrams[paper]) resolve(guideDiagrams[paper]);
        else reject(new Error("Missing diagram collection"));
      }, { once: true });
      script.addEventListener("error", reject, { once: true });
      document.head.append(script);
    }).catch((error) => {
      diagramLoads.delete(paper);
      throw error;
    });
    diagramLoads.set(paper, promise);
  }
  return diagramLoads.get(paper);
}

async function showDiagram(note, container) {
  container.append(element("p", "도식 불러오는 중…", "visual-status"));
  try {
    const collection = await loadDiagrams(note.paper);
    const art = collection[note.id];
    if (!art) throw new Error("Missing diagram");
    container.replaceChildren();
    if (art.modes) container.append(motionPlayer(art.modes));
    if (art.static) {
      const figure = element("figure", "", "lessonArt");
      // The published data contains only checked SVG/HTML exported from the study diagrams.
      figure.innerHTML = art.static;
      allowZoom(figure, figure, note.title);
      container.append(figure);
    }
  } catch {
    const retry = element("button", "도식 다시 불러오기");
    retry.addEventListener("click", () => { container.replaceChildren(); showDiagram(note, container); });
    container.replaceChildren(element("p", "도식을 불러오지 못했어요.", "visual-status"), retry);
  }
}

function allowZoom(figure, tools, title) {
  const expand = element("button", "확대", "expand-art");
  expand.setAttribute("aria-haspopup", "dialog");
  const modal = element("dialog", "", "art-view");
  modal.setAttribute("aria-label", title || "도식 확대");
  const close = element("button", "닫기");
  close.addEventListener("click", () => modal.close());
  expand.addEventListener("click", () => {
    figure.before(modal);
    modal.append(close, figure);
    expand.hidden = true;
    modal.showModal();
  });
  modal.addEventListener("close", () => {
    modal.replaceWith(figure);
    expand.hidden = false;
    expand.focus({ preventScroll: true });
  });
  tools.append(expand);
}

function motionPlayer(modes) {
  const figure = element("figure", "", "lessonArt motion-guide");
  const caption = element("figcaption");
  const mode = element("select");
  for (const [index, item] of modes.entries()) mode.add(new Option(item.label || `조건 ${index + 1}`, index));
  mode.hidden = modes.length < 2;
  mode.setAttribute("aria-label", "도식 조건");
  const canvas = element("div", "", "motion-canvas");
  const prev = element("button", "이전 단계");
  const play = element("button", "재생");
  const next = element("button", "다음 단계");
  const track = element("input");
  track.type = "range";
  track.min = "0";
  track.step = "1";
  track.setAttribute("aria-label", "도식 단계");
  const controls = element("div", "", "controls");
  const speed = element("button", "1배속", "motion-speed");
  speed.title = "재생 속도 변경";
  const rates = [1, 1.25, 1.5, 2, 0.5, 0.75];
  let rate = 0;
  const output = element("div", "", "visual-status");
  output.setAttribute("aria-live", "polite");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let timer = null;

  function draw() {
    const item = modes[Number(mode.value)];
    const current = item.frames[frame];
    caption.textContent = item.title;
    canvas.innerHTML = current.art;
    prev.disabled = frame === 0;
    next.disabled = frame === item.frames.length - 1;
    track.max = item.frames.length - 1;
    track.value = frame;
    track.setAttribute("aria-valuetext", `${current.step} / ${current.last} 단계`);
    output.replaceChildren(prose("p", `${current.step} / ${current.last} · ${current.note}`));
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "재생";
    output.setAttribute("aria-live", "polite");
  }

  function move(index) { stop(); frame = index; draw(); }

  prev.addEventListener("click", () => move(frame - 1));
  next.addEventListener("click", () => move(frame + 1));
  track.addEventListener("input", () => move(Number(track.value)));
  mode.addEventListener("change", () => move(0));
  function togglePlayback() {
    if (reduced.matches) return stop();
    if (timer !== null) { stop(); return; }
    const final = modes[Number(mode.value)].frames.length - 1;
    if (!final) return;
    if (frame === final) { frame = 0; draw(); }
    output.setAttribute("aria-live", "off");
    play.textContent = "일시 정지";
    timer = setInterval(() => {
      if (!figure.getClientRects().length || reduced.matches || document.hidden) { stop(); return; }
      frame += 1;
      draw();
      if (frame === final) stop();
    }, 750 / rates[rate]);
  }
  play.addEventListener("click", togglePlayback);
  speed.addEventListener("click", () => {
    rate = (rate + 1) % rates.length;
    speed.textContent = rates[rate] + "배속";
    if (timer !== null) { stop(); togglePlayback(); }
  });
  track.addEventListener("keydown", event => {
    if (event.key !== " " || reduced.matches) return;
    event.preventDefault();
    if (!event.repeat) togglePlayback();
  });
  track.title = "방향키로 단계 이동 · 스페이스바로 재생 또는 일시 정지";
  play.hidden = speed.hidden = reduced.matches;
  // Read the preference on focus and before starting so detached cards have no global listeners.
  controls.addEventListener("focusin", () => {
    play.hidden = speed.hidden = reduced.matches;
    if (reduced.matches) stop();
  });
  controls.append(prev, play, next, speed);
  allowZoom(figure, controls, modes[0].title);
  figure.append(caption, mode, canvas, track, controls, output);
  draw();
  return figure;
}

search.addEventListener("input", resetPage);
guidePaper.addEventListener("change", resetPage);
subject.addEventListener("change", resetPage);
artFilter.addEventListener("change", resetPage);
clearFilters.addEventListener("click", () => {
  subject.value = guidePaper.value = search.value = artFilter.value = "";
  resetPage();
  search.focus();
});
year.addEventListener("change", renderPapers);
prevPage.addEventListener("click", () => movePage(-1));
nextPage.addEventListener("click", () => movePage(1));
window.addEventListener("hashchange", openNoteFromHash);
renderNotes();
renderPapers();
openNoteFromHash();
