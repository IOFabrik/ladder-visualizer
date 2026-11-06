# Exploded preview corpus gate

Ordinary `npm run test:run` tests the gate with redistributable authored native
fixtures and negative contracts. It requires neither AB-samples nor a native
producer, ACD file or SDK. The authorized corpus gate is an explicit additional
command; an omitted or failed run provides no release pass.

Build the package, then supply absolute paths to the pinned sample checkout,
producer checkout, directory containing the producer assemblies, and a new empty
evidence directory outside both checkouts:

```sh
npm run build
npm run test:preview-corpus -- \
  --samples-root "$AB_SAMPLES" \
  --producer-root "$PRODUCER_SOURCE" \
  --vendor-assembly-dir "$PRODUCER_ASSEMBLIES" \
  --output "$CORPUS_EVIDENCE"
```

The native generator requires .NET 10 and the already-built pinned
`L5xploderLib.dll` and `YamlDotNet.dll`. No SDK integration or native dependency
is added to the library or ordinary test suite. Missing paths, wrong commits,
wrong assemblies, dirty pinned inventories, native failures and parity failures
exit unsuccessfully; they are never converted into skipped passing results.
The command uses the built public ESM package. CommonJS can be supplied through
the runner's `api` argument for the same contract.

The accepted pins are AB-samples
`a91dbe8f69107fe4e4e2cff5febca812312a33c1`, producer
`923a9675a53637515c8a5088ff7eed41a9b3eb82`, and loaded producer assembly SHA-256
`c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c`.
The metadata-only `tests/fixtures/exploded-preview/corpus-baseline.json` freezes
the parent issue's verified manifest hashes, entry/byte counts and historical
per-project native resource counts at parser `1bc9ae3`. It contains no sample XML
or private payloads. All 64 historical results were partial, with 353 routines
and 2,163 rungs. Those totals supplement per-project checks.

The runner walks every actual file beneath each of the 64 `ACD files/v34/*.preview`
folders, including each manifest. It independently accounts for each physical
role/owner and checks observed and inventoried paths, sizes and hashes. Exactly
4,429 inventory entries and 64 additional manifests must be accounted for. Each
manifest must match its frozen pinned hash, so regenerating an inventory around
a dirty payload cannot bless a different corpus. Symlink input files and output
ancestry resolving into an input checkout are rejected.

A fresh actual native implosion of each exact preview is parsed as L5X. The gate
compares the complete document recursively, including ordered resources, nested
data, IDs, source and owner paths, roles, target IDs, mappings, fragments and
values, encoded wrappers, ordered source headers and every header attribute.
Result status, warning locations and duplicate warnings remain part of the
comparison. Equality checks original value types, own string properties (including
non-enumerable undefined values) and array lengths/holes before hashing. Stable
digests stream separate recursive type tags in a bounded buffer; marker-looking vendor objects cannot collide with undefined or collections.
Only volatile parse duration is omitted. A mismatch reports its
project and field path; equal aggregate counts cannot mask project drift.

Physical representation differences have a separate, narrow proof:

- For each SFC routine, an independent SAX pass validates the full original
  Routine occurrence and UTF-16 span against each side's actual decoded input.
  The preview's complete XML origin shape is checked against physical file,
  occurrence and owner records derived independently from SAX/native identities
  and layout. Missing/extra fields and absent-versus-empty optional fields fail; an independent XML
  subtree signature binds it to the native logical routine, so a different
  complete routine under the same owner cannot substitute for it. Only those proven
  raw text/path/offset fields are projected to a common logical binding; format,
  presence and unknown raw-source properties remain compared. Each proof records
  original and native paths, offsets and text hashes.
- Encoded payloads must match independent direct-text/CDATA extraction from
  their actual original files. Only XML newline serialization differences may
  then be compared with CRLF/CR mapped to LF, with a per-wrapper hash ledger.
  Logical owner/container and the original wrapper subtree are bound as well.
  Changed payload characters or misassigned owners fail. No general whitespace trimming or header,
  unknown-content, identity or path exclusions are applied.

`Cam_Recovery_MCSV` must open under default limits with 261 inventoried entries;
`SOE_Module_FIFOExtract` must open with 2,500,219 inventoried bytes. Tight file
and byte caps must abort the entire structured operation. Pre-read limits can
capture no originals; any positively captured bytes are checked exactly.

The evidence directory records native jobs/output hashes, the actual loaded
assembly identity, runtime and source/bundle/harness fingerprints, per-project
roles/counts/warnings/status/parity digest, every physical exception proof,
limits and overall success. Before/after fingerprints include all original
payloads and manifests. Original corpus inputs are never written; native outputs
and build files stay in the selected evidence directory. Existing similarly
named top-level L5X exports and older temporary count-only reports are not oracles
for this gate. Inventory verification establishes byte consistency; publisher
identity and ACD pairing are separate policies.
