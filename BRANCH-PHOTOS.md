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
