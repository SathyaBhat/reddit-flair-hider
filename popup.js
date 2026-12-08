const list = document.getElementById("flair-list");
const input = document.getElementById("flair-input");
const enabledBox = document.getElementById("enabled");
const hideAdsBox = document.getElementById("hide-ads");

let flairs = [];

function render() {
  list.replaceChildren();
  if (flairs.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No flairs hidden yet.";
    list.append(li);
    return;
  }
  flairs.forEach((flair, i) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = flair; // textContent, not innerHTML, to avoid injection
    const btn = document.createElement("button");
    btn.textContent = "×";
    btn.title = "Remove";
    btn.addEventListener("click", () => {
      flairs.splice(i, 1);
      save();
    });
    li.append(span, btn);
    list.append(li);
  });
}

function save() {
  chrome.storage.sync.set({ flairs }, render);
}

document.getElementById("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const value = input.value.replace(/\s+/g, " ").trim();
  if (!value) return;
  const exists = flairs.some((f) => f.toLowerCase() === value.toLowerCase());
  if (!exists) {
    flairs.push(value);
    save();
  }
  input.value = "";
});

enabledBox.addEventListener("change", () => {
  chrome.storage.sync.set({ enabled: enabledBox.checked });
});

hideAdsBox.addEventListener("change", () => {
  chrome.storage.sync.set({ hideAds: hideAdsBox.checked });
});

chrome.storage.sync.get({ flairs: [], enabled: true, hideAds: false }, (data) => {
  flairs = data.flairs;
  enabledBox.checked = data.enabled;
  hideAdsBox.checked = data.hideAds;
  render();
});
