// ============================================================================
// audio/songs_deep.js : the Depths, and the fights of the second campaign.
// Every Depth is the shadow of the land above it: the same tune, note for note where it can be, over other chords, another beat, other hands.
//   root ← vale · geode ← cave · storm ← sky · magma ← forge · trench ← reef · cellar ← clock · glacier ← frost · nul ← void
// ============================================================================
Object.assign(AUD, {
  // The Underroot: the Highlands' tune in the relative minor, on tiptoe, clarinet and thumb piano. W is the daylight through a crack: the tune as it goes up there
  root: {
    bpm: 104, gt: .72, sh: 1, root: 4, md: 1, sw: .6, i: { m: 'clar', c: 'bow', a: 'kal', b: 'upr', p: 'haze' }, rev: .3, dly: [6, .3, .22], ar: 64, fl: 'KUB', v: { m: 1, c: .5, a: .9, b: 1.05, p: .5, d: 1 }, g: .63,
    D: { a: 'f x.......o....... q ..o...x...o...x. D ..............x.', b: 'f x.....o...x..... K ....x.......x..o q ..x...x...x...x. r ......o..x......', c: 'B x.....x.....x... K ....x..o....x..o r x..x..x...x.x... q ..x...x...x...x.', d: 'B x..x..x...x...x. K ....x.......x.xo u ..x..x....x..x.. q x.xox.xox.xox.xo' },
    S: {
      A: { ch: 'Em7 | Am7 | Em7 | B7 | C | Am7 | F#m7b5 B7 | Em', m: 'G A B d z e d2 | e d c A z G A2 | B d g b z a g2 | a f ^d e f2 .B .B | g2 f e z B e2 | e f g a z g e2 | c e a g f e ^d f | e2 .B .G E2 z2', b: '1-..5-..8-..5-n.', a: '....2.1...3.2.1.', c: '@x---------------' },
      B: { ch: 'Am | D | Bm7 | Em | Am6 | B7 | C | B7', m: 'e3 g e2 c2 | f3 a f2 d2 | d2 f2 b2 a f | g4 z e f g | a2 g e c2 e2 | f2 a2 b2 a f | g2 e2 c2 e2 | ^d4 f2 z2', b: '1-..1.5-8-..5.n.', a: '0..1..2..3..2.1.', c: '@x-------x-------' },
      M: { ch: 'Em | Em | C7 | B7 | Em | G | C7 | B7', m: '.E z .G .A ._B z .A .G | .B .A z .G E2 .D z | .E z .G .c ._B z .G .E | .^D z .F .A B2 z2 | .e z .g .a .b z .g .e | .d .e z .B d2 .B z | .c z .e .g ._b z .a .g | .f z .^d .f B2 z2', b: '1..1..5.8..5..n.', a: '..#...#...#..#..', p: 0 },
      C: { ch: 'Em | Fmaj7 | Em | Fmaj7 | Am | Em | F#7b9 | B7', m: 'z2 B2 e2 g2 | =f4 a4 | z2 B2 e2 b2 | a4 =f4 | z2 e2 a2 c\'2 | b4 g2 e2 | e2 f2 g2 ^a2 | b4 a2 f2', b: '1---------------', a: '0...2...1...3...', c: '@x---------------' },
      W: { ch: 'G | C | G | D | Em | C | Am D | G', m: 'G A B d z e d2 | e d c A z G A2 | B d g b z a g2 | a f d e f2 .d .d | g2 f e z B e2 | e f g a z g e2 | c e a g f e d f | g2 .d .B G2 z2', b: '1---------------', a: '0.2.3.2.4.2.3.2.', c: '@x---------------' },
    },
    o: ['A d:a -cp', 'M d:c l:mar u:pizz f', 'A d:b u:kal', 'B d:c l:oud u:clar X f', 'W d:a l:whis u:box A:harp P:glass', 'C d:a l:kal u:glh', 'M d:d l:clar u:banj X f'],
  },
  // Geode Heart: the Hollows' bells in a bright Lydian seven, over a slow heartbeat
  geode: {
    bpm: 106, bar: 14, sh: 5, root: 4, md: 0, i: { m: 'vibes', c: 'glh', a: 'box', b: 'sub', p: 'aah' }, rev: .5, dly: [4, .42, .4], ar: 71, uw: 1500, v: { m: 1.15, c: .55, a: .6, b: .85, p: .45, d: .68 }, g: .58,
    D: { a: 'E x.x........... e ........x.....', b: 'E x.x.....x..... v ....x.....x... q ..x.x.x.x.x.x. e ............o.', c: 'E x.x...x.x..... c ....x.....x... h x.xox.x.x.xox. e ........x.....', d: 'E x.x........... D ....x.......x. q o...o...o.o.o.' },
    S: {
      A: { ch: "Emaj7 | C#m7 | F#/E | Bmaj7 | Emaj7 | D#m7 | C#m7 | F#7sus4 F#", m: "B3 z2 e f | g3 f e B2 | c3 z2 g e | f5 z2 | B3 z2 e f | a3 g f d2 | e3 d c G2 | f2 b2 a2 z", b: '1-------5-----', a: '0...2.1...3.2.', c: '@x-------------' },
      B: { ch: "E | B/D# | F# | G#m7 | C#m7 | E/B | Amaj7 | F#7sus4 F#", m: "B2 e2 g3 | f2 e d4 | f2 a2 c'3 | b2 a g4 | e2 g2 c'2 b | b2 g2 e3 | c2 e2 g3 | f2 b2 a3", b: '1-1-....5-8-n-', a: '0.1.2.3.2.3.1.', c: '@x-------x-----' },
      C: { ch: "G#m | E | G#m | C#7 | G#m | E | D#7 | D#7", m: "z2 d2 g3 | g4 e3 | z2 d2 b3 | g4 ^e3 | z2 g2 d'3 | e'4 b3 | a2 =g2 a3 | c'4 a2 z", b: '1-------------', a: '0.2.4.3.1.3.2.', c: '@x-------------' },
    },
    o: ['A d:a -c', 'A d:b u:box', 'B d:b l:bell u:vibes f', 'C d:d l:glh u:vibes', 'B d:c l:lead u:bell X', 'A d:c l:bell u:glh f', 'C d:b l:vibes u:box'],
  },
  // Eye of the Storm: the Isles' waltz blown into D minor. In the middle the wind drops and the old song is there, unharmed
  storm: {
    bpm: 136, bar: 12, sh: 0, root: 2, md: 1, i: { m: 'flute', c: 'bow', a: 'tack', b: 'bass', p: 'strg' }, rev: .32, dly: [4, .3, .22], ar: 62, v: { m: 1.05, c: .6, a: .6, b: 1.2, p: .4, d: 1 }, g: .5,
    D: { a: 'f x.....x.o... q ..x.o.x.o.x.', b: 'f x..x..x.x.x. K ....x.....x. q x.xox.x.xox.', c: 'k x.....x...x. f x..x..x.x.x. s ......x..... h x.x.x.x.x.x. T ..........xo', d: 'j x.....o.....', e: 'k x.x...x.x... s ......x....o H ....x.....x. f x.x.x.x.x.x. m x...........' },
    S: {
      I: { ch: 'Dm | Dm | Dm | A7', m: 'z6 | z6 | z6 | z6', b: '1.1.1.8.1.5.', a: '0.1.2.0.1.2.' },
      A: { ch: 'Dm7 | Em7 | F | E7 | Am | Em7 | Dm7 | Bb A7', m: "c2 f ~a3 | b3 g2 d | ~c'3 b2 a | b5 z | c'2 b a2 e | g2 a b3 | a2 g f2 c | d3 ^c2 z", b: '1.1.1.8.1.5.', a: '0.1.2.3.2.1.', c: '@x-----------' },
      A2: { of: 'A', ch: 'Dm7 | Em7 | F | E7 | Dm7 | Em7 | Gm7 | A7', m: "c2 f ~a3 | b3 g2 d | ~c'3 b2 a | b5 z | f2 a ~d'3 | e'2 d' b3 | _b2 a g2 f | e3 a2 z" },
      B: { ch: 'Am | E7/G# | Am/G | D/F# | F | E7 | Bb | A7', m: "a2 e c2 e | ^g2 e B2 e | a2 e c'2 a | ^f3 a3 | a2 f c2 f | ^g2 e b3 | d'2 _b f2 _b | ^c'3 a2 g", b: '1-1.1-1.5-8.', a: '021021021021', c: '@x-----x-----' },
      E: { ch: 'F | Eb/F | F | Eb/F | Db | Eb | F | A7', m: "a6 | _b3 g3 | c'6 | _e'3 _b3 | _a3 f3 | g3 _b3 | a3 c'3 | ^c'3 e'3", b: '1-----------', a: '0.1.2.3.4.5.', c: '@x-----------' },
    },
    o: ['I d:a -p', 'A d:b -c', 'A2 d:c u:bow X', 'B d:c l:bow u:flute f', 'E d:d l:box u:glh A:harp P:glass', 'A d:e l:bow u:lead X', 'B d:e l:lead u:flute', 'A2 d:c l:flute u:bow f'], lo: 1,
  },
  // Magma Heart: the Foundry's hammer song at half speed, and four times as heavy
  magma: {
    bpm: 92, pump: .3, gt: .9, sh: 0, root: 4, md: 1, i: { m: 'horn', c: 'bow', a: 'tack', b: 'dist', p: 'strg' }, rev: .3, dly: [3, .3, .18], ar: 64, fl: 'GaT', v: { m: 1.15, c: .55, a: .6, b: .74, p: .46, d: .82 }, g: .6,
    D: { a: 'E x.........x..... a ........x....... p ...x.....x....o.', b: 'E x.....x...x..... G ........x....... a ..x...x....x..x. h x.x.x.x.x.x.x.x. p .....o.......x..', c: 'E x..x......x..x.. G ........x....... A ....x.......x..x H ..x...x...x...x. h x.xxx.xxx.xxx.xx', d: 'b x............... A ....x..x....x..x p ..x......x....x.' },
    S: {
      A: { ch: 'Em | Dm6 | F | E7 | Em | Am | Dm7 | F E', m: 'E2 z E G2 F E | ~B4 z A G F | A3 G F2 ~c2 | B6 z2 | E2 z E G2 F E | ~e4 z d c B | c3 B A2 F2 | G A F2 E4', b: '1-..1.1...8-7.5.', a: '0.1.0.2.0.1.0.2.', c: '@x-------x-------' },
      B: { ch: 'Am | G | F | E7 | Am | G | F | E7', m: 'e3 c A2 c2 | d3 B G2 B2 | c3 A F2 A2 | B4 ^G4 | e3 c a2 e2 | d3 g b2 a g | a3 g f2 c2 | e4 ^G2 B2', b: '1--1..1.8-..5.n.', a: '0121012101210121', c: '@x---------------' },
      C: { ch: 'Em | F | Em | Bb | Em | F | G | Bb B7', m: '.E .E z .E z .E .F z | .F .F z .F z .A .c z | .E .E z .E z .G .B z | d3 _B F2 _B2 | .e .e z .e z .e .f z | .f .f z .f z .a .c\' z | b3 a g2 d2 | f2 d2 ^d2 ^f2', b: '1.1..1.1..1.1.n.', a: '0...1...2...1...' },
    },
    o: ['A d:a -c', 'A d:b u:brass X', 'C d:c l:saw u:tack', 'B d:b l:brass u:saw P:aah f', 'C d:d l:horn u:kal', 'A d:c l:brass u:saw P:aah X', 'B d:c l:saw u:horn P:aah f'],
  },
  // Midnight Trench: the Lanterns' waltz where no lantern burns. Sonar, one drum, a voice that may not be one; W remembers the lanterns
  trench: {
    bpm: 80, bar: 12, sh: 2, root: 11, md: 1, i: { m: 'glh', c: 'bow', a: 'vibes', b: 'sub', p: 'ooh' }, rev: .55, dly: [6, .5, .45], ar: 66, uw: 3000, v: { m: 1.1, c: .5, a: .6, b: 1.15, p: .5, d: .9 }, g: .56,
    D: { a: 'e x...........', b: 'e x........... E x.x......... q ....o...o... D ..........x.', c: 'E x.x.....x... v ......x..... q ..o.x.o.o.x. e x........... D ..........x.', d: 'm x........... D ....x....x..' },
    S: {
      A: { ch: 'Bm7 | Gmaj7 | F#m7 | Em7 | Gmaj7 | F#m7 | Bm7 | C F#7', m: "a4 f2 | g f d4 | a4 ~c'2 | b6 | ~d'4 b2 | a2 e2 c2 | d3 e f2 | e6", b: '1-----------', a: '0.1.2.3.4.3.', c: '@x-----------' },
      B: { ch: 'Em | Bm/D | C | G/B | Em | F#7 | Bm | C F#7', m: "e2 g2 b2 | d'4 b2 | =c'2 b2 g2 | d4 g2 | e2 g2 b2 | ^a4 c'2 | b3 a f2 | g3 f3", b: '1-------5---', a: '0.2.1.3.2.4.', c: '@x-----x-----' },
      C: { ch: 'Bm | Cmaj7 | Bm | Cmaj7 | Gm | D | Em | F#7', m: "z2 b2 d'2 | e'4 b2 | z2 f2 b2 | g4 e2 | z2 g2 _b2 | a4 f2 | e2 g2 b2 | ^a5 z", b: '1-----------', a: '0...2...1...', c: '@x-----------' },
      W: { ch: 'Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Bm7 | F#m7 | Em7 A | Dmaj7', m: "a4 f2 | g f d4 | a4 ~c'2 | b5 z | ~d'4 c'2 | c'2 b2 a2 | g3 f e2 | d6", b: '1-----------', a: '0.1.2.3.4.3.', c: '@x-----------' },
    },
    o: ['A d:a -bc', 'A d:b u:vibes', 'B d:c l:clar u:glh', 'C d:d l:ether A:box', 'W d:b l:bell u:flute A:harp P:glass', 'A d:c l:ether u:bell -c'],
  },
  // Belowstairs: the Haunted Hours as a limping waltz on the servants' harmonium; the broom keeps time and somebody remembers a ball
  cellar: {
    bpm: 126, bar: 12, gt: .74, sh: -2, root: 7, md: 1, sw: .6, i: { m: 'acc', c: 'bow', a: 'pizz', b: 'upr', p: 'glass' }, rev: .3, dly: [4, .26, .18], ar: 62, v: { m: .95, c: .5, a: .9, b: 1.2, p: .4, d: 1 }, g: .63,
    D: { a: 'q x........... r ....x...o...', b: 'q x.....o..... r ....x...x... k x........... v ....o...o...', c: 'k x.......x... v ....x...x... w x........... r x...x...x... q ..x...x...x.', d: 'q x........... e ....o.......' },
    S: {
      A: { ch: 'Gm | D7/F# | Gm/F | Em7b5 | Ebmaj7 | Cm | D7 | Gm', m: "d ^c d g d B | A ^G A d c ^F | B A B g f d | b2 g2 =e2 | d ^c d g d B | e d e c' g e | ^f a c' a ^f c | g .d .B G2 z", b: '1-..........', a: '....#...#...', c: '@x-----------' },
      A2: { of: 'A', m: "d ^c d g d B | A ^G A d c ^F | B d g b a g | _d'2 b2 g2 | b a b g d B | c' =b c' g e c | ^f a d' c' a ^f | g .d .B g2 z", ch: 'Gm | D7/F# | Gm/F | Edim | Ebmaj7 | Cm | D7 | Gm' },
      B: { ch: 'Cm | Gm | D7 | Gm | Cm | Gm | A7 | D7', m: "g2 e c2 e | d2 B G2 B | ^f a c' a ^f d | g4 z2 | c'2 b g e c | d2 g b2 g | =e g ^c' b g =e | ^f4 d2", b: '1-....5-....', a: '....#...#.#.', c: '@x-----------' },
      C: { ch: 'Eb | Bb/D | Cm | Bb | Ab | Eb/G | F7 | D7', m: "g3 a b2 | f3 e d2 | e3 f g2 | d4 z2 | c3 d e2 | b3 a g2 | =a2 f2 c2 | ^f2 a2 d'2", b: '1-------5-n-', a: '0.1.2.3.2.1.', c: '@x-----------' },
    },
    o: ['A d:a -cp', 'A2 d:b u:tack', 'B d:b l:clar u:pizz', 'A d:c l:tack u:acc f', 'C d:d l:box u:glh A:harp', 'C d:b l:fair u:box', 'B d:c l:acc u:clar X', 'A2 d:c l:acc u:tack f'],
  },
  // Glacier's Belly: Shiverpeak's bells in five, dripping from very high up, and a choir that has been waiting
  glacier: {
    bpm: 112, bar: 20, sh: 3, root: 6, md: 1, i: { m: 'vibes', c: 'bow', a: 'box', b: 'sub', p: 'aah' }, rev: .52, dly: [5, .4, .36], ar: 66, v: { m: 1.05, c: .55, a: .5, b: 1.15, p: .45, d: .9 }, g: .54,
    D: { a: 'D ..............x..... j x.......o...........', b: 'E x...........x....... q ....x.......o...x... j x.......o.......o... D ..................x.', c: 'E x.....x.....x....... v ........x.......x... j x.o.x.o.x.o.x.o.x.o. r ..............x..x..', d: 'm x...........x....... D ......x........x....' },
    S: {
      A: { ch: 'F#m7 | C#m7 | Dmaj7 | E | Bm7 | F#m7 | Gmaj7 | C#7sus4 C#7', m: "e a e b c'4 z2 | e g e a b4 z2 | c f c a b2 a f c2 | g4 e2 b2 z2 | d f d a b4 z2 | c' b a2 e4 z2 | b3 a f2 d2 z2 | c2 f2 g2 ^e2 z2", b: '1-----------5-----n-', a: '0...1...2...3...2...', c: '@x-------------------' },
      A2: { of: 'A', m: "e a e b c'4 z2 | e g e a b4 z2 | c f c b a2 c' b a2 | g2 b2 e'4 z2 | d' b d' f b4 z2 | c' a c' e a4 z2 | b2 a2 f2 d2 z2 | c'2 b2 g2 ^e2 z2" },
      B: { ch: 'Dmaj7 | E | F#m | C#m7 | Bm7 | F#m/A | Gmaj7 | C#7', m: "f4 a2 c'4 | b6 g4 | a2 b2 c'6 | b4 g2 e2 z2 | d4 f2 b4 | c'6 a4 | b2 a2 f2 d4 | c4 ^e2 g2 z2", b: '1-------1---5-----n-', a: '0.1.2.3.4.3.2.1.2.1.', c: '@x-----------x-------' },
      C: { ch: 'Cmaj7 | Bm7 | Am7 | Gmaj7 | Fmaj7 | Em7 | D | C#7', m: "=g4 e2 b4 | a2 f2 d2 f4 | e4 =c2 =g4 | f2 d2 B2 d4 | =c4 A2 e4 | d2 B2 =G2 B4 | d2 f2 a2 d'4 | c'4 b2 g2 z2", b: '1-------------------', a: '0.1.2.3.2.1.2.3.2.1.', c: '@x-------------------' },
      W: { ch: 'A | E/G# | F#m | C#m | D | A/C# | Bm7 | E', m: "e a e b c'4 z2 | e g e a b4 z2 | c f c a b2 a f c2 | g4 e2 b2 z2 | d f d b a4 z2 | c' b a2 e4 z2 | b3 a f2 d2 z2 | e2 g b e'2 b2 z2", b: '1-----------5-----n-', a: '0.1.2.3.2.1.2.3.2.1.', c: '@x-------------------' },
    },
    o: ['A d:a -c', 'A2 d:b u:box', 'B d:c l:glh u:vibes P:organ X', 'C d:d l:bell u:glh', 'W d:b l:box u:bell P:glass f', 'B d:c l:flute u:bell C:bow P:aah X'],
  },
  // The Null: the Throne's theme with a tooth knocked out of every bar. B is A turned upside down, note by note
  nul: {
    bpm: 116, bar: 14, pump: .4, sh: -3, root: 0, md: 1, i: { m: 'saw', c: 'choir', a: 'chip', b: 'reese', p: 'organ' }, rev: .24, dly: [5, .46, .34], ar: 60, fl: 'yzZ', v: { m: 1.15, c: .7, a: .85, b: .8, p: .4, d: .82 }, g: .54,
    D: { a: 'y x..x.x..x.x..x E x.............', b: 'E x.....x....... z ....x.....x... y x.xx.x.xx.x.xx Z .............x', c: 'E x.....x..x.... G ....x.....x... h x.x.x.x.x.x.x. y ..x..x..x..x.. z ............xx', d: 'e x............. y ...x.......x.. Z .........o....' },
    S: {
      I: { ch: 'Cm | Cm | B | B', m: 'z7 | z7 | z7 | z7', b: '1.1.1.........', a: '0..1....2..1..', p: 0 },
      A: { ch: 'Cm | Abmaj7 | Fm7 | B | Db | Dm7b5 | Eb | G7', m: "c3 d e c2 | ~g4 z f e | ~a3 g e c2 | e5 z2 | f3 g a f2 | ~c'4 z b a | g3 a g f2 | d2 g2 =b2 z", b: '1.1.8...1.5.1.', a: '0.1.2.0.1.2.1.', c: '@x-------------' },
      B: { ch: 'Fm7 | Db | Ab | E | Cm/Eb | Am7b5 | Dm7b5 | G7', m: "c3 B A c2 | F4 z G A | E3 F A c2 | A5 z2 | G3 F E G2 | C4 z D E | F3 E F G2 | =B2 F2 D2 z", b: '1.5.1...8.1.1.', a: '2.1.0.2.1.0.1.', c: '@x-------------' },
      C: { ch: 'Cm | Db | Cm | Db | Fm | B | Ab | G', m: "C3 z G F E | _D3 z A G F | C3 z c B G | A2 F2 _D3 | F2 A2 c3 | _g2 e2 =B3 | c3 B A E2 | D2 G2 =B2 d", b: '1-------------', a: '0.2.4.2.0.4.2.', c: '@x-------------' },
    },
    o: ['I d:a', 'A d:b -c', 'B d:b l:saw u:glh X', 'A d:c l:lead u:saw f', 'C d:d l:choir u:bell', 'B d:c l:saw u:lead o:12 X', 'C d:b l:ether u:chip', 'A d:d l:box u:glh -b', 'B d:c l:lead u:saw o:12 X f'], lo: 1,
  },
});

// ============================================================================
// The awakened guardians. Each fights to the old battle call (e2 B B | e f g e) and to the tune of its own land, both gone dark:
// a stampede, a breakbeat, a gale in six, doom at half speed, a waltz, a clock with a missing tooth, a winter hymn, a court without a king.
// ============================================================================
Object.assign(AUD, {
  // Bramblehorn, Rootbound: hunting horns and hoofs, the Highlands' tune at a gallop in D minor
  'boss1-8': {
    bpm: 148, pump: .2, gt: .8, sh: -1, root: 2, md: 1, i: { m: 'horn', c: 'bow', a: 'oud', b: 'bass', p: 'strg' }, rev: .22, dly: [3, .24, .13], ar: 62, fl: 'KUB', v: { m: 1.15, c: .5, a: .7, b: 1.1, p: .36, d: 1 }, g: .54,
    D: { a: 'f x..xx..xx..xx..x B x.......x....... K ....x.......x..o', b: 'k x..x..x.x..x..x. s ....x.......x..o f x.xxx.xxx.xxx.xx q ..x...x...x...x.', c: 'f x.......x....... u ..x..x....x..x.. U x.....x.x.....x. l ....x.......x...', d: 'k x...x...x...x... s ....x..o....x.xo K x.xxx.xxx.xxx.xx H ..x...x...x...x. B x.....x.........' },
    S: {
      I: { ch: 'Dm | Dm A7', m: '!D2 z !A z !d z2 | !D2 z !A z !^c z2', b: '1..11.1.1..11.1.', a: '................', p: 0 },
      A: { ch: 'Dm | Gm | Bb | C7 | Dm | Dm | Gm | A7', m: 'd2 .A .A d e f d | g2 f e d2 G2 | B2 .F .F B c d B | e2 d c G2 c2 | d2 .A .A d e f d | a2 g f e2 d2 | g2 f d B2 G2 | e2 ^c2 A2 z2', b: '1..11.1.1..11.5.', a: '0..1..2.0..1..3.', c: '@x-----x-----x---' },
      V: { ch: 'Dm | C7 | Dm | A7 | Bb | Gm | Dm/A A7 | Dm', m: "d e f a z b a2 | b a g e z d e2 | f a d' a z g f2 | e ^c e g a2 .A .A | d'2 c' b z f b2 | b a g d z g b2 | a f d f e ^c A e | d2 .d .f d2 z2", b: '1.111.118.115.n.', a: '#..#..#.#..#..#.', c: '@x-------x-------' },
      C: { ch: 'Dm | Bb | Gm | A7 | Dm | C | Bb | A7', m: "D4 A4 | B4 F4 | G4 d4 | ^c4 A4 | d4 f4 | e4 g4 | f4 b4 | a4 ^c'4", b: '1-......1.....n.', a: '0.0.1.0.2.0.1.0.', c: '@....x---....x---' },
    },
    o: ['I d:a', 'A d:a -c', 'V d:b u:oud X f', 'C d:c u:aah', 'A d:b l:reed u:horn X', 'V d:d l:brass u:lead f', 'C d:a l:brass u:horn', 'V d:b l:lead u:flute X f'], lo: 1,
  },
  // Geodon Prime: a breakbeat in a hall of glass; every hit has its echo
  'boss2-8': {
    bpm: 152, pump: .3, gt: .82, sh: 4, root: 1, md: 1, i: { m: 'bell', c: 'glh', a: 'box', b: 'reese', p: 'glass' }, rev: .34, dly: [3, .42, .34], ar: 68, fl: 'GzZ', v: { m: 1.1, c: .5, a: .7, b: 1.1, p: .4, d: 1 }, g: .51,
    D: { a: 'k x.........x..... G ....x.......x... h x.x.x.x.x.x.x.x. e ..x.....x.......', b: 'k x.x.......xx.... s ....x..o.o..x..o h xxx.xxx.xxx.xxx. e x...............', c: 'E x.....o.....o... e x..x..x.x..x..x. r ..x..x....x..x..', d: 'k x.x...x...xx..x. G ....x.......x... s .......o.o.....o H ..x...x...x...x. h x.xxx.xxx.xxx.xx' },
    S: {
      I: { ch: 'C#m | D', m: '!c z !c z !c2 z2 | !=d z !=d z !=d2 z2', b: '1.1.1...1.1.1...', a: '0.1.2.3.4.3.2.1.' },
      A: { ch: 'C#m | C#m | A | B | C#m | C#m | D | G#7', m: 'c2 .G .G c d e c | f2 e d c2 G2 | A2 .E .E A B c A | d2 c B F2 B2 | c2 .G .G c d e c | g2 f e d2 c2 | f2 =d2 A2 =d2 | d2 ^B2 G2 z2', b: '1--1..1...1-5.n.', a: '0.2.1.3.2.4.3.5.', c: '@x-------x-------' },
      V: { ch: 'C#m | C#m | A | G#7 | C#m | B | A | G#7', m: "g4 z2 c' d' | e'3 d' c'2 g2 | a4 z2 e' c' | d'6 z2 | g4 z2 c' d' | f3 g b2 d'2 | c'3 b a2 e2 | ^b2 g2 d2 z2", b: '1-..1..1..1.8.n.', a: '0123210301232103', c: '@x-------x-------' },
      C: { ch: 'C#m | B | A | G#7 | C#m | B | A | G#7', m: "e2 z e2 z g2 | d2 z f2 z b2 | c2 z e2 z a2 | g2 f2 d2 ^B2 | g2 z g2 z c'2 | f2 z f2 z b2 | e2 z e2 z a2 | ^b2 g2 d2 z2", b: '1-----1-----1---', a: '0120120101201201', c: '@x---------------' },
    },
    o: ['I d:c', 'A d:a -c', 'V d:b u:glh X', 'C d:c l:lead u:bell', 'A d:d l:lead u:bell X f', 'V d:d l:saw u:bell', 'C d:a l:bell u:box f', 'A d:b l:saw u:lead X f'], lo: 1,
  },
  // Rocstorm, the Eyewall: a gigue that will not stop turning
  'boss3-8': {
    bpm: 204, bar: 12, pump: .2, gt: .84, sh: 1, root: 4, md: 1, i: { m: 'lead', c: 'bow', a: 'tack', b: 'bass', p: 'strg' }, rev: .24, dly: [4, .24, .14], ar: 64, v: { m: 1, c: .55, a: .6, b: 1.1, p: .4, d: .95 }, g: .54,
    D: { a: 'f x..x..x.x.x. q x.xox.x.xox. m x...........', b: 'k x.....x...x. s ......x..... h x.x.x.x.x.x. f x.x.x.x.x.x.', c: 'k x...x.x...x. s ......x....o H ....x.....x. h x.x.x.x.x.x. T ..........xx', d: 'm x.....x..... j x.....o.....' },
    S: {
      I: { ch: 'Em | Em | Em | B7', m: 'e2 z4 | e2 z2 f2 | g2 z4 | f2 z2 ^d2', b: '1.1.1.1.1.1.', a: '012012012012' },
      A: { ch: 'Em | Em | C | D | Em | Em | F | B7', m: 'e2 B e f g | a2 g f e B | c2 G c d e | f2 e d A d | e2 B e f g | b2 g a f e | a2 =f c2 =f | f2 ^d B2 z', b: '1.1.1.8.1.5.', a: '0.1.2.3.2.1.', c: '@x-----x-----' },
      V: { ch: 'Em | D | G | Am | G | D | Em | B7', m: "B2 e ~g3 | a3 f2 d | ~b3 a2 g | a5 z | b2 a g2 d | f2 g a3 | g2 f e2 B | ^d5 z", b: '1.8.1.1.8.5.', a: '021021021021', c: '@x-----------' },
      E: { ch: "Em | C | D | Am | F | C | B7sus4 | B7", m: "b6 | g6 | a6 | c'6 | a6 | g6 | e6 | ^d6", b: '1-----------', a: '0.1.2.3.4.3.', c: '@x-----------' },
    },
    o: ['I d:a', 'A d:b -c X', 'V d:b l:flute u:lead', 'A d:c l:saw u:lead f', 'E d:d l:whis u:glh A:harp P:glass', 'V d:a l:bow u:flute', 'A d:c l:lead u:saw X f', 'V d:c l:saw u:flute k:2 X', 'E d:b l:horn u:flute f'], lo: 1,
  },
  // Slagmaw Unbound: doom at half speed until the crucible bursts, then everything at once
  'boss4-8': {
    bpm: 140, pump: .3, gt: .9, sh: 0, root: 4, md: 1, i: { m: 'saw', c: 'brass', a: 'chip', b: 'dist', p: 'strg' }, rev: .22, dly: [3, .24, .12], ar: 64, fl: 'GaT', v: { m: 1.45, c: .5, a: .65, b: .8, p: .44, d: .94 }, g: .47,
    D: { a: 'E x.....x......... G ........x....... a ....x.......x..x H x...x...x...x...', b: 'E x..x......x..... G ........x....... A ..x...x...x...x. h x.x.x.x.x.x.x.x. T ............x.xx', c: 'k x.xxx.x.x.xxx.x. G ....x.......x... a ..x...x...x...x. H x...x...x...x...', d: 'b x............... A x..x..x...x..x.. a ..x..x..x...x..x T ........x.x.x.xx' },
    S: {
      R: { ch: 'Em | F', m: '!E2 z E !^A2 z2 | !F2 z F !c2 z2', b: '1-1.1-..1-1.7.n.', a: '................' },
      A: { ch: 'Em | F | Em | F | C | Dm | F | B7', m: "e4 B2 B2 | c2 d2 f2 c2 | b4 g2 e2 | a4 f4 | g4 e2 c2 | f2 e2 d2 A2 | a4 g2 f2 | ^d4 ^f4", b: '1-1.1-..8-1.1.n.', a: '0..0..1.0..0..2.', c: '@x-------x-------' },
      V: { ch: 'Em | Dm6 | F | E7 | Em | Am | Dm7 | F E', m: 'E2 z E G2 F E | ~B4 z A G F | A3 G F2 ~c2 | B6 z2 | e2 z e g2 f e | ~a4 z g e c | c3 B A2 F2 | G A F2 E4', b: '1.111.111.118.n.', a: '0..1..2...0..1..', c: '@x---------------' },
      C: { ch: 'Em | Bb | Em | Bb | Am | Eb | F | B7', m: "e2 z g2 z e2 | f2 z _b2 z f2 | e2 z b2 z g2 | f2 z d2 z _B2 | a2 z c'2 z a2 | g2 z _b2 z _e2 | f2 a2 c'2 a2 | ^f2 ^d2 B2 z2", b: '1.1.1...1.1.1.n.', a: '0123210301232103' },
    },
    o: ['R d:d -a', 'A d:a X', 'V d:b l:brass u:saw', 'A d:b l:saw u:horn P:aah f', 'C d:c l:lead u:saw X', 'V d:c l:saw u:brass f', 'R d:d l:brass', 'A d:c l:brass u:lead P:aah X f'], lo: 1,
  },
  // Lady Lumen's Shadow: the Lanterns' waltz, danced by the one who cannot bear a light
  'boss5-8': {
    bpm: 178, bar: 12, pump: .2, sh: -3, root: 0, md: 1, i: { m: 'ether', c: 'bow', a: 'harp', b: 'upr', p: 'ooh' }, rev: .4, dly: [6, .36, .28], ar: 63, uw: 3000, v: { m: 1.15, c: .55, a: .75, b: 1.2, p: .45, d: 1 }, g: .56,
    D: { a: 'E x........... v ....x...x... q ..o.x.o.x.o.', b: 'k x.........x. s ....x...x... h ..x.x.x.x.x. H ........x...', c: 'k x.....x..... s ....x...x..o H ..x...x...x. h x.x.x.x.x.x. T ..........xx', d: 'm x........... e x........... D ....x...x...' },
    S: {
      A: { ch: "Cm | Fm | Eb | Ab | Ab | Gm | Cm | G7", m: "g4 e2 | f e c4 | g4 b2 | a6 | ~c'4 a2 | g2 d2 B2 | c3 d e2 | d6", b: '1-......5...', a: '....#...#...', c: '@x-----------' },
      B: { ch: 'Cm | Cm | Fm | Eb/G | Ab | Ab | Db | G7', m: "c2 G2 G2 | c d e2 c2 | f2 e d c2 | G4 B2 | A2 E2 E2 | A B c2 A2 | _d2 f2 a2 | g2 =b2 d'2", b: '1...5...8...', a: '0.1.2.3.2.1.', c: '@x-------x---' },
      C: { ch: "Ab | Fm7 | Bb7 | Eb | Ab | Fm7 | G7sus4 | G7", m: "c'4 b2 | a4 e2 | d3 f a2 | g4 b2 | c'4 e'2 | c'4 a2 | g4 c'2 | =b6", b: '1-....5-..n.', a: '0.1.2.3.4.3.', c: '@x-----x-----' },
    },
    o: ['A d:a -c', 'B d:b l:clar u:harp f', 'C d:b l:bow u:ether X', 'A d:c l:ether u:lead', 'B d:c l:lead u:clar X f', 'C d:a l:glh u:vibes', 'A d:b l:saw u:ether P:organ X', 'C d:c l:lead u:bow P:organ f'],
  },
  // The Chronarch Unwound, who has only the past left: seven ticks to a bar, and in P the Hours' tune runs backwards, bar by bar
  'boss6-8': {
    bpm: 176, bar: 14, gt: .74, sh: -2, root: 7, md: 1, i: { m: 'tack', c: 'reed', a: 'pizz', b: 'bass', p: 'organ' }, rev: .22, dly: [4, .26, .16], ar: 62, v: { m: 1.05, c: .5, a: 1, b: 1.15, p: .36, d: 1 }, g: .54,
    D: { a: 'r x...x...x..... R ..x...x...x.x. k x.......x.....', b: 'r x...x...x..... k x.....x.x..... s ....x.....x... h x.x.x.x.x.x.x.', c: 'k x...x...x..x.. s ....x.....x..o H ..x...x.....x. h x.xxx.xxx.x.xx a ........x.....', d: 'a x............. D ....x..x..x.xx r x...x...x.....' },
    S: {
      A: { ch: 'Gm | D7 | Gm | D7 | Gm | Cm | D7 | Gm', m: "d ^c d g d B G | A ^G A d c A ^F | B A B g f d B | ^f2 a2 d2 z | d ^c d g b g d | e d e g c' g e | ^f a c' a ^f d c | B2 .d .^f g2 z", b: '1...5...8.5.n.', a: '....#...#.#...', c: '@x-------x-----' },
      P: { ch: 'D7 | Gm | D7 | Gm | Gm | D7 | Cm | Gm', m: "z d2 a2 ^f2 | B d f g B A B | ^F A c d A ^G A | G B d g d ^c d | z g2 ^f d B2 | c d ^f a c' a ^f | e g c' g e d e | d g b g d ^c d", b: '1...8...5.1.n.', a: '#...#...#.#...', c: '@x-------x-----' },
      B: { ch: "Gm | Cm | Eb | F | Gm | Gm | Ab | D7", m: "g2 .d .d g a b | c'2 b a g2 e | e2 .B .B e f g | a2 g f c2 f | g2 .d .d g a b | d'2 b c' a2 g | c'2 _a2 e2 _a | a2 ^f2 d2 z", b: '1.1.5.1.8.5.n.', a: '0.1.2.3.4.2.1.', c: '@x---x---x-----' },
    },
    o: ['A d:a -cp', 'A d:b u:clar', 'B d:b l:reed u:tack X f', 'P d:c l:tack u:fair', 'B d:c l:lead u:reed X', 'P d:d l:box u:glh -b', 'A d:c l:lead u:tack X f'],
  },
  // Hoarfang the Elder, Mother of Winters: a fiddle gallop over frame drums, and a hymn older than the ice
  'boss7-8': {
    bpm: 164, pump: .2, gt: .86, sh: 2, root: 11, md: 1, i: { m: 'bow', c: 'horn', a: 'tack', b: 'bass', p: 'aah' }, rev: .34, dly: [3, .28, .18], ar: 62, fl: 'sTm', v: { m: 1.25, c: .55, a: .65, b: 1.1, p: .4, d: 1 }, g: .52,
    D: { a: 'f x..xx.x.x..xx.x. j x...x...x...x... m x...............', b: 'k x..x..x.x..x..x. s ....x.......x..o f x..xx.x.x..xx.x. j ..x...x...x...x.', c: 'm x.......x.....x. j x.x.x.x.x.x.x.x. T ............x.xx', d: 'k x...x...x...x... s ....x..o....x.xo j X.x.X.x.X.x.X.x. H ..x...x...x...x. m x...............' },
    S: {
      I: { ch: 'Bm | Bm', m: '!B2 z !f z !b2 z | !B2 z !f z !d2 z', b: '1..11.1.1..11.1.', a: '................' },
      A: { ch: 'Bm | F#m7 | G | D/A | Em | Bm | C#m7b5 | F#7', m: 'F B F c d c B F | F A F B c B A F | D G D B c B G D | A4 F2 z2 | E G E B c B G E | F B F d e d B F | g3 f e2 c2 | f2 ^A2 c2 z2', b: '1..11.1.1..15.n.', a: '#...#...#...#...', c: '@x-------x-------' },
      B: { ch: "Bm | A | G | Em | Bm | F#m7 | C | F#7", m: "b2 .f .f b c' d' b | e'2 d' c' a2 e2 | g2 .d .d g a b g | b2 a g e2 B2 | b2 .f .f b c' d' b | c'2 b a f2 e2 | g2 e2 =c2 e2 | f2 ^a2 c'2 z2", b: '1.111.118.115.n.', a: '0.1.2.1.3.1.2.1.', c: '@x---x---x---x---' },
      C: { ch: 'Bm | A | D | Bm | Em | D | G | F#7', m: "d4 B4 | e4 c4 | f6 e2 | d4 f4 | g4 e4 | a4 f4 | b6 a2 | ^a4 c'4", b: '1---------------', a: '0.0.1.0.2.0.1.0.', c: 'F2 G2 F4 | E2 A2 E4 | A2 B2 A2 G2 | F4 B4 | B2 c2 B4 | d2 c2 A4 | d2 c2 B4 | c4 ^A4' },
    },
    o: ['I d:a -p', 'A d:a -c', 'B d:b u:flute X f', 'C d:c l:horn u:aah P:organ', 'A d:b l:bow u:box X', 'B d:d l:lead u:bow f', 'C d:b l:brass u:bow X', 'A d:d l:lead u:bow o:12 f'], lo: 1,
  },
  // The Hollow Court, three faces, no king: organ, a bass that only walks down, and a dance nobody asked for
  'boss8-8': {
    bpm: 150, pump: .3, gt: .82, sh: -3, root: 0, md: 1, i: { m: 'brass', c: 'choir', a: 'chip', b: 'synb', p: 'organ' }, rev: .32, dly: [3, .3, .2], ar: 60, v: { m: 1.3, c: .6, a: .7, b: 1.05, p: .5, d: .92 }, g: .48,
    D: { a: 'k x...x...x...x... s x.oox.oox.ooxxoo m x.......x.......', b: 'k x..x..x.x..x..x. G ....x.......x... h x.x.x.x.x.x.x.x. m x...............', c: 'r x...x...x...x... R ..x...x...x...x. c ....x.......x... k x.......x.......', d: 'k x...x...x...x..x G ....x.......x..o H ..x...x...x...x. h x.xxx.xxx.xxx.xx', e: 'm x.......x.....xx b x...............' },
    S: {
      I: { ch: 'Cm | Gm/Bb | Ab | G7', m: 'c4 g4 | f2 e2 d4 | c4 A4 | G4 =B4', b: '1---1---1---1-n-', a: '0.2.4.2.0.2.4.2.' },
      A: { ch: 'Cm | Gm/Bb | Ab | G7 | Cm | Fm | Ab G | Cm', m: "c2 d2 ~g4 | f e c2 d4 | c2 e2 ~a4 | g2 f e d4 | c2 d2 ~g4 | a g f2 c'4 | c' b a2 g2 =b2 | c'6 z2", b: '1.111.111.118.5.', a: '0.1.2.1.3.1.2.1.', c: '@x-------x-------' },
      V: { ch: "Cm | Cm/Bb | Ab | Eb/G | Fm | Ab | G7sus4 | G7", m: "c3 d e2 c2 | ~g6 f e | ~a3 g e2 c2 | e4 g4 | f3 g a2 f2 | ~c'6 b a | g3 a g2 f2 | d2 g2 =b2 z2", b: '1181118111811181', a: '0123210301232103', c: '@x---x---x---x---' },
      C: { ch: 'Cm | Fm | Bb7 | Eb | Ab | Dm7b5 | G7 | Cm', m: "c e g e c' g e g | a f c f a2 .f .a | B d f d b f d f | g e B e g2 .e .g | A c e c a e c e | f d A d f2 .d .f | =B d g f =b g d' =b | c'2 .g .e c2 z2", b: '1...5...1...5.n.', a: '....#.......#...', c: '@x-------x-------' },
    },
    o: ['I d:e', 'A d:a -c', 'V d:b l:saw u:brass X f', 'C d:c l:tack u:pizz -c', 'C d:b l:lead u:tack P:aah f', 'A d:d l:saw u:choir X', 'V d:d l:lead u:saw P:aah f', 'I d:e l:horn', 'A d:d l:lead u:brass k:2 X f'], lo: 1,
  },
});

// ============================================================================
// Worlds 9-16: one fight each, built on the tune of its land (songs_worlds.js), for the captain and the guardian. No two of them step alike:
// dune 9/8 (2+2+2+3) · bog 12/8 swamp shuffle · volt broken beat at 172 · fair a waltz that bolts · ink a tango that never reaches its last note ·
// astral 5/4 (3+3+2+2) · mirror a toccata that reads the same from both ends · sun a war march (3+3+2)
// ============================================================================
Object.assign(AUD, {
  boss9: {
    bpm: 188, bar: 18, pump: .15, gt: .8, sh: -2, sig: { F: 1 }, root: 2, md: 0, pn: [0, 4, 5, 7, 10], i: { m: 'sitar', c: 'bow', a: 'oud', b: 'synb', p: 'haze' }, rev: .2, dly: [4, .24, .14], ar: 62, fl: 'KnB', v: { m: 1.05, c: .5, a: .8, b: 1.1, p: .4, d: 1 }, g: .55,
    D: { a: 'B x.......x......... K ....x.......x...x. n ..x...x...x...x... l ....x.......x.....', b: 'k x.......x......... s ....x.......x..... B x...x...x...x...x. n ..x.x.x.x.x.x.xxxx h x.x.x.x.x.x.x.x.x.', c: 'f x...x...x...x..... f ....o...o.......xx K ............x.x.x.', d: 'k x...x...x...x..... s ..x...x...x...x.x. h xxxxxxxxxxxxxxxxxx N ....x.......x...x. l x...x...x...x.....' },
    S: {
      R: { ch: 'D | D | Gm | D | Gm | D | Eb | D', m: "!d z !d z !e z !d z z | !d z !d z !f z !e z z | !g z !g z !b z !a z z | !f z !e z !d z z3 | !d' z !d' z !c' z !b z z | !a z !a z !b z !a z z | !g z !b z !e' z !b z z | !a z !f z !d z z3", b: '1.1.1.8.1.1.1.5.n.', a: '..................', p: 0 },
      A: { ch: 'D | Eb | D | Cm D | D | Eb | Cm | D', m: "d2 a g a b a g f | e2 b a b c' b a g | d'2 c' b a2 g a f | g2 f e d2 z3 | d'2 a g a b a g f | e'2 b a b c' b a g | c'2 b a g2 f g e | f2 e c d2 z3", b: '1...5...1...5...n.', a: '..#...#...#...#.#.', c: '@x-------x---------' },
      B: { ch: "Gm | D7 | Eb | D | Cm | Gm | Eb | D", m: "d'2 c' b d'2 c' b a | c'2 b a c'2 b a f | b2 a g b2 a g e | a2 g f a2 z3 | g2 f e g2 a b c' | d'2 b g d2 g b d' | b2 g e b2 a g e | f2 .d .f a2 .f .d .e", b: '1.1.8.1.1.8.1.8.n.', a: '0.1.2.1.3.2.1.2.1.', c: '@x-----------x-----' },
    },
    o: ['R d:c', 'A d:a -c', 'B d:b u:oud X f', 'R d:a l:brass u:sitar', 'A d:b l:reed u:sitar X', 'B d:d l:lead u:sitar f', 'A d:c l:oud u:flute -p', 'B d:d l:brass u:lead X f'], lo: 1,
  },
  boss10: {
    bpm: 101, bar: 12, u: 1, pump: .2, gt: .8, sh: 1, root: 9, md: 1, i: { m: 'clar', c: 'horn', a: 'mar', b: 'upr', p: 'haze' }, rev: .22, dly: [3, .26, .16], ar: 60, fl: 'KUB', v: { m: 1.35, c: .5, a: .8, b: 1.2, p: .4, d: .86 }, g: .55,
    D: { a: 'f x.....x..... K ...x.....x.. p .........x.x q x.xx.xx.xx.x', b: 'k x.....x.x... s ...x.....x.. h x.xx.xx.xx.x p ..x.....x...', c: 'B x....xx..... K ...x.....x.. u ..x..x..x.xx D x........... q x.xx.xx.xx.x', d: 'k x..x..x..x.x G ...x.....x.. H ..x..x..x..x h x.xx.xx.xx.x f x.xx.xx.xx.x', e: 'E x.x......... D .......x..x. p ....x.......' },
    S: {
      A: { ch: 'Am7 | D7 | Am7 | E7 | Am7 | D7 | F7 | E7 Am', m: "A2 c z2 c e2 ^d e3 | f2 d A3 z2 d f2 a | A2 c z2 c e2 ^d e2 a | ^g2 e B3 z2 e ^g2 b | a2 g e2 z c2 d c2 A | d2 c A2 z c2 d f2 d | =f2 ^d c2 z A2 c ^d2 c | B2 ^G B2 z A3 z3", b: '1.11..5.58.n', a: '...#.....#..', c: '@x-----x-----' },
      B: { ch: 'Am | F | D7 | E7 | Am | F | Bm7b5 E7 | Am', m: "A2 A z3 a2 a z3 | c2 c z3 c'2 c' z3 | d2 d z3 d'2 d' z3 | e2 d c2 B e2 ^g b2 d' | A2 A z3 a2 a z3 | =f2 =f z3 c'2 c' z3 | d2 =f b2 =f e2 ^g d'2 b | a2 e c2 e A3 z3", b: '1..8..1..8.n', a: '0.12.10.12.1', c: '@x-----------' },
      C: { ch: "Am | F | Dm | Am | F | G | E7 | E7", m: "e6 =f3 e3 | a6 =f6 | d6 e3 =f3 | e6 c6 | a6 c'6 | b6 g6 | ^g6 b6 | d'6 b6", b: '1-....1-...n', a: '0.1.2.3.2.1.', c: '@x-----------' },
    },
    o: ['A d:a -cp', 'A d:b u:banj X f', 'B d:c l:banj u:clar', 'A d:d l:reed u:banj X f', 'C d:e l:glh u:kal', 'B d:d l:reed u:brass X f', 'C d:b l:horn u:reed', 'A d:d l:lead u:clar X f'],
  },
  boss11: {
    bpm: 172, pump: .4, gt: .8, sh: 4, root: 1, md: 1, i: { m: 'tape', c: 'stab', a: 'chip', b: 'reese', p: 'haze' }, rev: .22, dly: [3, .36, .24], ar: 61, fl: 'GzZ', v: { m: 1.4, c: .6, a: .7, b: 1, p: .5, d: .94 }, g: .5,
    D: { a: 'k x.........x..... G ....x.......x... h x.x.x.x.x.x.x.x. y ..x..x..x..x..x.', b: 'k x.x.......x..x.. G ....x.......x... s .......o.o.....o h xxx.xxx.xxx.xxx. H ..............x.', c: 'k x...x...x...x... c ....x.......x... z ..x..x....x..x.. H ..x...x...x...x. h xxxxxxxxxxxxxxxx', d: 'E x............... e ........x....... y x..x..x.x..x..x. h ..x...x...x...x.' },
    S: {
      A: { ch: "F#m7 | G#m7 | C#m | A | Amaj7 | B | G#7 | A", m: "c3 a3 g2 | f3 d3 B2 | c3 g3 f2 | e4 z2 .e .f | g3 a2 b c'2 | b3 a2 f d2 | ^b3 d'2 ^b g2 | c'6 z2", b: '1-----1-..1--.n.', a: '0123210401232104', c: '@x..x..x.x..x..x.' },
      B: { ch: "C#m | C#m | A | B | C#m | E | F#m | G#7", m: ".c z .c .c z .c z .e | g2 .f .e z .c z2 | .A z .A .A z .A z .c | f2 .e .d z .B z2 | .c z .c .e z .c z .g | b2 .a .g z .e z .g | .a z .f .c z .f z .a | .^b z .g .d z .f .g .^b", b: '1..1..1.1..1..n.', a: '0.0.1.0.2.0.1.0.', c: '@x---------------' },
      C: { ch: "E | C#m | A | G#7 | E | B | F#m | G#7", m: "g6 f2 | e6 d2 | c6 e2 | ^B6 d2 | g4 b4 | f4 d4 | c4 f2 a2 | g6 z2", b: '1-------1---1-n-', a: '0123432101234321', c: '@x---x---x---x---' },
    },
    o: ['B d:d l:stab u:chip', 'A d:a X', 'A d:b u:lead f', 'B d:c l:stab u:chip X', 'C d:a l:saw u:tape', 'B d:b l:sq u:stab f', 'A d:c l:saw u:lead X', 'C d:b l:lead u:tape X f'], lo: 1,
  },
  boss12: {
    bpm: 214, bar: 12, pump: .15, gt: .72, sh: -3, root: 0, md: 1, i: { m: 'fair', c: 'reed', a: 'acc', b: 'bass', p: 'organ' }, rev: .2, dly: [4, .24, .14], ar: 60, fl: 'sri', v: { m: 1.1, c: .5, a: .8, b: 1.2, p: .3, d: 1.05 }, g: .65,
    D: { a: 'k x........... v ....x...x... l ....x...x...', b: 'k x........... s ....x...x... h x.x.x.x.x.x. l ....x...x... i x.....x.....', c: 'r x...x...x... R ..x...x...x. i x.....x..... p ..........x.', d: 'k x.....x..... s ....x...x..o H ..x...x...x. h x.xox.xox.xo l x...x...x...' },
    S: {
      A: { ch: "Cm | Cm | Dm7b5 | G7 | Cm | C7 | Fm | G7 | Cm | Cm | D7 | G7 | Ab | Cm/G | G7 | Cm", m: "g2 ^f g c'2 | e3 z .c' z | a2 g a d'2 | f3 z .d' z | g2 ^f g c'2 | =e2 g2 c'2 | a2 g a c'2 | =b a g f d2 | g ^f g c' g e | c =B c e g c' | ^f =e ^f =a c'2 | =b =a =b d' g2 | a g a c' e'2 | g ^f g c' e'2 | d' =b a f d =B | c2 .c' z z2", b: '1...........5...........', a: '....#...#...', c: '@x-----------' },
      B: { ch: "Ab | Ab | Eb | Eb | Bb7 | Bb7 | Eb | Eb | Ab | Adim | Eb/Bb | C7 | Fm | Bb7 | Eb | G7", m: "c4 e2 | c4 A2 | B4 e2 | g6 | A4 B2 | d4 c2 | B4 G2 | E4 z2 | c4 e2 | ^f4 e2 | e4 B2 | =e4 g2 | f4 c'2 | d4 b2 | g6 | d2 =B2 G2", b: '1...8...5...', a: '0.2.1.2.3.2.', c: '@x-----------' },
      C: { ch: "Cm | Db | Cm | Db | Bbm | C7 | Fm | G7", m: ".c' z .g z .c' z | ._d' z .a z ._d' z | .c .e .c .G .E .G | ._d .f ._d .A .F .A | .B ._d .f ._d .B .F | .=e .c .B .G .=E .G | .f .c .A .F .A .c | .=B .d .g .d .=B .G", b: '1.....1.....', a: '#...#...#...', p: 0 },
    },
    o: ['A d:a -c', 'B d:b l:whis u:fair X f', 'C d:c l:pizz u:mar', 'A d:d l:lead u:fair X', 'C d:b l:reed u:box f', 'B d:d l:brass u:lead X', 'A d:b l:acc u:chip k:2 f'],
  },
  boss13: {
    bpm: 134, pump: .1, gt: .78, sh: 2, root: 11, md: 1, i: { m: 'clar', c: 'bow', a: 'pizz', b: 'upr', p: 'strg' }, rev: .24, dly: [6, .26, .16], ar: 62, fl: 'syT', v: { m: 1.3, c: .55, a: .9, b: 1.25, p: .38, d: 1 }, g: .52,
    D: { a: 'k x.....x...x..... y x.xxx.xxx.x.xxx. s ............o.oo', b: 'k x..x..x.x..x..x. s ....x.......x.oo y x.xxx.xxx.xxx.xx l ......x.......x.', c: 'y x.xxxx.xx.xxxx.. e ..............x. r ....x.......x... w x...............', d: 'k x...x...x...x... G ....x.......x... s x..x..x.x..xx.xx y x.xxx.xxx.xxx.xx H ..x...x...x...x.' },
    S: {
      A: { ch: "Bm | G | Em | F#7 | Bm | E | G A | F#7", m: "B d f2 .e z .d .c | B d g2 .f z .e .d | e g b2 .a z .g .f | ^a2 .c' .^a f2 z2 | b a f2 .d z .e .f | b a ^g2 .e z .f .^g | B d g2 c e a2 | ^a6 z2", b: '1..5..8.1..5..n.', a: '#.....#...#.....', c: '@x-------x-------' },
      T: { ch: "Bm | Bm | Em | F#7 | F#7/E | F#7 | Bm | F#7", m: "f3 e .d z .c z | d3 c B2 F2 | g3 f .e z .d z | c6 z2 | e3 d .c z .B z | ^A2 c2 f2 e2 | d f b c' d'2 b2 | ^a6 z2", b: '1..5..8.1..5..n.', a: '#.....#...#.....', c: '@x-------x-------' },
      B: { ch: "Em | Em | A7 | D | G | C#m7b5 | F#7 | G", m: "b2 .b .b b2 a2 | g3 f e4 | a2 .a .a a2 g2 | f3 e d4 | g2 .g .g g2 f2 | e3 d c4 | f2 ^a2 c'2 e'2 | d'6 z2", b: '1..1..5.1..8..n.', a: '0..1..2.0..1..3.', c: '@x---x---x-------' },
      C: { ch: "Bm | G | Em | F#7", m: "B c d f b f d f | G B d g b g d g | E G B e g e B e | F ^A c f ^a2 z2", b: '1.....1.....5.n.', a: '....#.......#...', p: 0 },
    },
    o: ['C d:c l:pizz', 'A d:a X', 'T d:b l:acc u:clar f', 'B d:b l:bow u:clar X', 'A d:d l:tack u:lead f', 'C d:c l:mar u:pizz', 'T d:b l:bow u:acc X', 'B d:d l:lead u:bow f', 'A d:d l:saw u:clar X f'], lo: 1,
  },
  boss14: {
    bpm: 166, bar: 20, pump: .2, sh: -4, root: 5, md: 1, i: { m: 'lead', c: 'ether', a: 'harp', b: 'reese', p: 'organ' }, rev: .38, dly: [5, .36, .28], ar: 65, v: { m: 1.2, c: .55, a: .7, b: 1.05, p: .42, d: 1 }, g: .51,
    D: { a: 'E x.....x.....x....... e ............x....... h x.x.x.x.x.x.x.x.x.x.', b: 'k x.....x.....x...x... s ............x...x..o h x.x.x.x.x.x.x.x.x.x. H ....x.....x.........', c: 'k x..x..x..x..x.x.x.x. G ............x....... t ......x.....x...x.xx H ..x...x...x...x...x. h xxxxxxxxxxxxxxxxxxxx', d: 'm x...........x....... e ......x.........x...' },
    S: {
      A: { ch: "Fm | Cm7 | Eb | Ab | Db | Bbm7 | C7 | Fm", m: "c2 ~a4 g2 f2 | e6 c2 e2 | B2 ~g4 f2 e2 | c6 e2 a2 | A2 ~f4 e2 d2 | d2 ~b4 a2 f2 | g4 =e2 b4 | a3 g f2 c2 z2", b: '1..1..1.....1...5.n.', a: '0.1.2.0.1.2.3.1.2.1.', c: '@x-----------x-------' },
      B: { ch: "Ab | Eb | Db | Cm | Db | Bbm7 | Gb | C7", m: "a3 b c'2 e2 a2 | g3 a b2 e2 z2 | f3 g a2 d2 f2 | e6 z .c .e .g | a3 b d'2 f2 a2 | d'3 c' b2 a2 f2 | _g3 a b2 d'2 b2 | =e2 g2 c'2 b2 g2", b: '1.1.8.1.1.8.1.8.5.n.', a: '01230123012301232103', c: '@x-----------x-------' },
      C: { ch: "Fm | Gb | Fm | Gb | Abm | A | Bbm | C7", m: "c4 f2 a4 | _g4 d2 B2 z2 | c4 f2 c'4 | b2 _g2 d4 z2 | e4 a2 =b4 | =e4 =a2 d'4 | d'2 b2 f4 z2 | =e4 g2 c'2 z2", b: '1-------------------', a: '0.0.1.0.2.0.3.0.2.1.', c: '@x-------------------' },
    },
    o: ['A d:a -c', 'A d:b u:bell X', 'B d:c l:saw u:lead A:pluck f', 'C d:d l:ether u:glh', 'A d:c l:saw u:flute X', 'B d:b l:lead u:bell A:pluck P:aah', 'C d:c l:horn u:saw P:aah X f'],
  },
  boss15: {
    bpm: 168, pump: .15, gt: .78, sh: -2, root: 7, md: 1, i: { m: 'tack', c: 'glh', a: 'box', b: 'bass', p: 'glass' }, rev: .32, dly: [3, .32, .24], ar: 65, v: { m: 1.2, c: .55, a: .7, b: 1.2, p: .45, d: 1 }, g: .5,
    D: { a: 'k x.......x....... r ....x.......x... e ..x...x...x...x. q x.x.x.x.x.x.x.x.', b: 'k x..x..x.x..x..x. s ....x.......x..o h x.x.x.x.x.x.x.x. e ........x.......', c: 'k x...x...x...x... G ....x.......x... H ..x...x...x...x. h xxxxxxxxxxxxxxxx', d: 'e x..x..x.x..x..x. r ..x..x....x..x.. k x...............' },
    S: {
      A: { ch: "Gm | Gm | Cm | D7 | D7 | Cm | Gm | Gm", m: "g d g b d' b g b | d' c' d' b a g b g | c' e' c' g e g c e' | d ^f a c' d' c' a ^f | ^f a c' d' c' a ^f d | e' c g e g c' e' c' | g b g a b d' c' d' | b g b d' b g d g", b: '1...5...8...5...', a: '#.......#.......', c: '@x-------x-------' },
      L: { ch: "Gm7 | Eb | D7 | Gm | Gm | C7 | D7 | Gm", m: "B2 d f b2 a g | g2 b g e2 c2 | ^f2 g ^f c2 A2 | d4 z d g a | d2 g b d'2 c' b | c'2 b g =e2 g2 | a2 c' b a2 ^f2 | g6 z2", b: '1.8.1.8.1.8.5.n.', a: '0123210301232103', c: '@x-------x-------' },
      B: { ch: "Bb | F/A | Gm | Dm | Eb | Bb/D | Cm7 | D7", m: "d'3 c'/b/ f2 b2 | c'3 b/a/ f2 a2 | b3 a/g/ d2 g2 | a4 f2 d2 | g3 a/b/ e'2 b2 | d'3 c'/b/ f2 d2 | e2 g2 c'2 b2 | a2 ^f2 d2 z2", b: '1.8.5.8.1.8.5.n.', a: '0123210301232103', c: '@x-------x-------' },
      C: { ch: "Gm | Ab | Gm | Ab | Cm | Gm/Bb | Ab | D7", m: "g z d' z b z d' z | _a z e' z c' z e' z | b z g z d' z b z | c' z _a z e' z c' z | e' z c' z g z c' z | d' z b z g z b z | c' z _a z e z _a z | a z ^f z d2 z2", b: '1..1..1.1..1..n.', a: '..0...1...2...1.', c: '@x---------------' },
    },
    o: ['A d:a -c', 'L d:b u:flute X', 'A d:b l:lead u:tack f', 'C d:d l:bell u:ting', 'B d:c l:lead u:box X', 'A d:c l:tack u:lead P:aah f', 'C d:c l:saw u:bell X', 'L d:b l:bow u:tack f', 'B d:c l:flute u:lead P:aah X f'],
  },
  boss16: {
    bpm: 138, pump: .25, gt: .86, sh: 4, root: 1, md: 1, i: { m: 'horn', c: 'bow', a: 'tack', b: 'dist', p: 'choir' }, rev: .28, dly: [3, .28, .16], ar: 61, fl: 'GtT', v: { m: 1.35, c: .5, a: .6, b: .9, p: .42, d: 1 }, g: .5,
    D: { a: 'f x..x..x...x.x... T x.....x......... a ....x.......x...', b: 'k x..x..x.x..x..x. G ....x.......x... f x..xx.x.x..xx.x. H ..x...x...x...x.', c: 'm x.....x.....x... T x..x..x...x.x.xx f ....x.......x... b x...............', d: 'k x...x...x...x... G ....x.......x..o f x.xxx.xxx.xxx.xx H ..x...x...x...x. h x.x.x.x.x.x.x.x.' },
    S: {
      A: { ch: "C#m7 | F#m7 | A | B | F#m | G#m | D | G#7", m: "e3 f b4 | a g e f4 z | e3 f c'4 | b a g f4 z | a3 b c'4 | b2 g2 d2 g2 | a2 f2 =d2 f2 | ^b4 g4", b: '1..1..1.1..1..n.', a: '0..1..2...1.0...', c: '@x-------x-------' },
      B: { ch: "A | F#m | B | E | A | D#m7b5 | G#7 | C#m", m: "e'3 d' c'2 b2 | a3 g f4 | d'3 c' b2 a2 | g3 f e4 | c'3 b a2 g2 | f3 e d4 | ^b2 g2 d2 f2 | e2 d2 c2 z2", b: '1.8.1.8.1.8.5.n.', a: '0123210301232103', c: '@x-------x-------' },
      C: { ch: "C#m | D | C#m | D | F#m | G | G# | G#7", m: "c2 z c g4 | =d2 z =d a4 | e2 z e c'4 | f2 z f =d'4 | c'4 b2 a2 | =d'4 b2 =g2 | ^b4 g2 d2 | d'4 ^b2 g2", b: '1-....1-..1-..n-', a: '................', c: '@x---------------' },
    },
    o: ['C d:c -c', 'A d:a -c X', 'A d:b u:brass f', 'B d:b l:brass u:saw X', 'C d:c l:brass u:horn', 'A d:d l:saw u:brass P:aah X', 'B d:d l:lead u:brass P:aah X f'], lo: 1,
  },
});
// the captains fight to a leaner cut of the same piece: another key, another pace, another hand on the tune (every third part the guardian's own voice answers)
// stage → [song, key shift, tempo, melody, doubling voice, level, order]
for (const [id, w, tr, bpm, m, u, g, o] of [
  ['boss9-4', 9, 2, 176, 'oud', 'pizz', .56, 'Aa Ra Bb Ac Bd Rb'], ['boss10-4', 10, -2, 90, 'reed', 'mar', .62, 'Ba Ac Bb Ce Ad'], ['boss11-4', 11, 3, 160, 'sq', 'stab', .52, 'Bd Ba Ab Bc Cb Ac'],
  ['boss12-4', 12, 2, 196, 'whis', 'box', .66, 'Aa Bb Cc Ab Cb Bd'], ['boss13-4', 13, 3, 144, 'tack', 'pizz', .47, 'Cc Tb Ca Ab Bd Cd Td'], ['boss14-4', 14, -3, 152, 'bell', 'glh', .54, 'Aa Cd Bb Ac Cb'], ['boss15-4', 15, 2, 156, 'vibes', 'tack', .47, 'Aa Ab Cd Lb Bc Ac'],
]) { const S = AUD['boss' + w]; AUD[id] = { ...S, tr, bpm, g, root: (S.root + tr + 12) % 12, i: { ...S.i, m }, o: o.split(' ').map((q, k) => `${q[0]} d:${q[1]}${k % 3 === 2 ? ' l:' + S.i.m : ''}${k ? ' u:' + (k % 3 === 2 && u === S.i.m ? m : u) : ' -c'}${k % 2 ? ' f' : ' X'}`) }; }

// ============================================================================
// The last fight: Cinderless, the Fire That Forgot. The Ember tune (1 2 5 | 4 3 1 2) comes back full of holes; then Cinder reminds the fire
// of every land they ran through, two bars each on that land's own instrument (Q1-Q8 the old worlds, N1-N8 the new); and the light catches (M).
// ============================================================================
AUD['boss16-8'] = {
  bpm: 160, pump: .28, gt: .86, sh: -1, root: 2, md: 1, i: { m: 'brass', c: 'bow', a: 'tack', b: 'synb', p: 'choir' }, rev: .3, dly: [3, .3, .18], ar: 62, fl: 'GtT', v: { m: 1.35, c: .5, a: .7, b: 1.02, p: .44, d: .94 }, g: .48,
  D: {
    i: 'm x.......x.....x. b x............... f ....x..x....x.xx', a: 'k x..x..x.x..x..x. s ....x.......x..o h x.x.x.x.x.x.x.x. f x..x..x.x..x..x.', b: 'k x...x...x...x... G ....x.......x... H ..x...x...x...x. h x.xxx.xxx.xxx.xx m x.......x.......',
    c: 'k x.xx..x.x.xx..x. G ....x.......x..o h x.x.x.x.x.x.x.x. m x...............', p: 'k x.......x.x..... c ....x.......x... q ..x...x...x...x. h x.x.x.x.x.x.x.x.', n: 'k x..x..x...x..x.. s ....x..o....x..o q x.xxx.xxx.xxx.xx l ....x.......x...',
    s: 'f x..x..x.x..x..x. T x.....x.....x... G ............x... b x...............', e: 'E o.o............. e ........x.......', r: 'm x.x.x.x.xxxxxxxx s o.o.o.o.x.x.xxxx k x...x...x...x...', z: 'k x...x...x...x... G ....x.......x... j x.x.x.x.x.x.x.x. H ..x...x...x...x. h xxxxxxxxxxxxxxxx m x.......x.......',
  },
  S: {
    I: { ch: 'Dm | Dm | Bb | A7', m: 'd2 z2 a4 | z8 | f2 d2 z4 | z4 ^c2 e2', b: '1---1---1---1-n-', a: '0.2.4.2.0.2.4.2.' },
    A: { ch: 'Dm | C | Bb | A7 | Dm | Gm | Eb | A7', m: "d e a2 z a b a | g f d2 e2 c2 | d e b2 z b c' b | a2 g e ^c2 e2 | d e a2 d'2 c' b | b a g2 d'2 b2 | _e' d' b g _e2 g2 | a2 ^c'2 e'2 z2", b: '1.111.111.118.5.', a: '0.1.2.1.3.1.2.1.', c: '@x-----x-----x---' },
    B: { ch: "Bb | C | Dm | F | Bb | C | A7/C# | Dm", m: "f4 b2 d'2 | e4 c'2 g2 | a4 f2 a2 | c'4 a2 f2 | d'4 b2 f2 | c'4 d'2 e'2 | ~e'4 ^c'2 a2 | d'6 z2", b: '1.8.1.8.1.8.5.n.', a: '0123210301232103', c: '@x-------x-------' },
    S: { ch: 'Dm | Eb | Dm | Eb | Gm | Ab | A7 | A7', m: "d z z d z z a2 | _e z z _e z z b2 | d z z f z z d'2 | b z z g z z _e2 | g z z b z z d'2 | _a z z c' z z _e'2 | ^c' z z a z z e2 | a ^c' e' ^c' a g f e", b: '1..1..1...1..1n.', a: '#..#..#...#..#..', c: '@x---------------' },
    // --- what the fire forgot
    Q1: { ch: 'D | Em7', m: 'd e ^f a z =b a2 | =b a g e z d e2', b: '1-.1..5-8-.5..n-', a: '..#...#..#..#.#.' },
    Q2: { ch: 'Dm | F6', m: 'A4 z2 d e | f3 e d2 A2', b: '1..1..8...1..5n-', a: '0.2.1.3.2.1.3.2.' },
    Q3: { ch: 'F | G', m: 'c2 f2 ~a4 | =b4 g2 d2', b: '1---5---8---5---', a: '0.1.2.3.4.3.2.1.' },
    Q4: { ch: 'Dm | Dm', m: 'd2 z d f2 _e d | ~a4 z g f _e', b: '1.11.1.21.1.3.21', a: '0..1..2...0..1..' },
    Q5: { ch: 'D | A G', m: "a2 ^f2 g ^f d2 | a2 ^c'2 =b4", b: '1-----5-8---5---', a: '0.1.2.3.4.3.2.1.' },
    Q6: { ch: 'Gm | D7', m: 'd ^c d g z d B G | A ^G A d z c A ^F', b: '1...5...1...5...', a: '....#.......#...' },
    Q7: { ch: 'A | E', m: "e a e =b ^c' =b a e | e ^g e a =b a ^g e", b: '1-.1..8-1-.5..n-', a: '..#...#...#...#.' },
    Q8: { ch: 'Dm | A7', m: 'd3 e f2 d2 | ~a6 g e', b: '1181118111811181', a: '0123210301232103' },
    N1: { ch: 'D | Eb', m: 'd2 a g a2 ^f2 | _e2 b a b2 g2', b: '1.....1.....5.n.', a: '0..2..1.3..2..1.' },
    N2: { ch: 'Am7 | D7', m: 'A c z e2 ^d e z | ^f2 .d .A z2 .d .^f', b: '1-..5-1-8-..5-n-', a: '....#.......#..#' },
    N3: { ch: 'Bb | C', m: 'd3 b3 a2 | g3 e3 c2', b: '1.1.1.1.1.1.1.8.', a: '0213021302130213' },
    N4: { ch: 'F | Dm7', m: "a2 ^g a c'2 a2 | f3 z .c' .a .f z", b: '1...5...1...5.n.', a: '..#...#...#...#.' },
    N5: { ch: 'Dm | Bb', m: 'd f a2 g f2 e | d f b2 a g2 f', b: '1.....5...8...n.', a: '..#...#...#...#.' },
    N6: { ch: 'Ebmaj7 | F', m: 'd2 ~b4 a2 | f6 c2', b: '1---------------', a: '0.2.4.1.3.5.4.2.' },
    N7: { ch: 'Bb | Eb', m: 'B2 d f b2 f d | g2 b g _e2 B2', b: '1---5---8---5---', a: '0.1.2.3.4.3.2.1.' },
    N8: { ch: 'D | A7', m: 'd3 e a4 | g ^f d e4 z', b: '1-.1..5-8-.5..n-', a: '0.2.1.2.3.2.1.2.' },
    // --- one breath: the tune whole again, on a music box
    E: { ch: "Dm | C | Bb | F/A | Gm7 | Dm/F | Eb | A7sus4 A7", m: "d2 e2 a4 | g f d2 e4 | d2 f2 b4 | a g f2 c4 | d2 f2 g4 | a4 d'4 | _e'2 d' b g2 b2 | a4 ^c'4", b: '1---------------', a: '0.2.4.2.3.2.4.2.', c: '@x---------------' },
    // --- the light catches: the same tune in major
    M: { ch: "D | A/C# | Bm | F#m | G | D/F# | Em7 | A", m: "d2 e2 a4 | g ^f e2 ^c'4 | d2 ^f2 =b4 | a2 g ^f ^c4 | =b2 d'2 g2 =b2 | a2 d'2 a2 ^f2 | g2 =b2 e'4 | ^c'2 =b2 a2 ^c'2", b: '1.1.5.1.8.1.5.n.', a: '0123432101234321', c: 'z4 .D .^F A2 | z4 .A .^c e2 | z4 .=B .d ^f2 | z4 A2 ^F2 | d4 =B4 | A4 d4 | =B4 G4 | ^C2 E2 A4' },
    M2: { ch: "Bm | F#m | G | D/F# | G | A | D | D", m: "d'4 =b2 ^f2 | ^c'4 a2 ^f2 | =b2 a2 g2 =b2 | a4 ^f2 d2 | g2 =b2 d'2 =b2 | a2 ^c'2 e'4 | d'8 | z4 .a .a d'2", b: '1.1.5.1.8.1.5.n.', a: '0123432101234321', c: '=B2 d2 =B4 | ^c2 =B2 A4 | =B2 d2 G4 | A2 ^F2 A4 | d4 =B4 | ^c4 A4 | z .D .^F .A d4 | =B2 A2 ^F4' },
  },
  o: ['I d:i l:horn u:box', 'A d:a -c X', 'A d:c l:saw u:lead f', 'B d:b l:brass u:lead X',
    'Q1 d:p l:lead u:flute X', 'Q2 d:p l:bell u:glh', 'Q3 d:n l:flute u:bow', 'Q4 d:n l:brass u:saw A:chip', 'Q5 d:p l:oca u:flute A:harp', 'Q6 d:n l:tack u:reed A:pizz', 'Q7 d:p l:box u:lead A:pluck', 'Q8 d:n l:saw u:lead A:chip f',
    'M d:z l:brass u:lead A:pluck X', 'S d:s l:brass u:saw', 'A d:c l:lead u:saw X f', 'E d:e l:box u:glh A:harp B:sub P:ooh',
    'N1 d:n l:sitar u:oud X', 'N2 d:p l:clar u:mar A:banj', 'N3 d:n l:lead u:tape A:pluck', 'N4 d:p l:fair u:whis A:pizz', 'N5 d:p l:kal u:pizz A:pizz', 'N6 d:p l:ether u:bell A:harp', 'N7 d:n l:vibes u:harp A:harp', 'N8 d:r l:horn u:brass A:pluck',
    'M d:z k:2 l:lead u:brass A:pluck P:aah X', 'M2 d:z k:2 l:brass u:lead A:pluck P:aah f'], lo: 1,
};
