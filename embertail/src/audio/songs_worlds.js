// ============================================================================
// audio/songs_worlds.js : the music of worlds 9-16, of the endless run and of the grand ending (notation: docs/music.md).
//   dune 7/8, sitar over tabla      bog sly shuffle, clarinet       volt synthwave              fair tipsy waltz that runs wild
//   ink 5/4 clockwork, kalimba      astral wide leaps, no gravity   mirror minuet = palindrome  sun the Ember motif comes home
//   endless five moods, one engine  ending2 its middle walks through all sixteen lands, a bar each, in step with the credits
// ============================================================================
// the looking-glass: a melody, note for note from its last to its first
const sgwBack = m => m.split('|').map(b => b.trim().split(/\s+/).reverse().join(' ')).reverse().join(' | ');
const sgwMin = "B2 d f b2 | g2 b g e2 | f2 g f c2 | d4 z2 | d2 g b d'2 | c'2 b g =e2 | a2 c' b a2 | f4 z2", sgwMinC = 'Bb | Eb | F7 | Bb | Gm | C7/E | F | F';

// ---------------------------------------------------------------- 9 Sunken Sands: seven eighths (3+2+2) in D Phrygian dominant; one rhythm, long-short-short-short-long, turns and turns
AUD.dune = {
  bpm: 130, bar: 14, sh: -2, sig: { F: 1 }, root: 2, md: 0, pn: [0, 4, 5, 7, 10], gt: .9, i: { m: 'sitar', c: 'tape', a: 'oud', b: 'upr', p: 'haze' }, rev: .26, dly: [3, .3, .2], ar: 62, fl: 'KnB', v: { m: 1, c: .5, a: .8, b: 1.2, p: .5, d: 1 }, g: .54,
  D: { a: 'B x.....x....... n ....x.....x.x. K ..o.....o..... q o.x.o.o.x.o.x.', b: 'B x.....x...x... n ..x.x...x.x.xo K ....o.......o. l ....x.....x... q x.o.x.x.o.x.o. k x.....x.......', c: 'k x.....x...x... B x.....x...x... c ....x.....x... n ..x.xo..x.o.xo h x.x.x.x.x.x.x. l ..x...x...x...', d: 'f x.....x....... l ..........x... n ............oo' },
  S: {
    A: { ch: 'D | Eb | D | D | D | Eb | Cm | D', m: "d2 a g a f2 | e2 b a b g2 | d'2 c' b a f2 | g2 f e d2 z | d2 a g a f2 | e2 b a b g2 | c'2 b a g e2 | f2 e d2 z2", b: '1-----5---8-n-', a: '0.2.1.3.2.1.2.', c: '@x-----x-------' },
    A2: { of: 'A', ch: 'D | Eb | D | D | Gm | Cm | Eb | D', m: "d2 a b a f2 | e2 b c' b g2 | d'2 e' d' c' a2 | f2 g a2 z2 | ~d'2 b a b g2 | c'2 g f g e2 | b2 a g f e2 | f2 e d2 z2" },
    B: { ch: 'Gm | Cm | F | Bb | Eb | Cm | D | D', m: "d'3 b2 g2 | c'3 g2 e2 | a3 c'2 a2 | b5 z2 | b3 g2 e2 | g3 e2 c2 | d e f g a b c' | ~d'3 a2 z2", b: '1-----8---5-n-', a: '0.1.2.3.2.1.2.', c: '@x-------------' },
    C: { ch: 'D | Eb | D | Cm | D | Eb | Cm | D', m: "d2 c d e f2 | e2 d e f g2 | f2 e f g a2 | g .g .e c2 z2 | A2 B A G F2 | G2 B e d B2 | c2 e g f e2 | d5 z2", b: '1-----1---5-n-', a: '..#...#.#...#.', c: '@....x-....x---' },
  },
  o: ['A d:d -c', 'A d:a', 'A2 d:b u:flute f', 'B d:b l:reed u:oud X', 'C d:c C:clar u:banj', 'A2 d:c l:reed u:sitar X f', 'B d:a l:flute -a', 'C d:c l:oud u:reed f'],
};

// ---------------------------------------------------------------- 10 Gloamcap Marsh: a clarinet on tiptoe in A Dorian, with a flat fifth for the mud; the frogs (marimba) answer in its rests
AUD.bog = {
  bpm: 108, sw: .65, gt: .72, sh: 1, root: 9, md: 1, i: { m: 'clar', c: 'mar', a: 'banj', b: 'upr', p: 'haze' }, rev: .2, dly: [6, .25, .16], ar: 57, fl: 'KUp', v: { m: 1.1, c: .7, a: .8, b: 1.3, p: .5, d: 1.1 }, g: .56,
  D: { a: 'k x.......x.x..... K ....x.......x... q ..x...x...x...x. D ..............o.', b: 'k x.......x.x...o. v ....x.......x... r x.x.x.x.x.x.x.x. q ..o...x...o...x. p ......o.......x.', c: 'k x.....x.x.....x. s ....x..o....x..o h x.x.x.x.x.x.x.x. U ......x......... u ........x.....x. i x...............', d: 'K ....x.......x... p x.....x......... D ..........x.....' },
  S: {
    A: { ch: 'Am7 | D7 | Am7 | E7 | Am7 | D7 | F7 | E7 Am', m: "A c z e2 ^d e z | f2 .d .A z4 | A c z e2 ^d e z | ^g2 .e .B z4 | a g z e2 d c z | d c z A2 c d z | =f2 .^d .c z A c2 | B2 .^G .B A2 z2", c: 'z8 | z4 .D .F .D z | z8 | z4 .E .^G .E z | z8 | z8 | z8 | z6 .E .A', b: '1-..5-1-8-..5-n-', a: '....#.......#..#' },
    A2: { of: 'A', m: "A c z e2 ^d e a | f2 .d .A z2 .f .a | c' a z e2 ^d e z | ^g2 .b .e z2 .^g .b | c'2 b a z g e2 | f2 a f z d c2 | =f2 .^d .c z A c2 | B2 .^G .B A2 z2" },
    B: { ch: 'C | G7/B | F | C | Dm7 | Am | B7 | E7', m: "~g3 e c2 z2 | ~=f3 d B2 z2 | ~a3 =f c2 z .c | g2 a g e4 | =f2 a2 c'2 a =f | e2 a2 ~c'3 b | b a f ^d B2 ^d f | e2 ^g2 b2 z2", b: '1-..1-5-1-..8-n-', a: '..#...#...#...#.', c: '@x-------x-------' },
    C: { ch: 'Am | Am | D7 | Am | F7 | E7 | Am | E7', m: "A2 .c z .d .^d .e z | .g z .e .d z .c A2 | d2 .f z .a .^g .a z | c'2 .a .g e2 z2 | .=f z .a .c' z .=f a2 | .e z .^g .b z .e ^g2 | c'2 .b .a z .g .e z | ^g2 .b .^g e2 z2", c: 'z4 .E .E z2 | z8 | z4 .F .F z2 | z8 | z8 | z8 | z4 .E .E z2 | z8', b: '1...1-..5...8-n-', a: '....#..#........' },
  },
  o: ['A d:d -p', 'A2 d:a -c', 'B d:b l:whis u:clar', 'A d:b u:mar X f', 'C d:c l:clar u:pizz', 'B d:c l:clar u:acc X', 'C d:a l:vibes -a', 'A2 d:c l:acc u:clar f'],
};

// ---------------------------------------------------------------- 11 Neon Arcology: synthwave in C sharp minor; the hook jumps a sixth and slides back down the skyline
AUD.volt = {
  bpm: 128, pump: .5, gt: .86, sh: 4, root: 1, md: 1, i: { m: 'lead', c: 'tape', a: 'pluck', b: 'dist', p: 'haze' }, rev: .26, dly: [3, .4, .24], ar: 61, fl: 'GzZ', v: { m: 1.2, c: .55, a: .68, b: .94, p: .66, d: .9 }, g: .475,
  D: { a: 'E x...x...x...x... h ..x...x...x...x.', b: 'k x...x...x...x... G ....x.......x... h x.x.x.x.x.x.x.x. H ..x...x...x...x.', c: 'k x.....x.x.....x. G ....x.......x... h x.xxx.xxx.xxx.xx z ..............o. Z ...............o', d: 'E x.........x..... G ........x....... h ..o...o...o...o.' },
  S: {
    A: { ch: 'A | B | C#m | E | A | B | G#m | C#m', m: "c3 a3 g2 | f3 d3 B2 | c3 g3 f2 | e4 z2 .e .f | g3 a2 g e2 | f3 g2 f d2 | d3 f2 d B2 | c6 z2", b: '1.1.1.1.1.1.1.8.', a: '0213021302130213', c: '@x-------x-------' },
    A2: { of: 'A', ch: 'A | B | C#m | E | A | B | G# | C#m', m: "c3 a3 g2 | f3 d3 B2 | c3 g3 f2 | e4 z2 .e .f | g3 a2 b c'2 | b3 a2 f d2 | ^b3 d'2 ^b g2 | c'6 z2" },
    B: { ch: 'F#m | A | E | B | F#m | A | B | G#', m: "a2 .a .a z a g2 | a2 g f e4 | g2 .g .g z g f2 | f2 e d B4 | a2 .a .a z a b2 | c'4 b2 a2 | b2 a f d2 f2 | g6 z2", b: '1.111.111.111.8.', a: '0120120120120123', c: '@x-----x-----x---' },
    C: { ch: 'C#m | A | F#m | G#m | C#m | A | F#m | G#', m: "c4 ~e4 | a6 g2 | f4 ~a4 | g4 d4 | e4 ~g4 | c'6 b2 | a4 ~c'4 | ^b4 d'2 z2", b: '1-------8-------', a: '0.2.4.2.0.2.4.2.', c: '@x---------------' },
  },
  o: ['A d:a -c', 'A2 d:b u:chip f', 'B d:b l:saw X', 'A d:c u:saw', 'C d:d l:tape u:vibes', 'B d:a l:saw C:choir', 'A2 d:c l:saw u:chip X', 'B d:c l:lead u:saw f'],
};

// ---------------------------------------------------------------- 12 Midnight Carnival: a waltz with one glass too many. Every turn leans on the wrong neighbour first; then the horses bolt (C)
AUD.fair = {
  bpm: 172, bar: 12, gt: .8, sh: -3, root: 3, md: 0, i: { m: 'fair', c: 'acc', a: 'pizz', b: 'upr', p: 'organ' }, rev: .22, dly: [4, .2, .12], ar: 58, fl: 'srT', v: { m: 1, c: .5, a: 1, b: 1.3, p: .3, d: 1 }, g: .54,
  D: { a: 'f x........... l ....x...x...', b: 'k x........... v ....x...x..o l ....x...x... q x.o.x.o.x.o.', c: 'k x.....x..... s ....x...x..o h x.x.x.x.x.x. r x.xxx.x.xx.x i x...........', d: 'r x...o...o... R ........x...' },
  S: {
    A: { ch: 'Eb | Eb | Bb7 | Bb7 | Eb | C7 | Fm | Bb7 | Eb | G7 | Cm | Ab | Eb/Bb | Bb7 | Eb | Eb', m: "g2 ^f g b2 | e3 z .e' z | a2 g a d'2 | f3 z .d' z | g2 ^f g b2 | =e2 g2 c'2 | a2 g a c'2 | b a g f d2 | g2 ^f g b2 | =b2 ^a =b d'2 | c'2 =b c' e'2 | a4 c'2 | b2 g2 e2 | f ^f g a =a b | e'4 b2 | e4 z2", b: '1-----------5-----------', a: '....#...#...', c: '@x-----------' },
    B: { ch: 'Ab | Ab | Eb | Eb | F7 | F7 | Bb7 | Bb7 | Ab | Fm | Eb/G | Cm | Fm | Bb7 | Eb | Bb7', m: "c'3 b a2 | e2 a2 c'2 | b3 a g2 | e2 g2 b2 | =a3 g f2 | c2 f2 =a2 | b2 a2 f2 | d4 z2 | c'3 b a2 | f2 a2 c'2 | e'3 d' b2 | g2 c'2 e'2 | d' c' b a g f | b2 d2 f2 | e4 z2 | z3 e f ^f", b: '1---5---8---', a: '0.1.2.3.2.1.', c: '@x-----------' },
    C: { ch: 'Cm | Cm | G7 | G7 | Cm | C7 | Fm | G7 | Fm | Cm | D7 | G7 | Ab | Cm/G | G7 | Cm', m: "g ^f g c' g e | c =B c e g c' | =b ^a =b d' =b g | f =e f a f d | g ^f g c' g e | c' =b c' g =e c | a g a c' a f | !g2 !g2 !g2 | c' =b c' a f c | e' d' c' g e c | ^f =e ^f a c' d' | =b g d =B G2 | a g a c' e' c' | g ^f g c' e' c' | d' =b a f d =B | c2 .c' z z2", b: '1...8...5...', a: '..#...#...#.', c: '@x-----x-----' },
  },
  o: ['A d:a -p', 'A d:b u:whis f', 'B d:b l:acc u:vibes', 'C d:c l:mar u:pizz X f', 'A d:c l:fair u:mar X', 'B d:d l:whis C:bow -p', 'C d:c l:clar u:fair f'],
};

// ---------------------------------------------------------------- 13 Inkwell Library: five quarters to the bar, ticking like a wound-up desk; a typewriter keeps the time, the page turns every other bar
AUD.ink = {
  bpm: 138, bar: 20, gt: .86, sh: 2, root: 11, md: 1, i: { m: 'kal', c: 'bow', a: 'pizz', b: 'upr', p: 'glass' }, rev: .3, dly: [4, .26, .18], ar: 59, fl: 'yRr', v: { m: 1, c: .78, a: .95, b: 1.4, p: .7, d: 1.2 }, g: .57,
  D: { a: 'r x.........x...x..... R ....x...........x... y ..o...o.....o...o.o.', b: 'k x.........x......... v ............x....... r x...x...x...x...x... y ..x.x...x.xx....x.o. w ..................................x.....', c: 'k x.....x...x......... s ............x......o h x.x.x.x.x.x.x.x.x.x. y ..xx....xx......xx.. R ....x...........x...', d: 'r x...o...o...x...o... D ........o...........' },
  S: {
    A: { ch: 'Bm | G | Em | F#7 | Bm | E | G A | Bm', m: "B d f3 e d2 c2 | B d g3 f e2 d2 | e g b3 a g2 f2 | ^a2 .c' .^a f2 z4 | b a f3 d e2 f2 | b a ^g3 e f2 ^g2 | B d g3 c e a3 | b3 f B2 z4", b: '1---------5-----8-n-', a: '....#.......#...#...', c: '@x-----------x-------' },
    A2: { of: 'A', m: "B d f3 e d2 c2 | B d g3 f e2 d2 | e g b3 a g2 b2 | c'2 .^a .c' e'2 z4 | d' c' b3 f a2 b2 | b a ^g3 e ^g2 b2 | b g d'3 a c' e'3 | d'3 c' b2 z4" },
    B: { ch: 'D | A/C# | Em | Bm | G | D/F# | Em | F#', m: "f4 d2 a4 | a3 g e2 c4 | g4 e2 b4 | b3 a f2 d4 | d'4 b2 g4 | a3 b a2 f4 | g2 f2 e2 b4 | c'4 ^a2 f2 z2", b: '1-----------5-------', a: '0.1.2.3.2.1.0.1.2.1.', c: '@x-----------x-------' },
    C: { ch: 'Bm | C | Bm | C | Em | F#7 | G | F#7', m: ".b .f .b .f z .d .e .f z2 | .=c' .g .=c' .g z .e .f .g z2 | .b .f .b .d' z .b .a .f z2 | .g .e .g .=c' z .b .g .e z2 | .e .g .b .g z .e .f .g z2 | .^a .f .c' .^a z .f .^g .^a z2 | .b .g .d' .b z .g .a .b z2 | c' ^a f c f ^a c'2 z2", b: '1...5...1...5...8...', a: '..#...#.......#.....', c: '@............x-------' },
  },
  o: ['A d:a -cp', 'A2 d:b u:box', 'B d:a l:bow C:clar u:kal', 'C d:c l:pizz u:kal X', 'A d:b u:clar f', 'B d:c l:clar u:bow X', 'C d:d l:kal -b', 'A2 d:c u:vibes f'],
};

// ---------------------------------------------------------------- 14 Astral Sea: A flat Lydian colours that never land on their root, arpeggios in threes over a pulse in four, a melody that leaps by sixths and fifths
AUD.astral = {
  bpm: 100, sh: -4, root: 8, md: 0, i: { m: 'ether', c: 'glh', a: 'harp', b: 'sub', p: 'ooh' }, rev: .52, dly: [6, .42, .34], ar: 60, uw: 1600, v: { m: 1, c: .6, a: 1.1, b: .95, p: .62, d: .88 }, g: .58,
  R: { drift: '0.2.4.1.3.5.', orbit: '0.2.4.', rain: '5.4.3.2.1.0.' },
  D: { a: 'e x............... q ....o.......o...', b: 'E x.........x..... e ........o....... q ..o.x.o...o.x.o. r ......o.......o.', c: 'E x.....x...x..... v ....x.......x... h x.o.x.o.x.o.x.o. H ..............x. e x.......o.......', d: 'E x............... D ......o.......o.' },
  S: {
    A: { ch: 'Dbmaj7 | Eb/Db | Cm7 | Fm9 | Dbmaj7 | Bbm7 | Eb | Ab', m: "c2 ~a4 g2 | e6 z2 | B2 ~g4 f2 | c6 z2 | A2 ~f4 e2 | d2 ~b4 a2 | g4 e2 B2 | c6 z2", b: '1-----------5---', a: '0.2.4.1.3.5.4.2.', c: '@x---------------' },
    A2: { of: 'A', m: "f2 ~c'4 a2 | b4 g2 z2 | e2 ~b4 g2 | a4 c2 z2 | A2 ~f4 a2 | d'4 c'2 b2 | ~e'4 b2 g2 | c'6 z2" },
    B: { ch: 'Emaj7 | Gb | Ab | Ab | Emaj7 | Gb | Bbm7 | Eb7', m: "a3 =b3 a2 | b3 _g3 d2 | c3 e3 a2 | c'6 z2 | =b3 a3 =e2 | b3 d'3 b2 | a3 f3 d2 | g2 b2 ~e'2 z2", b: '1-----1-----5---', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
    C: { ch: 'Dbmaj7 | Dbmaj7 | Ab/C | Ab/C | Bbm9 | Bbm9 | Eb7sus4 | Eb7', m: "a8 | f4 c4 | e8 | z4 a2 c'2 | d'8 | b4 f4 | a4 b4 | g6 z2", b: '1---------------', a: '0...2...4...2...', c: '@x---------------' },
  },
  o: ['A d:a a:drift -c', 'A2 d:b a:drift u:box', 'B d:b l:vibes u:glh a:orbit X', 'C d:d l:glh a:rain u:bell', 'A d:c a:drift u:vibes', 'B d:c l:ether u:bell a:orbit X f', 'A2 d:c l:flute u:ether a:drift'],
};

// ---------------------------------------------------------------- 15 Prism Palace: M is A read from the last note to the first (melody, chords, bass and harp); the second half of B's phrases is the first turned upside down
AUD.mirror = {
  bpm: 136, bar: 12, gt: .9, sh: -2, root: 10, md: 0, i: { m: 'vibes', c: 'bow', a: 'harp', b: 'upr', p: 'glass' }, rev: .36, dly: [4, .3, .22], ar: 65, fl: 'qrR', v: { m: .95, c: .65, a: .92, b: 1.35, p: .62, d: 1.05 }, g: .54,
  D: { a: 'e x........... r ....o...o...', b: 'k x........... r ....x...x... j x.o.x.o.x.o. e ........o...', c: 'k x.....x..... v ....x...x..o j x.x.x.x.x.x. h ..x...x...x. e x...........', d: 'e x.....o..... q ....o...o...' },
  S: {
    A: { ch: sgwMinC, m: sgwMin, b: '1---5---8---', a: '0.1.2.3.4.2.', c: '@x-----------' },
    M: { ch: sgwBack(sgwMinC), m: sgwBack(sgwMin), b: '8---5---1---', a: '2.4.3.2.1.0.', c: '@x-----------' },
    B: { ch: 'Bb | F | Gm | Dm | Bb | Eb | Dm | Gm | Eb | Bb | Cm7 | F | F | Bb | F7 | Eb', m: 'b2 f2 d2 | f3 g a2 | g2 b2 g2 | f4 z2 | F2 B2 d2 | B3 A G2 | A2 F2 A2 | B4 z2 | e2 g2 b2 | b a f2 d2 | g3 f e2 | f4 c2 | c2 A2 F2 | F G B2 d2 | A3 B c2 | B4 e2', b: '1-------5---', a: '0.2.1.3.2.4.', c: '@x-------x---' },
    C: { ch: 'Gm | D7 | Gm | D7 | Eb | Bb/D | Cm | F7', m: "g d B d g b | a ^f d ^f a c' | b g d g b d' | c' a ^f a d'2 | b g e g b2 | f d B d f2 | e c G c e g | a f e c f2", b: '1---1---5---', a: '#...#...#...', c: '@x-----------' },
  },
  o: ['A d:a -c', 'M d:a', 'A d:b u:box', 'M d:b l:box u:vibes f', 'B d:b l:glh u:harp X', 'C d:c l:harp u:box', 'A d:c l:bell u:box X', 'M d:c l:vibes u:flute', 'B d:d l:bow C:glh', 'C d:c l:vibes u:box X f'],
};

// ---------------------------------------------------------------- 16 The First Flame: 1 2 5 | 4 3 1 2, the tail's own tune, first alone on a horn, then on every lantern at once
AUD.sun = {
  bpm: 140, pump: .15, gt: .9, sh: 4, root: 4, md: 0, i: { m: 'horn', c: 'strg', a: 'pluck', b: 'bass', p: 'aah' }, rev: .32, dly: [3, .3, .18], ar: 64, v: { m: 1.1, c: .5, a: .85, b: 1.2, p: .45, d: 1.05 }, g: .52,
  D: { a: 'f x.......x..x.... l ....x.......x... q o.x.o.x.o.x.o.x.', b: 'k x.....x.x....... s ....x..o....x..o h x.x.x.x.x.x.x.x. m x...............', c: 'k x...x...x...x... s ....x..o....x.oo H ..x...x...x...x. l x.x.x.x.x.x.x.x. m x.........x.....', d: 'q ..o...x...o...x. m x...............' },
  S: {
    I: { ch: 'E | A/E | E | B7sus4', m: "z8 | z4 e2 f2 | b8 | a2 g2 e2 f2", b: '1---------------', a: '0.1.2.3.4.3.2.1.' },
    A: { ch: "E | A | C#m | B | A | E/G# | F#m B | E", m: "e3 f b4 | a g e f4 z | e3 f c'4 | b a g f4 z | a3 b c'4 | b2 g2 e2 g2 | a2 c'2 b2 d'2 | e'6 z2", b: '1-.1..5-8-.5..n-', a: '0.2.1.2.3.2.1.2.', c: '@x-------x-------' },
    A2: { of: 'A', ch: 'E | A | C#m | B | A | E/G# | F#m | B', m: "e3 f b4 | a g e f4 z | e3 f c'4 | b a g f4 z | a3 b c'4 | b2 e'2 d'2 b2 | c'2 a2 f2 a2 | b4 z e f a" },
    A3: { of: 'A', c: 'z4 .E .G B2 | z3 c B A c2 | z4 .E .G c2 | z3 d c B d2 | z4 c B A2 | B4 G4 | A4 F4 | z2 E G B4' },
    B: { ch: 'C#m | G#m | A | E | F#m | E/G# | A | B', m: "e4 g2 c'2 | b3 a g4 | a4 c'2 e'2 | b6 z2 | a3 g f2 c2 | g3 f e2 B2 | c2 e2 a2 c'2 | b6 z2", b: '1---5---8---5-n-', a: '0.1.2.3.4.3.2.1.', c: '@x-----------x---' },
    C: { ch: 'C | D | E | C#m | C | D | A | B', m: "=c2 =d2 =g4 | =d2 e2 a4 | e2 f2 b4 | a g e c4 z | =g2 a2 =c'4 | a2 b2 =d'4 | c'2 b2 a2 e2 | f2 a2 b2 z2", b: '1.1.5.1.8.1.5.n.', a: '0123432101234321', c: '@x-------x-------' },
    Q: { ch: 'C#m | E/G# | F#m7 | B | A | E/G# | F#m7 | B', m: "z2 e'2 d'2 c'2 | b4 g4 | z2 c'2 b2 a2 | g4 f4 | e2 f2 b4 | a g e2 f4 | e2 f2 c'4 | b6 z2", b: '1---------------', a: '0.2.4.2.3.2.4.2.', c: '@x---------------' },
  },
  o: ['I d:d -c', 'A d:a -c', 'A2 d:b u:flute f', 'B d:b l:lead u:horn X', 'C d:b l:brass u:lead f', 'A3 d:c l:brass u:bell X', 'Q d:d l:kal u:box', 'B d:a l:bow u:flute f', 'C d:c l:lead u:brass X', 'A3 d:c l:brass u:lead C:horn X f'], lo: 1,
};

// ---------------------------------------------------------------- the endless run: F minor on the run; five sections that never ask for the same kind of attention twice in a row
AUD.endless = {
  bpm: 150, pump: .28, gt: .8, sh: -4, root: 5, md: 1, i: { m: 'lead', c: 'tape', a: 'pluck', b: 'synb', p: 'pad' }, rev: .18, dly: [3, .28, .16], ar: 60, v: { m: 1.12, c: .5, a: .8, b: 1, p: .4, d: 1 }, g: .5,
  D: { a: 'k x...x...x...x... h ..x...x...x...x. r ....x..x....x...', b: 'k x..x..x.x..x.... s ....x.......x..o h x.x.x.x.x.x.x.x. u ..............x.', c: 'k x...x...x...x... s ....x.......x..o H ..x...x...x...x. q x.xxx.xxx.xxx.xx', d: 'f x.....x...x..... q ..x...x...x...x. u ....x.....x..x..', e: 'k x.....x...x..... c ....x.......x... h x.x.x.x.x.x.x.x. U ..x....x........ u .....x....x..x..' },
  S: {
    A: { ch: 'Fm | Db | Ab | Eb | Fm | Db | Bbm | C7', m: "f2 .c .f z a g2 | f2 .d .f z a g2 | e2 .c .e z a b2 | g4 z4 | f2 .c .f z a g2 | a2 .f .a z c' b2 | b2 a f d2 f2 | =e2 g2 c2 z2", b: '1.1.5.1.8.1.5.n.', a: '..#..#....#..#..', c: '@x-------x-------' },
    B: { ch: 'Db | Eb | Fm | Ab | Db | Eb | F | C7', m: "a4 f2 a2 | b4 g2 b2 | c'3 b a2 f2 | c4 e2 z2 | a4 f2 a2 | b4 g2 e'2 | c'3 b =a2 f2 | g2 =e2 c2 z2", b: '1.8.1.8.1.8.5.n.', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
    C: { ch: 'Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | Gm7b5 | C7 | Fm | Fm', m: "d2 f a3 z2 | g2 f d3 z2 | c2 e g3 z2 | f2 e c3 z2 | B2 d f3 z2 | =e2 g b3 z2 | a3 g f2 c2 | f6 z2", b: '1-----5-8-----n-', a: '0.2.3.2.0.2.3.2.', c: '@x---------------' },
    D: { ch: 'Fm | Gb | Fm | Gb | Bbm | Fm | Gb | C7', m: "c' z .a .f z .c .f z | b z ._g .d z ._g b2 | c' z .a .f z .a c'2 | d' z .b ._g z .b d'2 | .d' .d' z b .d' .d' z b | .c' .c' z a .c' .c' z a | b2 _g2 d2 _g2 | g2 =e2 c2 z2", b: '1..1..1.1..1..8.', a: '0.1.0.2.0.1.0.2.', c: '@x-----x-----x---' },
    E: { ch: 'Ab | Eb/G | Fm | Db | Ab | Eb/G | Db | Eb', m: "c'2 .a .e z e a2 | b2 .g .e z e g2 | a2 .f .c z c f2 | a4 z2 a b | c'2 .a .e z e a2 | b2 .g .e z g b2 | a2 .f .d z f a2 | g2 b2 e2 z2", b: '1-.1..5-8-.5..n-', a: '....#..#....#.#.', c: '@x-----x-----x---' },
  },
  o: ['A d:a -c', 'A d:b u:chip f', 'B d:c l:flute X', 'D d:b l:stab u:chip', 'C d:d l:kal u:vibes', 'E d:e l:oca u:pluck', 'E d:c l:lead u:oca X f', 'A d:b l:saw', 'D d:c l:lead u:stab X', 'C d:a l:clar u:box -a', 'B d:c l:lead u:saw f'],
};

// ---------------------------------------------------------------- the grand ending. 240 / 1.7 bpm: one bar lasts exactly as long as one land on the credits roll (screens.js, uiS.grand: gap 3.2 × 4 lines, then pg 1.7).
// I = the four lines of text, W + X = worlds 1-16, each bar the first notes of that land's own song, T H = Cinder comes home. The loop goes back to T.
AUD.ending2 = {
  bpm: 240 / 1.7, pump: .12, gt: .92, sh: 2, root: 2, md: 0, i: { m: 'horn', c: 'strg', a: 'harp', b: 'bass', p: 'aah' }, rev: .42, dly: [3, .3, .2], ar: 62, v: { m: 1.1, c: .5, a: .85, b: 1.2, p: .5, d: 1.05 }, g: .52,
  D: { i: 'e x............... q ......o.......o.', a: 'k x.......x.x..... v ....x.......x... q ..x...x...x...x. l ....x.......x...', b: 'k x.....x.x....... s ....x.......x..o h x.x.x.x.x.x.x.x. m x...............', c: 'k x...x...x...x... s ....x..o....x.oo H ..x...x...x...x. l x.x.x.x.x.x.x.x. m x.........x.....', d: 'q ..o...x...o...x. f x.......x.......' },
  S: {
    I: { ch: 'Bm | G | D/F# | Asus4 | Bm | G | Em7 | A7', m: "z4 d2 e2 | a8 | g4 f4 | d2 e4 z2 | d4 e4 | b6 a2 | g2 f2 e2 g2 | a4 z d e g", b: '1---------------', a: '0...2...3...2...', c: '@x---------------' },
    W: { ch: 'D | Bm | G | Em7 | D/F# | G | A | Em7 A7', m: "d e f a z b a2 | b c' d'3 c' b f | d2 g ~b3 c'2 | .e2 z .e g2 f e | a3 f g f d2 | d c d g z d B G | e a e b e c' b a | e3 f g2 e2", b: '1-.1..5-8---5-n-', a: '0.1.2.3.2.1.2.1.', c: '@x-------x-------' },
    X: { ch: 'D | Bm | Gmaj7 | D | Em | Bm7 | A | A7', m: "d2 a _b a f3 | B d z f2 ^e f z | B3 g3 f2 | f2 ^e f a4 | e g b3 a g2 | f2 ~d'4 c'2 | A2 c e a4 | a2 b2 c'2 e'2", b: '1-.1..5-8---5-n-', a: '0.1.2.3.2.1.2.1.', c: '@x-------x-------' },
    T: { ch: 'D | Bm7 | Gmaj7 | A | D/F# | G | Em7 A | D', m: "d2 e2 a4 | g f d2 e4 | d2 e2 b4 | a2 g f e4 | d2 e2 a4 | b2 a g d'4 | c' b g2 a2 c'2 | d'6 z2", b: '1-.1..5-8-.5..n-', a: '0123432101234321', c: 'z4 .D .F A2 | z4 d c B2 | z4 .G .B d2 | z4 e d c2 | z4 .D .F A2 | z4 B d B2 | E2 G2 A2 E2 | z2 D F A4' },
    H: { ch: 'G | D/F# | Em7 | D | G | D/F# | Em7 | A', m: "b3 a g2 d'2 | a3 g f2 d2 | g3 f e2 b2 | a6 z2 | b3 a b2 d'2 | d'3 c' b2 a2 | g2 b2 e'2 d'2 | c'4 a2 z2", b: '1---5---8---5-n-', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
    N: { ch: 'Bb | C | D | D | Bb | C | A | A7', m: "=f2 g2 d'4 | =c'2 b2 g4 | a4 f2 d2 | d2 e2 f4 | =f2 g2 d'4 | =c'2 d'2 e'4 | c'4 a4 | e2 g2 a2 z2", b: '1.1.5.1.8.1.5.n.', a: '0.1.2.3.4.3.2.1.', c: '@x---------------' },
  },
  o: ['I d:i u:bell C:glh P:ooh -b', 'W d:a l:flute u:vibes X', 'X d:b l:oca u:box f', 'T d:c l:brass u:bell X', 'H d:b l:bow u:flute', 'N d:b l:horn u:lead f', 'T d:c l:brass u:lead X', 'H d:d l:kal u:glh -b', 'T d:d l:flute u:box', 'N d:c l:brass u:horn X f'], lo: 3,
};
