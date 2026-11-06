# Authored structured-text restoration references

These sixteen small physical input sets were authored for offline tests and are
redistributable under this repository's license. No proprietary sample, ACD
binary or SDK output was copied. `cases.json` contains complete path-to-text
maps; `oracles/` contains actual output of the pinned native imploder.
`native-results.json` records each oracle's SHA-256 and its restored routine,
owner, edit variant, body attributes, positional line numbers and line text.
The public tests supply unsigned, test-generated manifests over these bytes;
the missing manifest here does not permit manifest-free public preview input.

The fixtures cover:

- Program and AOI owners reusing `Logic`, including a program descriptor whose
  physical routine filename is `Physical.xml`. Original and PendingEdits bodies
  retain their own attributes, descriptions, whitespace, blank and trailing
  lines. Inline AOI parameter/local-tag declarations stay with their owner.
- Present zero-byte sidecars under both owners, each restoring one empty line.
- A UTF-8 BOM and a lone CR: BOM is not ST text; the lone CR does not split a
  line, although native XML serialization normalizes it to LF within that line.
- Creating a missing STContent placeholder, distinguishing an absent edit
  attribute from a present empty attribute, and XML-decoded routine/variant
  attributes containing numeric references.
- Native matching for a routine whose Type is RLL, dotted extra sidecar suffix
  parts, a prefixed Routine local name with an empty-namespace STContent, and
  case-sensitive edit variants. `Pending` and `pending` remain distinct bodies;
  an unmatched existing placeholder stays empty.
- A namespaced vendor Line retained before the newly restored empty-namespace
  Line; the producer only matches its own empty-namespace line elements.
- Literal XML-looking ST content, including `]]>`, an ampersand, a `<Line>`
  spelling, and a numeric-looking character reference. Native serialization
  splits CDATA where required; these are ST characters, not inserted XML.
  The same text is crossed with both an RLL routine and an unmodeled prefixed
  routine so fragmented/unsupported representations preserve native CDATA shape.
  A repeated/adjacent/terminal `]]>` case also fixes the exact native section
  boundaries without claiming that its opaque text is valid ST grammar.

The reference path invokes `L5xSerializationOptions.LoadFromExplodedDir`,
`PersistenceServiceFactory.Create`, `L5xDefaultConfig.DefaultConfig` and actual
`L5xImploder.Implode`, including its StructuredTextSerializer. Producer commit:
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. Loaded `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44, ICU 77.1. No compiled
producer code is redistributed. Ordinary tests require Node dependencies only.

Current fixture SHA-256 values:

- `cases.json`: `7ccb5920b803386d5c5a6664fd1da5605f4ee4e515f42d67a15cbbe43d969e2c`
- `native-results.json`: `b6866d33caea4f67ac28dfd7b0aeccbd1ce77e6ae2caccd33e4146d35a7e82fa`

The native report enumerates empty-namespace Line children, matching the
serializer's selection. The namespaced-line case's vendor Line remains visible
in its actual XML oracle before the newly restored Line.

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned `L5xploderLib.dll`
and `YamlDotNet.dll`. Run inside the development Toolbox with build outputs
outside this checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

The generator removes its temporary physical input tree. It uses no private
corpus, ACD, Logix SDK, network service or Studio installation. Review regenerated
XML and hashes and rerun the structured-text parser tests afterward. Original
sidecar bytes and file-local line origins are distinct from vendor-normalized
XML text; native oracles are not evidence of source authenticity or importability.
