# Authored preview-comparison native pairs

These small inputs are authored, redistributable fixtures under the repository
license. XML shapes reuse the public contracts already exercised by the
repository's synthetic owner, RLL, ST and raw-SFC fixtures. No private corpus
text, ACD content or new SDK export was copied. They do not claim Studio
importability or runtime logic correctness.

These fixtures establish the current comparison contract. The
[approved comparison qualification](../../../../docs/document-comparison.md#required-qualification)
adds pending requirements for Git-file scope, per-file availability, and
inspectable change details. These pairs alone do not establish that future contract.

`cases.json` contains seven pairs. Each side is an independent flat
`Record<path,text>` including its independently generated valid `manifest.json`.
The unsigned test inventories contain `fixture.testGenerated=true`; publisher
trust and pairing with an ACD are separate concerns. Every declared byte count
and SHA-256 is calculated from that side's exact UTF-8 payload, excluding the
manifest itself. The `expected.projectFiles` and `expected.metadataFiles` lists
are independently asserted from actual previous/current strings. They are not
computed from the comparison implementation.

Each case has `{id,previous,current,expected}`. `expected.affected` supplies small
routine selectors `{kind,owner,name,xml,sidecar?,field?,line?,onlineEditType?}`.
`field` is a typed routine-data selector; `xml` separately identifies the complete
original XML descriptor. `line` is the one-based physical sidecar line. Absent
`onlineEditType` denotes the base body, distinct from a present empty variant.
Non-routine/source-only pairs keep `affected` empty.

| Case | Exact intended change and controls |
| --- | --- |
| `rll-contact` | Only program-owned `Logic` changes XIC(Ready) to XIO(Ready). Same-named AOI-owned `Logic` stays unchanged. |
| `st-sidecar` | Only program-owned base `Logic.st` changes Count := 1 to Count := 2. CRLF and two trailing blank lines remain. PendingEdits, present-empty edit variant, Original and same-named AOI `Logic` stay unchanged; the AOI sidecar is zero bytes. |
| `xml-formatting` | Only whitespace/line endings around program Routine XML elements change. Native previous/current outputs are byte-identical. |
| `xml-bom` | Only an actual UTF-8 BOM is added to program Routine XML. Native outputs are byte-identical. |
| `manifest-only` | Only generator.helperVersion metadata changes, with identical inventory/payload. Native outputs are byte-identical. |
| `sfc-header` | Supported routine Description changes from Authored before to Authored after, with stable name/type. Raw SFC is retained, including CRLF, a multibyte prefix and fake closing tag in a comment. Body coverage remains unavailable. |
| `controller-description` | Only controller Description changes. It exercises controllerInfo.changes while the legacy totalChanges remains zero. No routine is affected. |

Physical program directory `P` has semantic owner `ProgramOwner`; physical AOI
directory `A` has semantic owner `AOIOwner`. Both have `Logic` routines. The ST
program declares bodies in base/PendingEdits/present-empty/Original order. The
base edit is `stContent.0.text`; its online-edit attribute is absent. The base and
PendingEdits sidecars each contain three physical lines including two trailing
empty lines. The AOI zero-byte sidecar reconstructs one empty line. Existing ST
variant handling and line numbering remain the parser's authority.

`oracles/<id>.previous.L5X` and `.current.L5X` are the actual native implosions
for every pair side, not manually assembled XML. `oracles/native-results.json`
records all fourteen output hashes and each original manifest hash. Native calls
use loaded v2 options, `L5xDefaultConfig.DefaultConfig`,
`PersistenceServiceFactory.Create` and actual `L5xImploder.Implode`. Producer
source commit: `923a9675a53637515c8a5088ff7eed41a9b3eb82`. The generator verifies
the loaded `L5xploderLib.dll` SHA-256 before producing any oracle:
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
Runtime: .NET SDK 10.0.112/runtime 10.0.12, Fedora 44 / ICU 77.1. No compiled
producer is redistributed. Ordinary tests use committed bytes and require no
private checkout, native assembly, SDK or network access.

`cases.json` SHA-256: `5de6260f2d49911190188b1d23712780e2ed8203d704a28b290588380d2e9fe6`.

`oracles/native-results.json` SHA-256: `6085c1b8fb7c6eb6e1dbc8bc6314bede7cad16dde51412b8a58406a7e7cf5332`.

| Case | Previous SHA-256 | Current SHA-256 |
| --- | --- | --- |
| `rll-contact` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` | `19209a99e40f0eb94a39f3c4e54a15d9bc48a29e3d6b46888ab060682d8bd84c` |
| `st-sidecar` | `c668fed12a0dab636ed314a449d8e1890a145d947ec5ef90e5eb93956cbc1fe4` | `f87a8eb19dc1361e8faf0775b3de6634acc5b0e1438baa2dd15e5bb6b7c138e6` |
| `xml-formatting` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` |
| `xml-bom` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` |
| `manifest-only` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` | `9201e317d2d69c97fbfb4771d2e58eb9f462f2aae9ac57bae05989591f4a55eb` |
| `sfc-header` | `5dbec94b2a8d2cdd3157c8b6cb881fef5adfeb8768f2046d9e455f14da9ffe97` | `ca5de89402ab3c8d4947d8baf21e23e03b565a8c8c1b21c15f5f1f6f5969e177` |
| `controller-description` | `b7e196bcfffadcc0dbbb03a8e9a5f2c92e8d3296dd3496330b087c3cfa5cbd3b` | `a8f847d07e8a4a229a9c84f16765b4c376a570fa6521e6e957ba9387ff3151c6` |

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

The generator creates independent temporary input trees for every side and
removes only those trees afterward. It never hardlinks or edits a source input.
Review regenerated XML/hashes and rerun the comparison-corpus contracts.
