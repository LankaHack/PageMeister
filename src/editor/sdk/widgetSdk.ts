import {
    defineWidget,
    getWidgetCategories,
    getWidgetDefinition,
    getWidgetDefinitions,
    registerWidget,
    registerWidgets,
    SUPPORTED_WIDGET_CONTROL_GROUPS,
    SUPPORTED_WIDGET_CONTROL_TYPES,
    type WidgetDefinition,
} from '@editor/widgets/widgetRegistry';

export type PageMeisterWidgetSDK = {
    version: string;
    defineWidget: typeof defineWidget;
    registerWidget: typeof registerWidget;
    registerWidgets: typeof registerWidgets;
    getWidgetDefinition: typeof getWidgetDefinition;
    getWidgetDefinitions: typeof getWidgetDefinitions;
    getWidgetCategories: typeof getWidgetCategories;
    getSupportedControlTypes: () => readonly string[];
    getSupportedControlGroups: () => readonly string[];
};

declare global {
    interface Window {
        PageMeisterWidgetSDK?: PageMeisterWidgetSDK;
    }
}

export function installWidgetSdk(version: string): PageMeisterWidgetSDK {
    if (window.PageMeisterWidgetSDK) {
        return window.PageMeisterWidgetSDK;
    }

    const sdk: PageMeisterWidgetSDK = {
        version,
        defineWidget,
        registerWidget,
        registerWidgets,
        getWidgetDefinition,
        getWidgetDefinitions,
        getWidgetCategories,
        getSupportedControlTypes: () => SUPPORTED_WIDGET_CONTROL_TYPES,
        getSupportedControlGroups: () => SUPPORTED_WIDGET_CONTROL_GROUPS,
    };

    window.PageMeisterWidgetSDK = sdk;
    window.dispatchEvent(new CustomEvent<PageMeisterWidgetSDK>('pagemeister:widget-sdk-ready', {
        detail: sdk,
    }));

    return sdk;
}

export function registerCustomWidget(definition: WidgetDefinition): WidgetDefinition {
    return registerWidget(definition);
}