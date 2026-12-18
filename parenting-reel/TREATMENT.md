# Connection Before Correction: treatment

**Style:** Paper-cut Lightbox (a layered, backlit paper shadow box), vertical 1080×1920, 30 fps, 40 s.
**Language:** English narration, burned-in subtitles.

## Three candidate structures

1. **The storm and the kneel (chosen).** One evening inside a lit window. A small figure is caught under a paper storm cloud while a tall figure lectures. The tall figure kneels down, the storm shrinks, and the two rebuild a toppled block tower. Clear setup → turn → ending, and the turn is a single physical action (the kneel) that a jointed paper figure does well.
2. **Two windows, one light.** Parent and child in separate lit rooms of one building, joined by a shared light at the end. It's poetic, but "connection" turns abstract and the advice gets lost.
3. **A list that turns.** Three paper strips ("get low", "soften", "name it") write themselves one after another. Clear, but it reads like a slideshow and has no character arc.

I chose #1: the advice is acted out rather than listed, and the change in the room's light carries the emotion.

## Logline and arc

A child's meltdown is a storm, not defiance. The parent stops correcting from above, kneels to connect, and the storm passes.

- **Setup (0–12.6 s):** a dark apartment block, one window lights up, and we push inside. A storm cloud hangs over the small figure. The parent's lecture shards bounce off it.
- **Turn (12.6–23 s):** the room dims and goes quiet, then the parent kneels. A red thread of light joins them on "connect".
- **Ending (23–40 s):** the cloud shrinks away and the room warms. They rebuild the tower together. We pull back out of the window, and every window in the building lights up one by one: calm spreads. A paper strip writes "Connection before correction."

## Benchmark

- **Learn from:** commercial paper-cut shadow-box lamps (value ladder, backlight, soft layer shadows), and Lotte Reiniger's silhouette films (jointed figures that only rotate, expressive posture).
- **Don't take:** any specific lamp design, film frame or character.

## Shot list

| # | Time | Framing / move | Why |
|---|---|---|---|
| 1 | 0.0–5.6 | Exterior, wide on the building; slow dolly in to one window | Hook: darkness, then one light. "This is a story about one home." |
| 2 | 5.0–5.8 | Push through the window (dissolve) | Native transition: into the lit box |
| 3 | 5.6–12.6 | Interior medium-wide, lateral drift with parallax | The storm, and the parent towering over the child |
| 4 | 12.6–15.0 | Slow push toward the child; lamp dims; near silence | The breath before the turn |
| 5 | 15.0–23.0 | Tilt down to eye level, two-shot; rack focus to the figures | The kneel, framed at the child's height |
| 6 | 23.0–30.0 | Slow dolly out; light warms | The storm passes, the tower is rebuilt |
| 7 | 30.0–40.0 | Dissolve to exterior, pull out; windows light one by one; paper strip grows | Ending that echoes the opening: one window became many |

## Beat sheet (narration)

| t | Line |
|---|---|
| 0.6 | Your child isn't giving you a hard time. |
| 3.3 | They're having one. |
| 6.0 | A meltdown is a small brain, flooded by big feelings. |
| 10.2 | And a lecture can't reach it. Not yet. |
| 12.6–15.0 | (silence: the lamp dims) |
| 15.0 | So, before you correct, connect. |
| 17.6 | Get low. Soften your voice. |
| 20.2 | Name the feeling. You're so frustrated. |
| 24.0 | When they feel safe, the storm passes. |
| 27.2 | And then, they can actually learn. |
| 32.0 | Connection before correction. (paper strip; not subtitled) |

## Cue map

72 bpm (0.833 s per beat). Synthesized music box, felt piano and soft pad, with no drums.

- 0–5.6: sparse music box in A minor, one note per bar
- 5.6–12.6: low pad drone and a tense minor figure; soft thunder under "flooded"
- 12.6–15.0: music drops out, leaving only room tone
- 15.0–23.0: felt piano enters in F major on "connect", with gentle arpeggios
- 23.0–30.0: a celesta melody joins; block taps land on beats
- 30.0–40.0: full warm chord on "Connection", window chimes, then ring-out

## Sound design

| Section | Ambience | Foley | Music |
|---|---|---|---|
| Exterior open | night street hum | switch click and shimmer, window light | music box |
| Storm | soft rain | thunder rumble, paper shards, block tumble | drone |
| Silence | room tone | lamp dims with a soft click | none |
| Turn | room tone | cloth and paper slide (kneel), chime on the thread | felt piano |
| Payoff | room tone | card taps (blocks), paper rustle as the cloud leaves | piano + celesta |
| Ending | night street hum | chimes per window, paper strip rustle | full chord, ring-out |

## Subtitles and title

Warm off-white Cormorant Garamond with a soft shadow, sitting on the dark front band near the bottom (above the reel UI's safe zone). The closing paper strip is cut cream paper with a red seal, and it isn't subtitled.

## Notes

- No video generation and no stock footage: every frame is drawn in code (Canvas 2D).
- There's no GPU here, so I'm rendering with my own Canvas 2D paper engine (layer stack, backlight, soft cast shadows, depth of field) rather than the library's three.js lightbox.
