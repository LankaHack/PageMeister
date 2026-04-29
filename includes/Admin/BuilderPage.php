<?php

declare(strict_types=1);

namespace PageMeister\Admin;

use PageMeister\Builder\BuilderWorkspace;
use WP_Post;

final class BuilderPage
{
    public function render(): void
    {
        if (! Capabilities::currentUserCanAccessBuilder()) {
            wp_die(esc_html__('You are not allowed to access the PageMeister builder.', 'pagemeister'));
        }

        $postId = BuilderWorkspace::resolvePostId();
        $post = $postId > 0 ? get_post($postId) : null;

        $title = $post instanceof WP_Post && $post->post_title !== ''
            ? $post->post_title
            : esc_html__('PageMeister Builder', 'pagemeister');

        echo '<div class="wrap">';
        echo '<h1>' . esc_html($title) . '</h1>';
        echo '<div id="pagemeister-app-root" data-screen="builder" data-post-id="' . esc_attr((string) $postId) . '"></div>';
        echo '</div>';
    }
}