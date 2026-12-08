// Hides Reddit posts whose flair matches the user's list.
// Supports new Reddit (<shreddit-post>) and old Reddit (.thing.link).

const HIDDEN_ATTR = "data-rfh-hidden";

let hiddenFlairs = new Set();
let enabled = true;
let hideAds = false;

const normalize = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();

// Returns the flair texts found on a post element, whitespace-collapsed
// but with original casing (for display).
function getFlairs(post) {
  const texts = [];

  if (post.matches("shreddit-post")) {
    // New Reddit: flair is in light DOM under <shreddit-post-flair>.
    post.querySelectorAll("shreddit-post-flair, .flair-content").forEach((el) => {
      texts.push(el.textContent);
    });
  } else {
    // Old Reddit: <span class="linkflairlabel" title="Flair">Flair</span>
    post.querySelectorAll(".linkflairlabel").forEach((el) => {
      texts.push(el.getAttribute("title") || el.textContent);
    });
  }

  return texts.map((t) => (t || "").replace(/\s+/g, " ").trim()).filter(Boolean);
}

// The element to hide. On new Reddit feeds, the post is wrapped in an
// <article> that also holds the separator line, so hide that instead.
function hideTarget(post) {
  return post.closest("article") || post;
}

// The collapsed bar shown in place of a hidden post.
// Preferred: put it inside the wrapper (<article> on new Reddit, .thing on
// old Reddit) and hide the wrapper's other children. The wrapper stays
// visible, so the bar does too. Custom elements like <shreddit-post> render
// through shadow DOM and may not display an extra child, so for those the
// bar goes just before the element and the element itself is hidden.
const canHoldPlaceholder = (target) => !target.tagName.includes("-");

function getPlaceholder(target) {
  if (canHoldPlaceholder(target)) {
    const first = target.firstElementChild;
    return first && first.classList.contains("rfh-placeholder") ? first : null;
  }
  const prev = target.previousElementSibling;
  return prev && prev.classList.contains("rfh-placeholder") ? prev : null;
}

const isRevealed = (target) => target.hasAttribute("data-rfh-revealed");

function setHidden(target, hidden) {
  const attr = canHoldPlaceholder(target) ? "data-rfh-collapsed" : HIDDEN_ATTR;
  if (hidden) target.setAttribute(attr, "");
  else target.removeAttribute(attr);
}

// reason is { type: "flair", flair } or { type: "ad" }.
function placeholderText(reason, revealed) {
  if (reason.type === "ad") {
    return revealed ? "Showing ad (click to collapse)" : "Hidden ad (click to show)";
  }
  return revealed
    ? `Showing post with matching flair: ${reason.flair} (click to collapse)`
    : `Hidden due to matching flair: ${reason.flair} (click to show)`;
}

function updatePlaceholderText(placeholder, reason, revealed) {
  const text = placeholderText(reason, revealed);
  if (placeholder.textContent !== text) placeholder.textContent = text;
}

const getReason = (target) => JSON.parse(target.dataset.rfhReason);

function collapse(target, reason) {
  let placeholder = getPlaceholder(target);
  if (!placeholder) {
    placeholder = document.createElement("div");
    placeholder.className = "rfh-placeholder";
    placeholder.setAttribute("role", "button");
    placeholder.tabIndex = 0;
    const toggle = (e) => {
      // Keep the click from opening the post (the wrapper is clickable).
      e.preventDefault();
      e.stopPropagation();
      const revealed = !isRevealed(target);
      if (revealed) target.setAttribute("data-rfh-revealed", "");
      else target.removeAttribute("data-rfh-revealed");
      setHidden(target, !revealed);
      updatePlaceholderText(placeholder, getReason(target), revealed);
    };
    placeholder.addEventListener("click", toggle);
    placeholder.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") toggle(e);
    });
    if (canHoldPlaceholder(target)) target.prepend(placeholder);
    else target.before(placeholder);
  }

  target.dataset.rfhReason = JSON.stringify(reason);
  const revealed = isRevealed(target);
  setHidden(target, !revealed);
  updatePlaceholderText(placeholder, reason, revealed);
}

function uncollapse(target) {
  getPlaceholder(target)?.remove();
  setHidden(target, false);
  delete target.dataset.rfhReason;
  target.removeAttribute("data-rfh-revealed");
}

// Promoted posts. New Reddit renders them as <shreddit-ad-post> (or a
// <shreddit-post> with a promoted attribute); old Reddit marks them with
// .promoted / .promotedlink.
const AD_SELECTOR =
  "shreddit-ad-post, shreddit-post[promoted], shreddit-post[is-promoted], .thing.promoted, .promotedlink";

const isAd = (post) => post.matches(AD_SELECTOR);

function processPost(post) {
  const target = hideTarget(post);
  let reason = null;
  if (enabled) {
    if (hideAds && isAd(post)) {
      reason = { type: "ad" };
    } else {
      const flair = getFlairs(post).find((f) => hiddenFlairs.has(normalize(f)));
      if (flair) reason = { type: "flair", flair };
    }
  }
  if (reason) {
    collapse(target, reason);
  } else if (target.hasAttribute(HIDDEN_ATTR) || target.hasAttribute("data-rfh-collapsed") || getPlaceholder(target)) {
    uncollapse(target);
  }
}

const POST_SELECTOR = "shreddit-post, shreddit-ad-post, .thing.link, .promotedlink";

function processAll(root = document) {
  root.querySelectorAll(POST_SELECTOR).forEach(processPost);
}

// Infinite scroll adds posts dynamically; batch work per animation frame.
let scheduled = false;
const observer = new MutationObserver(() => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    processAll();
  });
});

function applySettings(data) {
  hiddenFlairs = new Set((data.flairs || []).map(normalize).filter(Boolean));
  enabled = data.enabled !== false;
  hideAds = data.hideAds === true;
  processAll();
}

const DEFAULTS = { flairs: [], enabled: true, hideAds: false };

chrome.storage.sync.get(DEFAULTS, (data) => {
  applySettings(data);
  observer.observe(document.documentElement, { childList: true, subtree: true });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  chrome.storage.sync.get(DEFAULTS, applySettings);
});
