# Classroom Tools

Free interactive teaching tools, published with GitHub Pages.

**Website:** https://deanheron84.github.io/classroom-tools/

## The tools

| Tool | What it does | Version | Last updated |
|---|---|---|---|
| [Negative numbers](negative-numbers/) | Number line and thermometer for Year 7: start, sign, jumps. 29 lesson questions, 7 temperature questions and random questions at three levels. Saves the thermometer as a picture for a slide. | 1.2 | 27 December 2026 |
| [Slides timer](slides-timer/README.md) | A "⏱ Timer" menu for Google Slides that puts a countdown video on a slide. Needs the timer videos in your own Google Drive. | 2.4 | 26 December 2026 |

When a tool changes, update its version and date here and on the front page (`index.html`).

## Using a tool without the internet

**Easiest:** open the [website](https://deanheron84.github.io/classroom-tools/) once while online. After that it opens with no internet on the same device and browser. To give it its own icon, choose **Install** (Chrome or Edge) or **Share → Add to Home Screen** (iPhone or iPad). When you are online it always loads the newest version. The Slides timer still needs the internet, because Google Slides does.

**On a computer that has never opened it:**

1. Open [the Negative numbers file](negative-numbers/index.html) on GitHub.
2. Press the **Download raw file** button (a down arrow, top right of the file).
3. Double-click the downloaded file. It opens in your browser and works with no connection, font included.

## Going back to an earlier version

**Just for one lesson:** download an older copy and open it on your computer.

| Version | Date | What it was | Copy |
|---|---|---|---|
| 1.2 | 27 December 2026 | Opens with no internet, saves the thermometer as a picture | [current](negative-numbers/index.html) |
| 1.1 | 26 December 2026 | Clicker and answer fixes, phone layout, built-in font | [version 1.1](https://github.com/deanheron84/classroom-tools/blob/430564c/negative-numbers/index.html) |
| 1.0 | 8 November 2026 | First release | [version 1.0](https://github.com/deanheron84/classroom-tools/blob/3504198/negative-numbers/index.html) |

**To put the website back:** open the [merged pull requests](https://github.com/deanheron84/classroom-tools/pulls?q=is%3Apr+is%3Amerged), choose the change you want to undo, press **Revert**, then merge the pull request it makes. The website updates a few minutes later.

## Automatic checks

Every pull request is checked: lesson answers, each page at projector and phone size, links, and that nothing unsafe to publish (a file over 1 MB, an email address, an office document) has been added.

**What a red cross means:** something failed, so do not merge yet. Click the red cross, then **Details**, and find the lines starting with ❌. Copy them into a Claude thread in the Teaching project and ask for a fix. The cross is a warning; it does not lock the merge button.

## Licence

All rights reserved. You are welcome to use the tools for teaching, including offline. Please ask before copying, changing or selling them. Full wording: [LICENSE](LICENSE).
