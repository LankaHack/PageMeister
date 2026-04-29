<?php

declare(strict_types=1);

namespace PageMeister\Builder;

use WP_Error;
use WP_Post;

final class ReusableLibraryRepository
{
    public const POST_TYPE = 'pagemeister_library';
    public const META_KEY_KIND = '_pagemeister_library_kind';
    public const META_KEY_SCOPE = '_pagemeister_library_scope';
    public const META_KEY_DESCRIPTION = '_pagemeister_library_description';
    public const META_KEY_PAYLOAD = '_pagemeister_library_payload';

    /**
     * @var list<string>
     */
    public const KINDS = ['page-template', 'section-template', 'global-component'];

    /**
     * @var list<string>
     */
    public const SCOPES = ['personal', 'team', 'system'];

    public function registerPostType(): void
    {
        register_post_type(self::POST_TYPE, [
            'labels' => [
                'name' => __('PageMeister Library', 'pagemeister'),
                'singular_name' => __('PageMeister Library Entry', 'pagemeister'),
            ],
            'public' => false,
            'show_ui' => false,
            'show_in_menu' => false,
            'show_in_rest' => false,
            'supports' => ['title', 'author'],
            'capability_type' => 'page',
            'map_meta_cap' => true,
        ]);
    }

    public function isValidKind(string $kind): bool
    {
        return in_array($kind, self::KINDS, true);
    }

    public function isValidScope(string $scope): bool
    {
        return in_array($scope, self::SCOPES, true);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listEntries(?string $kind = null): array
    {
        $queryArgs = [
            'post_type' => self::POST_TYPE,
            'post_status' => 'publish',
            'numberposts' => -1,
            'orderby' => 'date',
            'order' => 'DESC',
        ];

        if ($kind !== null && $kind !== '') {
            $queryArgs['meta_query'] = [[
                'key' => self::META_KEY_KIND,
                'value' => $kind,
            ]];
        }

        $posts = get_posts($queryArgs);
        $entries = [];

        foreach ($posts as $post) {
            if ($post instanceof WP_Post) {
                $entries[] = $this->hydrateEntry($post);
            }
        }

        return $entries;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, mixed> $options
     * @return array<string, mixed>|WP_Error
     */
    public function createEntry(string $kind, string $title, array $payload, array $options = []): array|WP_Error
    {
        return $this->saveEntry(0, $kind, $title, $payload, $options);
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, mixed> $options
     * @return array<string, mixed>|WP_Error
     */
    public function updateEntry(int $postId, string $kind, string $title, array $payload, array $options = []): array|WP_Error
    {
        if ($postId < 1) {
            return new WP_Error(
                'pagemeister_library_invalid_id',
                __('Invalid library item ID.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $post = get_post($postId);

        if (! $post instanceof WP_Post || $post->post_type !== self::POST_TYPE) {
            return new WP_Error(
                'pagemeister_library_not_found',
                __('Library item was not found.', 'pagemeister'),
                ['status' => 404]
            );
        }

        return $this->saveEntry($postId, $kind, $title, $payload, $options);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function loadEntryByLibraryId(string|int $libraryId): ?array
    {
        $post = $this->resolvePost($libraryId);

        if (! $post instanceof WP_Post) {
            return null;
        }

        return $this->hydrateEntry($post);
    }

    /**
     * @return PageModelSchema::BuilderPageModel|null
     */
    public function loadPageTemplate(string|int $libraryId): ?array
    {
        $entry = $this->loadEntryByLibraryId($libraryId);

        if (! is_array($entry) || ($entry['kind'] ?? null) !== 'page-template') {
            return null;
        }

        $page = $entry['payload']['page'] ?? null;

        return is_array($page) ? $page : null;
    }

    /**
     * @return array{rootNodeIds:list<string>, nodes:array<string, PageModelSchema::BuilderNode>}|null
     */
    public function loadFragment(string|int $libraryId, ?string $requiredKind = null): ?array
    {
        $entry = $this->loadEntryByLibraryId($libraryId);

        if (! is_array($entry)) {
            return null;
        }

        if ($requiredKind !== null && ($entry['kind'] ?? null) !== $requiredKind) {
            return null;
        }

        $fragment = $entry['payload']['fragment'] ?? null;

        if (! is_array($fragment) || ! is_array($fragment['rootNodeIds'] ?? null) || ! is_array($fragment['nodes'] ?? null)) {
            return null;
        }

        return [
            'rootNodeIds' => array_values(array_filter($fragment['rootNodeIds'], 'is_string')),
            'nodes' => $fragment['nodes'],
        ];
    }

    public function libraryIdFromPostId(int $postId): string
    {
        return 'library_' . $postId;
    }

    private function resolvePost(string|int $libraryId): ?WP_Post
    {
        $postId = $this->extractPostId($libraryId);

        if ($postId < 1) {
            return null;
        }

        $post = get_post($postId);

        return $post instanceof WP_Post && $post->post_type === self::POST_TYPE ? $post : null;
    }

    private function extractPostId(string|int $libraryId): int
    {
        if (is_int($libraryId)) {
            return $libraryId;
        }

        if (preg_match('/^(?:library_)?(\d+)$/', $libraryId, $matches) === 1) {
            return (int) $matches[1];
        }

        return 0;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, mixed> $options
     * @return array<string, mixed>|WP_Error
     */
    private function saveEntry(int $postId, string $kind, string $title, array $payload, array $options): array|WP_Error
    {
        $scope = is_string($options['scope'] ?? null) ? sanitize_key($options['scope']) : 'personal';
        $description = is_string($options['description'] ?? null) ? sanitize_textarea_field($options['description']) : '';
        $sanitizedTitle = sanitize_text_field($title);

        if ($sanitizedTitle === '') {
            $sanitizedTitle = __('Unbenannter Library-Eintrag', 'pagemeister');
        }

        if (! $this->isValidKind($kind)) {
            return new WP_Error(
                'pagemeister_library_invalid_kind',
                __('Invalid library item kind.', 'pagemeister'),
                ['status' => 400]
            );
        }

        if (! $this->isValidScope($scope)) {
            $scope = 'personal';
        }

        $postData = [
            'post_type' => self::POST_TYPE,
            'post_status' => 'publish',
            'post_title' => $sanitizedTitle,
            'post_name' => sanitize_title($sanitizedTitle),
        ];

        if ($postId > 0) {
            $postData['ID'] = $postId;
        }

        $result = wp_insert_post($postData, true);

        if ($result instanceof WP_Error) {
            return $result;
        }

        update_post_meta($result, self::META_KEY_KIND, $kind);
        update_post_meta($result, self::META_KEY_SCOPE, $scope);
        update_post_meta($result, self::META_KEY_DESCRIPTION, $description);
        update_post_meta($result, self::META_KEY_PAYLOAD, $payload);

        $saved = get_post($result);

        return $saved instanceof WP_Post ? $this->hydrateEntry($saved) : [];
    }

    /**
     * @return array<string, mixed>
     */
    private function hydrateEntry(WP_Post $post): array
    {
        $kind = get_post_meta($post->ID, self::META_KEY_KIND, true);
        $scope = get_post_meta($post->ID, self::META_KEY_SCOPE, true);
        $description = get_post_meta($post->ID, self::META_KEY_DESCRIPTION, true);
        $payload = get_post_meta($post->ID, self::META_KEY_PAYLOAD, true);

        return [
            'id' => $this->libraryIdFromPostId($post->ID),
            'wpId' => (int) $post->ID,
            'kind' => is_string($kind) ? $kind : 'section-template',
            'title' => $post->post_title,
            'slug' => $post->post_name,
            'description' => is_string($description) ? $description : '',
            'scope' => is_string($scope) && $this->isValidScope($scope) ? $scope : 'personal',
            'createdAt' => get_post_datetime($post, 'date_gmt')?->format(DATE_ATOM) ?? gmdate('c'),
            'updatedAt' => get_post_datetime($post, 'modified_gmt')?->format(DATE_ATOM) ?? gmdate('c'),
            'payload' => is_array($payload) ? $payload : [],
        ];
    }
}
