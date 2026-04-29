<?php

declare(strict_types=1);

namespace PageMeister\Rendering;

use PageMeister\Builder\PageModelSchema;

final class CssGenerator
{
    /**
     * @param PageModelSchema::BuilderPageModel $page
     */
    public function generate(array $page): string
    {
        $rules = [];
        $tokenRule = $this->buildTokenVariableRule($page['designTokens'] ?? []);

        if ($tokenRule !== '') {
            $rules[] = $tokenRule;
        }

        $rules[] = $this->baseCss();

        $breakpointWidths = $this->breakpointWidths($page['breakpoints'] ?? []);
        $nodes = is_array($page['nodes'] ?? null) ? $page['nodes'] : [];

        foreach ($nodes as $node) {
            if (! is_array($node) || ! is_string($node['id'] ?? null) || $node['id'] === '') {
                continue;
            }

            $selector = '.pm-node-' . $this->sanitizeIdentifier($node['id']);
            $styles = is_array($node['styles'] ?? null) ? $node['styles'] : [];

            $desktopDecl = $this->buildDeclarations(
                is_array($styles['desktop'] ?? null) ? $styles['desktop'] : [],
                $node,
                $page
            );
            $desktopVisibility = $this->visibilityDeclaration($node, 'desktop', null);

            if ($desktopVisibility !== null) {
                $desktopDecl['display'] = $desktopVisibility;
            }

            $desktopRule = $this->createRule($selector, $desktopDecl);

            if ($desktopRule !== '') {
                $rules[] = $desktopRule;
            }

            $tabletDecl = $this->buildDeclarations(
                is_array($styles['tablet'] ?? null) ? $styles['tablet'] : [],
                $node,
                $page
            );
            $tabletVisibility = $this->visibilityDeclaration($node, 'tablet', 'desktop');

            if ($tabletVisibility !== null) {
                $tabletDecl['display'] = $tabletVisibility;
            }

            $tabletRule = $this->createRule($selector, $tabletDecl);

            if ($tabletRule !== '' && isset($breakpointWidths['tablet'])) {
                $rules[] = sprintf("@media (max-width: %dpx) {\n%s\n}", $breakpointWidths['tablet'], $this->indent($tabletRule));
            }

            $mobileDecl = $this->buildDeclarations(
                is_array($styles['mobile'] ?? null) ? $styles['mobile'] : [],
                $node,
                $page
            );
            $mobileVisibility = $this->visibilityDeclaration($node, 'mobile', 'tablet');

            if ($mobileVisibility !== null) {
                $mobileDecl['display'] = $mobileVisibility;
            }

            $mobileRule = $this->createRule($selector, $mobileDecl);

            if ($mobileRule !== '' && isset($breakpointWidths['mobile'])) {
                $rules[] = sprintf("@media (max-width: %dpx) {\n%s\n}", $breakpointWidths['mobile'], $this->indent($mobileRule));
            }
        }

        $customCss = is_string($page['settings']['customCss'] ?? null) ? trim($page['settings']['customCss']) : '';

        if ($customCss !== '') {
            $rules[] = $customCss;
        }

        return implode("\n\n", array_filter($rules));
    }

    /**
     * @param array<string, mixed> $designTokens
     */
    private function buildTokenVariableRule(array $designTokens): string
    {
        $declarations = [];

        foreach ($designTokens as $collection => $tokens) {
            if (! is_array($tokens)) {
                continue;
            }

            foreach ($tokens as $tokenId => $token) {
                if (! is_array($token) || ! array_key_exists('value', $token)) {
                    continue;
                }

                $value = $this->tokenValueToCss($token['value']);

                if ($value === '') {
                    continue;
                }

                $declarations[sprintf('--pm-token-%s-%s', $this->sanitizeIdentifier((string) $collection), $this->sanitizeIdentifier((string) $tokenId))] = $value;
            }
        }

        return $this->createRule(':root', $declarations);
    }

    /**
     * @param mixed $value
     */
    private function tokenValueToCss(mixed $value): string
    {
        if (is_string($value) || is_numeric($value) || is_bool($value)) {
            return $this->sanitizeCssValue((string) $value);
        }

        if (! is_array($value)) {
            return '';
        }

        if (is_string($value['fontSize'] ?? null)) {
            $fontFamily = is_string($value['fontFamily'] ?? null) ? $value['fontFamily'] : 'inherit';
            $fontWeight = is_string($value['fontWeight'] ?? null) ? $value['fontWeight'] : '400';
            $lineHeight = is_string($value['lineHeight'] ?? null) ? $value['lineHeight'] : '1.4';

            return $this->sanitizeCssValue(sprintf('%s %s/%s %s', $fontWeight, $value['fontSize'], $lineHeight, $fontFamily));
        }

        if (is_string($value['background'] ?? null) && is_string($value['color'] ?? null)) {
            return $this->sanitizeCssValue($value['background']);
        }

        return '';
    }

    /**
     * @param array<string, mixed> $styles
     * @param PageModelSchema::BuilderNode $node
     * @param PageModelSchema::BuilderPageModel $page
     * @return array<string, string>
     */
    private function buildDeclarations(array $styles, array $node, array $page): array
    {
        $declarations = [];

        foreach ($styles as $key => $value) {
            if (! is_string($key)) {
                continue;
            }

            $mapped = $this->mapStyleKey($key, $value, $node, $page);

            foreach ($mapped as $prop => $cssValue) {
                $declarations[$prop] = $cssValue;
            }
        }

        if (($node['type'] ?? null) === 'button' && ! isset($declarations['display'])) {
            $declarations['display'] = 'inline-flex';
            $declarations['alignItems'] = 'center';
            $declarations['justifyContent'] = 'center';
            $declarations['textDecoration'] = 'none';
        }

        return $declarations;
    }

    /**
     * @param mixed $value
     * @param PageModelSchema::BuilderNode $node
     * @param PageModelSchema::BuilderPageModel $page
     * @return array<string, string>
     */
    private function mapStyleKey(string $key, mixed $value, array $node, array $page): array
    {
        if ($value === null) {
            return [];
        }

        if ($key === 'typography') {
            return $this->mapTypography($value, $page);
        }

        if ($key === 'variant' && ($node['type'] ?? '') === 'button') {
            return $this->mapButtonVariant($value, $page);
        }

        if ($key === 'size' && ($node['type'] ?? '') === 'button') {
            return $this->mapButtonSize($this->styleValueToCssExpression($value));
        }

        if ($key === 'size' && ($node['type'] ?? '') === 'text') {
            return $this->mapTextSize($this->styleValueToCssExpression($value));
        }

        if ($key === 'fullWidth' && ($node['type'] ?? '') === 'button') {
            return $this->styleValueToCssExpression($value) === 'true'
                ? ['display' => 'flex', 'width' => '100%']
                : ['display' => 'inline-flex'];
        }

        if ($key === 'direction') {
            $direction = $this->styleValueToCssExpression($value);

            if ($direction === 'row' || $direction === 'column') {
                return ['display' => 'flex', 'flexDirection' => $direction];
            }

            return [];
        }

        if ($key === 'justify') {
            return ['justifyContent' => $this->mapJustifyValue($this->styleValueToCssExpression($value))];
        }

        if ($key === 'align') {
            if (($node['type'] ?? '') === 'container' || ($node['type'] ?? '') === 'section') {
                return ['alignItems' => $this->mapAlignValue($this->styleValueToCssExpression($value))];
            }

            return ['textAlign' => $this->styleValueToCssExpression($value)];
        }

        $propertyMap = $this->stylePropertyMap();

        if (! isset($propertyMap[$key])) {
            return [];
        }

        $cssValue = $this->styleValueToCssExpression($value);

        if ($cssValue === '') {
            return [];
        }

        return [$propertyMap[$key] => $cssValue];
    }

    /**
     * @param mixed $value
     * @param PageModelSchema::BuilderPageModel $page
     * @return array<string, string>
     */
    private function mapTypography(mixed $value, array $page): array
    {
        if (! $this->isTokenReference($value)) {
            return [];
        }

        $token = $this->getDesignToken($page, $value['collection'], $value['tokenId']);

        if (! is_array($token) || ! is_array($token['value'] ?? null)) {
            return [];
        }

        $payload = $token['value'];
        $decl = [];

        if (is_string($payload['fontFamily'] ?? null)) {
            $decl['fontFamily'] = $this->sanitizeCssValue($payload['fontFamily']);
        }

        if (is_string($payload['fontSize'] ?? null)) {
            $decl['fontSize'] = $this->sanitizeCssValue($payload['fontSize']);
        }

        if (is_string($payload['fontWeight'] ?? null)) {
            $decl['fontWeight'] = $this->sanitizeCssValue($payload['fontWeight']);
        }

        if (is_string($payload['lineHeight'] ?? null)) {
            $decl['lineHeight'] = $this->sanitizeCssValue($payload['lineHeight']);
        }

        if (is_string($payload['letterSpacing'] ?? null)) {
            $decl['letterSpacing'] = $this->sanitizeCssValue($payload['letterSpacing']);
        }

        if (is_string($payload['textTransform'] ?? null)) {
            $decl['textTransform'] = $this->sanitizeCssValue($payload['textTransform']);
        }

        return $decl;
    }

    /**
     * @param mixed $value
     * @param PageModelSchema::BuilderPageModel $page
     * @return array<string, string>
     */
    private function mapButtonVariant(mixed $value, array $page): array
    {
        $tokenRef = $this->resolveButtonTokenReference($value, $page);

        if ($tokenRef !== null) {
            $token = $this->getDesignToken($page, $tokenRef['collection'], $tokenRef['tokenId']);
            $payload = is_array($token['value'] ?? null) ? $token['value'] : null;

            if ($payload !== null && is_string($payload['background'] ?? null) && is_string($payload['color'] ?? null)) {
                $variable = sprintf('var(--pm-token-%s-%s, %s)', $this->sanitizeIdentifier($tokenRef['collection']), $this->sanitizeIdentifier($tokenRef['tokenId']), $this->sanitizeCssValue($payload['background']));

                return [
                    'background' => $variable,
                    'color' => $this->sanitizeCssValue($payload['color']),
                    'padding' => $this->sanitizeCssValue(sprintf('%s %s', (string) ($payload['paddingY'] ?? '10px'), (string) ($payload['paddingX'] ?? '16px'))),
                    'borderRadius' => $this->sanitizeCssValue((string) ($payload['borderRadius'] ?? '8px')),
                    'fontWeight' => $this->sanitizeCssValue((string) ($payload['fontWeight'] ?? '600')),
                    'fontSize' => $this->sanitizeCssValue((string) ($payload['fontSize'] ?? '0.95rem')),
                    'border' => $this->sanitizeCssValue((string) ($payload['border'] ?? '0')),
                    'boxShadow' => $this->sanitizeCssValue((string) ($payload['boxShadow'] ?? 'none')),
                ];
            }
        }

        $variant = $this->styleValueToCssExpression($value);

        return match ($variant) {
            'ghost' => [
                'background' => 'transparent',
                'color' => 'var(--pm-token-colors-primary, #0f4c5c)',
                'border' => '1px solid var(--pm-token-colors-border, #d8cdb8)',
            ],
            'soft' => [
                'background' => 'var(--pm-token-colors-primarySoft, #1a6c80)',
                'color' => '#ffffff',
            ],
            default => [
                'background' => 'var(--pm-token-colors-primary, #0f4c5c)',
                'color' => '#ffffff',
            ],
        };
    }

    /**
     * @param mixed $value
     * @param PageModelSchema::BuilderPageModel $page
     * @return array{collection:string, tokenId:string}|null
     */
    private function resolveButtonTokenReference(mixed $value, array $page): ?array
    {
        if ($this->isTokenReference($value) && ($value['collection'] ?? '') === 'buttons') {
            return [
                'collection' => 'buttons',
                'tokenId' => (string) $value['tokenId'],
            ];
        }

        if (is_string($value) && isset($page['designTokens']['buttons'][$value])) {
            return [
                'collection' => 'buttons',
                'tokenId' => $value,
            ];
        }

        return null;
    }

    /**
     * @return array<string, string>
     */
    private function mapButtonSize(string $size): array
    {
        return match ($size) {
            'sm' => ['padding' => '0.55rem 0.9rem', 'fontSize' => '0.875rem'],
            'lg' => ['padding' => '0.9rem 1.4rem', 'fontSize' => '1rem'],
            default => ['padding' => '0.72rem 1.1rem', 'fontSize' => '0.95rem'],
        };
    }

    /**
     * @return array<string, string>
     */
    private function mapTextSize(string $size): array
    {
        return match ($size) {
            'sm' => ['fontSize' => '0.95rem'],
            'lg' => ['fontSize' => '1.2rem'],
            default => [],
        };
    }

    /**
     * @param mixed $value
     */
    private function styleValueToCssExpression(mixed $value): string
    {
        if (is_array($value) && array_is_list($value)) {
            $parts = [];

            foreach ($value as $item) {
                $chunk = $this->styleValueToCssExpression($item);

                if ($chunk !== '') {
                    $parts[] = $chunk;
                }
            }

            return implode(' ', $parts);
        }

        if ($this->isTokenReference($value)) {
            $collection = $this->sanitizeIdentifier((string) $value['collection']);
            $tokenId = $this->sanitizeIdentifier((string) $value['tokenId']);
            $variable = sprintf('--pm-token-%s-%s', $collection, $tokenId);
            $fallback = is_scalar($value['fallback'] ?? null) ? $this->sanitizeCssValue((string) $value['fallback']) : '';

            return $fallback !== ''
                ? sprintf('var(%s, %s)', $variable, $fallback)
                : sprintf('var(%s)', $variable);
        }

        if (is_string($value) || is_numeric($value) || is_bool($value)) {
            return $this->sanitizeCssValue((string) $value);
        }

        return '';
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function visibilityDeclaration(array $node, string $breakpoint, ?string $previousBreakpoint): ?string
    {
        $visibility = is_array($node['visibility'] ?? null) ? $node['visibility'] : [];
        $current = is_bool($visibility[$breakpoint] ?? null) ? $visibility[$breakpoint] : true;

        if ($previousBreakpoint === null) {
            return $current ? null : 'none';
        }

        $previous = is_bool($visibility[$previousBreakpoint] ?? null) ? $visibility[$previousBreakpoint] : true;

        if ($current === $previous) {
            return null;
        }

        if (! $current) {
            return 'none';
        }

        return match ((string) ($node['type'] ?? '')) {
            'button' => 'inline-flex',
            'container' => 'flex',
            default => 'block',
        };
    }

    /**
     * @param array<string, mixed> $declarations
     */
    private function createRule(string $selector, array $declarations): string
    {
        $lines = [];

        foreach ($declarations as $property => $value) {
            if (! is_string($property) || ! is_string($value) || $value === '') {
                continue;
            }

            $lines[] = sprintf('    %s: %s;', $this->toKebabCase($property), $value);
        }

        if ($lines === []) {
            return '';
        }

        return sprintf("%s {\n%s\n}", $selector, implode("\n", $lines));
    }

    /**
     * @param list<array<string, mixed>> $breakpoints
     * @return array<string, int>
     */
    private function breakpointWidths(array $breakpoints): array
    {
        $widths = [
            'tablet' => 834,
            'mobile' => 412,
        ];

        foreach ($breakpoints as $breakpoint) {
            if (! is_array($breakpoint) || ! is_string($breakpoint['id'] ?? null)) {
                continue;
            }

            if (($breakpoint['id'] === 'tablet' || $breakpoint['id'] === 'mobile') && is_numeric($breakpoint['width'] ?? null)) {
                $widths[$breakpoint['id']] = (int) $breakpoint['width'];
            }
        }

        return $widths;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return array<string, mixed>|null
     */
    private function getDesignToken(array $page, string $collection, string $tokenId): ?array
    {
        $tokens = $page['designTokens'][$collection] ?? null;

        if (! is_array($tokens)) {
            return null;
        }

        $token = $tokens[$tokenId] ?? null;

        return is_array($token) ? $token : null;
    }

    /**
     * @param mixed $value
     */
    private function isTokenReference(mixed $value): bool
    {
        return is_array($value)
            && ($value['kind'] ?? null) === 'token'
            && is_string($value['collection'] ?? null)
            && is_string($value['tokenId'] ?? null);
    }

    /**
     * @return array<string, string>
     */
    private function stylePropertyMap(): array
    {
        return [
            'background' => 'background',
            'color' => 'color',
            'gap' => 'gap',
            'padding' => 'padding',
            'margin' => 'margin',
            'radius' => 'borderRadius',
            'borderRadius' => 'borderRadius',
            'border' => 'border',
            'boxShadow' => 'boxShadow',
            'width' => 'width',
            'minWidth' => 'minWidth',
            'maxWidth' => 'maxWidth',
            'height' => 'height',
            'minHeight' => 'minHeight',
            'maxHeight' => 'maxHeight',
        ];
    }

    private function mapJustifyValue(string $value): string
    {
        return match ($value) {
            'center' => 'center',
            'space-between' => 'space-between',
            'space-around' => 'space-around',
            default => 'flex-start',
        };
    }

    private function mapAlignValue(string $value): string
    {
        return match ($value) {
            'start' => 'flex-start',
            'center' => 'center',
            'end' => 'flex-end',
            default => 'stretch',
        };
    }

    private function sanitizeCssValue(string $value): string
    {
        $value = preg_replace('/[{};]/', '', $value);
        $value = is_string($value) ? $value : '';
        $value = str_ireplace('</style', '', $value);

        return trim($value);
    }

    private function sanitizeIdentifier(string $value): string
    {
        $normalized = strtolower($value);
        $normalized = preg_replace('/[^a-z0-9_-]/', '-', $normalized);

        return is_string($normalized) ? trim($normalized, '-') : '';
    }

    private function toKebabCase(string $value): string
    {
        $withDashes = preg_replace('/([a-z])([A-Z])/', '$1-$2', $value);
        $withDashes = is_string($withDashes) ? $withDashes : $value;

        return strtolower($withDashes);
    }

    private function indent(string $value): string
    {
        $lines = explode("\n", $value);

        return implode("\n", array_map(static fn (string $line): string => '    ' . $line, $lines));
    }

    private function baseCss(): string
    {
        return implode("\n", [
            'body {',
            '    margin: 0;',
            '    color: var(--pm-token-colors-text, #2c4248);',
            '    background: var(--pm-token-colors-canvas, #ffffff);',
            '    font-family: Inter, system-ui, sans-serif;',
            '}',
            '.pm-section {',
            '    position: relative;',
            '}',
            '.pm-section--accent {',
            '    background: var(--pm-token-colors-primary, #0f4c5c);',
            '    color: #ffffff;',
            '}',
            '.pm-section--muted {',
            '    background: var(--pm-token-colors-surfaceMuted, #f4ede1);',
            '}',
            '.pm-container {',
            '    display: flex;',
            '    flex-direction: column;',
            '}',
            '.pm-heading {',
            '    margin: 0;',
            '    color: inherit;',
            '}',
            '.pm-heading__eyebrow {',
            '    display: block;',
            '    margin-bottom: 0.35rem;',
            '    font-size: 0.875rem;',
            '    letter-spacing: 0.08em;',
            '    text-transform: uppercase;',
            '    color: var(--pm-token-colors-textMuted, #5d7176);',
            '}',
            '.pm-heading__text {',
            '    display: block;',
            '}',
            '.pm-text {',
            '    margin: 0;',
            '}',
            '.pm-image {',
            '    margin: 0;',
            '}',
            '.pm-image img {',
            '    display: block;',
            '    max-width: 100%;',
            '    height: auto;',
            '}',
            '.pm-image figcaption {',
            '    margin-top: 0.75rem;',
            '    color: var(--pm-token-colors-textMuted, #5d7176);',
            '    font-size: 0.875rem;',
            '}',
            '.pm-button {',
            '    display: inline-flex;',
            '    align-items: center;',
            '    justify-content: center;',
            '    gap: 0.5rem;',
            '    text-decoration: none;',
            '    border-radius: 10px;',
            '    transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;',
            '}',
        ]);
    }
}