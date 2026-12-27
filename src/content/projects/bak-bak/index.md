---
title: "Bak-Bak - listen to articles in Indian-English voices"
date: "2026-10-10"
summary: "A browser extension for Chrome, Firefox and Safari that reads web articles aloud with Sarvam AI's voices, highlighting each sentence as it goes."
draft: false
tags: [browser-extension, text-to-speech, typescript]
cover:
  image: "./images/bak-bak1.jpg"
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

**Bak-Bak** is a browser extension that does this with [Sarvam AI](https://www.sarvam.ai/)'s Bulbul voices, which are built for Indian English. Open an article, press play, and it reads the story - leaving out the menus, ads or comments - while highlighting each sentence on the page.

It has three modes:

- **Read**: the article, sentence by sentence.
- **Podcast**: two hosts of your choosing talk the article through.
- **Summary**: the gist in a minute or two.

It runs on your own Sarvam API key, in-browser, and there is no server that reads this. It is supposed to be quick and easy to run on a browser.

## How it works

<Diagram name="reading" />

### Starting reading from anywhere on a sentence

I had to figure out what parts of a document are accessible for a screen reader. I decided to stick with [Mozilla Readability](https://github.com/mozilla/readability), the library behind Firefox's Reader View. It works on a copy of the page, so the extension would mark each copied element to trace it back to the original. The text is then read from the live page, which is what makes in-place highlighting and click-to-jump possible.

### Clean up on the text

The text is split into chunks of roughly one sentence each. Very short sentences are merged with their neighbour and very long ones are split at a clause break. Citation markers are dropped and URLs are shortened to their domain before anything is sent to be spoken.

### Caching the generated audio

Sarvam bills per character, so every piece of audio is cached in IndexedDB, keyed on a hash of the text, model, voice, speed and language. Replaying, going back or jumping around costs nothing for sentences already cached. I do have a guard placed for long articles where I ask before starting and show the estimated cost.

### Podcast and summary modes

For these, I have one call to the Sarvam-105B model to fit the article into either a podcast format or get summary from it. It writes first and I have the Bulbul model read it out loud. In podcast mode you pick two hosts, generate a script you can read, and only then generate the audio. I do have to look into the various ideas and method I can utilize to better align the podcast script to a realistic one like the one google's notebooklm creates.

![Screenshot of the reader in Podcast mode](./images/bak-bak3.jpg)

## Some of the Tradeoffs I had to deal with

### Web Audio instead of an audio element

An `<audio>` element with a blob URL is the obvious way to play the response, but strict content security policies block it. It failed on the AWS site and on GitHub. Web Audio plays the same bytes on both, at the cost of handling playback scheduling myself.

### Sentence highlighting, not word highlighting

Sarvam does not return word timestamps, so the highlight moves a sentence at a time.

### Your own key instead of a hosted service

There is no server, account system or billing to run, and article text goes straight from the browser to Sarvam. The cost is that you have to get an API key before you can hear anything. This is not something I would do for a production service. Having to ask the user to handle API keys directly in the browser is not secure nor safe. But this is extension is a hobby project of mine, and I do not want to spend time managing a backend server. 

## My Results

1. **Extensions across three browsers**: one TypeScript codebase for Chrome, Firefox and Safari using [WXT](https://wxt.dev), with the differences between them handled in the build.

2. **Designing around per-character pricing**: caching and cost estimates were core features from the start.


## Some things I still want to implement

1. I do still want to understand the challenges of running a voice agent that uses such a model. What are the other options, how to handle or even introduce filler words like __hmmm__, __*cough*__, etc to make the reading more natural. I also have to understand how to tune the speed of the voice naturally per speaker voice type, or even handle it dynamically per api call. Because that will introduce voice modulation in the speech making the speech flow more naturally to concepts read about.

![Summary mode](./images/bak-bak2.jpg)


## Fun fact 
I got all the screenshots here captured by claude through headless chromium. It was also able to generate a motion video to advertise the application in running state. I then wrote the audio script and had that narrated by Bulbul model itself for a quick promotional video for the chrome web store.

You can find the web extension at this link here : [Bak-Bak chrome web extension](https://chromewebstore.google.com/detail/bak-bak/jckhinailjgmjbkpjifdaegmokdlmblp)
