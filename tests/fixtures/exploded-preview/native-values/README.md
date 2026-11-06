# Authored native XML value controls

These small input projects are authored and redistributable under the repository's
license. They contain no private sample, SDK export or ACD content. They exercise
the native XML load/save value semantics of exploded preview assembly, without
claiming Studio importability or runtime logic correctness.

`cases.json` contains twelve independent cases. Each has an `id` and two flat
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

The 68 `physicalAttributes` declarations name the original `filePath`, physical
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

The goldens were generated using actual `L5xImploder.Implode`, loaded v2 options,
`L5xDefaultConfig.DefaultConfig` and `PersistenceServiceFactory.Create`. The
generator materializes the two maps in independent temporary directories, invokes
the producer for each, requires byte-identical outputs and saves one golden per
case. `oracles/native-results.json` records all 24 actual output hashes. An
independent XML occurrence-path check verified that all declared logical paths
exist in those goldens.

Producer source commit: `923a9675a53637515c8a5088ff7eed41a9b3eb82`.
The generator verifies the loaded `L5xploderLib.dll` SHA-256:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Generation used .NET SDK 10.0.112/runtime 10.0.12 in Fedora 44 Toolbox.
No compiled producer code is redistributed.

Input and result hashes:

- `cases.json`: `4168638719c40f7799e65c44d53cb145f6b1728a217a27cbcfeb0759fab92d76`
- `oracles/native-results.json`: `b8214dcd6c4525c9c1d2723f84aff099a17308a5cf967d63e34f7a5fd14ec02e`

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

Expected output: `Generated 24 native sides; 12 equivalent pairs have identical native bytes.`
Review exact regenerated XML and hashes. The generator removes only its own
temporary physical input directories.
