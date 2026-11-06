# Authored logical and physical source evidence

`source.json` is wholly authored, redistributable test data under this repository's
license. It contains no ACD, SDK output or proprietary sample. `files` records
physical fragments; `expectedFullXml` is an authored logical assembly that keeps
the exact mixed text/CDATA payloads and original CRLF/CR. It is deliberately not
described as native-writer output: a serializer can alter physical line endings.
The fixture is data-only and needs no generator, .NET or network.

The unnamed Module is visited before Child, whose absent ParentModule matches
the absent Name, then appended again with unnamed modules. This matches the
pinned producer's SortModules behavior established by the adjacent module-ordering
native references (vendor `923a9675a53637515c8a5088ff7eed41a9b3eb82`). The two
logical occurrences share one physical node identity. Tests require both headers
and both opaque payload occurrences, alongside a standalone EncodedData root and
two nested wrappers. They compare complete logical document fields with the
existing L5X parser and assert raw physical bytes separately.
