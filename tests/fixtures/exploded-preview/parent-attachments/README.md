# Authored native parent-attachment evidence

These 30 small cases were authored for offline tests and are redistributable under
the repository's license. No proprietary sample, ACD or SDK output was copied.
`source-cases.json` records physical input fragments and the actual vendor's
consumed marker count. Ordinary tests use this JSON without .NET or network.
The generator builds each minimal preview and calls the actual L5xImploder in a
temporary directory; no producer binary or generated bin/obj is redistributed.
Private reader fixtures intentionally omit manifests and do not imply public
acceptance without a verified inventory.

The matrix covers controller Tags/Programs and program Tags: local/inherited
default namespaces, empty resets, namespaced ancestors and mixed unknown/eligible
wrappers. The vendor's unprefixed XPath ignores nonempty-namespace parents.
Resetting a collection cannot repair an ineligible Controller ancestor; a wildcard
program descriptor can carry a namespace and reset its own Tags child. Marker
counts prove actual consumption separately from full-document source formatting.
Tests also retain raw bytes and unfamiliar siblings. Duplicate eligible wrappers
are deliberately rejected by the preview's safe profile even though the native
producer takes the first; those three controls are not parity defects.

Producer pin: `923a9675a53637515c8a5088ff7eed41a9b3eb82`.
Actual L5xploderLib.dll SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112 / runtime 10.0.12, Fedora 44 Toolbox, ICU 77.1.

Set `fixture_dir` to this directory and `vendor_assembly_dir` to the directory
containing the pinned L5xploderLib.dll and YamlDotNet.dll. Run inside Toolbox, or
prefix dotnet with `podman exec --user 1000 --workdir <checkout> controlzebra`:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Review the regenerated JSON and run `tests/parsers/exploded-preview-boundary.test.ts`.
