<?php

declare(strict_types=1);

namespace PageMeister\Builder;

use WP_Error;

final class PageModelValidator
{
    /**
     * @param mixed $payload
     * @return PageModelSchema::BuilderPageModel|WP_Error
     */
    public function validateForSave(mixed $payload): array|WP_Error
    {
        if (! is_array($payload)) {
            return $this->error('invalid_payload', __('Invalid page model payload.', 'pagemeister'));
        }

        $requiredKeys = ['schemaVersion', 'id', 'title', 'slug', 'status', 'locale', 'rootNodeIds', 'nodes', 'breakpoints', 'designTokens', 'meta', 'settings', 'export'];

        foreach ($requiredKeys as $requiredKey) {
            if (! array_key_exists($requiredKey, $payload)) {
                return $this->error(
                    'missing_required_key',
                    sprintf(
                        /* translators: %s: required key */
                        __('Page model key "%s" is required.', 'pagemeister'),
                        $requiredKey
                    )
                );
            }
        }

        if (! is_int($payload['schemaVersion']) || $payload['schemaVersion'] < 1) {
            return $this->error('invalid_schema_version', __('Invalid schemaVersion in page model.', 'pagemeister'));
        }

        if (! is_array($payload['rootNodeIds']) || $payload['rootNodeIds'] === []) {
            return $this->error('invalid_root_nodes', __('rootNodeIds must be a non-empty array.', 'pagemeister'));
        }

        if (! is_array($payload['nodes']) || $payload['nodes'] === []) {
            return $this->error('invalid_nodes', __('nodes must be a non-empty object map.', 'pagemeister'));
        }

        foreach ($payload['rootNodeIds'] as $rootNodeId) {
            if (! is_string($rootNodeId) || $rootNodeId === '') {
                return $this->error('invalid_root_node_id', __('Each rootNodeId must be a non-empty string.', 'pagemeister'));
            }

            if (! array_key_exists($rootNodeId, $payload['nodes'])) {
                return $this->error(
                    'root_node_missing',
                    sprintf(
                        /* translators: %s: root node id */
                        __('Root node "%s" does not exist in nodes map.', 'pagemeister'),
                        $rootNodeId
                    )
                );
            }
        }

        foreach ($payload['nodes'] as $nodeId => $node) {
            if (! is_string($nodeId) || $nodeId === '') {
                return $this->error('invalid_node_key', __('Node map contains an invalid key.', 'pagemeister'));
            }

            $validationResult = $this->validateNode($nodeId, $node);

            if ($validationResult instanceof WP_Error) {
                return $validationResult;
            }
        }

        if (! is_array($payload['breakpoints']) || $payload['breakpoints'] === []) {
            return $this->error('invalid_breakpoints', __('breakpoints must be a non-empty array.', 'pagemeister'));
        }

        $breakpointIds = [];

        foreach ($payload['breakpoints'] as $breakpoint) {
            if (! is_array($breakpoint) || ! isset($breakpoint['id']) || ! is_string($breakpoint['id'])) {
                return $this->error('invalid_breakpoint', __('Every breakpoint must include a string id.', 'pagemeister'));
            }

            $breakpointIds[] = $breakpoint['id'];
        }

        foreach (PageModelSchema::BREAKPOINTS as $requiredBreakpoint) {
            if (! in_array($requiredBreakpoint, $breakpointIds, true)) {
                return $this->error(
                    'missing_breakpoint',
                    sprintf(
                        /* translators: %s: missing breakpoint id */
                        __('Missing required breakpoint "%s".', 'pagemeister'),
                        $requiredBreakpoint
                    )
                );
            }
        }

        if (! is_array($payload['designTokens'])) {
            return $this->error('invalid_design_tokens', __('designTokens must be an object.', 'pagemeister'));
        }

        if (! is_array($payload['meta']) || ! isset($payload['meta']['revision']) || ! is_numeric($payload['meta']['revision'])) {
            return $this->error('invalid_page_meta', __('meta.revision must be numeric.', 'pagemeister'));
        }

        if (! is_array($payload['settings'])) {
            return $this->error('invalid_settings', __('settings must be an object.', 'pagemeister'));
        }

        if (! is_array($payload['export'])) {
            return $this->error('invalid_export_settings', __('export must be an object.', 'pagemeister'));
        }

        if (isset($payload['export']['assetBasePath'])) {
            if (! is_string($payload['export']['assetBasePath'])) {
                return $this->error('invalid_export_asset_base_path', __('export.assetBasePath must be a string.', 'pagemeister'));
            }

            if (preg_match('/(^|\/|\\\\)\.\.?(?:\/|\\\\|$)|[\x00-\x1F]/', $payload['export']['assetBasePath']) === 1) {
                return $this->error('invalid_export_asset_base_path', __('export.assetBasePath must stay within the export package.', 'pagemeister'));
            }
        }

        return $payload;
    }

    /**
     * @param mixed $payload
     * @return array{rootNodeIds:list<string>, nodes:array<string, PageModelSchema::BuilderNode>}|WP_Error
     */
    public function validateFragment(mixed $payload): array|WP_Error
    {
        if (! is_array($payload)) {
            return $this->error('invalid_fragment_payload', __('Invalid fragment payload.', 'pagemeister'));
        }

        $rootNodeIds = $payload['rootNodeIds'] ?? null;
        $nodes = $payload['nodes'] ?? null;

        if (! is_array($rootNodeIds) || $rootNodeIds === []) {
            return $this->error('invalid_fragment_roots', __('Fragment rootNodeIds must be a non-empty array.', 'pagemeister'));
        }

        if (! is_array($nodes) || $nodes === []) {
            return $this->error('invalid_fragment_nodes', __('Fragment nodes must be a non-empty object map.', 'pagemeister'));
        }

        foreach ($rootNodeIds as $rootNodeId) {
            if (! is_string($rootNodeId) || $rootNodeId === '') {
                return $this->error('invalid_fragment_root_id', __('Each fragment root node id must be a non-empty string.', 'pagemeister'));
            }

            if (! array_key_exists($rootNodeId, $nodes)) {
                return $this->error('fragment_root_missing', __('Each fragment root node must exist in the fragment nodes map.', 'pagemeister'));
            }
        }

        foreach ($nodes as $nodeId => $node) {
            if (! is_string($nodeId) || $nodeId === '') {
                return $this->error('invalid_fragment_node_key', __('Fragment node map contains an invalid key.', 'pagemeister'));
            }

            $validationResult = $this->validateNode($nodeId, $node);

            if ($validationResult instanceof WP_Error) {
                return $validationResult;
            }
        }

        return [
            'rootNodeIds' => array_values(array_filter($rootNodeIds, 'is_string')),
            'nodes' => $nodes,
        ];
    }

    /**
     * @param mixed $node
     */
    private function validateNode(string $nodeId, mixed $node): WP_Error|null
    {
        if (! is_array($node)) {
            return $this->error(
                'invalid_node',
                sprintf(
                    /* translators: %s: node id */
                    __('Node "%s" must be an object.', 'pagemeister'),
                    $nodeId
                )
            );
        }

        $requiredNodeKeys = ['id', 'type', 'childIds', 'props', 'styles', 'meta', 'visibility'];

        foreach ($requiredNodeKeys as $requiredNodeKey) {
            if (! array_key_exists($requiredNodeKey, $node)) {
                return $this->error(
                    'missing_node_key',
                    sprintf(
                        /* translators: 1: missing key, 2: node id */
                        __('Node key "%1$s" is required on node "%2$s".', 'pagemeister'),
                        $requiredNodeKey,
                        $nodeId
                    )
                );
            }
        }

        if (! is_string($node['id']) || $node['id'] === '') {
            return $this->error('invalid_node_id', __('Node id must be a non-empty string.', 'pagemeister'));
        }

        if (! is_string($node['type']) || $node['type'] === '') {
            return $this->error('invalid_node_type', __('Node type must be a non-empty string.', 'pagemeister'));
        }

        if (! is_array($node['childIds'])) {
            return $this->error('invalid_child_ids', __('Node childIds must be an array.', 'pagemeister'));
        }

        foreach ($node['childIds'] as $childId) {
            if (! is_string($childId) || $childId === '') {
                return $this->error('invalid_child_id', __('Each child id must be a non-empty string.', 'pagemeister'));
            }
        }

        if (! is_array($node['props'])) {
            return $this->error('invalid_node_props', __('Node props must be an object.', 'pagemeister'));
        }

        if (! is_array($node['styles'])) {
            return $this->error('invalid_node_styles', __('Node styles must be an object.', 'pagemeister'));
        }

        foreach (PageModelSchema::BREAKPOINTS as $breakpoint) {
            if (! isset($node['styles'][$breakpoint]) || ! is_array($node['styles'][$breakpoint])) {
                return $this->error(
                    'invalid_node_style_breakpoint',
                    sprintf(
                        /* translators: 1: breakpoint id, 2: node id */
                        __('Node styles for breakpoint "%1$s" must exist on node "%2$s".', 'pagemeister'),
                        $breakpoint,
                        $nodeId
                    )
                );
            }

            if (! isset($node['visibility'][$breakpoint]) || ! is_bool($node['visibility'][$breakpoint])) {
                return $this->error(
                    'invalid_node_visibility_breakpoint',
                    sprintf(
                        /* translators: 1: breakpoint id, 2: node id */
                        __('Node visibility for breakpoint "%1$s" must be boolean on node "%2$s".', 'pagemeister'),
                        $breakpoint,
                        $nodeId
                    )
                );
            }
        }

        if (! is_array($node['meta'])) {
            return $this->error('invalid_node_meta', __('Node meta must be an object.', 'pagemeister'));
        }

        if (! isset($node['meta']['createdAt']) || ! is_string($node['meta']['createdAt'])) {
            return $this->error('invalid_node_meta_created', __('Node meta.createdAt must be a string timestamp.', 'pagemeister'));
        }

        if (! isset($node['meta']['updatedAt']) || ! is_string($node['meta']['updatedAt'])) {
            return $this->error('invalid_node_meta_updated', __('Node meta.updatedAt must be a string timestamp.', 'pagemeister'));
        }

        if (! isset($node['meta']['locked']) || ! is_bool($node['meta']['locked'])) {
            return $this->error('invalid_node_meta_locked', __('Node meta.locked must be boolean.', 'pagemeister'));
        }

        if (! isset($node['meta']['hidden']) || ! is_bool($node['meta']['hidden'])) {
            return $this->error('invalid_node_meta_hidden', __('Node meta.hidden must be boolean.', 'pagemeister'));
        }

        return null;
    }

    private function error(string $code, string $message): WP_Error
    {
        return new WP_Error($code, $message, ['status' => 400]);
    }
}