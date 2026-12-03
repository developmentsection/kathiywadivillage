# Location page photos ("Inside the restaurant")

Every location page shows six photos. Each branch has its own folder:

```
public/images/branches/<branch>/
```

| Branch page | Folder |
|---|---|
| Sama | `sama` |
| Bhayli (Vasna) | `bhayli` |
| Manjalpur | `manjalpur` |
| Waghodia | `waghodia` |
| Bharuch | `bharuch` |
| Dwarka (Gujarat) | `dwarka-gujarat` |
| New Jersey (USA) | `new-jersey-usa` |

Inside each folder, keep these exact file names:

| File | Shown as |
|---|---|
| `reception.webp` | Reception |
| `dining-hall.webp` | Main Dining Hall (the big photo) |
| `family-booths.webp` | Family Booths |
| `seating.webp` | Tables & Chairs |
| `group-dining.webp` | Group & Party Dining |
| `kitchen.webp` | Our Kitchen |

All folders currently hold the same sample photos from the December 2026 shoot.

**To change a photo:** send the new photo and say which branch and which slot
(e.g. "Manjalpur – reception"). It gets converted to WebP (~900px wide),
saved under the same file name, and pushed — the site updates automatically.

Labels and the one-line descriptions are in `branchPhotoSlots` in `src/App.jsx`.

## Branches with their own photo set

A branch can list its own photos instead of the six standard slots, via
`interiorPhotos` on the branch in `src/App.jsx` (`file`, `label`, `text`, and
optional `size: 'big'` or `'wide'`). The same branch can also set `heroImage`
(top banner), `heroPosition` (which part of the photo shows) and `cardImage`.

| Branch | Photos (real, from the owner) |
|---|---|
| Manjalpur | main-hall, window-booth, garden-view, long-tables, group-dining, booth-by-window |
| Waghodia | main-hall, lantern-interiors, family-seating, jaali-booths, booth-seating, cosy-corner, long-tables, private-booth, dining-area, group-tables |

These are stored at original resolution (WebP), unedited.
