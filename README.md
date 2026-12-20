# Sean – Photography

Plain HTML, CSS and JavaScript. No build step. Built for GitHub Pages.

## Files
| File | What |
|---|---|
| `index.html` | page, icon symbols (viewfinder, aperture flower), viewer markup |
| `style.css` | navy theme, masonry columns, viewer |
| `gallery.js` | masonry placement, full screen viewer, adaptive corner mark |
| `photos.json` | one entry per photo: `thumb`, `full`, `w`, `h` (thumb size), `alt` |
| `images/thumbs`, `images/full` | 720px grid versions and 2000px viewer versions, EXIF removed |

## Run locally
Open the folder in VS Code and use Live Server on `index.html`. Opening the file directly fails, because the page fetches `photos.json`.

## Add a photo
1. Export a 720px thumb and a 2000px full version (JPEG, no location data).
2. Put them in `images/thumbs` and `images/full`.
3. Add an entry to `photos.json`. `w` and `h` are the thumb's pixel size; the grid uses them to reserve space before the image loads.
4. Fill in `alt` with a short description. `original` is only a note for you and is not used.

## Notes
- Brand name is the text "Sean" in `index.html` (header and footer) and the page title.
- Colours live in `:root` at the top of `style.css`.
- The viewer mark is bottom-right of the photo. It samples that corner and picks a light or dark tint of its colour. It is a display overlay only; it is not burned into the files.
