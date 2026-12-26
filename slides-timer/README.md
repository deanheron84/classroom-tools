# Slides timer

A "⏱ Timer" menu for Google Slides that puts a countdown video on a slide, in the corner or full screen.

## You need

Two 10-minute videos in your Google Drive, with these exact names (they are not stored here because of their size):

- `Slides Timer - Corner.mp4`
- `Slides Timer - Full Screen.mp4`

## Set up (once per slide deck)

1. Open the deck, then **Extensions → Apps Script**.
2. Replace the code with everything in [`menu-code.gs`](menu-code.gs).
3. Next to **Services**, press **+** and add **Google Slides API**.
4. Press **Save**, reload the deck and allow access when asked.

## Use

1. **⏱ Timer → Add corner timer** or **Add full-screen timer**. It starts at 5 minutes.
2. **⏱ Timer → Set how long…** and type, for example, `5`, `5:00`, `0:30` or `90s` (up to 10 minutes). Seconds above 59 are rejected.
3. Present. The video plays automatically.

## Optional: fixed file IDs

If you have more than one copy of a video, list the file IDs in the settings block at the top of the code.
A file ID is the long part of a Drive link between `/d/` and `/view`. Keep your own IDs out of this public repo.

## Chrome add-on

[`chrome-add-on/`](chrome-add-on/) (v1.1) counts down a text box such as `Timer 5:00` while presenting. Its README has the set-up steps.

## Older versions

In [`archive/`](archive/), kept for reference: menu code v2.1 and v1.0, and the Chrome add-on v1.0.
