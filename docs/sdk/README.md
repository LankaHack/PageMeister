# PageMeister Widget SDK

Die erste SDK-Stufe fuer Custom Widgets richtet sich an Entwickler, die den Builder um eigene Widgets erweitern wollen, ohne den Core zu forken.

## Ziele

- Widgets zur Laufzeit registrieren
- bestehende Property-Controls wiederverwenden
- Editor-Renderer und Frontend-Renderer anbinden
- deklarative Export-Mappings fuer den PHP-HTML-Export hinterlegen
- widget-spezifische Frontend-Assets an WordPress anbinden

## Bestandteile

- Runtime-SDK im Builder: `window.PageMeisterWidgetSDK`
- Widget-Registry im Editor: [src/editor/widgets/widgetRegistry.tsx](src/editor/widgets/widgetRegistry.tsx)
- globale SDK-Bridge: [src/editor/sdk/widgetSdk.ts](src/editor/sdk/widgetSdk.ts)
- PHP-Asset-Hook: `pagemeister_widget_assets`
- PHP-Export-Hook: `pagemeister_render_export_node`

## Dokumente

- [docs/sdk/custom-widgets.md](docs/sdk/custom-widgets.md): API, Ablauf und Beispiel fuer ein Custom Widget

## Scope der ersten Version

Diese erste Version ist bewusst schlank:

- Controls nutzen die vorhandenen Core-Control-Typen.
- Editor- und Frontend-Renderer werden in JavaScript registriert.
- Der HTML-Export arbeitet fuer Custom Widgets deklarativ ueber `defaultExport` oder optional ueber einen PHP-Filter.
- Eine vollstaendige PHP-Widget-Registry fuer serverseitige Editor-Metadaten ist noch nicht Teil dieser Phase.