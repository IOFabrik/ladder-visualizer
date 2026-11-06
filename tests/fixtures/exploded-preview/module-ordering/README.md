# Authored module ordering references

These small controllers and module fragments were authored for offline tests and
are redistributable under this repository's license. They contain no copied
Rockwell sample project, ACD binary or SDK output. `cases.json` holds the exact
physical input fragments; `oracles/` holds actual vendor-imploded L5X references.
Tests consume both without .NET, the SDK, ACD access or a network connection.

The ten cases cover exact-case and surrounding-space names, literal tab/CRLF
normalization, decimal/hex tab and CR references, numeric LF versus literal LF,
escaped reference text, numeric letters and predefined/numeric ampersands.
Separate synthetic tests cover graph cycles, unnamed duplication and inline XML.

References were generated with `L5xImploder.Implode` and `L5xDefaultConfig` from
`ra-logix-designer-vcs-custom-tools` commit
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. The tested `L5xploderLib.dll` SHA-256
was `c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`, using
.NET SDK 10.0.112/runtime 10.0.12 in Fedora 44 with ICU 77.1. No DLL is checked in.

The regression compares the complete logical document, module resources/data,
mappings, coverage fragments, status and warnings through the shared builder and
the public L5X parser. It excludes `sourceElements` from logical-document equality:
preview evidence is physical-file-local until final origin rebasing. Tests assert
original ordered attributes, source/symbol attributes and exact raw bytes
separately. Module graph keys use native XML attribute interpretation; supported
grouped Name/ParentModule fields match the existing decoder's view of native
serialization. The legacy decoder remains unchanged.

To regenerate, build the pinned vendor helper and provide its directory containing
`L5xploderLib.dll` and `YamlDotNet.dll` as `VendorAssemblyDir`. Run the following
inside the development Toolbox (or prefix `dotnet` with the workspace's `podman
exec --user 1000 --workdir <checkout> controlzebra` command). Set `fixture_dir` and
`vendor_assembly_dir` to absolute paths. Build outputs stay outside the checkout.

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Regeneration replaces only the ten authored oracle files. Review their diff and
rerun `tests/parsers/exploded-preview-modules.test.ts` afterward.
