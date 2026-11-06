# Authored empty CDATA default-data controls

These small input files are authored and redistributable under the repository's
license. They independently exercise the STRING/default-data XML shape implicated
by the corpus parity investigation. They contain no private sample text, ACD
content, SDK export or copied InView declaration. The fixture makes no claim of
Studio importability, runtime logic correctness or schema validation.

`source-files.json` is a flat path-to-text map containing the controller skeleton,
v2 export options and two detached AOI descriptors. The physical owner directories
are `Physical` and `Preserve`; their semantic names are `EmptyStringControls`
and `InheritedSpaceControls`. Ordinary parser
tests construct an inventory over these exact UTF-8 bytes and read the committed
native `reference.L5X`, so no SDK, native assembly or private checkout is needed.

Controls and actual pinned native output (comment-only boundaries can introduce
formatting text that the existing typed default-data reader also observes):

| Control | Native representation |
| --- | --- |
| Parameter `Alpha` | STRING DataValue retains literal `<![CDATA[]]>` |
| Parameter `NonEmpty` | CDATA retains `authored & <literal>` |
| Parameter `Whitespace` | CDATA retains two spaces, tab, two spaces |
| Parameter `EmptyAttribute` | `Value=""` remains an explicit empty attribute |
| LocalTag `Message` | STRING Structure retains LEN=0 and DATA empty CDATA |
| LocalTag `WhitespaceMessage` | DATA CDATA retains two spaces |
| LocalTag `Messages` | Array / Element[0] / Structure DATA retains empty CDATA; Element[1] retains `fixture` |
| LocalTag `Nested` | Structure / ArrayMember / Element / Structure DATA retains empty CDATA |
| LocalTag `OrdinaryEmpty` | DATA retains a non-self-closing element with no CDATA/text |
| LocalTag `OrdinaryWhitespace` | Ordinary whitespace is removed; DATA remains non-self-closing, with no CDATA/text |
| LocalTag `OrdinaryNonEmpty` | Ordinary escaped text retains `authored &amp; &lt;literal&gt;` in XML |
| LocalTag `DirectPreserve` | Direct member `xml:space="preserve"` retains two spaces, tab, two spaces |
| LocalTag `StructurePreserve` | Structure-inherited `xml:space="preserve"` retains the same whitespace |
| LocalTag `AroundEmptyCdata` | Ordinary whitespace disappears around the retained empty CDATA |
| LocalTag `AroundNonEmptyCdata` | Ordinary whitespace disappears around retained CDATA `value` |
| LocalTag `MixedDefault` | Empty CDATA, comment and nonempty CDATA remain; adjacent ordinary whitespace disappears |
| LocalTag `MixedPreserve` | Direct preserve keeps all ordinary whitespace around the same mixed nodes; total scalar text is four spaces, `value`, two spaces |
| Second AOI LocalTag `InheritedPreserve` | AOI-root-inherited preserve retains two spaces, tab, two spaces |
| Second AOI LocalTag `OverrideDefault` | Direct member `xml:space="default"` overrides the AOI preserve and removes ordinary whitespace |
| Parameter `CommentBefore` | Source `  <!--c-->A` gains native LF/16-space formatting before the comment; the substantive `A` remains |
| Parameter `CommentAfter` | Source `A<!--c-->  ` loses trailing ordinary whitespace |
| LocalTag `MemberCommentBefore` | DATA source `  <!--c-->A` gains native LF/18-space formatting before the comment |
| LocalTag `MemberCommentAfter` | DATA source `A<!--c-->  ` loses trailing ordinary whitespace |
| Parameter `CommentsOnly` / LocalTag `MemberCommentsOnly` | Comment-only scalar receives native leading and closing LF/indent text |
| Parameter `CdataBeforeComment` / LocalTag `MemberCdataBeforeComment` | Empty CDATA before the comment suppresses native formatting text inside the scalar |
| Parameter `CdataAfterComment` / LocalTag `MemberCdataAfterComment` | Comment before empty CDATA receives leading native LF/indent text, with no closing indent |

The reference was generated with actual `L5xImploder.Implode`, the loaded v2
serialization options, `L5xDefaultConfig.DefaultConfig` and
`PersistenceServiceFactory.Create`. Producer source commit:
`923a9675a53637515c8a5088ff7eed41a9b3eb82`. The generator verifies the *loaded*
`L5xploderLib.dll` SHA-256 before imploding:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44 / ICU 77.1.
No compiled producer code is redistributed.

Hashes:

- `source-files.json`: `edfeb1c540e85a04cabca56e8f6fb0491a3c033a157eec83b62d0107adf2a83b`
- `reference.L5X`: `f9739362d7fe4f28add75147dd9e14840aa39f228ce7c697af83ae1176353af3`

To regenerate, set `fixture_dir` to this absolute directory and
`vendor_assembly_dir` to the directory containing the pinned `L5xploderLib.dll`
and `YamlDotNet.dll`. Run inside the development Toolbox, keeping build outputs
outside the checkout:

```sh
generation_dir=$(mktemp -d)
dotnet run --project "$fixture_dir/Generate.csproj" \
  -p:VendorAssemblyDir="$vendor_assembly_dir" \
  -p:BaseIntermediateOutputPath="$generation_dir/obj/" \
  -p:BaseOutputPath="$generation_dir/bin/" -- "$fixture_dir"
```

Review the regenerated exact XML and hashes. The generator removes only its own
temporary physical input tree.
