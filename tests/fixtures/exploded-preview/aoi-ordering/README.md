# Authored whole-controller AOI ordering references

These 30 small controllers and physical fragments were authored for offline
tests and are redistributable under this repository's license. No proprietary
sample, ACD binary or SDK output was copied. `cases.json` contains complete
path-to-text maps. The public tests supply unsigned, test-generated inventories;
the absent manifest here does not permit manifest-free public preview inputs.

`oracles/` contains 28 actual pinned-vendor implosions. `native-results.json`
records their SHA-256 values, XML-decoded names, physical marker order and the
two expected native dependency-cycle errors. Physical `Marker` attributes let
tests distinguish duplicate, whitespace and reference-spelled names without
using the implementation's semantic interpretation as the ordering oracle.

The cases exercise indirect AOI-to-UDT-to-AOI edges; authoritative explicit
dependencies, including empty/duplicate blocks; case-sensitive and untrimmed
identity; numeric/predefined/escaped XML reference interpretation; independent,
missing, conflicting, self and cyclic hint chains; inline definitions; a
protected wildcard definition; unnamed and duplicate definitions; shared
DataType/AOI namespace collisions; default namespaces; and a pure UDT cycle.
Duplicate inline DataTypes containers verify the whole-document phase selects
the first eligible container, while detached attachment ambiguity stays guarded.
The binding fixture adds detached routine calls with conflicting program tag
scopes and deliberately nonalphabetical AOI parameter/local-tag declarations.

Tests compare full logical documents, IDs, resource data, coverage, warnings and
status against each native reference. Only `sourceElements` is excluded from
that equality: its headers must retain physical file spelling, and their file
origins and exact original bytes are checked separately. The first direct
ordering hint is removed from the logical tree while a second direct hint and
all physical bytes remain available. An additional generated 12,000-UDT chain
tests stack safety without increasing the XML nesting depth; it is not a
redistributed corpus project or a separate native-reference claim.

Long AOI-chain and shared-UDT fanout cases also exercise bounded graph work.
Reached AOIs enforce their own prerequisites, avoiding redundant transitive
edges. `maxXmlNodes` additionally caps dependency-edge visits before allocation;
excess work reports `PREVIEW_AOI_GRAPH_LIMIT_EXCEEDED` with original files still
readable. This derived-work bound is separate from inventory integrity.

Producer: `ra-logix-designer-vcs-custom-tools` commit
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. Loaded `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Generation uses `L5xSerializationOptions.LoadFromExplodedDir`,
`PersistenceServiceFactory.Create`, `L5xDefaultConfig.DefaultConfig` and actual
`L5xImploder.Implode`, including its whole-document `AddOnInstructionOrderer`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44, ICU 77.1. No compiled
producer code is redistributed. Ordinary tests use Node only.

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned `L5xploderLib.dll`
and `YamlDotNet.dll`. Run inside the development Toolbox and keep build outputs
outside the checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

The generator removes its temporary physical input tree. It reads no private
corpus, network service, SDK or ACD file. Review regenerated references/hashes
and run `tests/parsers/exploded-preview-aoi-ordering.test.ts` afterward.
