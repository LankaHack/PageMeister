<?php

declare(strict_types=1);

namespace PageMeister\Builder;

use WP_Post;

final class PageModelRepository
{
    public const META_KEY = '_pagemeister_page_model';

    private ReusableContentResolver $reusableContentResolver;

    public function __construct(?ReusableContentResolver $reusableContentResolver = null)
    {
        $this->reusableContentResolver = $reusableContentResolver ?? new ReusableContentResolver();
    }

    public function hasStoredModel(int $postId): bool
    {
        if ($postId < 1) {
            return false;
        }

        $stored = get_post_meta($postId, self::META_KEY, true);

        return is_array($stored) && $stored !== [];
    }

    /**
     * @return PageModelSchema::BuilderPageModel
     */
    public function load(int $postId): array
    {
        $stored = get_post_meta($postId, self::META_KEY, true);

        if (! is_array($stored) || $stored === []) {
            return $this->reusableContentResolver->resolveLinkedComponents($this->createDefaultForPost($postId));
        }

        return $this->reusableContentResolver->resolveLinkedComponents($this->enrichWithPostMeta($postId, $stored));
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderPageModel
     */
    public function save(int $postId, array $page): array
    {
        $existing = get_post_meta($postId, self::META_KEY, true);

        $existingRevision = 0;
        $existingCreatedAt = null;

        if (is_array($existing)) {
            $existingRevision = isset($existing['meta']['revision']) && is_numeric($existing['meta']['revision'])
                ? (int) $existing['meta']['revision']
                : 0;

            $existingCreatedAt = isset($existing['meta']['createdAt']) && is_string($existing['meta']['createdAt'])
                ? $existing['meta']['createdAt']
                : null;
        }

        $saved = $this->enrichWithPostMeta($postId, $page);
        $saved['meta']['updatedAt'] = gmdate('c');
        $saved['meta']['createdAt'] = $existingCreatedAt ?? ($saved['meta']['createdAt'] ?? gmdate('c'));
        $saved['meta']['revision'] = max($existingRevision + 1, (int) ($saved['meta']['revision'] ?? 1));
        $saved['meta']['authorId'] = get_current_user_id() ?: null;

        update_post_meta($postId, self::META_KEY, $saved);

        return $saved;
    }

    /**
     * @return PageModelSchema::BuilderPageModel
     */
    private function createDefaultForPost(int $postId): array
    {
        $post = get_post($postId);

        return PageModelSchema::createPage([
            'id' => 'post_' . $postId,
            'title' => $post instanceof WP_Post && $post->post_title !== ''
                ? $post->post_title
                : __('Unbenannte Seite', 'pagemeister'),
            'slug' => $post instanceof WP_Post && $post->post_name !== ''
                ? $post->post_name
                : 'seite-' . $postId,
            'meta' => [
                'postId' => $postId,
            ],
        ]);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderPageModel
     */
    private function enrichWithPostMeta(int $postId, array $page): array
    {
        $post = get_post($postId);

        if (! isset($page['id']) || ! is_string($page['id']) || $page['id'] === '') {
            $page['id'] = 'post_' . $postId;
        }

        if (! isset($page['title']) || ! is_string($page['title']) || $page['title'] === '') {
            $page['title'] = $post instanceof WP_Post && $post->post_title !== ''
                ? $post->post_title
                : __('Unbenannte Seite', 'pagemeister');
        }

        if (! isset($page['slug']) || ! is_string($page['slug']) || $page['slug'] === '') {
            $page['slug'] = $post instanceof WP_Post && $post->post_name !== ''
                ? $post->post_name
                : 'seite-' . $postId;
        }

        if (! isset($page['meta']) || ! is_array($page['meta'])) {
            $page['meta'] = [];
        }

        $page['meta']['postId'] = $postId;

        return $page;
    }
}