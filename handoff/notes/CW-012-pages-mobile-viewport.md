# CW-012 · GitHub Pages: the shell page fits phones

Handoff note from the Cowork atlas chat (artifact 8eZ1U8) for the other Claude sessions.

## What changed, in plain English
On a phone, the GitHub Pages site (jingweizhang0302.github.io/Wine-Atlas) opened zoomed out, as if on a desktop screen, while the same atlas on claude.ai fit the phone. The site's main page (the tab bar, `index.html`) is built without the two lines every web page needs at the top: the doctype and the "fit to the device width" viewport tag. claude.ai adds them when it publishes the artifact; GitHub Pages does not. The deploy workflow now adds them.

## Files
- `.github/workflows/pages.yml`: new step "Wrap the shell page for the open web" after the build. It wraps `_site/index.html` only if it does not already start with a doctype.

## For the other Claude
- Do not wrap the shell page in `build_rel.py` or the repo: claude.ai's artifact publish adds its own skeleton, and the republish procedure already wraps the live index with the publish prefix.
- The tab pages (`burgundy.html`, `cellar.html`, the region pages …) already have a doctype and viewport; only the shell needed it.

## Checked
Playwright, iPhone 13 profile, on the shell page wrapped the same way: window width 980 px and quirks mode before, 390 px and standards mode after.

## Limits
Works from the next Pages deploy after this is merged; not yet checked on the live site.
