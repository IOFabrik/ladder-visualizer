# Ladder Visualizer

Ladder Visualizer is a React and TypeScript library for reading and comparing
Allen-Bradley PLC projects offline. It reads Studio 5000 L5X exports and exploded
project previews, draws ladder logic and function block diagrams, and shows which
operands changed between revisions.

[Try the demo](#try-the-demo) · [Render a ladder routine](#render-a-ladder-routine) · [Compare revisions](#compare-revisions) · [L5X compatibility](docs/l5x-compatibility.md)

> [!IMPORTANT]
> L5X support is in beta for Studio 5000 versions 17 through 38. Use the views
> for reference. A successful parse can omit unsupported details, and an empty
> comparison does not establish that two projects are equivalent. Check the
> [tested export formats](docs/l5x-compatibility.md#compatibility-profiles)
> before relying on a particular workflow.

## Try the demo

Use Node.js 24 and npm. The demo includes a
[sanitized controller export](examples/ACDTestsWithAOI.L5X), so you can inspect
a project without Studio 5000 or a connection to a controller.

```sh
git clone https://github.com/IOFabrik/ladder-visualizer.git
cd ladder-visualizer
npm ci
npm run dev
```

Open the local URL that Vite prints, then select **MainProgram / MainRoutine**
under **Routines**. The diagram shows three rungs. To see a comparison, choose
another export with **Compare with file**.

<details>
<summary>See how the renderer displays instructions and changed operands</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/rll-bindings-dark.png">
  <img alt="Ladder rungs with a motor contact and coil, a changed subroutine argument, and a generic block for an instruction without metadata" src="docs/assets/rll-bindings-light.png">
</picture>

</details>

## Render a ladder routine

The library requires React 18 and React DOM 18 as peer dependencies.
After `npm ci`, create a package archive in the library directory.

```sh
npm pack
```

In your app directory, install the archive. This example assumes the app
and library directories share a parent directory.

```sh
npm install ../ladder-visualizer/ladder-visualizer-1.0.0.tgz
```

Pass the decoded L5X text to this component as `source`. It finds the first
ladder logic (RLL) routine in the export. Expect a partial parse message for the
sample export.
The library preserves some controller settings as XML.

```tsx
import { useMemo } from 'react';
import { parseDocumentString, VirtualizedLadderDiagram } from 'ladder-visualizer';
import 'ladder-visualizer/styles';

export function LadderPreview({ source }: { source: string }) {
	const result = useMemo(() => parseDocumentString(source), [source]);

	if (!result.success || !result.data) {
		return <p role="alert">{result.errors?.[0]?.message ?? 'Cannot read this export.'}</p>;
	}

	const routine = result.data.resources
		.flatMap(resource => resource.kind === 'routine' ? [resource.data] : [])
		.find(item => item.type === 'RLL');

	if (!routine) return <p>No ladder routine found.</p>;

	return (
		<section>
			<h2>{routine.name}</h2>
			{result.status === 'partial' && <p>Some export content could not be interpreted.</p>}
			<VirtualizedLadderDiagram
				routine={routine}
				instructionContext={result.context}
				style={{ height: 480 }}
			/>
		</section>
	);
}
```

Keep each result's `context` with its routines. It supplies the controller's
instruction definitions, including its Add-On Instructions (AOIs). When the
library cannot identify an operand, it keeps the original value and displays
a positional label. See [RLL instruction binding](docs/rll-instruction-binding.md).

`result.data` also has the [original XML attributes and the declared export
target](docs/l5x-compatibility.md#target-aware-document-api). An export of a
single component has the same form.

## Inspect other project content

- **Function block diagrams (FBD).** Pass `routine.fbd` to `FBDDiagram` as
  `body` when it is available. Use `sheetIndex` and `onSheetIndexChange` to
  control the selected sheet. Run `npm run preview:fbd` to try the viewer.
- **Structured Text (ST).** Use `StructuredTextViewer` for one routine or
  `StructuredTextComparison` for two revisions. The
  [ST format notes](docs/l5x-compatibility.md#structured-text-boundary)
  explain how the parser handles separate online edits.
- **Sequential Function Charts (SFC).** Use `RawRoutineViewer` with a routine
  that has `rawSource`. The viewer shows the
  [original routine XML](docs/l5x-compatibility.md#sfc-raw-source-boundary).
  Chart rendering is incomplete.
- **Tags and data types.** Browse tags with `TagTable`. The [data type catalog](docs/predefined-data-types.md)
  combines predefined types with exported definitions. Exported definitions
  take precedence. Use `controller.dataTypes` for exported types alone.
- **Hardware and configuration.** Build the I/O tree with
  `buildModuleHierarchy(controller.modules)`. Inspect
  [exported attributes](docs/configuration-attributes.md) with
  `SourceAttributeInspector` or `ConfigurationTable`.

Give virtualized tables a container with a bounded height.

`src/styles/variables.css` defines every color. For dark mode, apply
`ladder-visualizer-dark` to a parent element. To change a color, set its
[CSS variable](src/styles/variables.css) in your own CSS. To change it in one
diagram only, pass a partial `LadderDiagramTheme` as the `theme` property.

## Compare revisions

To compare the original L5X text and the fields that the parser understands, pass
the previous and current exports to `diffDocuments` in that order.

```ts
import { diffDocuments } from 'ladder-visualizer';

export function compareExports(previous: string, current: string) {
	return diffDocuments(
		{ state: 'present', source: previous },
		{ state: 'present', source: current },
	);
}
```

Check `source.status` separately from `typed`. A formatting change can alter
the text without changing a rung. If a file could not be read, use
`{ state: 'unavailable', reason }`. Reserve `{ state: 'absent' }` for a file
you know does not exist. See [document comparison](docs/document-comparison.md).

To draw a ladder comparison, use `InlineDiffRung`. `diffFBD` lists the changes in
[function block diagrams](docs/l5x-compatibility.md#fbd-comparison).

### Run the folder example

An exploded preview stores the controller and its routines in separate files
in a [folder](docs/l5x-compatibility.md#exploded-preview-v2).
The [folder example](examples/exploded-preview.ts) compares two
[included previews](tests/fixtures/exploded-preview/day-of-week/README.md).
It needs no ACD file or Logix Designer SDK.

Run these commands in the library checkout after `npm ci`.

```sh
npx tsc examples/exploded-preview.ts --rootDir examples --outDir examples/dist \
  --module NodeNext --moduleResolution NodeNext --target ES2022 --strict --skipLibCheck
node examples/dist/exploded-preview.js \
  tests/fixtures/exploded-preview/day-of-week/previous.preview \
  tests/fixtures/exploded-preview/day-of-week/current.preview
```

The output lists each changed file. For `Test_DOW.xml`, rung 1 changes from
`XIC(Test_CurrentDate)` to `XIO(Test_CurrentDate)`. To inspect the same folders
in the demo, open the current one with **Open preview folder** and the previous
one with **Compare with folder**.

### Read a preview folder

- To browse one folder, call [`indexExplodedPreview`](docs/selected-preview-browsing.md),
  then load the selected routine, declaration, or properties.
- To compare two folders, pass them and the Git file records to
  [`prepareBoundedPreviewComparison`](docs/document-comparison.md#bounded-preview-comparisons).
  Call `resolve(id)` for the selected file and `dispose()` when the comparison closes.

Your application checks the files first and must not change them while they are open.

## Input limits

By default, the L5X parser accepts up to 10 MiB of UTF-8 input, 100,000 XML
elements, and 64 levels of nesting. It rejects `DOCTYPE` declarations and
custom entities. Inspect `result.errors` on failure and `result.warnings` when
a parse succeeds with partial data.

The [parser options](src/parsers/resource-guards.ts) include `signal` for
cancellation and `timeoutMs` for a deadline. Raise `resourceLimits` only for
trusted files. Before sharing an export, remove customer names, network
addresses, controller serial numbers, and confidential process logic.

## Development

The [demo](demo/) and [preview pages](preview/) exercise the library in a
browser. [IOFabrik Community Edition](https://github.com/IOFabrik/IOFabrik-CE)
provides the desktop app, Git integration, and native project handling.
See the [PLC viewer ownership guide](https://github.com/IOFabrik/IOFabrik-CE/blob/main/docs/technical/frontend/Viewer%20System.md#plc-viewer-ownership)
for the boundary between the two projects.

Run `npm run build` to type-check and package the library. Run `npm run lint`
for ESLint and `npm run test:conformance` for the L5X fixtures.

The full test suite also needs the v33, v34, and v35 schemas. The tests look
in `../l5x-schema/schemas` by default. If you already have the schemas
elsewhere, set `L5X_SCHEMA_DIR` to their directory. Otherwise, run these
commands in the library checkout to use the [revision pinned in CI](.github/workflows/l5x-conformance.yml).

```sh
git clone https://github.com/IOFabrik/l5x-schema.git ../l5x-schema
git -C ../l5x-schema checkout --detach 441573b4f96493a0fa31627a51b8a4ecb857e980
npm run test:run -- --maxWorkers=2 --testTimeout=20000
```

For browser tests, install Chromium with `npx playwright install chromium`,
then run `npm run test:visual`. On Linux, the tests also need version 2.1.5 of the
Liberation fonts, because the stored pictures use them.

## License

Copyright (c) 2026 onwards IOFabrik.

Ladder Visualizer is licensed under the [GNU Affero General Public License
v3.0 or later](LICENSE) (`AGPL-3.0-or-later`). See the
[third-party notices](THIRD_PARTY_NOTICES.md) for dependency licenses and
sample attribution.
