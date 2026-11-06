# Authored program ownership reference

This small controller and its program/tag fragments were authored for offline
tests and are redistributable under this repository's license. No proprietary
sample, ACD binary or Logix SDK output was copied. `source-files.json` records
the nine physical input files; `reference.L5X` is actual vendor-imploded output.
The fixture has no manifest because it tests private assembly before the public
inventory gate; it does not imply that a manifest-free public preview is valid.

The reference covers case-insensitive physical descriptor selection with different
XML Name/MainRoutineName metadata, physical owner ordering, inline tag order, and
three distinct Shared tags: controller 100, SemanticAlpha 10, SemanticBeta 20.
Tests compare the complete logical document, status and warnings with the public
L5X parser. Only `sourceElements` is excluded from that equality because physical
file-local evidence is rebased later; original XML source attributes and raw bytes
are asserted separately. Missing/ambiguous owner diagnostics and conservative
physical directory-alias rejection are stricter product rules than the producer's
silent omission, exercised by separate synthetic cases.

Additional metadata cases compare Name/MainRoutineName whitespace and reference
variants with the native serialization view through the complete shared builder.
Only these two grouped program attributes are derived: numeric spaces normalize
to ordinary spaces, TAB/LF/CR references retain canonical native spellings, and
escaped reference text is expanded once. Original ordered attributes, source
metadata and bytes stay unchanged; the same private interpreter serves modules.

Generated with `L5xImploder.Implode` / `L5xDefaultConfig` from vendor commit
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. Tested `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112 / runtime 10.0.12, Fedora 44, ICU 77.1. No binary is
redistributed. Normal test execution needs no .NET, network, ACD or SDK access.

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned `L5xploderLib.dll`
and `YamlDotNet.dll`. Run inside the development Toolbox (or prefix `dotnet` with
`podman exec --user 1000 --workdir <checkout> controlzebra`). Keep generated build
outputs outside the checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Review the regenerated reference and run
`tests/parsers/exploded-preview-programs.test.ts` afterward.
