# Sign Language Media Assets (Google Flow / Video / Image)

Place your generated `.mp4`, `.gif`, or `.png` sign clips in this folder named by sign gloss/id (lowercase, underscores for spaces):

- `hello.mp4` (or `.gif` / `.png`)
- `water.mp4`
- `thank_you.mp4`
- `medical_help.mp4`
- `help.mp4`
- `please.mp4`
- `sorry.mp4`
- `yes.mp4`
- `no.mp4`
- `biscuit.mp4`
- `A.png` .. `Z.png` (for fingerspelling)

`SignAvatar.jsx` checks `.mp4` first, then `.gif`, then `.png`, and falls back to the animated SVG avatar if no media file is present.
