# Change Log

All notable changes to the "openvectoreditor" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## 1.60.3

**Insertions in reads that cross the origin are no longer dropped.** Folding a circular read
back onto one turn used to map each base onto a single reference coordinate and discard any
base sitting on a gap in the reference, so a real insertion in an origin-spanning read
disappeared from the alignment, its chromatogram, and its verdict — showing as a clean match
with skipped indices in `IDX`. Folded reads now keep their insertions as gapped columns in
the shared alignment, count them as gaps/mismatches, highlight them in the track and minimap,
and keep traces and axis numbering in step across the inserted bases. Reopening an older
`.sto` file whose `IDX` skipped inserted bases recovers them into the alignment whenever the
read's source sequence is available.

## 1.60.2

**Reads dragged in from Finder keep their traces.** Finder gives VS Code a file's contents
and never its path, so a read dragged or pasted in from Finder was saved with its bases and
nothing to reopen it from, and came back without its chromatogram. Saving now looks for the
file below the folder being saved to, the folder above it and the workspace, and takes one
only if its bytes are exactly the ones added; an experiment's `alignments/` beside its
`sequencing/` folder is found. Reopening does the same for alignments saved without their
files, checking each candidate against the saved row, so those get their traces back too.

## 1.60.1

**A read with sequence the map does not have is shown as an insertion.** A 64-base read
carried the 30-base insert from its map plus 24 extra bases. It came back folded into three
pieces 1.6 kb apart, and the whole read and its verdict were red, the matching part included.
Two things were wrong.

Folding stitched short chance matches into "deletions" that went round the plasmid more than
once, the second running back over the stretch that matched, so that stretch was drawn as
deleted. A fold is now refused unless a single read could have produced it: its pieces and
deletions together must stay within one turn. A real deletion, even across the origin, does.

Under the fold was MAFFT's own answer, which was no better. A read end that is not in the
reference, such as a clone's insert or a primer's 5′ tail, still has to go somewhere, so MAFFT
parks it wherever it half-matches across a long gap. No MAFFT strategy does otherwise. Such an
end is now laid down as an insertion beside the part that matches, when it is no better than
chance. A block of a read keeps its place only if it matches more than chance would explain
(matches less two per mismatch, at least 12), which a real deletion's far block does. Here the
read now matches 35 bases at its insert and shows the other 29 inserted after them.

**View settings stay as you left them.** Open Vector Editor keeps View menu choices only for
the file they were made in. Every file opened, and every tab VS Code put back after a restart,
started again from its defaults, so Amino Acid Numbers, off by default, was off again
everywhere. The settings for how a sequence is drawn are now remembered from one file to the
next, the way the cut-site filter already is, and applied before the first render: Amino Acid
Numbers, Axis, Axis Numbers, ORFs, ORF Translations, CDS Feature Translations, Reverse
Sequence, 5′ 3′ Hints, DNA Colors, and labels for features, parts, primers and cut sites. What
a file holds stays per file — features, parts, primers, cut sites and its own translations —
so hiding one to see past it never makes it look absent in the next file. Proteins are left
out, since their view numbers residues itself.

**Find with mismatches.** The Find bar (Cmd+F) has a **Mismatches** box, 0 by default.
Above 0 a hit may differ from the search in up to that many letters: on both strands, across
the origin, in the translation when searching amino acids, and with Ambiguous codes still
counting as matches. At 0 Find is exactly what it was.

**DNA and AA in one click.** Searching the bases or the translation is two buttons on the Find
bar, always in view, instead of a dropdown in the wrench menu. The search box is wider so the
new controls do not crowd the text.

**Protein reads land on the right domain.** Two variants of a reference's first domain,
aligned alongside four of its second, were all placed on the second domain, 44 of 59
residues identical where they matched 54 of 58 on the first. MAFFT aligns everything at once,
and aligns similar reads to each other before the reference, so look-alike reads are stacked
and placed together; with closer domains a read could even be cut in two across both. Proteins
now get the second look DNA already had. A read is scored by the residues it accounts for,
less every gapped column, so a read cut in two scores badly however well each half matches.
Any read scoring under nine tenths of its length is aligned to the reference on its own, and
moved if that scores strictly better, insertions and all.

**Cmd+Z works in text boxes.** A sequence pasted into Find could not be undone. VS Code takes
Cmd+Z away from a webview before the browser sees it and gives it to the tab's document, so
the text box never heard of it. In the Find bar, the alignment's paste table and the settings
form, Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z (and Ctrl+Y) now undo and redo the typing there. Outside
a text box Cmd+Z is left as it was, and undoes edits to the sequence.

**Alignment works on Windows.** MAFFT is the one thing OVEN does not bring, and on Windows
it could not be found or run: neither install the panel suggested exists there, and MAFFT
for Windows is a `mafft.bat`, which VS Code cannot start by itself. OVEN now finds MAFFT's
all-in-one package wherever it was unzipped in your home folder, Downloads, Desktop or
Documents, and runs it through the Windows command prompt without a window showing. MAFFT
installed in WSL is found and used too. On Windows the panel's banner offers **Download
MAFFT…** in place of the brew and conda lines, and on Linux it shows apt.

**New Part is gone, and translations have shortcuts.** Create no longer offers New Part,
which made a TeselaGen assembly part rather than a feature. Parts already in a file still show
and save. Its `⌘L` now makes a **New Translation** of the selection, and `⌘⇧L` a **New
Reverse Translation**.

**`npm run screenshots` retakes the README's pictures**, full-screen and without anything
appearing on screen: VS Code's own server runs the packaged checkout with a throwaway profile
and generated files, and headless Chrome draws it. The README gains pictures of Sequence
Search and protein alignment, and the old ones are retaken on synthetic data.

**Remove all.** A link beside the list of sequences clears every one at once, instead of a
click on each little ×. It asks first, in VS Code's own dialog, since the alignment on
screen goes with them.

**Paste a column of names or of sequences on its own.** In the alignment panel's table, a
single column pasted into the Sequence column used to go in with blank names over whatever
names were there, and a column of names pasted into the Name column went into the Sequence
column instead. Now a single column fills just the column it was pasted into, from that row
down, and leaves the other alone, so the two can be pasted separately in either order. A
header copied with the column ("Name", "Sequence") is dropped. Blocks with both columns, and
one sequence wrapped over several lines, behave as before.

## 1.60.0

**Proteins align to proteins.** Open a protein FASTA, press Align, and add other proteins.
They are aligned by MAFFT as proteins (`--amino`), drawn as residues with every difference
marked in red, and a protein that differs says how identical it is — `98.3% identical` —
instead of a bare *mismatch*. A partial match needs 24 residues, the same odds as the 50
bases asked of DNA. Saved protein alignments reopen as proteins.

**A protein FASTA no longer loses residues when it is opened.** It was read as DNA, and
every residue that is not also a nucleotide letter — E, F, I, L, P, Q and the rest, about a
third of a typical protein — was deleted, the remainder shifted left, and nothing was said.
The file looked open and was not the file. The parser's own protein detection was simply
never switched on. It now is, in the editor and the aligner alike, so a protein opens in Open
Vector Editor's protein view with every residue. Saving writes the residues back.

`.faa` opens in OVEN and is accepted by the aligner.

DNA reads and protein references (and the other way round) cannot be aligned to each other.
A read of the wrong kind stays in the list with a note saying so and is left out, and changing
the reference re-checks every read.

A protein's editor leaves out the DNA-only tools: primers, the cart, cut sites, codon edits,
Sequence Search, and the melting temperature in the status bar. Their menu entries and hotkeys
go with them.

One behaviour change: a sequence typed into the alignment panel with no reference chosen is
now classified by its letters, as the same text in a file would be. `ACGTXXACGT` used to be
refused as "not DNA"; it is now taken as a protein.

**Selecting no longer lags while a long search is open.** With a 2 kb search on an 18 kb
plasmid, each mouse move while selecting made Open Vector Editor recut every restriction site
in the plasmid. Two of its own components took turns evicting each other from a one-result
cache. A drag took 12 seconds; it now takes as long as with no search at all.

**A short read lands where it belongs, whatever it is aligned with.** A 20-mer with two
differences from the plasmid landed in the right place when aligned alone, and was split
across two places with fourteen substitutions once longer reads were aligned beside it.
MAFFT aligns every read together, and a short one is placed by the company it keeps. Short
reads are now oriented before MAFFT sees them, with seeds half their length rather than a
fixed twenty bases. A read whose placement accounts for under nine tenths of its own bases
gets a second, pairwise look, kept only if strictly better, so a clone's real insertion is
never traded away. And a read MAFFT turns round in that second look is now recorded as
turned, so its trace and letters are drawn the right way round.

**Alignment settings in the panel.** **Settings**, beside Align and Save, opens a small form:
the MAFFT strategy (Auto, Accurate L-INS-i, Fast FFT-NS-1, or your own arguments), the gap
opening and extension penalties, and the trace trim quality. It edits the existing
`oven.mafftArgs` and `oven.alignTrimQuality` rather than keeping its own copy, so the
settings file, the Settings UI and the panel always agree. Two things changed so the settings
mean what they say. Changing the trim quality now re-trims reads already in the panel, where
before it reached only reads added afterwards. And a saved alignment records the MAFFT
arguments it was made with, rather than whatever the setting says when Save is pressed. They
are written on a `#=GF MAFFT` line of their own, in full: the strategy chosen plus the flags
OVEN adds. Before, they were squeezed into the `OVEN` line, with their spaces turned into
underscores (`--localpair_--maxiterate_1000`). Files written that way still read back, with
their spaces restored.

**Unsaved edits are VS Code's business now.** Editing a plasmid and closing it, or quitting,
lost the edits without a word. To VS Code the OVEN editor was read-only: editing and saving
both happened inside it, and VS Code was never told anything had changed. Now an edit puts
the dirty dot on the tab, and closing or quitting asks whether to save, like any other file.
Saves go through VS Code, so Save All includes OVEN files. Revert File reloads from disk, and
hot exit keeps unsaved changes across a restart. Save As writes whichever format the new name
asks for. OVE's own File → Save and Cmd+S still work and go the same way. The "Saved: …"
notification is gone; the dot leaving the tab says so, as it does for every other file.

**Align uses the plasmid as last saved.** Edit a plasmid, save it, press Align, and the
alignment used the version from when the file was opened. The new sequence was used only
after closing and reopening the file, and an alignment panel already open for that plasmid
kept the old one even then. Saving now reads the file back for Align. A panel offered the
same plasmid again compares the content as well as the path. A changed sequence drops the
stale alignment and asks for Align again; changed annotations are just redrawn. Pressing
Align with unsaved edits still aligns against the saved file, as it always has, but the
panel now says so.

**Paste a table of sequences.** The single name-and-sequence row under the drop zone is now
a small table. Paste a block copied from a spreadsheet and it fills a row per sequence. The
sequence column is found whichever side it is on, a header row is skipped, and a row number
or length column is not taken for a name. FASTA works too, as does one sequence per line, and
one sequence wrapped over several lines stays one sequence. **Add** takes them all at once.
Rows that cannot be added stay in the table, each with its reason, while the rest go in.
Typing one at a time works as before.

**Pasted sequences survive saving.** A sequence typed or pasted into an alignment has no
file to be re-read from, and the saved alignment did not carry its bases either. Reopened, it
was rebuilt from its row, and any bases the alignment had folded away came back as `N`s.
Pressing Align then aligned the `N`s: one 120-base read returned with nearly eighteen
thousand gaps and dragged the reads beside it out of place. The file now carries such a read
itself. An alignment saved by 1.59 still reopens, without inventing bases, and says which
reads lost any.

Two patches to the bundled Open Vector Editor: the cut-site cache above, and its alignment
track labels, which said `bps` for every track, proteins included.

## 1.59.0

**Alignments can be saved, and reopen as themselves.** Until now an alignment lived only in
the panel that made it: close the tab and the reads, the strands and the origin-crossing
folds had to be worked out again.

**Save…** writes a Stockholm `.sto` file, offering the folders the reference and the reads
came from — deduplicated, labelled with what came from each — rather than dropping you at
your home folder. Double-clicking a `.sto` opens it as an alignment tab.

Reopening is the alignment you saved, not an approximation of it. The columns come from the
file, so nothing is realigned and MAFFT is not needed to look at one; the reads' features,
their chromatograms and the reference's annotations come from re-reading the source files,
which the file records by both absolute and relative path so that moving a folder does not
break it. A source that has been edited since is reported rather than drawn — hanging its
annotations on columns it no longer matches would put them in the wrong place — and one that
is missing entirely leaves the alignment intact, on the bases the file itself holds.

Stockholm because it is the one standard alignment format with per-sequence annotation
lines, so the provenance rides in the file instead of a sidecar: `#=GS` lines carry each
row's source, strand, rotation and coverage, and every other tool skips them. Biopython
reads the result and converts it onward to FASTA or Clustal.

## 1.58.1

Documentation: `.ab1` support was listed in the file types and buried under Other, but missing
from **What this fork adds** — the list people actually read to find out what OVEN does.

## 1.58.0

**`.ab1` files open on their own**, with the chromatogram showing. Until now a trace could
only be seen by adding it to an alignment, which needs a reference — so there was no way to
just look at one. Opening it in VS Code gave you an instrument binary as mojibake.

It opens read-only: there is no `.ab1` writer, and there should not be one — the file is the
instrument's record of a run, not a document. The trace is read by the same parser the
aligner uses, so a read looks the same here as it does as an alignment track.

## 1.57.0

**An open editor tab can be dragged onto the alignment panel** to add it as a read. A tab
drag is not the same as a file dragged from Finder: VS Code describes it with `CodeEditors`
and `CodeFiles`, and the Explorer uses `ResourceURLs` — none of which the panel understood,
so a dropped tab did nothing. All four formats are read now, including Finder's.

A tab that is not a sequence file says so, rather than being sent to the host and coming back
as a row with an unreadable-file error on it.

## 1.56.1

**A timer that never stopped.** The strand-bar code polled the document three times a second
looking for the row view, and nothing stopped it when one never appeared — a protein or oligo
view, or a sequence opened on a map tab with the Sequence Map never shown. The timer then ran
for the life of that tab, in every such tab, doing a document-wide query forever.

It was never needed. The observer it installs on the editor's container already fires when a
row view mounts, which is the same wake-up the poll existed to provide.

## 1.56.0

**A linear sequence no longer offers a Circular Map tab at all.** 1.54.0 stopped it *opening*
there but left the tab; since Open Vector Editor draws a linear sequence as a circle with a
gap and warns on that tab that you want the other one, the tab existed only to be a wrong
turn. A circular sequence keeps both maps — a linear map of a plasmid is a reasonable thing
to want.

## 1.55.2

**Red letters on query annotations are gone.** A GenBank CDS carries a `/translation`
qualifier, and the parser puts it in the annotation's `bases`. The viewer draws an
annotation's bases along it and reds every character that does not match the template
underneath — and protein never matches DNA, so a six-residue translation was drawn one
character per base across eighteen bases, every one of them red, on the annotation *and* in
the translations row. It looked like a mutation and was an amino acid string being compared
against DNA.

`bases` is no longer carried across. Nothing is lost: the bases under an annotation are the
track's own sequence, already on screen. A real difference now reads the way it should —
the query's translation simply shows the residues it codes for, with the differing bases
highlighted.

## 1.55.1

**A query annotation crossing the origin is no longer dropped.** GenBank writes those as a
`join(...)`, or as one annotation whose end comes before its start; the transform added in
1.53.0 read only start and end, found nothing to walk between them, and the annotation
vanished from the query track without a word. Both forms are followed now, each part
separately, and parts that end up touching are drawn as one rather than repeating the name at
the seam.

## 1.55.0

**Open Vector Editor's own alignment tool is gone from the toolbar.** It aligned sequences
pasted into a dialog and kept the results in browser storage; OVEN's **Align** reads files
from the workspace. Two buttons a few pixels apart, both saying align, doing different
things. Removed through OVE's supported `toolList` prop rather than a patch.

## 1.54.0

**A linear sequence opens on the Linear Map.** Open Vector Editor has one — the whole
sequence on a single rail, with its features and an axis, the linear counterpart of the
Circular Map — and OVEN never offered the tab, so every `.gb` opened as a circle regardless.
A linear sequence drawn that way comes out as a circle with a gap in it; OVE says so itself,
in a warning on that tab, which you met on every linear file.

Both map tabs are now always present and the one that suits the sequence is the one you land
on. A linear map of a plasmid is sometimes exactly what you want, so nothing is taken away.

## 1.53.1

**Copy in the alignment said it worked and copied nothing.** Select a stretch, press `cmd+C`,
get "Selection Copied" — and the clipboard still holds what it held before.

Two faults behind one symptom. The selection reaches the store through a **debounce** while
the view has it immediately, so a copy soon after dragging read the range from *before* —
usually none at all. And `execCommand` returns success for copying an empty string, so the
toast was cheerful over a clipboard that never changed.

Every copy path in the alignment now reads the live selection, and copying nothing is
reported as copying nothing. This affected the stock "copy as FASTA" too, not only the
reference copy.

## 1.53.0

**A GenBank read's own annotations now show on its track.** Features, parts and primers from
a `.gb`/`.gbk` read were dropped on the way to the viewer, so there was no way to see them at
all. They are handed over now, put through the same flip and reorder as the read's sequence —
untransformed they would land somewhere else entirely, which is worse than not drawing them.
An annotation a fold splits comes back as two pieces rather than one band straight across.

**Query Annotations** joins the eye menu: one tickbox saying whether the query tracks draw
whatever the reference is drawing. That keeps reference and query annotations separately
toggleable without a tickbox per kind per side, which would be six more rows of menu to answer
one question. Things that are not annotations — the sequence, the axis, the trace, the
colouring — are unaffected.

**The chromatogram controls are disabled when there is no trace.** Against GenBank or FASTA
reads the Chromatogram tickbox and the trace-height and peak-height controls did nothing and
said nothing about why. They are greyed and carry a reason now — disabled rather than hidden,
since a control that vanishes is harder to find again than one visibly out of use.

## 1.52.0

**A deletion that spans the origin is now drawn as one gap instead of shredding the read.**

Found on four clones of a 4,130 bp plasmid. Each 1,186 bp read came back in **eight pieces
spread over 2 kb**, at 91% identity with 935 gaps, none of it true. They now place in two
pieces with 0–2 substitutions and every base accounted for.

The clone is missing an arc that crosses the origin, so it joins two reference stretches
whose order is reversed on a linear reference. No arrangement of gaps can express that, and
MAFFT does not give up — it scatters the read instead. This is a third way the origin breaks
an alignment, and it looks nothing like the other two: the read itself neither crosses the
origin nor runs off the end. Only the deletion wraps. Aligning against a doubled reference
puts the two stretches back in order with one gap between them, which is what the existing
fold was already for; it simply never fired here.

Where two placements are possible, the one that **explains more of the read** wins — not the
one with fewer mismatches. A real 2 kb deletion counts as 2 kb of mismatch, so scoring that
way preferred the shredded alignment that quietly pretends the bases are scattered about.

**What the colours mean is unchanged and now actually reachable here:** sequence the clone
has lost is drawn in red, and reference the read simply never reached stays unmarked. They
are different facts and drawn differently.

Note: where the junction falls inside a repeat it is ambiguous. On these clones the boundary
varies by up to 34 bases between reads — a near-identical 35 bp repeat sits there — while the
deletion length is the same 2,132 in every one.

## 1.51.1

1.51.0 fixed the menus but not **the Select Inverse button in the status bar**, which is the
one you actually click. A button keeps focus when clicked rather than dropping it, so focus
never lands on the page body and the rule added in 1.51.0 — hand focus back only when it was
dropped — correctly declined to act. That path now asks for the hand-back outright.

## 1.51.0

**A command run from a menu no longer leaves the editor unable to take a shortcut.**

Select Inverse from the Edit menu highlighted the inverted selection, and then `cmd+C` copied
nothing — nor did any of the copy variants. The menu closes and hands focus back to nobody,
so it lands on the page body, and Open Vector Editor's shortcuts are bound to the editor. The
selection was drawn and looked live; the editor was inert.

Every menu command had this, Select All included. It only bites on the ones whose whole point
is to set up a selection you then act on.

Focus is now handed back after a command — but only when it was *dropped*, never taken from
something that wanted it, so `Find…` still keeps its field.

## 1.50.0

**The alignment view's track-name column can be resized, and long names wrap.**

The drag handle at the column's right edge did nothing: it kept the handler from its first
render, which closed over the starting width of 140, and each move measured only the last few
pixels — so every event set the width to 140 plus a nudge rather than accumulating. Dragging
120px right actually took the column from 137px to 37px.

Names were also `nowrap` in a column with `overflow: hidden`, so anything longer than the
column was cut off with no way to read the rest. That is every real Sanger filename, which
carries plate, well and direction in one unbroken token. They wrap now, breaking mid-token
since there is no whitespace to break at.

The column has a 40px floor as well — it could previously be dragged away entirely, taking
the handle with it.

## 1.49.1

The sliced chromatogram from 1.49.0 drew as **two stacked traces** on a wide read. The
slices are inline-blocks, so once they passed the container width they wrapped onto a second
line, and the tail of a trace was drawn back underneath its own start.

They are kept on one line now. The check that covers this asserts each slice begins exactly
where the one before it ends — a slice's width says nothing about where it landed, which is
why the first version of the check passed while the trace was visibly doubled.

## 1.49.0

**A chromatogram too wide for one canvas now draws.** This is the other half of the
origin-crossing problem in 1.48.0 — that fixed the missing bases, and the trace was a
separate cause.

A canvas dimension cannot exceed 65,535px, and past it a canvas silently draws nothing: no
error, no warning, an empty track. The chromatogram was one canvas as wide as the read's
column span — and a span is not a base count. A read crossing the origin has its two ends at
opposite ends of the reference, so on a 10,327 bp plasmid it asked for ~124,000px and drew
nothing.

That is why it looked specific to origin-crossing reads. On the same four reads, the one
that did not cross spanned 62,028px and drew fine — about 3,500px under the limit. **Any**
read spanning more than ~5,460 columns hits this, origin or not, and zooming in lowers that
number, so this was waiting for anyone with a larger construct.

The trace is now drawn across as many canvases as it needs, each a slice of the span, sized
at half the limit so a zoom step cannot cross it. A trace that fits in one canvas renders
exactly as before.

## 1.48.0

**A read crossing the origin no longer loses bases at the join, and keeps its trace.**

Found on four 5 kb reads tiling a 10,327 bp plasmid. Two bases of the reference showed as
uncovered even though the reads plainly covered them, and the two reads that crossed the
origin drew no chromatogram at all. One cause behind both.

A wrapping read was rotated to begin at the origin. That makes it linear in its own frame,
but against the reference it is still two pieces, and MAFFT places them as two runs. Where
the pieces meet, any base matching both ends can go to either — and here the two bases after
the read's end were the same as the two at its start, so the choice was free. It went the
wrong way, leaving reference the read had sequenced looking unread, at 100% identity, with
nothing to flag it. The trace then had a row split across ~5,000 gap columns to draw itself
onto, and drew nothing.

Such a read is now folded onto the reference from an alignment against a doubled copy — the
path already used for reads that run off the end, which places them contiguously across the
origin and carries the coverage and read-order the trace follows. It never fired here,
because its trigger only caught reads that dangle, and a rotated read does not dangle.

On the four reads: coverage went from 10,325 to 10,327 of 10,327 bases, every read still at
100% identity, and all four traces present and in step with their letters.

A folded track now reports `rotation: 0`. The fold is what places the read, and the trace is
flipped, rotated, then reordered — so a rotation left on it would put the trace out of step
with its own letters.

## 1.47.0

Sequence Search, following the first cut of it:

- **The results are a real table.** The values were listed along the right edge of each row
  rather than in columns, so nothing lined up between rows. Name, Pos, % ID, Length and
  Str/Frame now share one grid with the header.
- **Click a column to sort by it**, again to reverse, a third time to go back to the ranking
  by identity and length — which is the default, and otherwise unreachable without
  re-running the search.
- **A Filter box** over the results, like the one over primer search, narrowing by name or
  folder.
- **The min identity box appears only under Fuzzy.** It used to sit there greyed out under
  Exact — the default — which read as a control you ought to be able to use and could not.
  There is no threshold to set for an exact search, so it is simply not there; switching to
  Fuzzy brings it back with whatever you last typed.
- **The panel fills its tab.** Its root sized to its content, so the tab's own background
  showed through below the results instead of white. The alignment panel had the same bug
  once, for the same reason: the host sets no page height.
- **Opening a file from a hit shows the sequence alone** rather than the usual split. You got
  there asking about a particular stretch of bases, and a circular map cannot show you where
  a 33 bp hit is. Every other way of opening the file still follows `oven.viewType`.

## 1.46.0

**Sequence Search** — a third panel, between Align and Primer Search, that answers the
question Primer Search cannot: *which of my constructs contains this?* One query, many
files.

Register folders of `.gb`/`.gbk` maps by browsing or dropping them; each gets a chip with a
subfolder tickbox, and the list is remembered between sessions. Search a nucleotide or an
amino acid sequence, exactly or fuzzily with an identity threshold. Amino acid queries are
searched against all six reading frames, and hits come back in nucleotide coordinates with
the frame named, so clicking one opens the file with the right bases selected.

Hits are ranked by matches minus mismatches, which puts a long near-perfect match above a
short exact one. A hit must also cover at least half the query: every 11-mer occurs many
times over in a megabase target, and without that floor a 33 bp search against a genome
returns dozens of incidental fragments at 100% identity.

Searching does not parse the maps — bases are read straight from the `ORIGIN` block, which
is about 470× quicker than a full GenBank parse, so a folder of 2,900 files indexes in under
half a second and an exact search across 17 Mbp takes about 50 ms.

Indels are not spanned: a match containing one comes back as two adjacent hits.

## 1.45.1

Pasting a sequence moved the annotations after it by less than the insert, leaving them
sitting short of their bases — two short for a 32 bp paste, one for a 121 bp one.

The payload carries a `proteinSequence`, because the copy asks for one, and the insert
prefers it when working out how far to shift: `proteinSequence.length * 3`, which rounds down
to a whole codon. It is stripped from a DNA payload now, so the shift is the number of bases
actually inserted.

Only pastes carrying annotations were affected — a plain-text paste always shifted correctly.

## 1.45.0

**Copying a stretch of sequence now carries its annotations.** Paste it into another plasmid
and the features, parts and primers inside the selection come with it, the way Benchling
behaves. **Edit → Copy Options** already chose whether partial ones travel; that now has an
effect.

Open Vector Editor's paste was ready for this all along — it reads an `application/json`
flavour off the clipboard and inserts whatever it finds. Nothing ever wrote one: the copy
calls `preventDefault` and then puts the bases on with `navigator.clipboard.writeText`, which
takes plain text only. Both flavours are set on the copy event itself now.

Pasting into a text editor still gives plain bases — the annotated flavour is only legible to
another editor in the same window.

## 1.44.1

**The strand bar on a search hit no longer strands itself at the top and bottom of the row.**
Turning to the circular map and back — or opening Align or the cart, which folds the split —
makes React build a new row view. The measurements that place the bar are kept per row, and
the observer maintaining them was attached to the row view itself, so once that node was
replaced nothing was measured again and every bar fell back to the block edge until the file
was reopened. It now watches the editor's container, which outlives the swap.

A row whose letters have not been measured draws no bar at all, rather than one at the block
edge — a wrong answer that looks deliberate is worse than none.

## 1.44.0

**Deleting an attached primer frees its row in Primer Search again**, without re-running the
search. The panel mounts once and drew the Attach column from the editor at that moment, so
removing a primer from the map left its row greyed out as attached until the search was run
afresh. The panel now follows the editor's own state.

Only the results list is redrawn, so the caret stays in the Filter box while you type.

## 1.43.0

**The chromatogram lines up with the letters, and no longer bunches at the end of a read.**

Both came from how a trace is cut into per-base windows. It walked the trace with a running
cursor and a fixed +3 sample fudge at each step — against the ~4 samples a base spans, most of
a base per step, and it did not cancel. Measured on a 1672 bp read, the peak belonging to a
base fell outside its own window for 1670 of the 1672: the whole trace drawn about one base
right of the letters. And the last base's window ran to the end of the trace, so whatever the
sequencer recorded after the final call — on a PCR product, often a lot — was crammed into
that one cell.

A base's window is now the stretch closer to its own peak than to either neighbour's. Every
peak sits at the centre of its own cell, and the last window is bounded like any other.

## 1.42.0

**A sequence can be typed or pasted straight into the alignment**, for when there is no file
to point at. Under the drop zone there is a name box (optional — unnamed ones become
`sequence1`, `sequence2`…), a box for the bases, and **Add**; Enter works from either box.

Whitespace and digits are ignored, so a numbered block pastes in as it stands. Anything else
that is not a base is refused rather than quietly dropped, since discarding characters would
change what is being aligned. IUPAC ambiguity codes are accepted.

## 1.41.1

One hover label instead of two. Open Vector Editor bundles a tooltip library that watches for
a plain `data-tip` attribute anywhere in the document, and the label added in 1.40.0 used that
name — so both were drawn, saying the same thing twice. The attribute is namespaced now.

## 1.41.0

**Align is on `⌘⌥L` and the Primer Cart on `⌘⌥K`**, so all three toolbar buttons now name a
shortcut when you hover them. Both are listed in **View → View Editor Hotkeys** and rebindable
with `oven.alignHotkey` and `oven.cartHotkey`.

## 1.40.0

Hovering **Primer Search** shows its shortcut. Align and Primer Cart have no shortcut to
show, so they get no label — one repeating the text already on the button would be noise.

## 1.39.0

**A read that crosses the origin is numbered by its own bases.** Such a read is laid out by
reference position, so its leftmost base is not its first; the axis counted along the row and
labelled that base 1. It now reads the position each base came from, so the numbers stay read
positions and simply jump where the read crosses the origin. Every other track counts from 1
as before.

## 1.38.1

The chromatogram under a read folded across the origin sat under the wrong letters. Such a
read is laid out in the row by reference position, so its first base is not the leftmost one,
while the trace was still in read order and the viewer walks both left to right. The read and
its trace are now handed over in the same order.

The viewport wash in the overview strip is darker.

## 1.38.0

**Reads that cross the origin are aligned properly.** Such a read has its tail at a lower
reference position than its head, and an alignment can only move forward — so MAFFT left the
tail dangling past the end of the reference and it was counted as hundreds of mismatches. No
gap setting changes that; it is the monotonicity of alignment itself. The read is now aligned
against the reference written twice, where it is monotonic, and folded back onto one turn.
The origin does not move and the coordinates stay as they are in the file.

On seven pBT0-150 clones this turns "445 mismatches at 100% identity" into what is actually
there: a single 1,876 bp deletion, its ends landing on the NotI and I-SceI sites that flank
the cassette.

**The overview strip tells coverage from deletion.** A wrapped read lands in two pieces, with
reference it never reached between them and reference missing from the clone outside them.
Upstream decides both from the row's leading and trailing gaps, which gets a wrapped read
exactly backwards. Sequence the read never reached is now blank, and sequence missing from
the clone is red.

The viewport box in that strip is ruled in black top and bottom, to match its sides, over a
light grey wash.

## 1.37.0

**Align and Primer Cart open beside the plasmid again, and the editor folds its own split
when they do.** The sequence map and circular map become tabs in one column instead of two,
so the sequence keeps the full width of the editor's half rather than a quarter of the window.

1.34.0 stopped these panels splitting at all, which fixed the narrowness by giving up the
side-by-side view. This gets both: the split is back, and the squeeze it used to cause is
handled at the source.

The circular map is a tab away rather than a column away afterwards, and reopening the file
restores the usual split.

## 1.36.0

**Opening Primer Search puts the caret in the Filter box**, so you can open it and type
without reaching for the mouse.

Focus is now also carried across the panel's rebuilds. It rebuilds itself whenever anything
changes — a search finishing, a column ticked, a row attached — and each rebuild replaced the
Filter box, so the caret was lost mid-typing.

Note that Open Vector Editor ignores hotkeys raised from a text input, so `⌘⌥F` does nothing
while the caret is in the Filter box. Click the sequence first — which is what selecting a
region does anyway.

## 1.35.1

A shorter Marketplace description, and the trimmed README from 1.35.0 packaged into the build
so the extension's own Details pane matches the listing.

## 1.35.0

Three fixes in the alignment view.

**Short feature names are drawn again.** Open Vector Editor truncates an annotation label to
what fits and then drops it if what survives is three characters or fewer — a rule meant to
suppress a useless stub like `Am..`. It applied that rule without asking whether anything had
actually been cut, so a feature genuinely named in three characters never showed its name at
any width: a 739 bp `misc_feature` called `CDF` rendered as an unlabelled block. This affects
the sequence map too, not only alignments.

**`⌘C` copies the reference selection**, as plain bases. It used to copy every track as
FASTA, which is not something you can paste into a primer box. Every other track is still
reachable from the right-click menu.

**The copy menu no longer says "undefined".** It offers the reference whatever you
right-clicked, and adds the clicked read as *Query N*, numbered by track order. The read's
own name still goes in the FASTA header, where it is useful.

Two causes behind that last one: the tracks this extension builds carried no name on
`alignmentData`, which is where the menu and the FASTA headers read it from; and *Copy
Selection of All Alignments as Fasta* called itself instead of the function that builds the
text, so it recursed until the stack gave out rather than copying anything.

## 1.34.0

**Align and Primer Cart open as tabs in the editor's group instead of splitting the window.**

Splitting was tolerable while a plasmid filled its group. Since 1.32.0 sequences open split
themselves — sequence on the left, circular map on the right — so halving that group again
left each of those panes at a quarter of the window, too narrow to read.

Drag the tab into its own group if you want them side by side; a panel already open is
revealed where it is rather than being moved back.

## 1.33.0

Primer Search columns: **Tail** is now **Tail bp**, and **Tm** comes before **Anneal bp**.

Column order on screen comes from the table of column definitions rather than from the
stored preference, which is a set of keys — so the new order applies to everyone with no
migration, and any widths you have dragged are kept.

The README now has real screenshots and a **Keyboard shortcuts** section covering everything
this fork binds, in place of the screenshot inherited from upstream.

## 1.32.0

**Sequences now open split, with the Circular Map in a tab on the right.** `oven.viewType`
defaults to `split` instead of `sequence`; `sequence` and `circular` still give a single pane
with the other view as a tab.

The `split` layout itself was the other way round — circular on the left, sequence on the
right — which put the thing you read and edit in the right-hand half. Panel groups are laid
out left to right, so this is the order of the outer array, and nothing pinned it until now.

Properties stays with the sequence rather than beside the map, so the left group has
something to switch between.

## 1.31.1

One way in. The toolbar button, the right-click entry and `⌘⌥F` all call the same
no-argument `open()`, which searches the selection if there is one and the whole plasmid
otherwise. The button used to pass `{scoped: true}`, which read as "always search the
selection" and only meant "do not force the plasmid" — the selection decided either way.
No behaviour change; the three routes can no longer drift apart.

## 1.31.0

**Primer Search has a keyboard shortcut:** `⌘⌥F` (`Ctrl+Alt+F`). It searches the selection
when there is one and the whole plasmid otherwise — the same rule the right-click entry
follows — and that entry now shows the shortcut beside it, as does **View → View Editor
Hotkeys**. Rebind with `oven.searchPrimersHotkey`.

`mod+shift+f` would have been the obvious choice and is not the default: VS Code binds it to
**Search: Find in Files** at the workbench level, which resolves before a webview sees the key.

## 1.30.0

**An attached primer can now be saved.** Attaching from Primer Search put the primer in the
editor but left the sequence looking unchanged, so File > Save stayed greyed out and `⌘S` did
nothing — the primer drew on the map and never reached the file. Attach writes through
`updateEditor`, which bypasses the pipeline that normally marks the sequence dirty, so it now
marks it by hand.

**Primer Search filters on what you can see.** The filter searched every column of the
inventory file, shown or not: filtering by `896` matched the hidden *Date ordered* serial of
three unrelated primers and returned rows with no 896 anywhere on screen. It now searches the
name, the sequence, and only the columns currently displayed.

**Click a Primer Search column to sort it.** Ascending, then descending, then back to the
match order. The resize grip is excluded, so double-clicking it still resets the widths.

**Tail bases sit on the primer again.** On a reverse primer whose tail wrapped onto the next
row, the tail letters were drawn below the marker instead of on it.

## 1.29.1

The copy shortcuts move to combinations of at most three keys:

| | |
|---|---|
| Copy | `⌘C` |
| Copy Reverse Complement | `⌘⇧R` |
| Copy AA Sequence | `⌘⌥A` |
| Copy Reverse Complement AA Sequence | `⌘⌥E` |

Chosen by pressing them in a real editor, not only by reading VS Code's compiled keybindings —
that scan has false negatives, and reports the Command Palette's own `⌘⇧P` as unbound.

Still avoided: `⌘⇧C`, `⌘⌥C` and `⌘⌥⇧C`. The two path ones are worth naming because they look
free — Copy Path and Copy Relative Path write to the clipboard silently, so nothing visible
happens when the workbench swallows the key.

## 1.29.0

**Shortcuts for the copy variants**, shown next to the entries in the right-click menu and
listed in **View Editor Hotkeys**:

| | |
|---|---|
| Copy | `⌘C` — always worked, was never labelled |
| Copy Reverse Complement | `⌘⌥R` |
| Copy AA Sequence | `⌘⌥⇧T` |
| Copy Reverse Complement AA Sequence | `⌘⌥⇧R` |

**Not the bindings originally asked for**, because VS Code has all three: `⌘⇧C` opens an
external terminal, `⌘⌥C` copies the file path, `⌘⌥⇧C` copies the relative path. All are
workbench commands, resolved before a webview sees the key, so they could not have worked.
Checked against VS Code's own compiled keybindings rather than from memory. Of the
replacements, `⌘⌥R` is bound upstream only while the Find widget is visible, and the two
`⌘⌥⇧` forms are unbound anywhere.

These were previously right-click entries built as one-off handlers over a closure on the
editor component, which a hotkey had no way to reach. They are commands now — which is what
gives them both a binding and a place in the hotkey dialog, since both are built from the
command definitions.

## 1.28.2

The strand indicator now sits **behind** the primer and feature tracks instead of over them,
so it no longer cuts across a primer drawn on the same bases. Same position, same colour.

Stacking in a row is document order — every child is `position: relative` with `z-index: auto`,
and the selection layer is the row's first child — so this was only a matter of dropping the
explicit `z-index` that had been lifting the bar above everything.

## 1.28.1

The strand indicator is dark grey (`#555`) rather than black — the same weight against the
letters without the hard edge.

## 1.28.0

**Fixed: a read overhanging the origin came back as a mismatch when it matched perfectly.**
Two separate faults, both only reachable by a read that wraps and does *not* cover the whole
plasmid. The reference origin is untouched by either.

**The wrap was not detected.** The second diagonal had to carry 5% of the read's seeds — a
share of the *read*, when the tail past the origin is however long the overhang happens to
be. A 3076 bp read of a 3889 bp plasmid overhanging by 126 bp put 22 seeds on the wrap
diagonal against a threshold of 30, so the wrap was missed and the read never rotated. The
test is now a flat three seeds, which exact 20-mers landing one reference length from the
start diagonal make convincing on their own.

**The arc the read never covered was counted as a deletion.** A wrapping read covers an arc
crossing 0, so against a reference drawn from 0 its two halves land at opposite ends and the
part it never saw sits *between* them — interior by position, but absence of coverage all the
same, exactly like the leading and trailing gaps already discounted. No rotation fixes this:
the uncovered arc is in the middle whichever base is called first, which is why rotating alone
was never enough. Only the longest such run is discounted, so a real deletion elsewhere in the
read stays counted.

On the read that prompted this: **0 substitutions, 0 gaps, 100% identity, "partial match"**,
where it previously read 126 gapped columns and "mismatch".

## 1.27.2

The strand indicator — the bar marking which strand a search hit is on — is **black** rather
than light grey, and sits **1px closer to the letters**, so it reads as belonging to that
strand rather than floating between the two.

## 1.27.1

**Fixed: a reverse primer carrying a 5' tail was drawn across the bottom-strand letters.**

The cause was our own spacing rule. Since 1.11 a stylesheet rule set the reverse primer
track's `margin-top` to a flat 9px with `!important`, to stop reverse primers crowding the
sequence. That margin is not a constant: a primer whose bases run past its binding site draws
a tail marker that juts up out of its own track, and Open Vector Editor reserves room for it
by *adding to that same margin*. Overriding it threw the reservation away, so the marker had
nowhere to go but over the letters — visible only once tails existed, in 1.25.0.

The spacing moved into the bundle instead (`rowHeights.primers.marginTop`, 5 → 9), where it
composes with the reservation rather than replacing it. The reservation was also short: it
allowed `15 + level*20` where the marker occupies 26px above its track.

A reverse primer with a tail now clears the letters by 3px, where it used to overlap by 1.

## 1.27.0

**You can see what you are highlighting while making a primer.** With an annotation form open,
`mapStateToProps` replaced `selectionLayer` with the pending annotation's own range, so
dragging out a new region drew no highlight at all — only the primer being built. That was
harmless for a modal, which nothing can be dragged under, and useless for a panel, where
dragging is the point. The real selection is left alone for New Primer now; the primer is
still drawn, because it goes into the sequence data regardless.

**Flipping Strand re-reads the bases.** Positive/Negative now runs the same action as **Set
From Selection**, so the box holds the sequence of the strand the primer actually claims —
rather than keeping the other strand's until you press the button again.

Also fixed: the reserved height for a primer's 5' tail marker was `15 + level*20` while the
marker is drawn from `-(5 + level*20)` to `-(20 + level*20)` — short by the 5px lead-in at
every level. Above the sequence that only ate into the label gap; below it, a reverse primer's
marker had 5px less clearance than it needed.

## 1.26.2

**Fixed: typing letters that are not bases into the New Primer bases box, then deleting them,
destroyed part of the primer.**

The box is a contenteditable the user edits directly, and what they type only reaches the form
after `filterSequenceString` has dropped anything invalid. Nothing put the box itself back in
step — so a rejected character stayed on screen while the value never had it, and the two
drifted apart. Backspacing then deleted the characters you could see while the value lost
different ones. Typing `XYZQ` and deleting it left an 18 base primer as 17, one base short at
the 5' end, with no warning.

Characters are filtered as they arrive now, so the drift cannot start. A paste keeps its valid
part rather than being refused wholesale, and the existing red flash still marks a rejected
character.

Note that `Y` is a real IUPAC code (C or T) and is kept, as are the other ambiguity codes —
only genuine non-bases such as `X`, `Z` and `Q` are turned away.

## 1.26.1

**Fixed: a primer that runs over the origin showed matching bases as mismatches.** In the New
Primer bases box, each base is compared against the template at its own index — and that index
was never wrapped. On a circular sequence every base past the origin therefore indexed off the
end of the string, read `undefined`, and was marked as not matching. A primer crossing the
origin showed red from the origin onwards; one crossing by a single base showed exactly one
stray red base that plainly did match.

`getStructuredBases` already normalises the offsets it uses to slice the bases — the
comparison was simply left out of that. Both are wrapped now.

## 1.26.0

**The New Primer fields no longer follow the selection — **Set From Selection** moves them.**
Drag to select as much as you like; **Bind Start**, **Bind End** and the bases only change
when you press the button. That protects a tail you have typed from a stray click, and it
makes dragging cost what it costs with nothing open: ~17 ms per pointer event, against 84 ms
when the fields tracked every event.

**Set From Selection is one button now**, not a Forward/Reverse dropdown. It takes its
orientation from the **Strand** radio, which has moved below **Bind End** — it decides how the
button reads the bases, so it belongs beside it rather than above the coordinates.

`oven.newPrimerLiveSelection` is gone, since there is no longer a live path to turn off.

One trap fixed on the way: `props.selectionLayer` is not the user's selection while a form is
open — `mapStateToProps` replaces it with the pending annotation's own range, so the button
first read its own values straight back and appeared to do nothing.

**Oligo Binds On** (under Advanced) now defaults to **3′ End** rather than being unset. It says
which end of the oligo anneals, which is what places a 5′ tail: annealing bases over the
binding site, tail hanging off the front, both on the map and in the red mismatch marking. 3′
is the ordinary case, and the previous unset value behaved the same way while showing the
radio with neither option picked.

## 1.25.0

**The New Primer panel has an editable bases box, so a primer can carry a 5' tail.** It seeds
itself from the selection — reverse-complemented on the bottom strand — and takes free text,
so an overhang, a restriction site or a barcode can simply be typed on the front. **Bases that
do not match the template render red and underlined**, which makes the tail visible as the
part that does not anneal.

The annotation still covers only the annealing footprint, while the full ordered sequence is
stored on the primer and written out as a `/Sequence` qualifier — the same shape primer
search's **Attach** produces, so the cart and an oligo order see what you would actually buy.

None of this is new code: Open Vector Editor builds all of it, including the red marking,
behind a prop called `allowPrimerBasesToBeEdited` that neither the stock dialog nor this panel
was passing. Switching it on also brings its **Set From Selection** control (Forward or
Reverse) and a melting temperature for the whole oligo.

One quirk worth knowing: the box seeds once and then stops following the selection. That is
deliberate — otherwise a tail you had typed would be wiped by any nudge of the selection —
and **Set From Selection** is how you re-sync.

Hidden with it: OVE's "Linked Oligo?" checkbox and its "Will Be Created On Save" note, which
refer to a Teselagen oligo library this fork has no notion of.

## 1.24.2

**Dragging a selection with the New Primer panel open is about half the cost, and the bar
still follows the pointer.** The field sync is throttled to a few times a second instead of
running on every pointer event. Measured per event in the demo editor: 84 ms before, 41 ms
now, against 16 ms with no panel open and 25 ms for the old modal.

Two earlier claims here were wrong and are worth correcting. The modal did **not** block
dragging — a bug in the measurement was aiming the drag below the sequence, so nothing was
being selected and the modal only looked free. And throttling was dismissed as unworkable on
the grounds that the work is what slows the drag, so a wall-clock window would never close.
That is backwards: fewer syncs make the drag faster, which lets the window cover more events.
It settles.

What remains true is that the cost is about **where the form mounts**, not the form: the same
composition measures ~25 ms per event inside Open Vector Editor's dialog portal and ~84 ms
unthrottled inside a panel. Rendering this exact composition back inside `wrapDialog` returns
it to 25 ms, so it is not the form, its props, or its composition.

`oven.newPrimerLiveSelection` still switches the sync off entirely (27 ms per event, fields
filling in on release) for anyone who wants the last of it.

## 1.24.1

**The bar follows the drag again.** 1.24.0 deferred the New Primer fields to mouse-up for
speed, and took the visible feedback with them: the bar you watch while dragging is drawn
from those form values, not from the selection layer, so holding them back froze it until
release.

Live is the default again. The two cannot be had at once — each field update re-renders the
whole form, which is the cost — and throttling splits the difference badly rather than well:
per frame and per 80 ms both measured *slower* than doing it live, because the work is what
slows the drag down, so a wall-clock window never closes.

So it is now a choice. **`oven.newPrimerLiveSelection`** (default on) updates the fields and
the bar as you drag; turn it off and both fill in when you release. A 60-step drag in the
demo editor costs ~3800 ms live against ~1855 ms deferred.

Kept from 1.24.0: the drag anchor is held explicitly, so the editor shows the selection while
you drag — which stock suppressed entirely whenever an annotation form was open.

## 1.24.0

**Selecting with the New Primer panel open is roughly twice as fast, and the editor now
shows the selection while you drag.** Measured over a 60-step drag in the demo editor:
3796 ms before, 1855 ms after.

Open Vector Editor dispatched two redux-form CHANGEs per pointer event while an annotation
form was open, and each one re-rendered the whole form. That never mattered while this form
could only be a modal — a modal covers the sequence, so there was nothing to drag against —
but the panel is dragged against constantly. The fields are now filled when the drag ends;
mid-drag the ordinary selection highlight runs instead, which stock suppressed entirely.

The drag anchor is held explicitly, because writing the selection back mid-drag destroys the
one Open Vector Editor derives for itself: without that, every event after the first arrives
with its start collapsed to 0, and **Bind Start** sticks at 1 wherever you drag from.
`test/browser/newPrimer.mjs` now asserts the selection is applied and that Bind Start
matches where the drag began.

## 1.23.1

**The New Primer and Primer Search tabs have a close × on them.** Drag either panel into the
sequence map's group and it used to become impossible to dismiss: the only way out was a
button inside the panel body, and a body only renders while its own tab is active — so
switching to Sequence Map stranded it.

Open Vector Editor already draws a cross on any tab whose panel carries `canClose`. Ours
simply never set it.

## 1.23.0

**Simulate PCR moves from `mod+shift+p` to `mod+alt+p`.** The old binding is the VS Code
command palette, which the workbench resolves before a webview ever sees the key — so the
shortcut could not work, and the one printed beside it in the Tools menu was a lie.

Open Vector Editor is written for a browser tab, where `mod+shift+p` is free. Several of its
other bindings land on VS Code workbench shortcuts for the same reason; they are left alone
here.

## 1.22.3

README: a **Settings** section. Every other section named settings by their `oven.*` id
without ever saying where a setting lives — which is only obvious if you already knew.

## 1.22.1

**Fixes 1.22.0, which added the panel but left the obvious way in still opening the modal.**
Right-click > **Create > New Primer** — and the Create menu, and the hotkey — all run one
Open Vector Editor command, and 1.22.0 added a separate entry beside it rather than changing
that command. So the panel existed but almost nothing reached it.

The command itself is now patched, so every entry point lands in the same place, and the
extra menu entry is gone. Declaring the shortcut on the command is also what makes Open
Vector Editor draw it next to the label, the way **Cut** shows its own — which is why it
was not appearing before.

## 1.22.0

**New Primer is a side panel, not a modal.** It opens as a tab beside the sequence map, so
the plasmid you are designing against stays on screen — the same move that took primer
search out of a dialog. Highlight a region and the binding site follows as you drag; the
pending primer is drawn on the map while you fill the form in.

The form itself is Open Vector Editor's own, not a reimplementation. `wrapDialog` is the
outermost HOC in its composition and the only thing making it a modal, so the bundle now
also builds it without that wrapper. Same fields, same validation, same `upsertPrimer`, and
`beforeAnnotationCreate` still fires — which is what keeps the primer cart picking these up.

**The shortcut is `oven.newPrimerHotkey`**, default `mod+shift+k` (`mod` is Cmd on macOS,
Ctrl elsewhere), and it is **shown next to New primer in the right-click menu**, so changing
it is visible where you would look for it. It replaces the fixed hotkey added in 1.21.0.
Avoid combinations VS Code binds at the workbench level, such as `mod+j` — those are
resolved before a webview sees the key.

## 1.21.0

**`Cmd/Ctrl+Shift+K` creates a primer** from the current selection. Open Vector Editor
gives **New Feature** `mod+k` and **New Part** `mod+l` but left **New Primer** with no
hotkey at all; this fills the gap, and appears in **View Editor Hotkeys** alongside the
others.

The particular key is not arbitrary. VS Code resolves its own keybindings for events a
webview has already handled, so a workbench-level shortcut — `cmd+j`, `cmd+shift+n` —
would win regardless of what the editor does with it. `cmd+shift+k` is editor-scoped
upstream (`deleteLines`, `when: textInputFocus`), so it never reaches a webview and is
free to take.

## 1.20.1

The editor picker in the top right now reads **OVEN** rather than **OVE**. That label is
the custom editor's own `displayName`, separate from the extension's, and had been left at
the upstream value through the rename.

## 1.20.0

**The primer search table is yours to configure.** A **Columns** dropdown sits between
"100% match" and the filter box. Two kinds of column are offered:

- computed from the match — `Anneal bp` (was `Anneal`), `Tm`, `Tail`
- **every column of your inventory file**, under its own header

That second half is new. Before, only a column named `Alias` and one named `Description`
could ever reach the table; a spreadsheet's `Date ordered`, `Dissolved in` or
`Designed by` were read past and discarded. Now every header that is not the name or the
sequence is available.

`Pos`, `Str`, `Name` and the **Attach** button cannot be turned off — a table without them
is not shorter, it is broken. The choice persists across files and sessions, and **Reset to
defaults** restores it.

The default is `Anneal bp`, `Tm`, `Tail` and your **alias** column — deliberately the alias
rather than the first extra column, because a real inventory's first extra column is
usually `Length` or a date.

The filter box now searches every inventory column, including ones you are not showing.

**Melting temperature defaults to SantaLucia.** Open Vector Editor ships Breslauer as the
default; the unified SantaLucia (1998) parameters are what NEB's calculator uses, so the
stock default had the status bar disagreeing with every other number on the bench. Still
switchable from the popover, and a choice you have already made still wins.

Column widths are now keyed by column rather than by position, since which columns exist
depends on the inventory file. Any widths saved by an earlier version are discarded once.

The README has been cut roughly a third and rewritten for someone who has never seen the
extension: implementation notes, upstream-bug archaeology and settings that no longer exist
are gone, and everything about how this differs from upstream is confined to one section.

## 1.19.1

**Fixed: the status bar showed a melting temperature for selections that cannot have
one.** Selecting a single base read `-294.7`, a whole 6 kb plasmid read `102.4`, and
selecting nothing at all read a confident `0`. Outside 8–100 bp the status bar now shows
`—`.

This was a regression in 1.18.0. The bounds lived in `media/selectionTm.js`, which that
release deleted along with our own Tm calculation — Open Vector Editor's `calculateNebTm`
has no length guard of its own and its status bar renders `Number(tm) || 0`, so every
out-of-range selection got a number anyway. The guard is now patched into OVE's
`MeltingTemp` instead, where it cannot be separated from the thing it guards, and
`test/browser/nativeTm.mjs` walks 1, 5, 8, 20, 100, 101 and 2000 bp plus the empty
selection on every run.

The lower bound matches the one used by the analysis scripts, so both refuse the same
sequences.

## 1.19.0

**Adding reads to an alignment no longer depends on drag-and-drop.** Right-click any
`.ab1`/`.gb`/`.gbk`/`.fa`/`.fasta`/`.dna` files in the Explorer — a multi-selection is fine —
and choose **Add to Alignment**. If several alignment panels are open it goes to the one you
are looking at, or asks. You can also copy files in Finder and paste into the panel with
`Cmd+V`.

Both exist because dragging is not ours to fix. The moment a drag enters the VS Code window
over any part of the editor chrome, the workbench lays a drop overlay across the whole editor
area and opens what you drop as a new tab; the webview underneath never sees it. Holding
**⇧ Shift** while dragging dismisses that overlay, which is why a drop can work in a
full-screen window — where the pointer can reach the panel without crossing anything else —
and fail in a smaller one. The drop hint in the panel now says so.

**Renamed to OVEN — Open Vector Editor with New Features.** All of the identifiers moved
at once, which is only safe because nothing is published yet:

| was | is |
|---|---|
| extension ID `gordonrix.ove-vscode-primer-cart` | `gordonrix.oven` |
| settings `oveCart.*` | `oven.*` |
| commands `oveCart.*` | `oven.*` |
| custom editor viewType `oveCart.editor` | `oven.editor` |

**If you used an earlier build, two things need re-pointing by hand:** any `oveCart.*`
entries in your `settings.json` (rename the prefix), and any
`workbench.editorAssociations` mapping to `oveCart.editor`. Cart sessions and the
cut-site filter live in the extension's own storage, which is keyed by extension ID, so
those start empty — there is no migration, deliberately, since publishing an ID is
irreversible and doing this afterwards would have stranded real users.

Command palette entries are now all under one **OVEN:** category, instead of the mix of
"Primer Cart:" and "Open Vector Editor:" prefixes that had accumulated. The GitHub repo
moved to `gordonrix/oven` — the old URL redirects.

**The primer search now has a description column.** `oven.inventoryDescriptionColumn` was
already able to name any column in your inventory, but whatever it found only ever showed
up in a tooltip. It is now the last column of the results, headed with the wording from
your own file — point it at `Purpose`, `Ordered by` or `Freezer box` and that is what the
header says. Files without such a column are unaffected: the column is not drawn at all
rather than sitting there empty.

Also in this release: a Marketplace icon.

## 1.18.0

**Our melting-temperature calculation is gone.** It carried the wrong nearest-neighbour
parameters for the GC dinucleotide — CG's values (−10.6 / −27.2) instead of GC's
(−9.8 / −24.4) — so it could not tell `GCGC…` from `CGCG…` and read 12 °C low on a
GC-alternating 20-mer.

Everything that showed a Tm — the cart, primer search, the status bar — now uses Teselagen's
`calculateNebTm`, ported into `media/cartShared.js` so the extension host and the webview share
one implementation. That is the NEB model as Teselagen implements it: a monovalent salt
correction applied to 1/Tm, **no Mg²⁺ term**, and `R·ln(Ct)` with a 500 nM default.

Removed with it: `media/selectionTm.js` (the status-bar override), `oveCart.useDesignTmCalculation`,
and the unit suite pinning the old calculation against its Python reference. The Tm type radio
is now a straight Breslauer/SantaLucia choice with no custom code behind it.

Expect primer Tms to read a little differently — that is the point.

## 1.17.0

- **The status bar shows Open Vector Editor's own melting temperature.** Cross-checked against
  20 sequences of 15–45 nt: at matched primer concentration ours ran about 1.2 °C from theirs,
  and the gap traced partly to a real error on our side — our nearest-neighbour table gives the
  **GC** dinucleotide the same ΔH/ΔS as **CG** (−10.6 / −27.2), where the published values are
  −9.8 / −24.4. On a GC-alternating 20-mer that is a 12 °C error.

  `oveCart.useDesignTmCalculation` now defaults off, so nothing overrides OVE. Turning it back
  on restores the previous behaviour.

## 1.16.0

- **The cart's copy button copies just names and sequences.** It emitted all nine columns —
  length, Tm, source file, coordinates, strand, inventory state, note — which meant deleting
  seven of them by hand after pasting into a two-column order form. Everything else is
  derivable or irrelevant once a primer is being ordered. The button now reads
  **Copy names + seqs**.

  The full set is still one click away as **Export CSV**, which is the path for archiving a
  cart rather than ordering from it — and the tests that pinned inventory state and origin-wrap
  coordinates moved there with it.

## 1.15.1

- The Tm type options read **Breslauer** and **SantaLucia**. They were "Default Tm (Breslauer)"
  and "NEB Tm (SantaLucia)" — "Default" stopped being true once SantaLucia became the seeded
  choice, and "NEB" invited comparison with NEB's own calculator, which applies a Q5-specific
  offset and different salt and concentration terms and so does not agree. The author names are
  the part that is accurate.

## 1.15.0

Melting temperature:

- **The "Choose Tm Type" radio does something now.** OVE's Tm popover offers Breslauer or
  SantaLucia and persists the choice, but this extension rewrote the number on every render
  regardless — so the radio changed the underlying value and nothing on screen ever moved. It
  looked broken because it effectively was.

  The two are lined up honestly instead: our figure *is* SantaLucia — NEB Q5, with the Mg²⁺ and
  primer concentrations the design pipeline uses — so it stands in for that option, and
  Breslauer is left to OVE. The radio moves the number both ways.
- **The choice persists across sessions.** OVE already stores it in localStorage; the fix was
  to stop ignoring it, so there is no second mechanism to keep in step. SantaLucia is seeded
  once on first run so the design Tm is still what you get out of the box — seeded once and
  remembered, because OVE writes `tmType: "default"` eagerly and "a value is present" cannot
  otherwise be told apart from someone deliberately choosing Breslauer.
- **No more negative melting temperatures.** The nearest-neighbour model is two-state and falls
  apart on short oligos — it read −0.5 °C at 6 nt and −161 °C at 2. Under 8 bp the status bar
  now declines instead of printing a number, the same way it already did over 100 bp.

  The guard is in the readout, not in `tmNebQ5`: that function is a faithful port of the
  reference implementation the primer pipeline designs against, and a unit test pins the two
  together down to a dinucleotide. Changing the calculation to fix a display problem would have
  broken that agreement, which is the more valuable property.

## 1.14.2

- **A primer's arrowhead is drawn past its last base, not carved out of it.** Upstream puts the
  tip at the annotation's width and the arrowhead's base *inside* it, so the last nucleotide or
  two sit in the taper with no background behind them — which reads as the primer stopping
  short of the bases it covers, and got worse as soon as the point was sharpened. The
  full-height box now runs the whole width and the point is added on. Features are unchanged.

## 1.14.1

**The ribbon is gone; primers keep OVE's arrowhead, sharpened.** 1.14.0's ribbon was more
trouble than it was worth. Instead, a primer's arrowhead goes from `arrowPointiness` 0.2 to
0.55 — upstream's value is so blunt the primer reads as a plain box and its direction is easy
to miss. Features sit at 1.0; this lands between the two, pointed enough to read at a glance
without making a primer look like a feature. One constant, no shape logic.

## 1.14.0 (superseded by 1.14.1)

**Primers are drawn with a ribbon instead of an arrowhead.** The body is a plain box; a thick
band leans up and to the left off its corner, and that band is what carries the direction. A
triangular arrowhead is easy to miss at a glance, and at low zoom it is only a few pixels wide.

- Reverse primers are a true 180° rotation, so their band leans down and to the right. OVE
  mirrors the forward path horizontally for reverse annotations, which would have put the band
  up-and-right instead — primers get `scale(-1,-1)` and a compensating translate.
- Only the two range types that actually draw an arrowhead are replaced: a primer that fits in
  one row, and the last row of one that does not. A first or middle row has no 3′ end on it and
  keeps OVE's continuation curves, so a primer crossing a row boundary still reads as
  continuing rather than sprouting a second band.
- Features and parts are untouched — they share the same renderer, so the change is keyed on
  the annotation type. The circular view has its own primer renderer and is unaffected.

## 1.13.3

- **Reverse-strand primers are spaced off the sequence.** Both primer tracks get the same 5px
  from OVE, but the forward one also has a labels container above it, so the bottom read as
  much tighter than the top. The reverse track — told apart by sitting after the letters
  rather than before them — now gets 9px.

  The margin goes on the track and not as padding on the letters, deliberately:
  `media/strandBar.js` derives the reverse strand-indicator bar's position from the letters'
  `offsetHeight`, so padding there would push the bar off the letters it is meant to hug.
  `!important` is needed because OVE writes the 5px as an inline style.

## 1.13.2

- The active Find match is a light grey wash rather than green. Green on a plasmid reads as an
  annotation colour rather than as "you are here".

## 1.13.1

- **A codon change can be undone.** It went through `updateEditor`, which replaces the editor's
  state wholesale — that is how a file is loaded, not how it is edited — so the change sat
  outside OVE's undo stack and `cmd+Z` did nothing to it. It now goes through OVE's own
  `updateSequenceData`, taken from the props handed to the right-click override, so undo and
  redo both work.

  That also removes the `stateTrackingId` bookkeeping 1.13.0 needed: a real edit action marks
  the document dirty by itself, so File > Save still greys out when clean and lights up after a
  change without being told to. If OVE ever stops handing that action to the override, the menu
  item is not offered at all rather than making an edit that cannot be taken back.

## 1.13.0

**Saving is now OVE's own File > Save, with its `cmd/ctrl+S` hotkey.** The bolted-on Save
button in the top-right is gone.

OVE has always had a Save item; it *hides* it unless an `onSave` prop is passed, and upstream
never passed one — which is why saving needed a button of our own. With it wired up, the item
also greys itself out when there is nothing to save, which the button could never do.

One wrinkle worth recording: OVE decides that from `sequenceData.stateTrackingId`, and treats an
`updateEditor` payload as a fresh load rather than an edit. So a programmatic edit — Change
Amino Acid is the only one — advances the id deliberately, or it would leave Save greyed out as
though nothing had changed.

Primer cart:

- **The toolbar button is "Primer Cart"** and opens both halves at once: the picker for the file
  you are in, and the cart panel beside it. It was "Add to Cart (N)", which opened only the
  picker and left the cart itself to be found from the command palette.
- **Select all is a tick box**, so it clears the selection as well as making it — it was a
  button that could only ever add. It follows the filter, and shows an indeterminate state when
  only some rows are picked.
- **Removing a primer no longer asks for confirmation.** It destroys nothing: the primer is
  still on the sequence and can be added again from the same file. Clearing a whole session
  still asks.

Primer search:

- **A close control on the panel.** OVE offers no way to dismiss a panel it did not add, so the
  search panel carries its own — and un-splits the view rather than leaving an empty half
  beside the sequence.

## 1.12.4

- The four fields in a codon cell are labelled — Codon, AA, Frac., Freq. — under the leftmost
  block only, since the columns repeat. The labels are centred over their columns rather than
  following the alignment of the values beneath, which is left for codons and right for numbers.

- **README: a "What this fork adds" summary.** The fork notice listed four changes and had not
  been touched since v1.3, so it mentioned none of the primer search, alignment, chromatogram,
  Change Amino Acid or correctness work. Grouped by what each thing is for rather than by
  release, since the changelog already covers release order.

## 1.12.3

- **The E. coli codon table was wrong about stop codons.** Kazusa has several E. coli entries;
  the obvious one, K-12 (taxid 83333), is built from too few CDSs to contain an amber stop and
  reports TAG at a fraction and frequency of exactly zero — which reads as "E. coli never uses
  TAG". Replaced with W3110, the same organism from 4,332 CDSs, where TAG is 0.07 and 0.2 per
  thousand. The source link points at that table.

  This slipped through because it passes a fractions-sum-to-one check: the other two stops
  absorb the missing share. `test/unit/codonUsage.test.js` now checks every table against an
  independently built genetic code, for family sums, and that **no codon is reported as never
  used** — which is what catches a table too sparse to ship. The other three organisms were
  re-checked and are clean.
- The codon cells are a very light grey rather than the printed table's tan, with 2px rules
  around each block of four carried through the axis headers so the divisions line up with the
  letters that name them.

## 1.12.2

- **Change Amino Acid is laid out as a genetic-code table.** First base down the side, second
  across the top, third within each block, T/C/A/G throughout rather than alphabetical — so an
  amino acid's codons are the block they sit in. Every codon keeps its own amino-acid label:
  printed tables bracket a block and name the residue once, which is compact on paper but
  leaves a row meaning nothing on its own, and here every row is something you click.
- **An edited codon is written in the case that stands out from its neighbours**, so it can be
  found in the sequence afterwards. The case comes from the codons either side, not from the
  bases being replaced: flipping a codon's own case works until two adjacent codons are both
  edited, at which point the second flips relative to the first and the pair ends up in
  opposite cases with neither reading as the edit. Neighbours that disagree, or an edit with
  nothing cased around it, give upper. Nothing downstream reads case.

## 1.12.1

- **Change Amino Acid shows the whole genetic code.** 1.12.0 listed only the synonymous codons
  for the residue you clicked, which makes the dialog a codon-optimisation tool and nothing
  else — the common case is mutating the residue itself, and that was unreachable. All 64
  codons are now laid out as a printed codon table is: four columns, one per middle base,
  alphabetical within each, ruled into blocks of four so an amino acid's codons sit together
  and the wobble position is the one that varies.
- Three-letter / single-letter is a pair of radio buttons; the organism dropdown carries full
  species names; the source line links to the specific Kazusa table for the organism showing.
  Fractions and frequencies print without trailing zeros, as the published tables do, and stop
  stays an asterisk in both notations rather than becoming "Stop" in a column of residue codes.

## 1.12.0

**Change Amino Acid.** Right-click a residue in a translation and pick a different codon for
it, with codon usage for the organism you are expressing in shown alongside: *S. cerevisiae*,
*E. coli*, *H. sapiens*, *M. musculus*, from the Codon Usage Database (Nakamura et al. 2000).
Codons are listed commonest first with their fraction and per-thousand frequency, the one in
use is marked, and there is a three-letter/single-letter toggle. Choosing one rewrites those
three bases; **Save** writes it to the file, as with any other edit.

- **DNA base editing is now on by default** (`oveCart.allowSequenceEditing`). It has to be —
  the menu entry would otherwise appear and silently do nothing.
- The strand and origin arithmetic is in `media/codonEdit.js`, apart from the dialog and unit
  tested. That is where the danger is: a reverse-strand CDS displays the reverse complement of
  what is stored, so a codon picked in reading orientation has to be complemented back before
  it lands, and on a circular plasmid a codon can straddle the origin, where `codonRange.start`
  is greater than its `end` and a plain slice silently takes bases from the wrong place. Both
  round-trip in the tests.
- OVE hands a right-click the whole translation rather than the residue, so the residue is read
  from the element under the cursor. If it cannot be read, the menu entry is not offered at all
  rather than offered pointing at the wrong codon.
- Only the fraction and frequency are stored per organism — which amino acid a codon encodes is
  derived from the genetic code, so the two cannot disagree. Every table was checked against
  that code, and each amino acid's fractions checked to sum to 1, before being written.

## 1.11.5

- **Filter Cut Sites is remembered between sessions.** OVE resets the enzyme filter to "Single
  cutters" on every mount, so a set of enzymes had to be re-picked for every file. The choice
  (and the and/or flag beside it) is kept in `globalState` — it follows you between projects,
  same reasoning as the cart — and applied in the boot script, so the filter is right on the
  first render rather than flickering through the default.

  The editor handle exposes only `getState`, with no store to subscribe to, so the client reads
  the filter shortly after any interaction that could have changed it and posts only when the
  value actually differs. A timer polling forever for a setting that changes a few times a day
  seemed the wrong trade.
- `media/codonUsage.js`: codon usage tables for *S. cerevisiae*, *E. coli*, *H. sapiens* and
  *M. musculus*, from the Codon Usage Database (Nakamura et al. 2000). Groundwork for the
  Change Amino Acid dialog; nothing loads it yet. Only the fraction and frequency are stored —
  which amino acid a codon encodes is derived from the genetic code, so the two cannot
  disagree — and every table was checked against that code, with each amino acid's fractions
  checked to sum to 1, before being written.

## 1.11.4

Alignment viewer:

- **The pinned reference is OVE's own, so there is one selection again.** 1.11.1 rendered a
  second one-track alignment view above the scroller. It looked right, but a second view
  carries its own redux store — so it had its own selection, and highlighting in one did
  nothing to the other. OVE already has this: `hasTemplate` renders track 0 into
  `.alignmentTrackFixedToTop` with its own scroll holder, keeps that holder in step
  horizontally, and offsets the virtualised list's indices so nothing is drawn twice. It was
  written for the template row in pairwise mode but is not pairwise-specific. Same view, same
  store, one selection — and about 90 lines of our own scaffolding deleted.
- OVE rules its template track in red, which is the mismatch colour everywhere else in this
  panel, on the one track that cannot mismatch. It is a plain divider now.
- **19px of white above every chromatogram is gone.** A literal `<br>` sits above each trace in
  OVE's markup, clearing the two scale buttons — which are hidden here, since the amplitude
  control in the top bar drives every track at once. With a dozen reads on screen that line box
  was taking more room than the traces. Each row is 62px now instead of 80px.

## 1.11.3

Main viewer:

- **Align / Primer Search / Add to Cart / Save are menu-bar items now**, not coloured pills:
  black text, no background, the same 14px Arial in a 30px box that File/Edit/View use, and
  Blueprint's own hover wash. They read as part of the editor rather than as a toolbar bolted
  on top of it.
- **The row is right-aligned to OVE's menu bar instead of to the window.** `position: fixed`
  measures from the webview viewport, and OVE's content stops short of it — there is a gutter
  down the right-hand side — so Save hung past the toolbar it is meant to sit in. The gutter is
  measured at runtime (`media/toolButtons.js`) and the row sits 12px inside the bar's edge.
- New `media/EditorDemo.html`: the first demo page that mounts OVE's actual editor, so its menu
  bar, right-click menus and redux state can be driven from the browser suite.

## 1.11.2

- **Chromatograms scale from the upper quartile of called-base peaks, not p95.** Measured over
  157 real Genewiz reads: p95 fixed the two files whose dye front saturates the detector, but
  left four failed reads — where the called-peak spread is 12×–23×, so p95 sits inside the dye
  front itself — drawn at 1.6–3.2px of 58. The typical peak now draws at 24.5px against 16.1px,
  no file is left under 5px (p95 left five), and 4.3% of peaks clip at the top of the track
  against 0.4% — which is what a chromatogram is supposed to look like. Working shown in
  `notes/chromatogram-fit-scale.md`.
- `scripts/patches.js check` now refuses a vendored bundle that does not parse. A hand edit
  that closes a comment in the wrong place does not fail loudly — the bundle silently stops
  publishing its exports — so it was worth catching at the patch gate rather than several
  steps downstream.

## 1.11.1

Alignment viewer:

- **The pinned reference actually stays pinned.** 1.11.0 used `position: sticky`, which
  cannot work here: OVE virtualises the track list, so once you are a few reads down the
  reference is not merely off screen, it is unmounted — there is no element left to stick,
  which is why the pin appeared to jump onto a read. It is now a second, one-track alignment
  view above the scroller, with its column position driven by the main view's.
- **One alignment window per reference**, titled with the reference name. Aligning against a
  different plasmid opens its own window instead of landing in one still holding the last
  reference's reads, and two references can be compared side by side. Pressing Align again on
  the same plasmid still reuses its window and keeps the results already on screen.
- **Traces with very few samples per base are smoothed.** Some writers emit four samples per
  base with square shoulders; drawn as straight lines that is a flat-topped rectangle rather
  than a peak. Traces with enough samples to describe their own shape are left untouched.

## 1.11.0

Alignment viewer, from using it:

- **The reference stays pinned** while you scroll through reads. Only the top is pinned, so
  it still scrolls sideways in step with them — a reference frozen in both axes would line
  its bases up against the wrong columns.
- **Two controls in OVE's own top bar, beside the eye.** A slider for the height of every
  chromatogram window, with an icon each side, and up/down/fit for peak amplitude next to a
  trace icon. Changing the window height re-fits the traces so they keep filling it. These
  replace the trace-height control that used to sit above the view.
- **Shift+scroll scrolls the alignment sideways.** The browser only does this for the
  document scroller, so inside OVE's own overflow container it did nothing.
- **The sequence list collapses**, showing "N sequences". It starts open, unlike the
  Add sequences picker.

## 1.10.1

- **Chromatogram quality-score bars removed.** They are switched off through OVE's own
  `showChromQualScores` toggle rather than patched, so this also deletes a bundle patch. The
  eye menu can turn them back on; the setting is seeded once, so doing that sticks.
- **Vendored-bundle patches are now managed rather than hand-applied.** The changes are kept
  as unified diffs in `patches/*.patch` — 220 reviewable lines instead of 8 MB — with a
  sha256 per bundle, and `node scripts/patches.js check` verifies all three agree. It runs
  in `pretest` and before packaging, so a re-vendored bundle now fails loudly instead of
  silently reverting every fix. `apply` re-applies them, `write` regenerates them.

## 1.10.0

- **A substitution inside a CDS now shows what it codes for.** The read gets a translation
  over just that codon, so the amino acid displayed is derived from the read's own bases --
  what the mutation actually makes, not what the reference said. Reading frame is taken from
  the correct end for a reverse CDS, origin-spanning CDS features are handled, and a codon
  broken by an indel is left alone rather than guessed. On the worked example: RFP
  CTG(L)→ATG(M) in one read, AraC CCG(P)→CAG(Q) in another.
- **The chromatogram track is shorter and the trace fills it.** It was a fixed 100 px with a
  fixed starting scale, so a trace either crawled along the bottom or ran off the top
  depending on the instrument. Now 58 px, with the scale seeded from the data so the tallest
  peak just reaches the top. Read rows dropped from 169 px to 115 px.
- **One trace-height control for every chromatogram**, in the panel chrome. Each track used
  to carry its own pair of buttons at a sticky offset partway across it, each moving only
  its own trace.
- **Fixed the mismatch marks in the summary strip**, which were too thick and ragged along
  the bottom. Widening them by stroking the path was wrong: those subpaths are never closed,
  so a stroke draws an open polyline and grows the mark past its own lane. Widened in the
  geometry instead — horizontally only, centred on the position.

## 1.9.5

- **Translations now show on the reference.** `translations` only covers translations that
  exist as their own annotations; the amino-acid track under a CDS is a separate toggle
  (`cdsFeatureTranslations`) and was still off, which is why a CDS showed no protein.
- **The coverage bars behind a chromatogram are confined to a band along the bottom.** They
  were normalised to the best base in the read, and Sanger quality is near-uniform across a
  good read, so nearly every bar filled the track and the peaks sat inside a solid grey
  slab. See [patches/README.md](patches/README.md); the trace itself is unchanged.
- Summary strip: lighter grey for the sequences, and a mismatch mark is stroked so a
  single-base difference is findable rather than one pixel wide.
- Reads are sorted by name, numerically where the name contains digits — so `_2` comes
  before `_10` instead of after `_1`.

## 1.9.4

- **Recoloured the summary strip.** Sequences are medium grey on light grey, and a mismatch
  is true red. Upstream drew the sequences light blue and washed the current viewport in
  translucent yellow with yellow rules top and bottom, which tinted everything beneath it --
  a red mismatch came out orange and the bars came out olive. The viewport is now marked
  with a neutral outline, so red is the only colour in the strip and means exactly one thing.

## 1.9.3

- The read verdict rule moved into the shared module so it can be unit-tested. It was
  living inside the webview script, where the most-read output in the panel had no coverage
  beyond a handful of fixed cases in a browser test. Behaviour is unchanged; every edge of
  it is now pinned, including the full-coverage boundary and the short-stretch floor.

## 1.9.2

- **The alignment now fills the panel.** It was collapsing to a short strip with dead space
  underneath because the panel page never set a height on `html`/`body`, so the layout had
  nothing to resolve `100%` against. It also tracks the panel as you resize it.
- **Reads report a verdict, not a count**: **match** (green) is perfect *and* covers the
  reference end to end; **partial match** (gold) is perfect over the window it covers;
  **mismatch** (red) is anything that actually differs. A Sanger read can therefore only
  ever reach partial match — only whole-plasmid sequencing turns the whole reference green.
  Coverage, counts, identity, strand and rotation stay in the tooltip. A perfect stretch
  under 50 bp is treated as luck rather than evidence and reads as a mismatch.
- **The drop box folds away once there is an alignment**, behind an **Add sequences** button
  that opens and closes it. It is still the whole empty state before the first alignment.
- Dropped the invented "Sanger sequencing" label from the alignment header, and renamed
  **Change…** to **Change reference**.
- **Editor buttons restyled** to match OVE's own menu bar — 14 px, square, desaturated — and
  moved up into the menu row. At 16 px bold they were wide enough to cover the toolbar icons
  as soon as the editor was made narrow; they no longer overlap at any width that fits the
  menu bar itself.

## 1.9.1

- **MAFFT setup is now checked when the alignment panel opens**, rather than failing after
  you have chosen files and waited. A banner offers the install commands, a **Locate
  MAFFT…** button that writes the path to settings for you, and **Re-check**.
- **Finds MAFFT without configuration in more places**: `PATH` first, then Homebrew,
  MacPorts and conda locations — including **named conda environments**, which are never on
  VS Code's `PATH` and are the usual reason a `mafft` that works in the terminal is
  invisible to the editor.
- The not-found message now mentions reloading the window, which is the second thing people
  hit: VS Code reads `PATH` at startup, so a fresh install is invisible until it does.
- Clearer failures for a misconfigured `oveCart.mafftPath`: a file that exists but is not
  MAFFT, a directory, and a path that does not exist are now told apart and named, instead
  of surfacing as "MAFFT returned 0 sequences". A configured path is never silently fallen
  back from — being told it is wrong beats quietly aligning with a different binary.
- New command **Primer Cart: Check MAFFT Installation**, reporting the resolved path and
  version.

## 1.9.0

- **Alignment tool.** Press **Align** in an open plasmid to check sequencing reads against
  it. The reference keeps its annotations along the top, each read gets its own row with its
  AB1 chromatogram, and a summary strip underneath marks mismatches in red. Reads are added
  by dropping files onto the panel — from Finder or from the VS Code Explorer — or with
  **Browse…**; `.ab1`, `.gb`, `.gbk` and `.fasta` are accepted, and a multi-record FASTA
  becomes one track per record. A read with no trace data simply renders without one.
- Alignment is done by **MAFFT**, which is now required for this feature: install it with
  `brew install mafft` or `conda install -c bioconda mafft`. `oveCart.mafftPath` and
  `oveCart.mafftArgs` control which binary is used and how it is run.
- **Reads that cross the origin align end to end.** MAFFT has no notion of circular
  topology, and a full-plasmid read starts wherever the assembler broke it — measured on a
  real 4489 bp plasmid, handing MAFFT the read unchanged gave 2140 mismatches instead of 0.
  Reads are therefore k-mer anchored and rotated into the reference's frame first, with the
  chromatogram carried along so peaks still line up with their bases. The reference is never
  rotated, so positions stay in its coordinates.
- Trace ends below `oveCart.alignTrimQuality` (default 20) are trimmed before aligning, so
  end noise does not dominate the mismatch count. Set it to `0` to align the full read.
- **Fixed: `.ab1` files could not be read at all.** Three separate faults in the vendored
  parser, each a hard throw; see [patches/README.md](patches/README.md). Any Node input
  produced a zero-length view; trace tags written only as number 1 were not found; and tags
  whose data is 4 bytes or fewer, which ABIF stores inline, were dereferenced as offsets.

## 1.8.1

- **Fixed: primers spanning the origin rendered as empty hatched boxes, drawn twice.**
  Two separate faults in the same file, both specific to a `join(...)` that crosses the
  origin — as a backbone primer with a 5' tail does.
  - Open Vector Editor computed the primer's bases from an offset that goes negative when
    the annotation wraps, so it found no bases at all and emitted an invalid negative SVG
    `textLength`. Patched in the vendored bundle; see [patches/README.md](patches/README.md).
  - The parser describes an origin wrap twice over — as a wrapped start/end *and* as a
    two-entry `locations` array — and OVE draws both, stacking two copies 8 px apart. The
    redundant half is now dropped on load. A genuine spliced join keeps its exons, and the
    strip is undone before saving, so files are still written with `join(...)` exactly as
    they came in rather than the non-standard `4113..17` the writer falls back to.

## 1.8.0

- Search hits now say which strand they came from: a light grey bar hugging the letters,
  above them for a top-strand match and below them for a bottom-strand one. It applies
  both to OVE's Find tool and to clicking a row in Primer Search, which previously
  revealed the footprint with no strand cue at all.
- Removed the gold triangles OVE drew on bottom-strand Find hits. They were washed out by
  the highlight's own 30% opacity and read as decoration rather than direction; the bar
  replaces what they were for.

## 1.7.1

- Dropped the "conflicted copy" warning. It scanned the inventory's folder on every load
  to flag similarly named siblings, which is a directory read per parse in a Dropbox tree
  in exchange for a warning about a file that is usually harmless.

## 1.7.0

- Removed the separate selection readout added in 1.6.0. Open Vector Editor already has
  melting-temp and GC status-bar items; a second one competing with them was the wrong
  shape.
- `oveCart.showSelectionStatsByDefault` (default on) turns OVE's own **Melting Temp of
  Selection** and **Percent GC Content of Selection** on. The View-menu toggles still win.
- `oveCart.useDesignTmCalculation` (default on) substitutes the pipeline's NEB Q5 Tm
  (200 nM primer, 1.5 mM Mg²⁺) into OVE's item, in place of its own 500 nM no-Mg figure.

## 1.6.1

- The selection readout moved into OVE's status bar, next to "Selecting N bps" and
  "Length", instead of floating in the corner where it was easy to miss.
- Tm limit lowered from 200 bp to 100 bp.

## 1.6.0

- A readout in the bottom-right corner showing length, GC and Tm for the current
  selection. The Tm calculation moved into the shared module so the host and the webview
  cannot drift apart; verified to match the Python to four decimals.
- Declines to show a Tm over 200 bp, where the nearest-neighbour primer model stops
  meaning anything.

## 1.5.3

- Narrower default width for the primer search Name column, matching Pos. Existing saved
  widths win over the new default; double-click a divider to reset.

## 1.5.2

- Primer search table columns are now resizable: drag a header divider, or
  double-click one to restore the defaults. Widths persist across files and sessions.
- Replaced the automatic column hiding at narrow widths, which removed data with no way
  to get it back. A narrow pane now scrolls sideways and what is visible is your choice.

## 1.5.1

- Primer search results now open as a **Primer Search tab beside the sequence map**
  rather than a modal overlay that covered the very sequence you were checking. OVE
  accepts a `panelMap` prop merged over its built-in one, so this is a real panel in its
  own split layout: resizable, reorderable, and visible alongside the map.
- Clicking a result selects and scrolls to that binding site.
- The right-click entry is registered on every annotation surface (translation, ORF,
  cut site, feature, part, primer, warning...) instead of a handful, so it can no longer
  go missing depending on what happens to lie under the cursor. Its scope now follows the
  live selection rather than which menu was opened.

## 1.5.0

- **Primer search.** Matches the configured primer inventory against the open plasmid,
  exact matches only, from a toolbar button or the sequence right-click menu. Anchored on
  each primer's 3' end rather than matching whole sequences, so primers carrying a 5'
  Gibson tail or restriction site are found -- a third of the reference inventory, and
  invisible to whole-string matching. Case is not used to locate the tail; the convention
  does not hold in real data.
- Scope to the whole plasmid or to the current selection. A hit is kept when its 3' end
  falls inside the selection, even if the match extends outside it.
- **100% match only** filter, applied client-side so toggling it is instant.
- **Primer attach.** Turns a hit into a `primer_bind` annotation over the annealing
  footprint, keeping the full ordered sequence (tail included) on the primer and in a
  `/Sequence` qualifier.
- `Primer Cart: Choose Primer Inventory File...`, also offered inline when a search runs
  with no inventory configured.
- The editor buttons now sit in one flex row rather than three hand-tuned offsets.

## 1.4.0

- **Cart sessions.** The cart is grouped into named sessions so it does not grow without
  bound; starting a new one parks the previous batch rather than deleting it. Existing
  carts migrate into a first session automatically.
- **No more activity-bar icon.** The cart now opens as an editor tab from the green
  button in the editor or from `Primer Cart: Show Cart`, instead of occupying a permanent
  activity-bar slot.
- The editor button is relabelled **Add to Cart**. Calling it "Cart" made it read as
  "show me my cart", when it only ever listed the open file's primers -- the actual cart
  was somewhere else entirely.
- Copy/export/session commands are all available from the command palette, so the cart
  can be exported without opening any UI.

## 1.3.2

- Fixed: the cart panel could sit empty while the badge showed a full cart. Three
  separate message-delivery faults; see the commit log.

## 1.3.0 (fork)

Fork of [sanekun/ove-vscode](https://github.com/sanekun/ove-vscode) (GPL-3.0), branched
from upstream v1.2.0. Upstream git `main` is v1.1.5; the v1.2.0 sources were imported
from the published Marketplace VSIX, recorded under the `vendor-1.2.0` tag with a sha256
per file.

- **Primer Cart**: sidebar panel collecting primers across plasmid files, with copy-TSV,
  copy-sequences and CSV export, plus optional cross-reference against a user-supplied
  `.xlsx`/`.csv` primer inventory.
- **Fixed: the Create menu was always empty.** OVE's `readOnly` state defaults to `true`
  and the wrapper never overrode it, so every Create item was hidden. Now passes
  `readOnly: false` with `disableBpEditing: true`, so annotations can be created while
  the sequence itself stays protected.
- Renamed identity to `gordonrix.ove-vscode-primer-cart` and the custom editor viewType
  to `oveCart.editor`; settings moved from `openvectoreditor.*` to `oveCart.*` (the old
  `viewType` key is still read as a fallback).
- Removed `media/bioparser.umd.js`, `media/style.css`, two committed `.vsix` files and
  the unused `react` dependency (~10 MB off the repo, ~3 MB off the VSIX).

## 1.1.0

- 250629
- Change save button css.
- Change initial state `preview mode` to `normal mode`
- Use umd version bioparser
    - Change fasta name from `jsonToFasta` function
    ``` code
    name||length||description > name
    ```
- **Update ove-webview panel**
    - background color is always white
    - height is always 100%
- **Support .dna format**
    - Edit bio-parser script
    ``` code
    // const arrayBuffer = yield getArrayBufferFromFile(fileObj);
    const arrayBuffer = fileObj;
    ```
    - Change `CustomTextEditorProvider` to `CustomEditorProvider` (can read binary)
    - disabled save button.
- Update README to 1.1.0

### 1.1.1

- Update README in vsix
- Update `package.json` tag, category

### 1.1.2

- tabmenu name .OVE to .show
- Add `retainContextWhenHidden: true` option in tabmenu editor
- code refactoring

### 1.1.3

- Add setting `openvectoreditor.viewType` to adjust initial view type (sequence only, circular map only, split)

### 1.1.4

- issue#2 accepted.
- added Ape color support

``` js
if (feat.notes.ApEinfo_fwdcolor && feat.notes.ApEinfo_fwdcolor[0]) {
  feat.color = feat.notes.ApEinfo_fwdcolor[0];
} else if (feat.notes.ApEinfo_revcolor && feat.notes.ApEinfo_revcolor[0]) {
  feat.color = feat.notes.ApEinfo_revcolor[0];
}
```

### 1.1.5

- add '.fa', '.gbk' extension
- Issue#3

## 1.2.0

- 260620
- **SnapGene .dna file writing support**
    - Replaced `bioparser.umd.js` with upgraded `bioparser2.umd.js`
    - Added `jsonToSnapgene()` to `bioparser2.umd.js`
        - Writes SnapGene binary format (.dna) from sequence JSON
        - Preserves all original TLV blocks (Primers, Features, Notes, History, etc.) via `_snapgeneRawBlocks`
        - Always reconstructs block 0 (sequence) and block 10 (features) to reflect edits
    - `snapgeneToJson()` now parses block 5 primers and stores raw blocks for lossless roundtrip
- **Save button enabled for .dna files**
    - Removed `disabled = true` restriction on Save button for `.dna` format
    - Extension stores `_snapgeneRawBlocks` in closure on open; merges back on save
- **Known Limitation**
    - `.dna` format: Primers from block 5 are displayed in OVE and preserved on save, but **adding new primers via OVE UI is not supported** — new primers will not be written to the file
