# Custom Widgets

## Ablauf

1. Ein Add-on-Script wartet auf das Builder-SDK.
2. Das Script registriert ein Widget ueber `defineWidget()` und `registerWidget()`.
3. Das Widget erscheint automatisch in der linken Bibliothek, im Command-System und in den Properties.
4. Fuer Frontend-Assets registriert das Add-on in PHP den Filter `pagemeister_widget_assets`.
5. Fuer den HTML-Export nutzt das Widget ein deklaratives `defaultExport` oder optional `pagemeister_render_export_node`.

## Runtime-API

`window.PageMeisterWidgetSDK` stellt bereit:

- `defineWidget(definition)`
- `registerWidget(definition)`
- `registerWidgets(definitions)`
- `getWidgetDefinition(type)`
- `getWidgetDefinitions()`
- `getWidgetCategories()`
- `getSupportedControlTypes()`
- `getSupportedControlGroups()`

Zusatzsignal:

- Browser-Event `pagemeister:widget-sdk-ready`

## Beispiel

```tsx
window.addEventListener('pagemeister:widget-sdk-ready', (event) => {
    const sdk = event.detail ?? window.PageMeisterWidgetSDK;

    if (!sdk) {
        return;
    }

    sdk.registerWidget(sdk.defineWidget({
        type: 'promo_badge',
        title: 'Promo Badge',
        category: 'marketing',
        categoryLabel: 'Marketing',
        description: 'Kleines Highlight-Badge fuer Kampagnen und Aktionen.',
        keywords: ['badge', 'promo', 'campaign'],
        defaultProps: {
            text: 'Neu',
            tone: 'highlight',
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'aside',
            classes: ['pm-promo-badge'],
            attributes: {
                'data-widget': 'promo-badge',
            },
        },
        controls: [
            { key: 'text', label: 'Text', type: 'text', group: 'content' },
            {
                key: 'tone',
                label: 'Variante',
                type: 'select',
                group: 'style',
                options: [
                    { label: 'Highlight', value: 'highlight' },
                    { label: 'Muted', value: 'muted' },
                ],
            },
        ],
        renderEditor: ({ node }) => (
            <div className={`pm-promo-badge pm-promo-badge--${String(node.props.tone ?? 'highlight')}`}>
                {String(node.props.text ?? '')}
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: 'aside',
            attributes: {
                class: `pm-promo-badge pm-promo-badge--${String(node.props.tone ?? 'highlight')}`,
            },
            html: String(node.props.text ?? ''),
        }),
    }));
});
```

## Controls

Unterstuetzte Control-Typen in der ersten SDK-Stufe:

- `text`
- `textarea`
- `select`
- `segmented`
- `toggle`
- `image`
- `url`
- `color`
- `number`

Unterstuetzte Gruppen:

- `content`
- `layout`
- `style`
- `advanced`

## Export-Mappings

`defaultExport` unterstuetzt aktuell:

- `mode: 'semantic'`
  - rendert ein generisches HTML-Element mit `tagName`, `classes` und `attributes`
- `mode: 'raw'`
  - verwendet bevorzugt `props.html`, sonst das Kinder-HTML
- `mode: 'omit'`
  - rendert keinen Wrapper und gibt nur Kinder aus

Fuer komplexere serverseitige Ausgabe steht der PHP-Filter `pagemeister_render_export_node` zur Verfuegung.

## Frontend-Assets in WordPress

```php
add_filter('pagemeister_widget_assets', static function (array $assets, string $widgetType): array {
    if ($widgetType !== 'promo_badge') {
        return $assets;
    }

    return [
        'css' => [
            [
                'handle' => 'my-plugin-promo-badge',
                'path' => 'assets/frontend/widgets/promo-badge.css',
            ],
        ],
        'js' => [
            [
                'handle' => 'my-plugin-promo-badge',
                'path' => 'assets/frontend/widgets/promo-badge.js',
            ],
        ],
    ];
}, 10, 2);
```

## Hinweise

- `type` muss eindeutig sein.
- Doppelte Control-Keys werden bei der Registrierung abgelehnt.
- Kategorien koennen frei benannt werden; die Sidebar erzeugt Gruppen dynamisch.
- Fuer einfache Exportfaelle sollte das Widget `defaultExport` definieren, damit HTML-Export und ZIP-Export ohne Extra-PHP funktionieren.