# Reddit Flair Hider

A Chrome extension that collapses Reddit posts by flair, and optionally hides ads.

Matching posts collapse to a bar that says "Hidden due to matching flair: <flair>". Click the bar to show the post, and click it again to collapse it.

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Usage

Click the extension icon to open the popup.

- **Enabled** turns all hiding on or off.
- **Hide ads** collapses promoted posts.
- Type a flair name and click **Add** to hide posts with that flair. Matching ignores case and extra spaces, but otherwise has to be exact.

Settings are stored in `chrome.storage.sync`, so they follow your Chrome profile. Changes apply to open Reddit tabs straight away.

## Supported pages

| Site | Flair hiding | Notes |
|---|---|---|
| old.reddit.com | Yes | Recommended. Flair is shown on the front page and subreddits. |
| www.reddit.com subreddit pages | Yes | |
| www.reddit.com home feed, r/popular, r/all | No | Reddit leaves flair out of these feeds' HTML, so there is nothing to match against. |

## Known limitations

- Ad detection relies on Reddit's markup: `shreddit-ad-post` or a `promoted` attribute on new Reddit, and `.promoted` / `.promotedlink` on old Reddit. It hasn't been verified against live ads yet.
- Reddit changes its page structure often. If posts stop collapsing, the selectors in `content.js` probably need updating.

## Files

- `manifest.json`: Manifest V3 config. Only requests the `storage` permission.
- `content.js`: finds posts, reads their flair, and collapses matches.
- `content.css`: styles for the collapsed bar and the revealed post.
- `popup.html`, `popup.js`: the settings popup.
