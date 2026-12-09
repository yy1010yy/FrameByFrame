# ShotCard.tsx

`ShotCard` presents one public shot record. The parent keys it by the stable shot ID so React retains correct card identity when the ordered list changes.

- `ShotCardProps.shot` is the typed public `Shot` from `api.ts`; it contains `imageUrl` but no local filesystem path.
- `ShotCard({ shot })` displays the shot number, ID, action description, shot size, camera angle, camera movement and frame description.
- When `imageUrl` is non-null, it loads the image through that API URL with lazy loading and descriptive alt text. When there is no URL, it shows an illustration placeholder. If a frame description exists but the image URL is null, the card labels it as awaiting an image.
- A missing or blank frame description gets a separate placeholder so a saved camera plan awaiting description is distinguishable from an illustrated shot.
