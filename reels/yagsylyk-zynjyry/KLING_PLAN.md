# Ýagşylyk zynjyry: Kling version (plan and prompts)

Goal: keep the same story, Turkmen subtitles and MIRAS ending, but replace the flat cartoon scenes with
cinematic Kling shots. Kling makes the pictures (and optionally sound effects); the Turkmen subtitles,
titles, transitions, music mix and logo are added in HyperFrames, because AI video draws text badly.

## 1. Make the five characters first (consistency)

Generate one reference image per character in Kling's image tool, same style line for all, then use
these images as references (image-to-video / Elements) in every shot, so faces don't change between shots.

Style line (paste at the end of every prompt):
`stylized 3D animated film look, soft warm cinematic light, shallow depth of field, gentle colors, vertical 9:16, no text`

| Who | Reference prompt |
|---|---|
| A, the finder | young woman, early 20s, shoulder-length dark brown bob, orange coat, kind face, full body, plain background |
| B, the man | man, 30s, short black hair, blue jacket, full body, plain background |
| C, the elder | elderly Turkmen man, 70s, long white beard, dark shaggy telpek, red striped don with gold trim, wooden cane, warm smile, full body, plain background |
| D, the neighbour | teenage girl, 16, curly dark hair, green hoodie, full body, plain background |
| E, the child | little boy, 6, red t-shirt, messy dark hair, full body, plain background |

## 2. Shot list: 8 shots × 5 s = 40 s, plus the 4.5 s MIRAS card

| # | Time | Kling prompt (add the style line) | Turkmen text (added by HyperFrames) |
|---|---|---|---|
| 1 | 0–5 | Close-up, slow motion: a brown leather wallet slips out of a man's back pocket and lands on a city sidewalk; feet keep walking past; nobody notices. Low camera at ground level. | **Bir ýagşylyk näçe adama ýetip biler?** |
| 2 | 5–10 | The young woman in the orange coat [A] picks up the wallet, looks left and right — no one saw — hesitates for a moment, then decides and runs after the man. Medium shot, camera follows her. | Hiç kim görmedi. |
| 3 | 10–15 | At a bus stop she taps the man in the blue jacket [B] on the shoulder and hands back the wallet; his face goes from worry to surprise to a big relieved smile. Close-up on his face. | Ýöne ol ony eýesine gaýtaryp berdi. |
| 4 | 15–20 | The same man [B] sitting on a bench sees an elderly man with a white beard and a cane [C] standing; he stands up and gently offers her his seat; she sits and smiles. | Ol hem bir ýaşula ýer berdi. |
| 5 | 20–25 | The elderly man [C] on her doorstep breaks a round loaf of bread in two and gives half to a sad teenage girl [D] sitting alone; the girl looks up and smiles. Warm evening light. | Ýaşuly goňşusy bilen çöregini paýlaşdy. |
| 6 | 25–30 | In a park the teenage girl [D] jumps and frees a kite caught in a tree, then gives it to a crying little boy [E]; his tears turn to laughter. | Ol tanamaýan bir çaga kömek etdi. |
| 7 | 30–35 | The boy runs and the kite rises high into a golden sunset sky; camera tilts up following the kite string, which shines like a golden thread across the sky. | Bir ýagşylyk başga bir ýagşylyga sebäp bolýar. |
| 8 | 35–40 | Wide shot: all five people [A, B, C, D, E] stand in a row holding one golden thread, smiling; the boy at the end turns and holds the end of the thread out toward the camera, inviting the viewer. | Indiki sen bolup bilersiň. → **Zynjyry dowam et.** |
| — | 40–44.5 | MIRAS logo animation (existing file) | — |

Tips: generate in 9:16; make 2–3 versions of each shot and keep the best; use start/end frames where
Kling offers them, so shot 3 ends on a smile and shot 4 starts from a similar frame; put no text in the prompts.

## 3. Sound

- Ambient sound from Kling's audio tools if available: street noise (1–3), birds and wind (6–7).
- Music: calm piano with warm strings, lifting at shot 7, fading out before the logo.

## 4. Optional script upgrades

- **Loop ending:** in shot 8 the little boy holds the thread out to the woman from shot 1 → the chain comes back to
  where it started, and the reel loops for a rewatch.
- **Call to action under the logo (caption, not in video):** "Bu wideony ýagşylyk eden adamyňa iber." ("Send this video to someone who was kind to you.")
