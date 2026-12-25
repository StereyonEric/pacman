# Writing music for Embertail

Everything is synthesised live. A song is one plain object in your own file `src/audio/songs_<name>.js`; it is only strings and numbers, so it costs nothing until it plays.
It is compiled part by part, a slice per tick, while the part before it is still sounding.

```js
AUD.dune = {
  bpm: 104, sh: -2, sig: { F: 1 }, root: 2, md: 0, bar: 16,      // tempo · key signature · scale tweak · tonic · major/minor for the effects
  i: { m: 'sitar', c: 'tape', a: 'oud', b: 'upr', p: 'haze' },     // instruments: melody, counter-line, arpeggio, bass, pads
  rev: .3, dly: [3, .3, .2], g: .54, v: { m: 1, c: .6, a: .9, b: 1.2, p: .45, d: 1.1 }, fl: 'KnB',
  D: { a: 'B x.....x...x..... n ..x.x..x..x.x.x.' },              // drum patterns
  S: { A: { ch: 'D | Eb | Cm7 | D', m: "d4 e2 f2 | g3 f e4 | …", b: '1-----5---1---n-', a: '0.2.1.3.2.1.2.1.', c: '@x-------x-------' } },   // sections
  o: ['A d:a -c', 'A d:a u:kal X f'], lo: 0,                       // the order they are played in
};
```

## Ids: who plays when
* **Lands**: `AUD.<theme key>`: `dune bog volt fair ink astral mirror sun` · Depths `root geode storm magma trench cellar glacier nul`. A land without a song borrows its base land's.
* **Fights**: the game looks for `AUD['boss' + stage id]` first (`'boss9-4'` a captain, `'boss9-8'` or `'boss1-8'` a guardian), then `AUD['boss' + world]` (`boss9`…`boss16`; `boss1`…`boss7` exist), then `AUD.boss`.
* Taken: title map vale cave sky forge reef clock frost void boss boss1-3 boss5-7 final win. A song whose name starts with `boss` or `final` always begins at the top; others go on where they left off.
* A cheap second version of a song: `AUD.boss12 = { ...AUD.boss, bpm: 176, tr: 3, root: 7, i: {…}, o: […] }` (`tr` transposes everything; set `root` to the new tonic). New lands deserve their own tune, though.

## Song fields
| field | meaning |
|---|---|
| `bpm` `bar` | quarter notes per minute; steps (16ths) per bar: 16 (default), 12 = 3/4 or 6/8, 14 = 7/8, 20 = 5/4 |
| `sh` | key signature: sharps > 0, flats < 0 (`sh: 1` = F sharp everywhere) |
| `sig` | changes on top of it for exotic scales: `{ F: 1, B: -1 }`. D Phrygian dominant = `sh: -2, sig: { F: 1 }`; Dorian/Lydian/Mixolydian are just another `sh` |
| `root` `md` | tonic as pitch class (C 0 … B 11) and 0 major / 1 minor: **sound effects sing in this key**, so set it right. `pn: [0, 1, 5, 7, 8]` replaces their pentatonic scale if yours needs it |
| `u` | length unit of melodies in steps (default 2 = an eighth) |
| `sw` | swing .5 (straight) … .66 · `gt` length of short notes (.75 bouncy … .95 smooth) |
| `pump` | how much the kick ducks pads, arpeggio and counter-line (0 … .5) |
| `rev` | reverb .1 dry … .55 cave · `dly: [steps, feedback, amount]` echo in tempo |
| `v` `g` | channel levels m c a b p d, and the whole song's level |
| `ar` | lowest arpeggio note (MIDI, 60) · `bl` lowest bass note (36) · `uw` filter under water (Hz, 850) |
| `lo` | order entry the loop returns to (skips an intro) |
| `fl` | letters used for fills: accent, high, low (`'KnB'`). Default snare and toms |

## Sections `S`
* `ch`: chords, `|` between bars, several per bar share it equally. Qualities: none, `m 7 maj7 m7 m6 6 m9 9 maj9 add9 dim m7b5 aug sus2 sus4 7sus4 7b9 mM7 5` · slash bass `D/F#`.
* `m` melody, ABC style: `C…B` octave 4, `c…b` octave 5, `'` up, `,` down · number = length in units, `/` half · `^ _ =` sharp, flat, natural **for this note only** · `z` rest · before a note: `.` staccato `!` accent `~` slide from the last note · `|` bar line (checked).
* `c` counter-line: the same notation, or `'@x---x---'`: this rhythm finds smooth guide tones by itself.
* `b` bass, one character per step: `1 3 5 8` chord tones, `2 4 6 7` scale steps, `n` leads into the next chord, `-` holds, `.` silence.
* `a` arpeggio: `0…9` chord tone counted upwards, `#` strum, `.` silence. `p: 0` no pads.
* `of: 'A'` copies section A; give only what differs.
* `D` drums: `'letter pattern letter pattern …'` with `X` loud, `x` normal, `o` ghost, `.` nothing; any length that fits the bar.
* `R: { name: 'arpeggio' }`, `B: { name: 'bass line' }` hold spare patterns for `a:name` `b:name`.

## Order `o`: `'section options…'`
`d:a` drums · `-mcabpd` leaves parts out (`-cp`) · `l:bell` lead instrument · `u:box` doubles the melody an octave up · `C: A: B: P:` other instrument for counter, arpeggio, bass, pads ·
`a:name b:name` spare patterns · `o:12` melody up an octave · `k:2` this part two semitones higher (final chorus!) · `f` drum fill at the end · `X` crash at the start.

## Instruments (`l: u: C: A: B: P:` and `i`)
* **Struck, plucked** (ring out by themselves): bell box ting tack pluck harp pizz chip · *new* `sitar` buzzing, bends into the note · `oud` darker cousin · `kal` kalimba · `mar` marimba · `vibes` trembling vibraphone · `banj` banjo · `stab` short synth chord hit
* **Sustained leads**: lead sq saw brass reed flute oca · *new* `tape` worn tape synth, wobbles · `fair` fairground organ · `acc` accordion · `clar` clarinet · `whis` whistled · `ether` theremin-like · `glh` glass harmonica · `bow` bowed cello/viola · `horn` soft horn
* **Bass**: bass synb sub · *new* `dist` distorted synth bass · `reese` wide growling bass · `upr` plucked upright
* **Pads** (only for `p`, or slow counter-lines): pad glass choir strg · *new* `aah` `ooh` sung vowels · `organ` pipe organ · `haze` warm distant blur
* **Drums**: k kick · s snare · v soft snare · g gate · c clap · h/H closed/open hat · q shaker · j sleigh bells · r/R wood high/low · t/T toms · a/A anvil · C crash · m timpani · b boom · *new* `n` tabla na · `N` tabla tin · `B` bass tabla ge (slides up) · `K` flat slap ·
  `f` frame drum · `l` jingles · `u/U` conga high/low · `G` big gated snare · `E` deep 808 kick · `z/Z` electric tom · `i` cowbell · `w` page turn · `y` typewriter · `e` glass glint · `D` water drip · `p` plop
* Leads are best between C4 and E6: a phone speaker plays nothing below about 200 Hz, so tune, bass movement and beat must all survive without lows.
* Your own one: `AUI.duneHorn = { w: 'reed', a: .02, d: .2, s: .8, r: .06, v: .16, vib: 16 }` (fields are explained above `AUI` in `audio.js`; measure it with `--inst duneHorn` and land near -19 LUFS).

## Test it without ears: `node tools/song.mjs`
* `dune --check` proof-reads in a second: bars that do not add up, unknown names, patterns that do not fit, long notes that rub against the chord, loop length. **Must say "notation ok".**
* `dune` renders the whole song through the real engine and prints loudness per section, peak, share of the time in the final soft clip, busiest moment, how clear the melody is, energy per band. `--secs 30 --from 2` for a piece. A 2-minute song takes about 30 s on a busy machine; never render more than one at a time.
* `dune --state fever` (or `combo over under`) with the adaptive layers the game adds by itself. `--mix` compares songs (the first minute of each), `--loop` renders them whole and reports the loudest and quietest section and the step at the seam where the loop goes back. `--inst name`, `--drums nB`, `--sfx pop` for single sounds. `--wav /tmp/x.wav` to listen.

**Targets.** Whole song -20 … -18 LUFS (fights -18.5 … -17, title and caves down to -21), no section more than 3 dB from the average unless it is a deliberate breath; peak below -3 dBFS; soft clip below .3 %; voices below 75;
melody alone -4 … -7 dB against the whole (-10 = buried, -2 = karaoke); at most 60 % of the energy below 120 Hz. Loop 60-140 s, 5-10 order entries, at least 3 different sections.

**What makes it good.** A tune one could whistle after two rounds: short motif, repeat, answer, one leap, one surprise. The Ember motif `1 2 5 | 4 3 1 2` (title, final, win) may shine through in the last lands. Every order entry changes one thing
(instrument, drums, doubling, a dropped part), so the loop stays fresh. Leave air: a rest at the end of a phrase is what makes the next one sing. Own melodies only: if it reminds you of a tune you know, change it.
Combo shaker, fever arpeggio, overdrive bells, under-water filter and the pause muffle are added by the engine, in your key.

# Sound effects
`AU.event(e, W)` plays the sound called like the event, panned and faded by its place on screen; one event may choose between sounds by its fields (`AUALT` in `audio.js`). Pitched effects follow the key of the song that plays.
* **Free extras for land files**, just emit them: `emit(W, 'gong', x, y)`. Shelf: `gong whip honk buzz charge squeak flutter page stamp typing{bell} gears sizzle chime{n} drums alarm gust slash flare burst snare`. Already there and useful: `roar snort screech spit puff{spit} crackle shatter{w,h,stone} crush thud{big} clank rumble laser{st:2} freeze splash{v} tick hop toll`.
* `roar` picks the guardian's voice by land: machine (volt), laugh (fair), paper (ink), glass (mirror, geode), abyss (astral, trench), fire (sun, magma), croak (bog), sand (dune), static (nul), beast elsewhere. During such a fight `snort` and `screech`, the usual tells, change to the same voice. `bossBare` = the weak spot lies open (bright, inviting).
* **Menus**: `AU.sfx(name)` with `ui{n} uiBack count star{n} medal{n} buy deny unlock start` and new `charmOn charmOff feat tab{n} page{d:1|-1}`.
* The grind rail is a loop driven by `P.rail` and `P.rv`; the swing's whoosh, a barrel's fuse and the last ticks of an echo follow the hero too (`AU.loops`). Nothing to emit.
* New sound: a line in `E.fx` (`name: [shortest gap s, reverb 0|1, (t, o, to) => …]`); `node tools/song.mjs --sfx name` measures it at the sliders' default places: every-second sounds -27 … -20 LUFS, warnings before an attack -24 … -17, once-a-minute ones up to about -12, peaks below -4 dBFS. Its trim stands in `MIX`.
* `tick` is a faint click for things that turn over all the time; in a guardian's arena the same event sounds as `toc`, loud enough to count along. The clicks of a stage's own `phase` clock stay silent until a swap stone is in view; everybody else's are always heard.
* **What repeats steps back.** Hero moves and machines that sound again and again (list `TIRED` in `E.sfx`: name → softest share, how many within about five seconds are still fine) lose up to 6 dB until it has been quiet for a while. A sound that the player must react to does not belong there.
* **What warns gets room.** In an arena a guardian's drawn breath (`CUE`: `tell… snort screech charge alarm mireSing scribble`) plays 1.6 dB louder and the band dips for a third of a second. Judge a warning by what a phone keeps of it (above 300 Hz), not by its full level: a growl at 100 Hz does not exist there.
* A slider at zero makes no sounds at all (the song walks on in silence); muted or both at zero, the whole audio context sleeps.
