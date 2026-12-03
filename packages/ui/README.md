# @ontoverse/ui

React components for Ontoverse. Depends on
[`@ontoverse/core`](../ontoverse/) for the engine, config and selection model.
The whole bundle is marked `"use client"`.

## Peer dependencies

`react`, `react-dom`, `@mui/material`, `@mui/icons-material`, `@emotion/react`,
`@emotion/styled`, `d3`, `zustand`, `leaflet`, `react-leaflet`,
`react-virtuoso`.

## Components (highlights)

| Area | Exports |
|------|---------|
| Root and shell | `OntoverseApp`, `AppShellProvider`, `useAppShell` |
| Views | `VisualisationStack`, `OntoverseMap`, `LeafMap`, `FolderTreeView`, `ZoomWidget` |
| Layout | `AppBar`, `AppMainContainer`, `RightDrawer`, `SidePanel` |
| Filter and details | `Filter`, `DetailsPanel`, `ItemDetailsPanel` |
| Modals and config | `ConnectModal`, `ConfigPanel` |

See [`src/index.ts`](./src/index.ts) for the full list.

## Usage

`OntoverseApp` takes your config, graph data and a controlled selection;
the components inside it read them from context.

```tsx
<OntoverseApp
  config={myConfig}
  graphData={graphData}
  selection={selection}
  onSelectionChange={setSelection}
>
  {/* shell and views */}
</OntoverseApp>
```

[`apps/starter-verse`](../../apps/starter-verse/) is a complete working example.
Next.js apps should list the package under `transpilePackages`.

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
