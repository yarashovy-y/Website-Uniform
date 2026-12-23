# Edep we ahlak · Reel 1 — "Ýagşy söz"

Vertical reel, 1080×1920, 30 fps, 26 s. Turkmen subtitles. No voice. Built to read with the sound off.

## Story

The hook asks how much one kind word is worth. A Turkmen carpet is woven on an empty loom:
each good manner weaves one göl (medallion), bottom row first, the way a carpet grows.
When the carpet is whole, the subtitle names the idea: character is woven like a carpet, one knot
a day. The payoff answers the hook with a folk proverb, "Ýagşy söz — ýarym döwlet" ("A kind word is half a fortune"), and the
centre of every göl turns gold. The end gives one small task for today.

| t (s)       | Beat         | Picture                                                     | Turkmen text                       |
| ----------- | ------------ | ----------------------------------------------------------- | ---------------------------------- |
| 0.0 – 3.4   | Hook         | Empty loom: warp threads between two beams                  | Bir ýagşy sözüň bahasy näçe? (title) |
| 3.4 – 6.2   | Manner 1     | Göl 1 woven, bottom-left, with the field's bottom row       | Ilki sen salam ber.                |
| 6.2 – 9.0   | Manner 2     | Göl 2 woven, bottom-right                                   | Ulyny syla, kiçini söý.            |
| 9.0 – 11.8  | Manner 3     | Göl 3 woven, top-left, with the field's top row             | «Sag bol» diýmegi unutma.          |
| 11.8 – 14.6 | Manner 4     | Göl 4 woven, top-right                                      | Biriniň sözüni bölme.              |
| 14.6 – 18.8 | Character    | Border weaves round, small motifs land, loom beams drop away | Häsiýet hem haly ýaly: / her gün bir düwün. |
| 18.8 – 23.2 | Payoff       | Every göl's centre floods gold                              | Ýagşy söz — ýarym döwlet. (title, folk proverb) |
| 23.2 – 26.0 | Task         | Finished carpet holds                                       | Şu gün bir ýagşy söz aýt. (title)  |

## Look: a hand-knotted carpet

- Ground: madder dark #4A1412. Carpet field: madder #9E2A22 with a fine knot grid.
- Ink A: undyed wool #EFE3C8 for every word and outline.
- Ink B: indigo-black #22203A for the göl bodies, border and subtitle scrim.
- Accent: saffron gold #E2A63B, one focus per frame (series label, the proverb's second half, the göl centres at the payoff).
- Type: Montserrat 800 for titles (84 px hook, 60 px proverb and task), Inter 600 50 px for subtitles.

## Motion

- The medium's own move: everything woven appears bottom-up in 12 hard steps (`steps(12)`), with a cream weft bar riding the front. No fades or slides for woven things.
- Subtitles: words appear one by one (0.14 s each) on an indigo scrim; a hard cut out at the group's end.
- Titles land once and hold still.

## Layout

- Carpet: x 220–780, y 330–1010 (inside the 9:16 safe zone; right edge ≤ 780 below y 840).
- Subtitles and proverb: x 220–780, bottom edge at y 1240.

BANNED: the spec.md defaults; fade-and-slide-up entrances; numbered "01/02" labels; glow; floating or breathing loops; a slow push on the carpet.

QA: t=0.0 hook readable over the loom; t=5.5 göl 1 whole, subtitle 1; t=13.8 four göls; t=18.0 border and motifs; t=21 gold centres plus proverb; t=25 end line.
