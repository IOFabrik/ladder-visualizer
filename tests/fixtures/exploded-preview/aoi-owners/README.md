# Authored AOI owner reference

These nine small physical inputs were authored for offline tests and are
redistributable under this repository's license. They model the producer's
AOI/program directory layout without copying a proprietary sample, ACD binary
or Logix SDK output. `source-files.json` is a flat path-to-text map;
`reference.L5X` is actual output of the pinned vendor imploder.

The physical AOI directories `A` and `B` declare semantic owners `First` and
`Second`. Both AOIs and program `P` contain a routine named `Logic`, with distinct
rung instructions and comments. The first AOI deliberately declares parameters
`Zulu`, `Alpha` and local tags `ZLocal`, `ALocal` in that order. Their decorated
default values remain inline. A third AOI directory contains an `EncodedData`
root named `Protected`, testing the collection's wildcard attachment and shared
protected-content coverage. All data types are built-ins; no dependency edges or
original-order hints are present. AOI dependency ordering is tested separately.

The source map does not include a manifest. The public-parser test supplies an
unsigned, test-generated v2 inventory over these exact bytes; this fixture does
not make manifest-free public previews valid. It neither claims Studio
importability nor gives the authored payload cryptographic authenticity.

Generated through `L5xSerializationOptions.LoadFromExplodedDir`,
`PersistenceServiceFactory.Create`, `L5xDefaultConfig.DefaultConfig` and
`L5xImploder.Implode` using producer commit
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. The loaded
`L5xploderLib.dll` SHA-256 is
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime provenance: .NET SDK `10.0.112`, runtime `10.0.12`, Fedora 44 and ICU
`77.1`. No compiled producer binary is redistributed. The generated XML retains the
vendor's UTF-8 BOM and serialization rather than being hand assembled by the
TypeScript reader under test.

Fixture SHA-256 values:

- `source-files.json`: `cdec64a3aca881bf8f5e2c692464fdcdc2fcc62a6c0aa3bb9a29196664e4daae`
- `reference.L5X`: `663f0b1801259c45ba8d12e97650b0e7f766d00191bc8aa2a116e3ecc36f8ebd`

Additional native probes replaced parameter `Zulu`, local tag `ZLocal`, parameter
type `BOOL` and default value `7` with equivalent numeric character references.
Each regenerated the exact reference hash above. Plain description text
`First authored &#65;OI owner` instead serialized as
`<Description>First authored AOI owner</Description>`, with output SHA-256
`64de02e85f98a883966208dd5233c28160f033614661087953c38d237bf0f76a`.
Escaped reference text and CDATA literals remained literal. TAB/LF references in
ordinary text remained literal characters; a CR reference became logical LF.
The public tests retain these typed-value controls while asserting that original
file bytes and numeric-reference attribute evidence remain unchanged.

Native mixed-content controls also confirm that ordinary text around an element
or processing instruction is trimmed per segment, while a removed XML comment
does not split that segment. Decorated atomic values instead retain concatenated,
untrimmed text/CDATA, including primitive `DataValue` and `DataValueMember` leaves.
The regression cases cover both representations and their independent metadata.

Ordinary tests need Node dependencies only. Regeneration uses .NET 10 and the
pinned producer's `L5xploderLib.dll` and `YamlDotNet.dll`. Set `fixture_dir` to
this absolute directory and `vendor_assembly_dir` to the directory containing
those assemblies. Run inside the development Toolbox, keeping build outputs
outside this checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Review the regenerated reference, verify the hashes and run
`tests/parsers/exploded-preview-aois.test.ts` afterward. The generator creates
and removes its temporary physical input tree; it reads no private corpus.
