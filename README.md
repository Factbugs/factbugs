# INFO BICHO · FACT BUGS

Street art + insect love = draw attention to nature in urban areas.

A plain website (no WordPress, no Smart Slider) that runs for free on GitHub Pages.

## How the pictures work

Just drop pictures into the right folder:

- `images/es/` → Spanish posters (Info Bicho)
- `images/en/` → English posters (Fact Bugs)

That's it. File names don't matter, and big files from the hard drive are fine.
Each time you upload, GitHub automatically:

- shrinks every picture to a fast, phone-friendly size (WebP, max 2000 px)
- turns phone photos the right way up
- adds it to the slider

There is no list to edit.

## Put it on GitHub (one time, about 10 minutes)

1. Make a free account at github.com.
2. Click **New repository**, name it `factbugs`, choose **Public**, and click **Create repository**.
3. Click **uploading an existing file**. Drag in **everything inside this folder**, including
   the hidden `.github` folder (see the tip below). Then click **Commit changes**.
4. Go to **Settings → Pages**. Under **Source**, choose **GitHub Actions**.
5. Go to the **Actions** tab, click **Build and publish site**, then click **Run workflow**.
   A green tick appears after about a minute.
6. The site is live at `https://YOUR-USERNAME.github.io/factbugs/`.

**Tip: the `.github` folder is hidden.** On a Mac, press **Cmd + Shift + .** in Finder to show it.
On Windows, use **View → Show → Hidden items** in File Explorer.
If it still won't upload, create the file by hand on GitHub instead.
Click **Add file → Create new file** and type the name `.github/workflows/deploy.yml`.
Then paste in the contents of that file from this folder.

## Adding pictures

1. On GitHub, open the `images` folder and then `es` or `en`.
2. Click **Add file → Upload files**, drag in the pictures, and click **Commit changes**.
3. Wait about a minute. They're on the site.

To remove a picture, open it on GitHub, click **…**, then **Delete file**.

You can upload a lot of pictures at once. GitHub's web uploader takes up to 100 files at a time.

## Keep using factbugs.com (optional)

GitHub hosting is free. The domain name still costs a small yearly fee wherever it's registered.

1. In **Settings → Pages → Custom domain**, type `factbugs.com` and save.
2. Where the domain is registered, set up these DNS records:
   - four **A** records for `@` pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
   - a **CNAME** record for `www` pointing to `YOUR-USERNAME.github.io`
3. Wait up to a day, then tick **Enforce HTTPS** in **Settings → Pages**.
4. Cancel the old WordPress hosting plan only once the new site shows up at factbugs.com.
   Keep the domain registration.

## What the slider does

- Shows the posters in a new random order on every visit, never starting on the same one twice in a row
- Swipe on phones, use the arrows or keyboard on computers, and tap a poster for full screen
- Plays automatically, and pauses when you touch it, hover over it, or switch tabs
- Has an All / Español / English filter and a Shuffle button
- Loads only the pictures it needs, so it stays fast on mobile data

## Files

| File | What it does |
|---|---|
| `index.html` | The page (gallery and About) |
| `css/style.css` | Colors, fonts and layout |
| `js/slider.js` | The slider |
| `images/es`, `images/en` | Your original pictures |
| `scripts/build.mjs`, `.github/workflows/deploy.yml` | The automatic resize-and-publish step (no need to touch these) |
