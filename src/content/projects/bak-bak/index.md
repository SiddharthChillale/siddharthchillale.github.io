---
title: "Bak-Bak - listen to articles in Indian-English voices"
date: "2026-10-10"
summary: "A browser extension for Chrome, Firefox and Safari that reads web articles aloud with Sarvam AI's voices, highlighting each sentence as it goes."
draft: true
tags: [browser-extension, text-to-speech, typescript]
cover:
  image: "./images/bak-bak-logo.svg"
  alt: "Bak-Bak logo: a white duck on a blue rounded square"
links:
  - kind: live
    url: "https://chromewebstore.google.com/detail/bak-bak/jckhinailjgmjbkpjifdaegmokdlmblp"
    label: "Chrome Web Store"
  - kind: repo
    url: "https://github.com/SiddharthChillale/bak-bak"
---

## The idea

Most read-aloud tools sound robotic, or like they are reading to someone else. I wanted to listen to long articles in a voice that sounds like a person I would actually listen to.

**Bak-Bak** is a browser extension that does this with [Sarvam AI](https://www.sarvam.ai/)'s Bulbul voices, which are built for Indian English. Open an article, press play, and it reads the story (not the menus, ads or comments) while highlighting each sentence on the page.

It has three modes:

- **Read**: the article, sentence by sentence.
- **Podcast**: two hosts of your choosing talk the article through.
- **Summary**: the gist in a minute or two.

It runs on your own Sarvam API key, and there is no server in between.

## How it works

```text
Page -> Readability picks the article -> sentences mapped back to the live page
                                                   |
Player (shadow DOM) <- Web Audio playback <--------| prefetch ahead
                                                   |
Background: cached? -> IndexedDB -------------------
            otherwise -> Sarvam Bulbul TTS
```

### Finding the article, and keeping your place in it

[Mozilla Readability](https://github.com/mozilla/readability), the library behind Firefox's Reader View, decides which parts of the page are the article. It works on a copy of the page, so the extension tags each copied element to trace it back to the original. The text is then read from the live page, which is what makes in-place highlighting and click-to-jump possible.

The highlighting uses the CSS Custom Highlight API.

### One sentence at a time

The text is split into chunks of roughly one sentence each. Very short sentences are merged with their neighbour and very long ones are split at a clause break. Citation markers are dropped and URLs are shortened to their domain before anything is sent to be spoken.

### Paying for a sentence once

Sarvam bills per character, so every piece of audio is cached in IndexedDB, keyed on a hash of the text, model, voice, speed and language. Replaying, going back or jumping around costs nothing for sentences already heard. Long articles ask before starting and show the estimated cost.

### Podcast and summary modes

For these, Sarvam-105B writes first and Bulbul speaks second. In podcast mode you pick two hosts, generate a script you can read, and only then generate the audio.

## Tradeoffs

### Web Audio instead of an audio element

An `<audio>` element with a blob URL is the obvious way to play the response, but strict content security policies block it. It failed on the AWS site and on GitHub. Web Audio plays the same bytes on both, at the cost of handling playback scheduling myself.

### Sentence highlighting, not word highlighting

Sarvam does not return word timestamps, so the highlight moves a sentence at a time.

### Your own key instead of a hosted service

There is no server, account system or billing to run, and article text goes straight from the browser to Sarvam. The cost is that you have to get an API key before you can hear anything.

### Access only when asked

The extension touches a page only when you click its button, menu item or shortcut. Marking readable pages automatically needs access to all sites, so that is an opt-in setting.

### One engine, no local models

There are no on-device models or browser voices. That keeps the extension small and the code simple, but it does nothing without a network connection and Sarvam credits.

## What I got out of it

1. **Extensions across three browsers**: one TypeScript codebase for Chrome, Firefox and Safari using [WXT](https://wxt.dev), with the differences between them handled in the build.

2. **Working on pages I do not control**: mapping extracted text back to the live DOM, keeping the player isolated in a shadow DOM, and dealing with content security policies.

3. **Designing around per-character pricing**: caching and cost estimates were core features from the start.
