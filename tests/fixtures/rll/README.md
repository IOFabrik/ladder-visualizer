# RLL export evidence

`sdk-v34.json` contains exact RLL rung text and selected declaration properties
from existing SDK exports of four offline example projects. The original export
envelopes report `SoftwareRevision="34.01"` and `TargetType="Controller"`.
Each case retains its actual processor type, source path, and zero-based rung
index in the exploded routine file. `sources` records SHA-256 hashes for the
original envelopes, routines, AOI declarations, and selected tag declarations;
the sample repository commit is recorded in the JSON.

This is a reduced evidence corpus, **not a standalone Studio export**. Rung
strings are unchanged. AOI declarations retain parameter order, datatype, usage,
requiredness and visibility; project authorship, dates, communication paths,
stored tag values, and unrelated source bodies are omitted. Tests may wrap these
properties in a composite controller envelope to exercise the public parser.
That envelope is test scaffolding, not additional export-conformance evidence.

The corpus includes contacts/coils, arithmetic, timer/counter pseudo-operands,
counted JSR arguments, variadic SBR/RET calls, and AOIs with Input, Output and
InOut parameters. In particular, `T_LES` has a visible optional output that is
absent from its call, while `T_ADD` passes an instance plus three InOut arguments.
Visibility is therefore not a serialization rule.

The examples establish observed v34.01 call forms only. They do not establish
v38 argument order, support for other releases/controllers, every optional AOI
combination, or PLC execution behavior. Synthetic variations used in negative
tests are identified as such and do not extend this evidence.
