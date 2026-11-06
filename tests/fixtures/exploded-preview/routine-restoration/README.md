# Authored routine restoration references

These 15 small cases were authored for offline tests and are redistributable under
this repository's license. No proprietary sample or ACD output was copied.
`source-cases.json` supplies the physical descriptor fragments; `reference.json`
contains 16 detached roots extracted from actual vendor-imploded L5X. The generator
creates its minimal controller envelope and options in a temporary directory.
These private assembly cases omit a manifest and do not imply public acceptance
of a manifest-free preview. Test execution needs no .NET, ACD, SDK or network.

The references cover separate zero-based numbering for each direct RLLContent,
Number-first attribute order, primitive rungs, nested controls, absent/empty
bodies, wildcard roots, inline preservation and distinct program/AOI Logic roots.
Default namespaces remain meaningful: only empty-namespace direct bodies/rungs
participate, namespaced rungs do not count, and an explicit empty namespace reset
restores matching. Unknown namespaced subtrees retain their original numbers.
Separate parent-selection controls follow the producer's `Routines/*` XPath:
local/inherited default namespaces prevent attachment, while an empty reset
allows it. Filter eligible wrappers before requiring uniqueness and preserve
unknown siblings; duplicate eligible wrappers fail under the safe preview profile.
Five native Name controls establish single expansion of numeric/escaped references,
numeric whitespace serialization and literal-tab normalization. Tests also compare
supported document fields, coverage, status and warnings through the common builder.
Original raw bytes, source attribute maps and file-local origins are checked
separately; derived Number and grouped Name values do not replace physical evidence.
Full-document logical source rebasing belongs to the public assembly stage.

Generated with `L5xImploder.Implode` and `L5xDefaultConfig` from vendor commit
`923a9675a53637515c8a5088ff7eed41a9b3eb82`; inverse rules are in
`Transformation/LadderLogicLineNumberTransformer.cs`. Actual `L5xploderLib.dll`
SHA-256: `c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112 / runtime 10.0.12, Fedora 44 Toolbox, ICU 77.1.
No producer binary is redistributed.

Set `fixture_dir` to this absolute directory and `vendor_assembly_dir` to the
directory containing the pinned `L5xploderLib.dll` and `YamlDotNet.dll`. Run inside
the Toolbox (or prefix `dotnet` with `podman exec --user 1000 --workdir <checkout>
controlzebra`). Keep generated build outputs outside the checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Review regenerated references and run `tests/parsers/exploded-preview-routines.test.ts`.
