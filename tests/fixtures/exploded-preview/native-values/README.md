# Authored native XML value controls

These small input projects are authored and redistributable under the repository's
license. They contain no private sample, SDK export or ACD content. They exercise
the native XML load/save value semantics of exploded preview assembly, without
claiming Studio importability or runtime logic correctness.

`cases.json` contains sixteen independent cases. Each has an `id` and two flat
path-to-UTF-8-text maps, `files` and `literalFiles`. The maps differ only in XML
spellings that the pinned native producer treats equivalently. Both contain the
v2 export options, controller skeleton and detached definitions needed for the
case. Ordinary tests read these authored inputs and the committed golden XML;
they do not require .NET, native producer assemblies or private checkouts.

| Case | Controls |
| --- | --- |
| `flat-and-nested-numeric` | Controller Tag, DataType/Member, Module/Port, Task/ScheduledProgram, Trend/Pen, AlarmDefinition and DataLog attributes |
| `program-tags-and-routine` | Detached program Tag and default-data attributes, routine name, Rung Type and ordinary RLL text; native-restored Number remains a separate control |
| `inline-skeleton` | Skeleton/controller metadata and inline controller Tag, Program, AOI parameter, local and description values |
| `inline-program` | Program descriptor and inline Tag, parameter, local and description values |
| `attribute-whitespace` | Literal attribute tabs versus XML-normalized spaces; decimal versus hexadecimal character references for retained tabs, LF and CR |
| `ordinary-text-and-cdata` | Ordinary character references, escaped numeric-looking text, unchanged CDATA literals, comments and nested element boundaries |
| `atomic-final-depths` | Atomic DataValue/DataValueMember metadata with comments at skeleton, controller, program-descriptor and program-Tag depths |
| `primitive-wildcard-root` | A primitive wildcard XML root whose grouped value changes after native value projection |
| `inherited-space-preserve` | Controller/program `xml:space="preserve"` inherited across detached file boundaries, with comment-only and empty-CDATA default data |
| `opaque-wrapper-values` | AOI/routine EncodedData wrapper and descendant attributes, ordinary payload references, unchanged numeric-looking CDATA payload |
| `supported-configuration-values` | Axis, CoordinateSystem, MotionGroup and Message parameter maps, including outside spaces and XML attribute whitespace |
| `xml-whitespace-boundaries` | Literal/numeric NBSP and U+2003, comment boundaries, ordinary XML space/tab/LF/CR, interior CR and retained CDATA in scalar/default/structured data |
| `opaque-identity-values` | Both physical opaque wrappers spell Name and EncodedType with character references; their native logical identity matches the existing Name-only case |
| `decoded-opaque-identity` | The AOI opaque routine becomes one decoded Protected RLL/NOP routine; the program's embedded opaque wrapper stays unchanged |
| `opaque-target-name-use` | Routine export target selection with physical Name and Use character references and a literal EncodedType; explicit Use overrides a different TargetName |
| `opaque-target-name-type-use` | The same Routine export target with physical Name, EncodedType and Use character references |

The 103 `physicalAttributes` declarations name the original `filePath`, physical
SAX `sourcePath`, final `logicalPath`, attribute and physical decoded value. Their
paths and values were authored independently of preview lookups. They are evidence
for the original file/header/origin contract: numeric-reference spellings and
literal tabs remain observable in physical evidence. The logical assembled
document, including logical source headers, must instead match the native golden.
The declarations are not exceptions to logical native parity.

`opaque-wrapper-values` additionally declares two `physicalOpaque` entries, each
with `filePath`, `sourcePath`, `logicalPath`, `payload`, `literalPayload`,
`attributes` and `literalAttributes`. These describe the original protected
payload and wrapper values on each side, independently of the golden's XML
serialization. Ordinary `&#55;` is retained in physical payload evidence, while
the literal side contains `7`; numeric-looking CDATA stays literal on both sides.
The authored skeleton also retains a BOM and CRLF physical input control.

`opaque-identity-values` extends the existing opaque case by changing only both
lexical `EncodedType` values to `Ro&#117;tine`; its literal map retains `Routine`.
Its ten physical attribute declarations and two opaque ledgers retain those
original spellings. The resulting native bytes exactly equal the existing
Name-only opaque golden. `decoded-opaque-identity` changes only the AOI descriptor's
direct `Routines/EncodedData` into `<Routine Name="Protected" Type="RLL">` with
one explicitly numbered NOP rung. The program's embedded EncodedData remains;
the five retained physical attribute declarations and one opaque ledger belong
only to that program file. Both paired input maps are actually imploded, so the
protected/decoded transition has independent native references in both directions.
All prior twelve cases and golden bytes remain unchanged.

The two `opaque-target-*` cases set the controller envelope's `TargetType` to
`Routine`, `TargetCount` to `1` and `ContainsContext` to `true`.
`opaque-target-name-use` sets `TargetName` to `Logic`; the name/type/use case keeps
`TargetName="Protected"`. The AOI wrapper alone has physical `Use="Tar&#103;et"`
versus the equivalent literal `Use="Target"`. The program wrapper remains
unchanged. Native target selection identifies the AOI wrapper with logical Name
`Protected`, EncodedType `Routine` and Use `Target`, including when `TargetName`
names the decoded `Logic` routine. This isolates explicit Use precedence from
name matching. Both input maps within each case produce identical native bytes.
Their physical ledgers retain the original entity spellings independently of
those logical target fields. These additions preserve all prior fourteen input
cases and golden bytes.

The goldens were generated using actual `L5xImploder.Implode`, loaded v2 options,
`L5xDefaultConfig.DefaultConfig` and `PersistenceServiceFactory.Create`. The
generator materializes the two maps in independent temporary directories, invokes
the producer for each, requires byte-identical outputs and saves one golden per
case. `oracles/native-results.json` records all 32 actual output hashes. An
independent XML occurrence-path check verified that all declared logical paths
exist in those goldens.

Producer source commit: `923a9675a53637515c8a5088ff7eed41a9b3eb82`.
The generator verifies the loaded `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Generation used .NET SDK 10.0.112/runtime 10.0.12 in Fedora 44 Toolbox.
No compiled producer code is redistributed.

Input and result hashes:

- `cases.json`: `529502c6f25870b181efb18f29324d3f76c0ea9d97fcca6d3af35e0154d980da`
- `oracles/native-results.json`: `76157972df853e472a4701bdf663346cbdbb1a96c50b8dc554f5a7be6f08929d`

| Golden | SHA-256 |
| --- | --- |
| `flat-and-nested-numeric.L5X` | `ee2053d4382ab510b6b863137ee8da23afa20bff4c05fe307ff60a5af1e47ad7` |
| `program-tags-and-routine.L5X` | `ee2053d4382ab510b6b863137ee8da23afa20bff4c05fe307ff60a5af1e47ad7` |
| `inline-skeleton.L5X` | `ee2053d4382ab510b6b863137ee8da23afa20bff4c05fe307ff60a5af1e47ad7` |
| `inline-program.L5X` | `ee2053d4382ab510b6b863137ee8da23afa20bff4c05fe307ff60a5af1e47ad7` |
| `attribute-whitespace.L5X` | `d4757d3ce3e7a937315ea5ed8518e178957dc7ef60516185e0d2da3b278d769a` |
| `ordinary-text-and-cdata.L5X` | `83d82d3e3d1926f4400ab977989dca8c54e14686ac11525d23a92ffc4f001e18` |
| `atomic-final-depths.L5X` | `a19f8ef8387a6df7cf710c1755cb48c6ae54cab4423c4ebcb1426a2e85a34929` |
| `primitive-wildcard-root.L5X` | `fd7fd66210b80d55ccd963cd9dca7ba1fbad69ef17c7e3a578606c27632964ff` |
| `inherited-space-preserve.L5X` | `fb123faf89422fe951a1d836935219c449a138103af76d25ae54355be32595fe` |
| `opaque-wrapper-values.L5X` | `97f1c8fc9ef67f3732fd7220ba0fdd7aca1fca91a8dd18ea4f5b241156943aab` |
| `supported-configuration-values.L5X` | `b8f1e37a4be1cad1a02282fb9b062a5f3cefa84cdb7ec93eec4e49827b0aa2ce` |
| `xml-whitespace-boundaries.L5X` | `bdef11737440424b16cf07339e26d0cfb7542e4300188320ce26acdbc794dfc7` |
| `opaque-identity-values.L5X` | `97f1c8fc9ef67f3732fd7220ba0fdd7aca1fca91a8dd18ea4f5b241156943aab` |
| `decoded-opaque-identity.L5X` | `9a40e0a773e4858803c0555ea4d6f015018fc918ae438bcd12ab8090c3f81678` |
| `opaque-target-name-use.L5X` | `d2bdd748e79a48808d80f32ac10475ee18da9c81657576ade8c5e20af84bc2a1` |
| `opaque-target-name-type-use.L5X` | `43e0fc520aa517c6b6551d4879d8482d304ab5b6fd4653a7ded5bf26fb4623cd` |

The whitespace ensemble distinguishes XML whitespace (space, tab, LF and CR)
from other Unicode whitespace. Native output keeps NBSP and U+2003 as meaningful
scalar text while removing ordinary XML-whitespace-only text. Its controller
`UnicodeLiteralNbsp`, `UnicodeNumericNbsp` and `CdataNbsp` values contain one NBSP;
`UnicodeEmSpace` contains U+2003. `UnicodeCommentNbsp` contains LF, twelve spaces
and NBSP because native serialization indents before its comment. `XmlSpace`,
`XmlTab`, `XmlLf` and `XmlCr` have no scalar value. `XmlCommentTab` contains LF,
twelve spaces, LF and ten spaces, reflecting native comment-only formatting.
`XmlInteriorCr` becomes `A\nB`, and `CdataWhitespace` retains ` \t\n\n `.
Program `P` parameter `Param` default data contains LF, sixteen spaces and NBSP;
local `Loc` default data contains U+2003. Program Tag `Ptag` has structure members
`Input` (NBSP), `XmlSpace` (absent value) and `Cdata` (` \t\n `). These are native
output observations, not trimming rules applied by the fixture comparator.

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned DLL and its
`YamlDotNet.dll` dependency. Run inside the development Toolbox with build outputs
outside the checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Expected output: `Generated 32 native sides; 16 equivalent pairs have identical native bytes.`
Review exact regenerated XML and hashes. The generator removes only its own
temporary physical input directories.
