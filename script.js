const pages = [
  "aerodynamics.html",
  "asel_systems.html",
  "flight-instruments.html",
  "weather.html",
  "airspace.html",
  "regulations.html",
  "operations.html",
  "maneuvers.html",
  "navigation.html",
  "instrument-flying.html",
  "cross-country.html",
  "cfii-notes.html",
  "training-progression.html",
  "foi.html",
  "syllabus.html",
  "quizzes.html"
];

let currentIndex = 0;
let currentMatches = [];
let currentMatchIndex = -1;
let currentSearch = "";
let currentOpenDetails = null;
let originalPageHTML = "";
let currentResultPage = null;
let currentSectionsWithMatches = 0;
let currentGlobalResults = [];
let searchRequestToken = 0;

const scrollPositions = {};



// ================= INIT UI =================

function ensureSearchUI() {
  const searchInput = document.getElementById("global-search");
  const resultsBox = document.getElementById("search-results");

  if (!searchInput || !resultsBox) return;

  let wrapper = document.querySelector(".search-wrapper");
  if (!wrapper) {
    wrapper = document.createElement("div");
    wrapper.className = "search-wrapper";
    searchInput.parentNode.insertBefore(wrapper, searchInput);
    wrapper.appendChild(searchInput);
  }

  let prevBtn = document.getElementById("search-prev");
  if (!prevBtn) {
    prevBtn = document.createElement("button");
    prevBtn.id = "search-prev";
    prevBtn.type = "button";
    prevBtn.className = "search-nav-btn";
    prevBtn.innerHTML = "&uarr;";
    prevBtn.title = "Previous match";
    wrapper.appendChild(prevBtn);
  }

  let nextBtn = document.getElementById("search-next");
  if (!nextBtn) {
    nextBtn = document.createElement("button");
    nextBtn.id = "search-next";
    nextBtn.type = "button";
    prevBtn.className = "search-nav-btn";
    nextBtn.className = "search-nav-btn";
    nextBtn.innerHTML = "&darr;";
    nextBtn.title = "Next match";
    wrapper.appendChild(nextBtn);
  }

  let clearBtn = document.getElementById("search-clear");
  if (!clearBtn) {
    clearBtn = document.createElement("button");
    clearBtn.id = "search-clear";
    clearBtn.type = "button";
    clearBtn.className = "search-clear-btn";
    clearBtn.innerHTML = "&times;";
    clearBtn.title = "Clear search";
    wrapper.appendChild(clearBtn);
  }

  let info = document.getElementById("search-info");
  if (!info) {
    info = document.createElement("div");
    info.id = "search-info";
    info.className = "search-info";
    resultsBox.parentNode.insertBefore(info, resultsBox);
  }

  prevBtn.onclick = previousMatch;
  nextBtn.onclick = nextMatch;
  clearBtn.onclick = clearSearchEverything;

  updateSearchUIState();
}

function ensureBackToTopButton() {
  let btn = document.getElementById("back-to-top");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "back-to-top";
    btn.type = "button";
    btn.innerHTML = "&uarr;";
    btn.title = "Back to top";
    document.body.appendChild(btn);

    btn.addEventListener("click", () => {
      const pageContent = document.getElementById("page-content");
      if (pageContent) {
        pageContent.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }
}

function attachContentScrollHandler() {
  const pageContent = document.getElementById("page-content");
  if (!pageContent) return;

  pageContent.onscroll = handleContentScroll;
  handleContentScroll();
}

function handleContentScroll() {
  const pageContent = document.getElementById("page-content");
  const btn = document.getElementById("back-to-top");
  if (!pageContent || !btn) return;

  const page = pages[currentIndex];
  scrollPositions[page] = pageContent.scrollTop;

  btn.style.display = pageContent.scrollTop > 250 ? "flex" : "none";
}

function restorePageScroll(page) {
  const pageContent = document.getElementById("page-content");
  if (!pageContent) return;

  const saved = scrollPositions[page] || 0;
  requestAnimationFrame(() => {
    pageContent.scrollTop = saved;
    handleContentScroll();
  });
}

function injectEnhancementStyles() {
  if (document.getElementById("enhancement-styles")) return;

  const style = document.createElement("style");
  style.id = "enhancement-styles";
style.textContent = `
  .search-wrapper{
    position:relative;
    display:block;
    margin-bottom:8px;
  }

  .search-wrapper #global-search{
    width:100%;
    padding-right:78px;
    margin-bottom:0;
  }

  .search-nav-btn,
  .search-clear-btn{
    position:absolute;
    top:50%;
    transform:translateY(-50%);
    border:none;
    background:transparent;
    color:#999;
    cursor:pointer;
    font-size:14px;
    width:22px;
    height:22px;
    display:flex;
    align-items:center;
    justify-content:center;
    border-radius:4px;
    padding:0;
    line-height:1;
  }

  #search-prev{ right:52px; }
  #search-next{ right:28px; }
  #search-clear{ right:6px; color:#000; }

  .search-nav-btn:hover,
  .search-clear-btn:hover{
    background:#e5e7eb;
  }

  .search-nav-btn:disabled{
    opacity:1;
  }

  .search-info{
    font-size:12px;
    color:#dbe3ec;
    margin:6px 0 8px 0;
  }

  #search-results .result-item.active-result{
    background:#dbeafe;
    font-weight:bold;
  }

  mark.search-mark{
    background:yellow;
    padding:2px;
    border-radius:2px;
  }

  mark.search-mark.current-match{
    background:orange;
  }

  #back-to-top{
    position:fixed;
    right:18px;
    bottom:78px;
    width:42px;
    height:42px;
    border:none;
    border-radius:999px;
    background:#2c6bcf;
    color:#fff;
    cursor:pointer;
    display:none;
    align-items:center;
    justify-content:center;
    box-shadow:0 4px 12px rgba(0,0,0,0.25);
    z-index:1200;
    font-size:18px;
    line-height:1;
  }

  #back-to-top:hover{
    background:#1f4fa3;
  }
`;
  document.head.appendChild(style);
}

function updateSearchUIState() {
  const clearBtn = document.getElementById("search-clear");
  const prevBtn = document.getElementById("search-prev");
  const nextBtn = document.getElementById("search-next");
  const info = document.getElementById("search-info");

  if (clearBtn) {
    clearBtn.style.visibility = "visible";
    clearBtn.style.opacity = currentSearch ? "1" : "0.65";
  }

  const hasMatchesOnPage = currentMatches.length > 1;

  if (prevBtn) {
    prevBtn.disabled = !hasMatchesOnPage;
    prevBtn.style.color = hasMatchesOnPage ? "#000" : "#999";
    prevBtn.style.cursor = hasMatchesOnPage ? "pointer" : "default";
  }

  if (nextBtn) {
    nextBtn.disabled = !hasMatchesOnPage;
    nextBtn.style.color = hasMatchesOnPage ? "#000" : "#999";
    nextBtn.style.cursor = hasMatchesOnPage ? "pointer" : "default";
  }

  if (info) {
    if (!currentSearch) {
      info.textContent = "";
      return;
    }

    const totalGlobalMatches = currentGlobalResults.reduce((sum, item) => sum + item.count, 0);
    const totalGlobalSections = currentGlobalResults.reduce((sum, item) => sum + item.sections, 0);
    const currentPageName = pages[currentIndex];
    const currentPageData = currentGlobalResults.find(item => item.page === currentPageName);

    if (currentPageData && currentResultPage === currentPageName) {
      info.textContent =
        `${currentMatches.length} match${currentMatches.length !== 1 ? "es" : ""} in ${currentSectionsWithMatches} section${currentSectionsWithMatches !== 1 ? "s" : ""} on this page • ` +
        `${totalGlobalMatches} total in ${totalGlobalSections} section${totalGlobalSections !== 1 ? "s" : ""}`;
    } else {
      info.textContent =
        `${totalGlobalMatches} total match${totalGlobalMatches !== 1 ? "es" : ""} in ${totalGlobalSections} section${totalGlobalSections !== 1 ? "s" : ""}`;
    }
  }
}


// ================= LOAD PAGE =================

async function loadPage(page, preserveSearch = false) {
  saveCurrentPageScroll();

  const index = pages.indexOf(page);
  if (index === -1) return;

  currentIndex = index;
  localStorage.setItem("lastPage", page);

  const container = document.getElementById("page-content");

  try {
    const res = await fetch("contents/" + page);
    if (!res.ok) throw new Error("Failed to load " + page);

    const html = await res.text();
    originalPageHTML = html;
    container.innerHTML = html;

    container.querySelectorAll("img").forEach(img => {
      const src = img.getAttribute("src");
      if (src && !src.startsWith("http") && !src.startsWith("/") && !src.startsWith("contents/")) {
        img.src = "contents/" + src;
      }
    });

    currentMatches = [];
    currentMatchIndex = -1;
    currentOpenDetails = null;
    currentSectionsWithMatches = 0;

    highlightSidebar(page);
    updateBreadcrumb(page);
    updateButtons();
    attachContentScrollHandler();
    restorePageScroll(page);

    if (preserveSearch && currentSearch) {
      highlightMatches(currentSearch);
      buildActiveResultState();
    } else {
      updateSearchUIState();
    }
  } catch (e) {
    container.innerHTML = `<p style="color:red;">Error loading page.</p>`;
    console.error(e);
  }
}

function saveCurrentPageScroll() {
  const pageContent = document.getElementById("page-content");
  const page = pages[currentIndex];
  if (pageContent && page) {
    scrollPositions[page] = pageContent.scrollTop;
  }
}



// ================= SEARCH =================

function setupSearch() {
  const input = document.getElementById("global-search");
  if (!input) return;

  input.addEventListener("input", function () {
    runSearch(this.value);
  });

  input.addEventListener("keydown", async function (e) {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      previousMatch();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();

      const active = document.querySelector("#search-results .result-item.active-result");
      if (active) {
        active.click();
        return;
      }

      const first = document.querySelector("#search-results .result-item");
      if (first) {
        first.click();
      }
    }

    if (e.key === "Escape") {
      e.preventDefault();
      clearSearchEverything();
    }
  });
}

async function runSearch(query) {
  const token = ++searchRequestToken;
  const box = document.getElementById("search-results");
  if (!box) return;

  box.innerHTML = "";

  const parsed = normalizeSearchQuery(query);

  if (!parsed.normalized) {
    currentSearch = "";
    currentResultPage = null;
    currentSectionsWithMatches = 0;
    currentMatches = [];
    currentMatchIndex = -1;
    currentGlobalResults = [];
    updateSearchUIState();
    restoreOriginalContent();
    return;
  }

  currentSearch = parsed.raw;
  currentResultPage = null;
  currentGlobalResults = [];
  currentMatches = [];
  currentMatchIndex = -1;
  currentSectionsWithMatches = 0;
  updateSearchUIState();

  const resultData = [];

  for (const page of pages) {
    try {
      const res = await fetch("contents/" + page);
      if (!res.ok) continue;

      const html = await res.text();
      const temp = document.createElement("div");
      temp.innerHTML = html;

      const sections = Array.from(temp.querySelectorAll("details"));
      let pageMatchCount = 0;
      let pageSectionCount = 0;

      if (sections.length) {
        sections.forEach(section => {
          const text = getNormalizedText(section.textContent || "");
          const count = countOccurrences(text, parsed.normalized);
          if (count > 0) {
            pageMatchCount += count;
            pageSectionCount += 1;
          }
        });
      } else {
        const text = getNormalizedText(temp.textContent || "");
        const count = countOccurrences(text, parsed.normalized);
        if (count > 0) {
          pageMatchCount = count;
          pageSectionCount = 1;
        }
      }

      if (pageMatchCount > 0) {
        resultData.push({
          page,
          count: pageMatchCount,
          sections: pageSectionCount
        });
      }
    } catch (e) {
      console.warn("Search error:", page, e);
    }
  }

  if (token !== searchRequestToken) return;

  currentGlobalResults = resultData;
  updateSearchUIState();

  if (!resultData.length) {
    box.innerHTML = `<div class="result-item">No results found</div>`;
    return;
  }

  resultData.forEach(({ page, count, sections }) => {
    const div = document.createElement("div");
    div.className = "result-item";
    div.dataset.page = page;
    div.textContent = `${formatName(page)} (${count} in ${sections} section${sections !== 1 ? "s" : ""})`;

    div.addEventListener("click", async () => {
      await openResult(page);
    });

    box.appendChild(div);
  });
}

async function openResult(page) {
  if (!currentSearch) return;

  if (pages[currentIndex] !== page) {
    await loadPage(page, false);
    highlightMatches(currentSearch);
    currentResultPage = page;
    setActiveResultItem(page);
    updateSearchUIState();
    return;
  }

  if (currentResultPage !== page) {
    restoreOriginalContent();
    highlightMatches(currentSearch);
    currentResultPage = page;
    setActiveResultItem(page);
    updateSearchUIState();
    return;
  }

  nextMatch();
  setActiveResultItem(page);
  updateSearchUIState();
}



// ================= CONTENT RESET =================

function restoreOriginalContent() {
  const container = document.getElementById("page-content");
  if (!container) return;

  const currentPage = pages[currentIndex];
  const savedScroll = scrollPositions[currentPage] || 0;

  container.innerHTML = originalPageHTML;

  container.querySelectorAll("img").forEach(img => {
    const src = img.getAttribute("src");
    if (src && !src.startsWith("http") && !src.startsWith("/") && !src.startsWith("contents/")) {
      img.src = "contents/" + src;
    }
  });

  currentMatches = [];
  currentMatchIndex = -1;
  currentOpenDetails = null;
  currentSectionsWithMatches = 0;

  requestAnimationFrame(() => {
    container.scrollTop = savedScroll;
    handleContentScroll();
  });
}

function clearSearchEverything() {
  const input = document.getElementById("global-search");
  const box = document.getElementById("search-results");

  if (input) input.value = "";
  if (box) box.innerHTML = "";

  currentSearch = "";
  currentMatches = [];
  currentMatchIndex = -1;
  currentOpenDetails = null;
  currentResultPage = null;
  currentSectionsWithMatches = 0;
  currentGlobalResults = [];
  searchRequestToken++;

  restoreOriginalContent();
  updateSearchUIState();
}



// ================= HIGHLIGHT =================

function highlightMatches(word) {
  const container = document.getElementById("page-content");
  if (!container) return;

  restoreOriginalContent();

  const parsed = normalizeSearchQuery(word);
  if (!parsed.normalized) {
    updateSearchUIState();
    return;
  }

  currentMatches = [];
  currentMatchIndex = -1;
  currentSectionsWithMatches = 0;

  const sectionSet = new Set();
  const regex = new RegExp(escapeRegExp(parsed.normalized), "gi");

  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }

        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;

        const tag = parent.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "MARK") {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  textNodes.forEach(node => {
    const originalText = node.nodeValue;
    const normalizedText = getNormalizedText(originalText);

    regex.lastIndex = 0;
    if (!regex.test(normalizedText)) return;
    regex.lastIndex = 0;

    const map = buildNormalizedIndexMap(originalText);
    const fragment = document.createDocumentFragment();
    let lastOriginalIndex = 0;
    let match;

    while ((match = regex.exec(normalizedText)) !== null) {
      const normStart = match.index;
      const normEnd = normStart + match[0].length - 1;

      const originalStart = map[normStart];
      const originalEnd = map[normEnd] + 1;

      if (originalStart > lastOriginalIndex) {
        fragment.appendChild(document.createTextNode(originalText.slice(lastOriginalIndex, originalStart)));
      }

      const mark = document.createElement("mark");
      mark.className = "search-mark";
      mark.textContent = originalText.slice(originalStart, originalEnd);
      fragment.appendChild(mark);
      currentMatches.push(mark);

      const details = node.parentElement ? node.parentElement.closest("details") : null;
      if (details) {
        sectionSet.add(details);
      } else {
        sectionSet.add(node.parentElement || container);
      }

      lastOriginalIndex = originalEnd;
    }

    if (lastOriginalIndex < originalText.length) {
      fragment.appendChild(document.createTextNode(originalText.slice(lastOriginalIndex)));
    }

    node.parentNode.replaceChild(fragment, node);
  });

  currentSectionsWithMatches = sectionSet.size;

  if (currentMatches.length > 0) {
    scrollToMatch(0);
  }

  updateSearchUIState();
}



// ================= MATCH NAV =================

function scrollToMatch(i) {
  if (!currentMatches.length) return;

  if (i < 0) i = currentMatches.length - 1;
  if (i >= currentMatches.length) i = 0;

  currentMatchIndex = i;

  document.querySelectorAll("#page-content mark.search-mark.current-match").forEach(m => {
    m.classList.remove("current-match");
  });

  const el = currentMatches[i];
  if (!el) return;

  const parentDetails = el.closest("details");

  if (currentOpenDetails && currentOpenDetails !== parentDetails) {
    currentOpenDetails.open = false;
  }

  if (parentDetails) {
    parentDetails.open = true;
    currentOpenDetails = parentDetails;
  } else {
    currentOpenDetails = null;
  }

  el.classList.add("current-match");
  el.scrollIntoView({ behavior: "smooth", block: "center" });

  const page = pages[currentIndex];
  const pageContent = document.getElementById("page-content");
  if (pageContent && page) {
    scrollPositions[page] = pageContent.scrollTop;
  }
}

function nextMatch() {
  if (!currentMatches.length) return;
  scrollToMatch(currentMatchIndex + 1);
  updateSearchUIState();
}

function previousMatch() {
  if (!currentMatches.length) return;
  scrollToMatch(currentMatchIndex - 1);
  updateSearchUIState();
}



// ================= KEYBOARD =================

window.addEventListener("keydown", function (e) {
  const active = document.activeElement;
  const typing =
    active &&
    (active.tagName === "INPUT" ||
     active.tagName === "TEXTAREA" ||
     active.isContentEditable);

  if (e.key === "Escape") {
    e.preventDefault();
    clearSearchEverything();
    return;
  }

  if (typing) {
    return;
  }

  if (e.key === "Enter" && e.shiftKey) {
    e.preventDefault();
    previousMatch();
    return;
  }

  if (e.key === "Enter") {
    e.preventDefault();
    nextMatch();
    return;
  }

  if (e.key === "ArrowRight") {
    e.preventDefault();
    nextPage();
  }

  if (e.key === "ArrowLeft") {
    e.preventDefault();
    previousPage();
  }
}, true);



// ================= HELPERS =================

function normalizeSearchQuery(str) {
  const raw = (str || "").trim();
  const normalized = getNormalizedText(raw);
  return { raw, normalized };
}

function getNormalizedText(str) {
  return (str || "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildNormalizedIndexMap(originalText) {
  const map = [];
  let prevWasSpace = false;

  for (let i = 0; i < originalText.length; i++) {
    const ch = originalText[i];
    const isSpace = /\s/.test(ch);

    if (isSpace) {
      if (!prevWasSpace && map.length > 0) {
        map.push(i);
      }
      prevWasSpace = true;
    } else {
      map.push(i);
      prevWasSpace = false;
    }
  }

  if (map.length && /\s/.test(originalText[map[map.length - 1]])) {
    map.pop();
  }

  return map;
}

function countOccurrences(text, query) {
  if (!text || !query) return 0;
  const matches = text.match(new RegExp(escapeRegExp(query), "gi"));
  return matches ? matches.length : 0;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatName(page) {
  return page.replace(".html", "").replace(/[-_]/g, " ").replace(/\b\w/g, l => l.toUpperCase());
}

function highlightSidebar(page) {
  document.querySelectorAll(".sidebar a").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });
}

function updateBreadcrumb(page) {
  const bc = document.getElementById("breadcrumbs");
  if (bc) {
    bc.innerText = "Home > " + formatName(page);
  }
}

function updateButtons() {
  const prev = document.querySelector(".page-nav button:first-child");
  const next = document.querySelector(".page-nav button:last-child");

  if (prev) prev.disabled = currentIndex === 0;
  if (next) next.disabled = currentIndex === pages.length - 1;
}

function setActiveResultItem(page) {
  document.querySelectorAll("#search-results .result-item").forEach(item => {
    item.classList.toggle("active-result", item.dataset.page === page);
  });
}

function buildActiveResultState() {
  if (currentSearch) {
    setActiveResultItem(pages[currentIndex]);
    updateSearchUIState();
  }
}



// ================= NAV =================

function nextPage() {
  if (currentIndex < pages.length - 1) {
    loadPage(pages[currentIndex + 1], false);
  }
}

function previousPage() {
  if (currentIndex > 0) {
    loadPage(pages[currentIndex - 1], false);
  }
}



// ================= INIT =================

document.addEventListener("DOMContentLoaded", function () {
  injectEnhancementStyles();
  ensureSearchUI();
  ensureBackToTopButton();
  setupSearch();

  document.querySelectorAll("#toc a").forEach(link => {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      const page = this.dataset.page;
      if (page) loadPage(page, false);
    });
  });

  //const last = localStorage.getItem("lastPage");
  //loadPage(last || pages[0], false);
  //if (last) {
  //      loadPage(last, false);
  //  }
});