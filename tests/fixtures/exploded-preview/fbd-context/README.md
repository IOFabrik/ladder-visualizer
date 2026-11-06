# Authored FBD cross-file context references

These two small input sets are authored, redistributable fixtures under this
repository's license. They adapt the FBD topology and XML shape already present
in `tests/fixtures/l5x/fbd-level-control-v35.L5X`, the repository's sanitized
export-derived level-control fixture. The AOI call/parameter profile comes from
`fbd-aoi-ports-v35.L5X`; the AOI-local decorated DefaultData pattern comes from
`fbd-aoi-v35.L5X`. No private AB-samples content, ACD binary or new SDK export was
copied into these fixtures.

The authored sanitizations are explicit: a small IRef/ADD/HLL pattern replaces
the larger level-control circuit; names, positions and wires are simplified;
ORef and Function controls are added; tags and routine XML are detached into v2
physical files; the envelope reports SoftwareRevision `34.01` and processor
`1756-L85E`; and synthetic controller/program/AOI scope shadows are added. These
inputs test reader/context behavior. They do not claim original-project logic,
Studio importability, field correctness or source authenticity.

`cases.json` contains complete path-to-text maps: 12 physical files for
`level-context`, 15 for `aoi-context`. The public tests construct unsigned,
test-generated v2 inventories over these exact bytes. No manifest-free public
preview input is implied. `oracles/` contains actual native implosions;
`native-results.json` records their hashes and physical FBD element/connection
attributes. Ordinary tests consume these files using Node dependencies only.

Both cases detach the ProcessSimulation program, MainFBD routine and scoped
tags. A same-named controller SharedBlock has WrongControllerInput/Output ports;
Other/MainFBD uses its own SharedBlock whose SourceA/SourceB/Dest are DINT. The
ProcessSimulation SharedBlock instead has REAL members. `level-context` adds
LimitBlock and a built-in Function ADD, exercising processor/software context.
`aoi-context` attaches semantic ValveAOI through physical directory ZValve. Its
Command/State/Feedback/Running/HiddenStatus declaration order is preserved; State
is InOut, and HiddenStatus is invisible. Its owned FBD Logic routine reads the
AOI-local SharedBlock DefaultData, with LocalIn REAL and LocalOut BOOL ports.

Expected supported port evidence through the existing native-L5X reader:

| Owner / element | Ports |
| --- | --- |
| ProcessSimulation ADD 2 | SourceA/SourceB REAL inputs; Dest REAL output |
| Other ADD 2 | SourceA/SourceB DINT inputs; Dest DINT output |
| ProcessSimulation HLL 4 | In REAL input; Out REAL output; HighAlarm/LowAlarm BOOL outputs |
| ProcessSimulation Function ADD 6 | SourceA/SourceB inputs; Dest output |
| ProcessSimulation ValveAOI 20 | Command/Feedback inputs; Running output; State binding to ValveState |
| ValveAOI Logic SRTP 3 | LocalIn REAL input; LocalOut BOOL output |

The native output is produced through `L5xSerializationOptions.LoadFromExplodedDir`,
`PersistenceServiceFactory.Create`, `L5xDefaultConfig.DefaultConfig` and actual
`L5xImploder.Implode`. Producer commit:
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. Loaded `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44, ICU 77.1. No compiled producer
code is redistributed. No private corpus, ACD, Logix SDK or network service is
required for ordinary tests or regeneration.

Fixture SHA-256 values:

- `cases.json`: `7b1fa2fe1db2d3ebbd1bdc1ef3747512ce7d1717a51ac0032330c487ce0bf012`
- `native-results.json`: `bdc878e267609141726d226e2f851e30092fd8ce8f7596d4ced30dfa79fb2b23`
- `level-context.L5X`: `c57c0a269f3c47777d03b62d4ea249beb604126ddf41f823617690fc799f5b8c`
- `aoi-context.L5X`: `67406375356b8baa378c391d6207f06490163b130db0e1e7c8d48289a20614fc`

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned `L5xploderLib.dll`
and `YamlDotNet.dll`. Run inside the development Toolbox, keeping build outputs
outside this checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

The generator removes its temporary physical input tree. Review regenerated
XML/hashes and rerun the exploded-preview FBD context parser tests afterward.
