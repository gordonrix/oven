'use strict';

/*
 * The aligner. Anchoring is pure JS and always runs; the stages that shell out
 * to MAFFT are skipped with a message when it is not installed, so the suite
 * still passes on a machine without it.
 */

const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');

const {
  align, anchor, rotateString, rotationFor, splitPairs, countDifferences, MISSING_MAFFT
} = require('../../src/align');
const { revComp } = require('../../media/cartShared');

const hasMafft = (() => {
  try {
    execFileSync('mafft', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
const needsMafft = { skip: hasMafft ? false : 'MAFFT is not installed' };

/** Deterministic sequence: mulberry32, as used by the plasmid fixture. */
function makeSeq(len, seed) {
  let a = seed >>> 0;
  const bases = 'ACGT';
  let out = '';
  for (let i = 0; i < len; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out += bases[((t ^ (t >>> 14)) >>> 0) % 4];
  }
  return out;
}

const REF = makeSeq(900, 20260814);
const ungap = (s) => s.replace(/-/g, '');

/* ------------------------------------------------------------- anchoring -- */

test('anchors a forward read at its true offset', () => {
  const hit = anchor(REF, REF.slice(300, 700));
  assert.strictEqual(hit.strand, 1);
  assert.strictEqual(hit.offset, 300);
});

test('anchors a reverse-complemented read, reporting where its flipped form starts', () => {
  const hit = anchor(REF, revComp(REF.slice(300, 700)));
  assert.strictEqual(hit.strand, -1);
  assert.strictEqual(hit.offset, 300);
});

test('an origin-spanning read anchors to one offset, not two half-votes', () => {
  // The real failure mode: the two diagonals either side of the origin differ
  // by exactly the reference length, so without the modulo they compete and
  // the read is anchored to whichever half happens to be longer.
  for (const cut of [1, 137, 450, 899]) {
    const read = REF.slice(cut) + REF.slice(0, cut);
    const hit = anchor(REF, read, { circular: true });
    assert.strictEqual(hit.strand, 1, `cut ${cut}`);
    assert.strictEqual(hit.offset, cut, `cut ${cut} anchored to the wrong origin`);
  }
});

test('an indel is not mistaken for a wrap', () => {
  // The regression this guards: an insertion puts the larger half of the read
  // on a shifted diagonal, which wins the popular vote. Anchoring off that
  // rotated the read by the size of the indel for no reason at all.
  for (const size of [1, 3, 25]) {
    const ins = REF.slice(0, 400) + 'G'.repeat(size) + REF.slice(400);
    const hit = anchor(REF, ins, { circular: true });
    assert.strictEqual(hit.wraps, false, `${size} bp insertion read as a wrap`);
    assert.strictEqual(hit.offset, 0, `${size} bp insertion moved the reported start`);

    const del = REF.slice(0, 400) + REF.slice(400 + size);
    const dhit = anchor(REF, del, { circular: true });
    assert.strictEqual(dhit.wraps, false, `${size} bp deletion read as a wrap`);
    assert.strictEqual(dhit.offset, 0);
  }
});

test('a wrap is still detected when the read also carries an indel', () => {
  const cut = 400;
  const wrapped = REF.slice(cut) + REF.slice(0, cut);
  const withIndel = wrapped.slice(0, 200) + 'TTTTT' + wrapped.slice(200);
  const hit = anchor(REF, withIndel, { circular: true });
  assert.strictEqual(hit.wraps, true);
  assert.strictEqual(hit.offset, cut);
});

test('a linear reference does not wrap a read around the origin', () => {
  const read = REF.slice(800) + makeSeq(200, 7); // hangs off the end
  const hit = anchor(REF, read, { circular: false });
  assert.strictEqual(hit.offset, 800, 'a linear reference must report a plain diagonal');
});

test('returns null when nothing seeds', () => {
  assert.strictEqual(anchor(REF, 'ACGT'), null, 'a read shorter than k cannot anchor');
  assert.strictEqual(anchor(REF, makeSeq(400, 999)), null);
});

/* -------------------------------------------------------------- rotation -- */

test('rotation puts the base belonging at reference 0 first', () => {
  for (const cut of [1, 137, 450]) {
    const read = REF.slice(cut) + REF.slice(0, cut);
    const rot = rotationFor(read.length, cut, REF.length);
    assert.strictEqual(rotateString(read, rot), REF, `cut ${cut}`);
  }
});

test('rotating by zero is a no-op and rotation is reversible', () => {
  assert.strictEqual(rotateString(REF, 0), REF);
  assert.strictEqual(rotateString(rotateString(REF, 137), REF.length - 137), REF);
});

/* ------------------------------------------------------ MSA -> pairwise -- */

test('drops columns gapped in both rows but keeps a real insertion', () => {
  // Column 3 is gapped in both -- it exists only because some *other* read had
  // an insertion there, and keeping it would shift this pair off the
  // reference's coordinates.
  const msa = [
    { name: 'reference', sequence: 'ACG-T-A' },
    { name: 'read0', sequence: 'ACG-TGA' }
  ];
  const [pair] = splitPairs(msa);
  assert.strictEqual(pair.referenceRow, 'ACGT-A');
  assert.strictEqual(pair.readRow, 'ACGTGA');
  assert.strictEqual(ungap(pair.referenceRow), 'ACGTA');
});

test('strips the _R_ marker MAFFT puts on a sequence it flipped', () => {
  const [pair] = splitPairs([
    { name: 'reference', sequence: 'ACGT' },
    { name: '_R_read0', sequence: 'ACGT' }
  ]);
  assert.strictEqual(pair.name, 'read0');
  assert.strictEqual(pair.flipped, true);
});

/* ------------------------------------------------------------ difference -- */

test('leading and trailing gaps are missing coverage, not mismatches', () => {
  const d = countDifferences('ACGTACGT', '--GTAC--');
  assert.strictEqual(d.mismatches, 0);
  assert.strictEqual(d.compared, 4);
});

test('counts substitutions and internal gaps', () => {
  const d = countDifferences('ACGTACGT', 'ACCTA-GT');
  assert.strictEqual(d.substitutions, 1);
  assert.strictEqual(d.gaps, 1);
  assert.strictEqual(d.mismatches, 2);
});

/* ------------------------------------------------------ the whole pipeline -- */

const reference = { name: 'ref', sequence: REF, circular: true };

test('an identical read aligns with no differences', needsMafft, async () => {
  const { tracks } = await align(reference, [{ name: 'same', sequence: REF }]);
  assert.strictEqual(tracks[0].mismatches, 0);
  assert.strictEqual(tracks[0].identity, 1);
  assert.strictEqual(tracks[0].referenceRow.length, REF.length, 'no gaps should be introduced');
});

test('a single substitution is reported as exactly one', needsMafft, async () => {
  const read = REF.slice(0, 400) + (REF[400] === 'A' ? 'C' : 'A') + REF.slice(401);
  const { tracks } = await align(reference, [{ name: 'snp', sequence: read }]);
  assert.strictEqual(tracks[0].substitutions, 1);
  assert.strictEqual(tracks[0].gaps, 0);
});

test('a deletion shows as gaps, and the rows still ungap to their inputs', needsMafft, async () => {
  const read = REF.slice(0, 400) + REF.slice(403);
  const { tracks } = await align(reference, [{ name: 'del', sequence: read }]);
  const t = tracks[0];
  assert.strictEqual(t.gaps, 3);
  // The sharpest check on traceback: strip the gaps and you must get back
  // exactly what went in.
  assert.strictEqual(ungap(t.referenceRow), REF);
  assert.strictEqual(ungap(t.readRow), read);
});

test('an insertion is carried in the reference row', needsMafft, async () => {
  const read = REF.slice(0, 400) + 'GGG' + REF.slice(400);
  const { tracks } = await align(reference, [{ name: 'ins', sequence: read }]);
  assert.strictEqual(ungap(tracks[0].readRow), read);
  assert.strictEqual(ungap(tracks[0].referenceRow), REF);
});

test('a reverse-complemented read is flipped and aligns cleanly', needsMafft, async () => {
  const { tracks } = await align(reference, [{ name: 'rc', sequence: revComp(REF) }]);
  assert.strictEqual(tracks[0].strand, -1);
  assert.strictEqual(tracks[0].mismatches, 0);
});

test('an origin-spanning read aligns end to end, not in two pieces', needsMafft, async () => {
  // Without the rotation this is the 2140-mismatch case from the real data.
  const cut = 617;
  const read = REF.slice(cut) + REF.slice(0, cut);
  const { tracks } = await align(reference, [{ name: 'wrap', sequence: read }]);
  const t = tracks[0];
  assert.strictEqual(t.offset, cut);
  assert.strictEqual(t.mismatches, 0, 'a rotated read must align gap-free');
  assert.strictEqual(t.referenceRow.length, REF.length);
  /*
   * The rotation is spent by the fold, which is what finally places the read,
   * so the track reports none. The trace follows this number -- it is flipped,
   * rotated, then reordered -- and readIndex counts along the unrotated read,
   * so a rotation left here would put the trace out of step with its letters.
   */
  assert.strictEqual(t.crossesOrigin, true);
  assert.strictEqual(t.rotation, 0);
});

test('a wrapping read keeps the bases at an ambiguous join', needsMafft, async () => {
  /*
   * The bug this exists for, from four real 5 kb reads over a 10 kb plasmid.
   *
   * A wrapping read used to be rotated to start at the origin, which makes it
   * linear in its own frame but leaves it as two pieces against the reference.
   * MAFFT places those pieces, and where they meet it may choose either side
   * for any base that matches both. Here the two bases after the read's end are
   * the same as the two at its start, so the choice is free -- and the wrong
   * one leaves reference the read plainly covered looking unsequenced, at 100%
   * identity, with nothing to flag it.
   */
  // Long enough, and random enough, for the seed anchor to find the wrap.
  let ref = makeSeq(2000, 20260912);
  const from = 1500;
  const to = 499;                      // inclusive, wrapping
  // Make the join ambiguous: what follows the read equals what it starts on.
  ref = ref.slice(0, to + 1) + ref.slice(from, from + 2) + ref.slice(to + 3);
  const read = ref.slice(from) + ref.slice(0, to + 1);
  const { tracks } = await align({ name: 'ref', sequence: ref, circular: true },
    [{ name: 'wrap', sequence: read }]);
  const t = tracks[0];

  assert.strictEqual(t.mismatches, 0);
  assert.ok(t.covered, 'a wrapping read should be folded, and folding brings coverage');

  const seen = new Array(ref.length).fill(false);
  for (const [a, b] of t.covered) {
    if (a <= b) for (let i = a; i <= b; i++) seen[i] = true;
    else { for (let i = a; i < ref.length; i++) seen[i] = true; for (let i = 0; i <= b; i++) seen[i] = true; }
  }
  assert.strictEqual(seen.filter(Boolean).length, read.length,
    'the read covers exactly as many bases as it has');
  // The join itself: 300 and 301 are the read's, 100 and 101 are not.
  assert.ok(seen[from] && seen[from + 1],
    `the read starts at ${from}, so those bases are covered`);
  assert.ok(!seen[to + 1] && !seen[to + 2],
    `the read ends at ${to}, so ${to + 1} and ${to + 2} are not covered`);
});

test('a deletion spanning the origin is a gap, not a shredded read', needsMafft, async () => {
  /*
   * From four real clones of a 4,130 bp plasmid, each read 1,186 bp.
   *
   * The clone is missing an arc that crosses the origin, so it joins two
   * reference stretches whose order is reversed on a linear reference. No
   * arrangement of gaps can say that, and MAFFT does not give up -- it shreds
   * the read instead. The real one came back in eight pieces spread over 2 kb
   * at 91% identity with 935 gaps, none of which was true.
   *
   * Neither of the other two origin cases fires here: the read itself does not
   * cross the origin and does not run off the end. Only the deletion wraps.
   */
  const ref = makeSeq(2000, 5150);
  // The clone keeps 1500-1699 and 200-799; everything else is gone, and what
  // is gone spans the origin.
  const read = ref.slice(1500, 1700) + ref.slice(200, 800);
  const { tracks } = await align({ name: 'ref', sequence: ref, circular: true },
    [{ name: 'deleted', sequence: read }]);
  const t = tracks[0];

  assert.ok(t.covered, 'the read should be folded, and folding brings coverage');
  assert.strictEqual(t.substitutions, 0, 'every base of the read matches somewhere');

  // In one piece each side of the join, not scattered.
  assert.strictEqual(t.covered.length, 2,
    `expected two covered stretches, got ${JSON.stringify(t.covered)}`);

  const seen = new Array(ref.length).fill(false);
  for (const [a, b] of t.covered) {
    if (a <= b) for (let i = a; i <= b; i++) seen[i] = true;
    else { for (let i = a; i < ref.length; i++) seen[i] = true; for (let i = 0; i <= b; i++) seen[i] = true; }
  }
  assert.strictEqual(seen.filter(Boolean).length, read.length,
    'the read covers exactly as many bases as it has');

  /*
   * And the two absences are told apart, which is the whole point: what the
   * clone has lost is a deletion, and what the read simply stopped short of is
   * not. Drawn the same way they would say opposite things.
   */
  assert.ok(t.deleted && t.deleted.length, 'the missing arc should be a deletion');
  const [from, to] = t.deleted[0];
  assert.ok(from > to, `the deletion should wrap the origin, got ${from}..${to}`);

  /*
   * The deletion is what the read read straight through and did not find --
   * between 1699 and 200 going forward, which is 500 bases. It is NOT
   * everything uncovered: the other 700, from 800 up to 1499, is reference
   * this read simply stopped short of. Marking that as lost would report a
   * deletion the clone does not have.
   */
  const deletedLength = ref.length - from + to + 1;
  assert.strictEqual(deletedLength, 500,
    `the deletion should be the 500 between the read's two ends, got ${deletedLength}`);
  assert.strictEqual(seen.filter(Boolean).length + deletedLength, 1300);
  assert.strictEqual(ref.length - seen.filter(Boolean).length - deletedLength, 700,
    'the rest is reference the read never reached, and is neither');
});

test('several reads align in one call and keep their order', needsMafft, async () => {
  const snp = REF.slice(0, 100) + (REF[100] === 'A' ? 'C' : 'A') + REF.slice(101);
  const { tracks } = await align(reference, [
    { name: 'a', sequence: REF },
    { name: 'b', sequence: snp },
    { name: 'c', sequence: REF.slice(300) + REF.slice(0, 300) }
  ]);
  assert.deepStrictEqual(tracks.map((t) => t.name), ['a', 'b', 'c']);
  assert.deepStrictEqual(tracks.map((t) => t.mismatches), [0, 1, 0]);
});

test('a missing MAFFT is reported as something the user can act on', async () => {
  await assert.rejects(
    () => align(reference, [{ name: 'x', sequence: REF }], { mafftPath: 'mafft-does-not-exist' }),
    (err) => {
      assert.strictEqual(err.message, MISSING_MAFFT);
      assert.match(err.message, /brew install mafft|conda install/);
      return true;
    }
  );
});

/*
 * A read that wraps the origin covers an arc crossing 0, so against a reference
 * drawn from 0 its two halves land at opposite ends and the arc it never saw
 * sits between them. That is absence of coverage, exactly like the leading and
 * trailing gaps already discounted -- but it is interior, so it was counted as
 * a deletion and the read came back red.
 *
 * No rotation fixes it: the uncovered arc is in the middle whichever base is
 * called first. Rotating only helps a read that covers the whole plasmid.
 *
 * Found on a real 3076 bp read of a 3889 bp plasmid overhanging the origin by
 * 126 bp: 0 substitutions, 100% identity, reported as a mismatch.
 */
/*
 * The wrap itself has to be detected first, and that test used to scale with
 * the read: the second diagonal needed 5% of the read's seeds. The tail past
 * the origin is however long the overhang happens to be, which has nothing to
 * do with read length -- 126 bp of a 3076 bp read put 22 seeds on the wrap
 * diagonal where 30 were demanded, so the wrap was missed entirely.
 */
test('a short wrap is detected however long the read is', () => {
  // Deterministic and non-repetitive: a repeated motif would make k-mers
  // ambiguous and send seeds to the wrong diagonal, which is a property of the
  // fixture rather than of the code under test.
  let seed = 7;
  const ref = Array.from({ length: 400 }, () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    // High bits: an LCG's low bits are strongly periodic, which would make
    // the sequence repeat and the k-mers ambiguous.
    return 'ACGT'[(seed >>> 16) % 4];
  }).join('');
  // Starts most of the way in and runs 40 bp past the origin: a short wrap on
  // a long read, which is exactly what the proportional rule could not see.
  const from = 340;
  const read = ref.slice(from) + ref.slice(0, 40);
  const hit = anchor(ref, read, { k: 12, circular: true });
  assert.ok(hit, 'the read should anchor at all');
  assert.strictEqual(hit.wraps, true, 'the overhang past the origin is a wrap');
  assert.strictEqual(hit.offset, from);
});

test('a wrapping read is not charged for the arc it never covered', () => {
  const ref = 'AAAACCCCGGGGTTTT';

  const wrapped = countDifferences(ref, 'AAAA--------TTTT', { wraps: true });
  assert.strictEqual(wrapped.gaps, 0, 'the uncovered arc is coverage, not a deletion');
  assert.strictEqual(wrapped.substitutions, 0);
  assert.strictEqual(wrapped.compared, 8);

  // The identical shape from a read that does not wrap is a real 8 bp deletion.
  const deletion = countDifferences(ref, 'AAAA--------TTTT');
  assert.strictEqual(deletion.gaps, 8);
});

test('a wrapping read still reports its real differences', () => {
  // Only the longest run is coverage; a separate deletion stays counted.
  const alsoDeleted = countDifferences(
    'AAAACCCCGGGGTTTTAAAA', 'AAAA--------TT-TAAAA', { wraps: true });
  assert.strictEqual(alsoDeleted.gaps, 1);

  const substituted = countDifferences(
    'AAAACCCCGGGGTTTT', 'AAAG--------TTTT', { wraps: true });
  assert.strictEqual(substituted.substitutions, 1);
  assert.strictEqual(substituted.gaps, 0);
});

/* ------------------------------------------------------------- proteins -- */

const { mafftArgsFor } = require('../../src/align');

/** Deterministic protein, mulberry32 over the twenty residues. */
function makeProtein(len, seed) {
  let a = seed >>> 0;
  const residues = 'ACDEFGHIKLMNPQRSTVWY';
  let out = '';
  for (let i = 0; i < len; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out += residues[((t ^ (t >>> 14)) >>> 0) % 20];
  }
  return out;
}

const PREF = makeProtein(300, 20261002);
const protein = (name, sequence) => ({ name, sequence });
const proteinRef = { name: 'enzyme', sequence: PREF, molecule: 'protein' };
const swap = (seq, at) => seq.slice(0, at) + (seq[at] === 'A' ? 'G' : 'A') + seq.slice(at + 1);

test('MAFFT is told a protein is a protein, after anything the user said', () => {
  // MAFFT obeys whichever of --nuc and --amino it reads last.
  const args = mafftArgsFor({ mafftArgs: '--nuc --localpair --maxiterate 1000', molecule: 'protein' });
  assert.ok(!args.includes('--nuc'));
  assert.ok(!args.includes('--adjustdirection'), 'a protein has no direction to adjust');
  assert.ok(args.indexOf('--amino') > args.indexOf('1000'));
  assert.ok(args.includes('--anysymbol'));
  assert.deepStrictEqual(args.slice(0, 3), ['--localpair', '--maxiterate', '1000']);
});

test('DNA keeps its MAFFT arguments exactly', () => {
  assert.deepStrictEqual(mafftArgsFor({ mafftArgs: '--auto' }),
    ['--auto', '--adjustdirection', '--preservecase', '--quiet', '-']);
});

test('an identical protein has no differences', needsMafft, async () => {
  const { tracks, molecule } = await align(proteinRef, [protein('same', PREF)]);
  assert.strictEqual(molecule, 'protein');
  assert.strictEqual(tracks[0].mismatches, 0);
  assert.strictEqual(tracks[0].compared, PREF.length);
});

test('one substituted residue is one difference', needsMafft, async () => {
  const { tracks } = await align(proteinRef, [protein('sub', swap(PREF, 150))]);
  assert.strictEqual(tracks[0].substitutions, 1);
  assert.strictEqual(tracks[0].gaps, 0);
});

test('a deletion is counted as gaps and every residue survives', needsMafft, async () => {
  const del = PREF.slice(0, 120) + PREF.slice(123);
  const { tracks, msa } = await align(proteinRef, [protein('del', del)]);
  assert.strictEqual(tracks[0].gaps, 3);
  assert.strictEqual(tracks[0].substitutions, 0);
  // Nothing lost or reordered on the way through MAFFT.
  assert.strictEqual(ungap(msa.rows[0].sequence), del);
  assert.strictEqual(ungap(msa.reference), PREF);
});

test('a protein running past the end is not folded onto its start', needsMafft, async () => {
  /*
   * For a plasmid, a read past the end has crossed the origin and belongs at
   * the start. A protein has two ends, and a C-terminal tag is just extra
   * residues -- folding it would put the tag on the N-terminus.
   */
  const tagged = PREF.slice(200) + 'GGGSGGGSHHHHHH';
  const { tracks } = await align(proteinRef, [protein('tagged', tagged)]);
  const t = tracks[0];
  assert.strictEqual(t.crossesOrigin, false);
  assert.strictEqual(t.covered, null);
  assert.strictEqual(t.sequence, tagged);
  assert.strictEqual(ungap(t.readRow), tagged);
});

test('every protein track is forward and unrotated', needsMafft, async () => {
  // Including one whose reverse would have seeded: a protein is never flipped.
  const reversed = PREF.split('').reverse().join('');
  const { tracks } = await align(proteinRef, [
    protein('a', PREF.slice(0, 200)), protein('b', reversed.slice(0, 120))
  ]);
  for (const t of tracks) {
    assert.strictEqual(t.strand, 1);
    assert.strictEqual(t.rotation, 0);
    assert.strictEqual(t.readIndex, null);
  }
});

/* ------------------------------------------------- short and badly placed -- */

const SREF = makeSeq(6000, 20261005);
const mutate = (seq, positions) => positions.reduce(
  (s, at) => s.slice(0, at) + (s[at] === 'A' ? 'C' : 'A') + s.slice(at + 1), seq);

/** The reference positions a track's bases landed on, as [first, last]. */
const span = (refRow, row) => {
  let at = -1, first = -1, last = -1;
  for (let c = 0; c < refRow.length; c++) {
    if (refRow[c] !== '-') at++;
    if (row[c] !== '-' && refRow[c] !== '-') { if (first < 0) first = at; last = at; }
  }
  return [first, last];
};

test('a short read with two differences still anchors, on the right strand', () => {
  /*
   * Exact 20-mer seeds need a perfect match, so this used to return null and
   * leave the strand to MAFFT's guess. Shorter seeds find it -- when the two
   * differences leave a clean stretch at least half the read long. Spaced to
   * cut every such stretch, as in the next test, anchoring cannot help, and
   * the pairwise second look is what places the read.
   */
  const primer = revComp(mutate(SREF.slice(4000, 4020), [2, 17]));
  const hit = anchor(SREF, primer);
  assert.ok(hit, 'a near-exact 20-mer should anchor');
  assert.strictEqual(hit.strand, -1);
  assert.strictEqual(hit.offset, 4000);
});

test('a short read lands where it belongs, whatever it is aligned alongside', needsMafft, async () => {
  /*
   * The bug: a 20-mer that lands exactly right on its own was split across two
   * places with fourteen substitutions once long reads were aligned with it.
   * Placement now matches the read aligned alone. The differences are spaced so
   * that no seed of half the read survives them: anchoring cannot orient this
   * one, so it is the pairwise look, and the flip it records, doing the work.
   */
  const primer = revComp(mutate(SREF.slice(4000, 4020), [5, 15]));
  const reference = { name: 'ref', sequence: SREF, circular: true };

  const alone = await align(reference, [{ name: 'primer', sequence: primer }]);
  const withOthers = await align(reference, [
    { name: 'long-a', sequence: SREF.slice(500, 1700) },
    { name: 'long-b', sequence: revComp(SREF.slice(3000, 4200)) },
    { name: 'primer', sequence: primer }
  ]);
  const a = alone.tracks[0];
  const w = withOthers.tracks[2];
  assert.deepStrictEqual(span(alone.msa.reference, alone.msa.rows[0].sequence), [4000, 4019]);
  assert.deepStrictEqual(
    span(withOthers.msa.reference, withOthers.msa.rows[2].sequence), [4000, 4019]);
  assert.strictEqual(w.strand, -1);
  assert.strictEqual(w.substitutions, a.substitutions);
  assert.strictEqual(w.substitutions, 2);
});

test('a clone with a real insertion keeps it in view', needsMafft, async () => {
  /*
   * A read placed badly gets a second, pairwise look, and the pairwise result
   * drops insertions. So it must win only when strictly better: on a tie the
   * insertion the clone really has would vanish from the row.
   */
  const insert = makeSeq(30, 77);
  const clone = SREF.slice(1000, 1600) + insert + SREF.slice(1600, 2200);
  const { tracks, msa } = await align({ name: 'ref', sequence: SREF, circular: true },
    [{ name: 'clone', sequence: clone }]);
  assert.strictEqual(tracks[0].crossesOrigin, false, 'an ordinary clone should not be folded');
  assert.strictEqual(ungap(msa.rows[0].sequence), clone, 'every inserted base still in the row');
});

test('a read MAFFT turns round is drawn with the bases it was aligned as', needsMafft, async () => {
  // Too short and too different to anchor, so MAFFT is left to orient it.
  const fragment = revComp(mutate(SREF.slice(2500, 2516), [3, 8, 12]));
  const { tracks, msa } = await align({ name: 'ref', sequence: SREF, circular: true },
    [{ name: 'fragment', sequence: fragment }]);
  const t = tracks[0];
  const shown = t.columnOrderSequence || t.sequence;
  assert.strictEqual(ungap(t.crossesOrigin ? t.readRow : msa.rows[0].sequence).length, shown.length);
  if (!t.crossesOrigin) assert.strictEqual(ungap(msa.rows[0].sequence), shown);
});

/* ------------------------------------------- novel ends, impossible folds -- */

const { foldTraversal } = require('../../src/align');
const NREF = makeSeq(4000, 20261008);
const novel = (n, seed) => makeSeq(n, seed);

/** Where a read's bases went: reference runs, and how many were inserted. */
function placement(refRow, row) {
  let at = -1, inserted = 0;
  const runs = [];
  for (let c = 0; c < refRow.length; c++) {
    if (refRow[c] !== '-') at++;
    if (row[c] === '-') continue;
    if (refRow[c] === '-') { inserted++; continue; }
    const last = runs[runs.length - 1];
    if (last && at === last[1] + 1) last[1] = at; else runs.push([at, at]);
  }
  return { runs, inserted };
}

test('a fold that goes round the plasmid more than once is impossible', () => {
  // The GR6 clones: a 2,132 bp deletion across the origin -- one read, once round.
  assert.strictEqual(foldTraversal({ covered: [[1496, 2212], [3025, 3493]], deleted: [[3494, 1495]] }, 4130), 3318);
  // Three chance matches stitched together: past one turn, so not a read.
  assert.ok(foldTraversal({
    covered: [[1157, 1175], [2780, 2814], [3207, 3216]], deleted: [[2815, 1156], [1176, 3206]]
  }, 4160) > 4160);
});

test('a read with a novel end shows it as an insertion beside the part that matches', needsMafft, async () => {
  /*
   * The bug: an insert with 29 bases the map does not have came back as its
   * matching 35 plus the other 29 strewn 82 bp further on at chance identity
   * -- and, worse, folded into three pieces whose "deletions" ran back over
   * the part that matched, so even that was drawn red.
   */
  const read = NREF.slice(1000, 1035) + novel(29, 99);
  const { tracks, msa } = await align({ name: 'ref', sequence: NREF, circular: true }, [{ name: 'insert', sequence: read }]);
  const where = placement(msa.reference, msa.rows[0].sequence);
  assert.strictEqual(tracks[0].crossesOrigin, false);
  assert.deepStrictEqual(where.runs, [[1000, 1034]], 'matched once, where it belongs');
  assert.strictEqual(where.inserted, 29, 'and the novel bases inserted beside it');
  assert.strictEqual(ungap(msa.rows[0].sequence), read, 'every base still there, in order');
  assert.strictEqual(tracks[0].substitutions, 0);
});

test("a primer's 5' tail shows as an insertion before where it anneals", needsMafft, async () => {
  const primer = novel(18, 7) + NREF.slice(2000, 2024);
  const { msa } = await align({ name: 'ref', sequence: NREF, circular: true }, [{ name: 'primer', sequence: primer }]);
  const where = placement(msa.reference, msa.rows[0].sequence);
  /*
   * One placement, where it anneals, and the tail inserted beside it -- not
   * strewn 400 bp away. A tail base or two may sit just upstream, where a base
   * of it happens to equal the reference: as good an alignment base for base,
   * and nothing an aligner could tell apart.
   */
  assert.strictEqual(where.runs.length, 1, `one placement, got ${JSON.stringify(where.runs)}`);
  const [from, to] = where.runs[0];
  assert.ok(from <= 2000 && from >= 1996 && to === 2023, `anneals at 2000-2023, got ${from}-${to}`);
  assert.strictEqual(where.inserted + (to - from + 1), primer.length);
  assert.ok(where.inserted >= 14);
});

test('a real deletion keeps its far block, because that block matches', needsMafft, async () => {
  const clone = NREF.slice(500, 900) + NREF.slice(1200, 1600);   // 300 bp deleted
  const { tracks, msa } = await align({ name: 'ref', sequence: NREF, circular: true }, [{ name: 'clone', sequence: clone }]);
  const where = placement(msa.reference, msa.rows[0].sequence);
  assert.deepStrictEqual(where.runs, [[500, 899], [1200, 1599]]);
  assert.strictEqual(where.inserted, 0);
  assert.strictEqual(tracks[0].gaps, 300);
});

test('pieces that would need more than one turn are not stitched into a fold', needsMafft, async () => {
  /*
   * Three pieces, each long enough to be no accident, in an order no single
   * read could have: 1000 on to 500 is round past the origin, and on again to
   * 1500 goes past the first piece a second time. Folding would draw it as two
   * deletions overlapping the very stretch that matched.
   */
  const chimera = NREF.slice(1000, 1035) + NREF.slice(500, 530) + NREF.slice(1500, 1530);
  const { tracks } = await align({ name: 'ref', sequence: NREF, circular: true }, [{ name: 'chimera', sequence: chimera }]);
  assert.strictEqual(tracks[0].crossesOrigin, false);
});

/* ------------------------------------- protein reads, placed one by one -- */

const { mergeIntoShared } = require('../../src/align');

test('a read moved into the shared columns keeps its insertions and leaves the rest alone', () => {
  // Reference ACDEF; another read already has an insertion (X) after C.
  const rows = [
    { name: 'reference', sequence: 'AC-DEF' },
    { name: 'other', sequence: 'ACXDEF' },
    { name: 'moved', sequence: '---DEF' }
  ];
  // The moved read, aligned on its own: AC, then two inserted (YZ), then DE.
  const merged = mergeIntoShared(rows, 2, 'AC--DEF', 'ACYZDE-');
  const width = merged[0].sequence.length;
  assert.ok(merged.every((r) => r.sequence.length === width), 'every row the same width');
  assert.strictEqual(ungap(merged[0].sequence), 'ACDEF');
  assert.strictEqual(ungap(merged[1].sequence), 'ACXDEF', 'the other read is untouched');
  assert.strictEqual(ungap(merged[2].sequence), 'ACYZDE', 'the moved read, insertions included');
  // The two inserted residues share the slot after C with the other read's X.
  const slot = merged.map((r) => r.sequence.slice(2, 4));
  assert.deepStrictEqual(slot, ['--', 'X-', 'YZ']);
});

/** Two related domains with a linker between, and variants of each. */
function twoDomains(differences) {
  const A = makeProtein(58, 11);
  const B = [...Array(differences).keys()].reduce((x, i) => {
    const at = Math.floor((i * 58) / differences) + 1;
    return x.slice(0, at) + (x[at] === 'A' ? 'G' : 'A') + x.slice(at + 1);
  }, A);
  const swap2 = (s, a, b) => [a, b].reduce((x, at) => x.slice(0, at) + (x[at] === 'A' ? 'G' : 'A') + x.slice(at + 1), s);
  return {
    reference: { name: 'library', sequence: A + makeProtein(21, 12) + B, molecule: 'protein' },
    reads: [
      { name: 'A1', sequence: swap2(A, 5, 20) }, { name: 'A2', sequence: swap2(A, 33, 44) },
      { name: 'B1', sequence: swap2(B, 7, 15) }, { name: 'B2', sequence: swap2(B, 25, 31) },
      { name: 'B3', sequence: swap2(B, 40, 50) }, { name: 'B4', sequence: swap2(B, 9, 53) }
    ]
  };
}

for (const differences of [12, 20]) {
  test(`variants of two related domains each land on their own (${differences} of 58 differ)`, needsMafft, async () => {
    /*
     * The bug: aligned together, MAFFT stacks reads that resemble each other
     * into the same columns, so variants of one domain were carried onto the
     * other -- or, with closer domains, cut in two across both. Each read must
     * land where it lands aligned on its own.
     */
    const { reference, reads } = twoDomains(differences);
    const { tracks, msa } = await align(reference, reads);
    tracks.forEach((t, i) => {
      const [from, to] = span(msa.reference, msa.rows[i].sequence);
      const want = reads[i].name.startsWith('A') ? [0, 57] : [79, 136];
      assert.deepStrictEqual([from, to], want, `${reads[i].name} landed at ${from}-${to}`);
      assert.strictEqual(t.gaps, 0, `${reads[i].name} should not be cut in two`);
      assert.strictEqual(t.substitutions, 2);
      assert.strictEqual(ungap(msa.rows[i].sequence), reads[i].sequence, 'every residue kept');
    });
  });
}

/* ------------------------------- folded reads with insertions ------------ */

const { alignmentVerdict } = require('../../media/cartShared');

test('a folded read spanning the origin keeps a +GACC insertion in view and in its verdict', needsMafft, async () => {
  /*
   * Regression test for pBT0-191 + 009_A9_cloneE_pBT0-191: an 878 bp read
   * spanning the circular origin of a 1686 bp plasmid with a 4 bp +GACC
   * insertion 31 bp past the origin. Folding used to drop insertions, leaving
   * the alignment showing 100% match with 4 skipped indices in IDX.
   */
  const head = 'TGGCATTGTTGCTAATACCTATAGGCTGTGAGACCAGACCAATAAAAAAC';
  const ref = head + makeSeq(1686 - head.length, 20261201);
  const read = ref.slice(888) + ref.slice(0, 31) + 'GACC' + ref.slice(31, 76);

  const { tracks, msa } = await align(
    { name: 'pBT0-191', sequence: ref, circular: true },
    [{ name: '009_A9_cloneE_pBT0-191', sequence: read }]
  );
  const t = tracks[0];

  assert.strictEqual(t.crossesOrigin, true, 'read crosses origin and is folded');
  assert.strictEqual(msa.reference.length, ref.length + 4, '4 gap columns opened in the reference');
  assert.strictEqual(ungap(msa.reference), ref);
  assert.strictEqual(ungap(msa.rows[0].sequence).length, read.length, 'no read bases dropped');
  assert.strictEqual(t.columnOrderSequence, ungap(msa.rows[0].sequence));
  assert.strictEqual(t.readIndex.length, read.length, 'every read base indexed with no gaps in IDX');
  assert.deepStrictEqual(
    t.readIndex.slice().sort((a, b) => a - b),
    [...Array(read.length).keys()]
  );

  // The 4 reference-gap columns carry the +GACC insertion.
  let inserted = '';
  for (let c = 0; c < msa.reference.length; c++) {
    if (msa.reference[c] === '-') inserted += msa.rows[0].sequence[c];
  }
  assert.strictEqual(inserted, 'GACC');

  assert.strictEqual(t.substitutions, 0);
  assert.strictEqual(t.gaps, 4, 'the 4 inserted bases count as gaps');
  assert.strictEqual(t.mismatches, 4);
  assert.strictEqual(t.compared, 874);
  assert.strictEqual(alignmentVerdict(t, ref.length), 'mismatch');
});

test('folded and unfolded reads with insertions share one MSA without cross-charging gaps', needsMafft, async () => {
  const ref = makeSeq(1200, 20261202);
  const foldedWithIns = ref.slice(950) + ref.slice(0, 40) + 'GACC' + ref.slice(40, 200);
  const ordinaryWithIns = ref.slice(400, 500) + 'TTTTT' + ref.slice(500, 750);
  const ordinaryClean = ref.slice(300, 800);

  const { tracks, msa } = await align(
    { name: 'ref', sequence: ref, circular: true },
    [
      { name: 'folded-ins', sequence: foldedWithIns },
      { name: 'ordinary-ins', sequence: ordinaryWithIns },
      { name: 'clean', sequence: ordinaryClean }
    ]
  );

  const width = msa.reference.length;
  assert.ok(msa.rows.every((r) => r.sequence.length === width), 'every row shares one width');
  assert.strictEqual(ungap(msa.reference), ref);
  assert.strictEqual(tracks[0].crossesOrigin, true);
  assert.strictEqual(ungap(msa.rows[0].sequence).length, foldedWithIns.length);
  assert.strictEqual(ungap(msa.rows[1].sequence), ordinaryWithIns);
  assert.strictEqual(ungap(msa.rows[2].sequence), ordinaryClean);

  assert.strictEqual(tracks[0].gaps, 4);
  assert.strictEqual(tracks[0].mismatches, 4);
  assert.strictEqual(tracks[1].gaps, 5);
  assert.strictEqual(tracks[1].mismatches, 5);
  assert.strictEqual(tracks[2].gaps, 0);
  assert.strictEqual(tracks[2].mismatches, 0);
});
