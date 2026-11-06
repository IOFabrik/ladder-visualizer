# Physical SFC and protected XML source fixture

These small, authored inputs are redistributable under the repository license.
Their SFC XML shape reuses the synthetic schema-backed `sfc-raw-v34.L5X` fixture;
they do not copy private AB-samples or claim Studio importability or SFC semantic
coverage. `source-files.json` is an exact UTF-8 path-to-text map; the public tests
construct a valid test inventory over its bytes.

The input covers inline controller/program/AOI routines, detached Routine roots,
same-named routines with distinct owners, self-closing SFC, UTF-8 BOM, CRLF,
multibyte text before the Routine, PI, quoted >, and fake closing tags in comments
and CDATA. Protected AOI XML combines metadata, literal escapes, CDATA, CRLF and
non-BMP text. Original source bytes are the authoritative oracle for raw spans
and opaque payload. Imploding/reserializing would change the physical spelling
and offsets, so no assembled serialization is used as their source oracle.

Normal tests require no private corpus, native binary, SDK or network access.

The pinned native producer also accepted this complete input set. Two independent
runs of `program-owners/Generate.csproj` against a separate copy of this input map
produced byte-identical L5X SHA-256
`0f9a80089b4471b719fc47e1bda7a56fa80f64badd604382abe8be873995f1dc`.
Producer commit: `923a9675a53637515c8a5088ff7eed41a9b3eb82`;
`L5xploderLib.dll` SHA-256
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44/ICU 77.1.
Input map SHA-256:
`6429bcca2d6a745df9957c71eb31920fd80fcdea099eaa8c2b1f29c94d3458db`.
This establishes producer acceptance and owner/ID controls; native serialization
is not an oracle for original physical spelling, opaque line endings or offsets.

`reference.L5X` is that actual native output, retained for the corpus comparator's
ordinary CI controls. The comparator separately checks each original source span
and payload before allowing the documented physical SFC/newline differences.
