import { installWidgetSdk } from '@editor/sdk/widgetSdk';
import { createWidgetNode, getWidgetCategories, getWidgetDefinition } from '@editor/widgets/widgetRegistry';

describe('widget sdk', () => {
    it('registers custom widgets at runtime and exposes them globally', () => {
        const sdk = installWidgetSdk('test-version');
        const categoryCountBefore = getWidgetCategories().length;

        sdk.registerWidget(sdk.defineWidget({
            type: 'promo_badge_test',
            title: 'Promo Badge',
            category: 'marketing',
            categoryLabel: 'Marketing',
            description: 'Zeigt ein Badge fuer Angebots-Highlights.',
            keywords: ['badge', 'promo', 'marketing'],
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
            renderEditor: ({ node }) => <div>{String(node.props.text ?? '')}</div>,
            renderFrontend: ({ node }) => ({
                tagName: 'aside',
                attributes: {
                    class: 'pm-promo-badge',
                    'data-tone': String(node.props.tone ?? 'highlight'),
                },
                html: String(node.props.text ?? ''),
            }),
        }));

        expect(window.PageMeisterWidgetSDK).toBe(sdk);
        expect(getWidgetDefinition('promo_badge_test')?.title).toBe('Promo Badge');
        expect(getWidgetCategories()).toHaveLength(categoryCountBefore + 1);
        expect(getWidgetCategories().some((category) => category.id === 'marketing' && category.label === 'Marketing')).toBe(true);

        const node = createWidgetNode('promo_badge_test', 'node_custom');

        expect(node.export?.tagName).toBe('aside');
        expect(node.props.text).toBe('Neu');
    });
});