<?php

declare(strict_types=1);

namespace PageMeister\Builder;

use WP_Post;

final class BuilderWorkspace
{
    private const OPTION_WORKSPACE_POST_ID = 'pagemeister_workspace_post_id';

    public static function resolvePostId(): int
    {
        $requestedPostId = self::readRequestedPostId();

        if (self::isUsablePost($requestedPostId)) {
            return $requestedPostId;
        }

        $storedPostId = (int) get_option(self::OPTION_WORKSPACE_POST_ID, 0);

        if (self::isUsablePost($storedPostId)) {
            return $storedPostId;
        }

        return self::createWorkspacePost();
    }

    private static function readRequestedPostId(): int
    {
        if (! isset($_GET['post_id'])) {
            return 0;
        }

        $rawValue = wp_unslash($_GET['post_id']);

        if (! is_string($rawValue) || ! is_numeric($rawValue)) {
            return 0;
        }

        $postId = (int) $rawValue;

        return $postId > 0 ? $postId : 0;
    }

    private static function isUsablePost(int $postId): bool
    {
        if ($postId < 1) {
            return false;
        }

        return get_post($postId) instanceof WP_Post;
    }

    private static function createWorkspacePost(): int
    {
        if (! current_user_can('edit_pages')) {
            return 0;
        }

        $postArgs = [
            'post_type' => 'page',
            'post_status' => 'draft',
            'post_title' => __('PageMeister Workspace', 'pagemeister'),
            'post_name' => 'pagemeister-workspace',
            'post_content' => '',
            'comment_status' => 'closed',
            'ping_status' => 'closed',
        ];

        $postId = wp_insert_post($postArgs, true);

        if (is_wp_error($postId) || ! is_int($postId) || $postId < 1) {
            return 0;
        }

        update_option(self::OPTION_WORKSPACE_POST_ID, $postId, false);

        return $postId;
    }
}