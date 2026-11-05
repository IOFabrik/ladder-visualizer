# Authored DayOfWeek preview pair

These are small, redistributable **authored test fixtures**, modeled on the
manifest-backed v2 XML layout observed in `AB-samples` at
`a91dbe8f69107fe4e4e2cff5febca812312a33c1`, under
`ACD files/v34/DayOfWeek.preview`. They contain no copied calendar algorithm or
ACD binary and do not claim Studio importability or calendar correctness.
The similarly named repository-root `DayOfWeek.L5X` is an older v17 export;
it was not used as a reference.

The authored controller reports Studio `34.01`, has one UDT, one module, one
controller BOOL tag, one program BOOL tag, and one continuous task scheduling
`MainProgram`. Its main routine `Test_DOW` has four rungs. Rung 1 reads the
controller-scoped `Test_CurrentDate` and writes the program-scoped `Result`.
Only that contact changes, from `XIC` in `previous.preview` to `XIO` in
`current.preview`. The previews differ in just this routine XML and their
manifests. Original preview rung numbers are omitted, as in the producer layout.

Both manifests say `fixture.testGenerated: true`; they are unsigned test
inventories, not producer-signed originals. Their `source` records are synthetic
revision markers: no file named `synthetic/DayOfWeek.ACD` exists, `sizeBytes` is
zero, and the digests hash the strings `Authored previous revision` and
`Authored current revision`, respectively. These distinct markers exercise
comparison of explicitly selected revisions without asserting ACD authenticity.
The generator records the SHA-256 of that preview's actual `export-options.yaml`
bytes and the pinned producer revision below.

`previous.L5X` and `current.L5X` were each produced from their corresponding
authored preview with the actual vendor `L5xImploder`, not assembled by the
TypeScript reader under test. The producer is
`ra-logix-designer-vcs-custom-tools` at
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. The baseline Ladder Visualizer revision
is `1bc9ae35899a2da3d29e275bb3cb1e92cb94f67e`. The reference generator invokes
`L5xSerializationOptions.LoadFromExplodedDir`, `L5xDefaultConfig.DefaultConfig`,
and `PersistenceServiceFactory.Create`, then `L5xImploder.Implode`. That path
uses no ACD, Logix Designer SDK, network service, or Studio installation.

## Regeneration

Ordinary Vitest runs consume the checked-in pair and need only Node dependencies.
Regenerating the L5X references additionally requires .NET 10 and
`L5xploderLib.dll` plus `YamlDotNet.dll` built from the pinned producer revision.
Verify the producer checkout commit before building its library. From this
repository root, set `fixture_root` to the absolute path of this directory and
`vendor_assemblies` to the absolute directory containing those two assemblies:

```sh
node tests/fixtures/exploded-preview/day-of-week/refresh-inventories.mjs
dotnet run --project tests/fixtures/exploded-preview/day-of-week/reference-generator \
  -p:VendorAssemblyDirectory="$vendor_assemblies" -- "$fixture_root"
npx vitest run tests/parsers/exploded-preview-fixtures.test.ts --maxWorkers=1
```

Edit only the intended payload, refresh both inventories, and generate each
reference from its own preview. `reference-generator/bin` and `obj` are ignored.
The fixture contract independently checks every declared size and SHA-256,
inventory completeness, the two changed physical files, four restored rung
positions, one typed rung/routine/program change, and zero supported changes for
a formatting-only derivative. No sample checkout is consulted by ordinary tests.
