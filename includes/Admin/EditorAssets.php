<?php

declare(strict_types=1);

namespace PageMeister\Admin;

use PageMeister\Builder\BuilderWorkspace;
use PageMeister\Builder\PageModelSchema;
use PageMeister\Rest\PageModelController;

final class EditorAssets
{
    public function enqueue(string $hookSuffix): void
    {
        if (! $this->isBuilderScreen($hookSuffix)) {
            return;
        }

        $postId = BuilderWorkspace::resolvePostId();

        $scriptPath = PAGEMEISTER_PLUGIN_DIR . 'build/editor/index.js';
        $stylePath = PAGEMEISTER_PLUGIN_DIR . 'build/editor/index.css';

        if (is_readable($scriptPath)) {
            wp_enqueue_script(
                'pagemeister-editor',
                PAGEMEISTER_PLUGIN_URL . 'build/editor/index.js',
                [],
                $this->assetVersion($scriptPath),
                true
            );

            wp_add_inline_script(
                'pagemeister-editor',
                sprintf('window.PageMeister = %s;', wp_json_encode([
                    'screen' => 'builder',
                    'version' => PAGEMEISTER_VERSION,
                    'pageModelVersion' => PageModelSchema::CURRENT_VERSION,
                    'breakpoints' => PageModelSchema::BREAKPOINTS,
                    'postId' => $postId,
                    'restApiBase' => rest_url(PageModelController::REST_NAMESPACE . '/'),
                    'restNonce' => wp_create_nonce('wp_rest'),
                ])),
                'before'
            );
        }

        if (is_readable($stylePath)) {
            wp_enqueue_style(
                'pagemeister-editor',
                PAGEMEISTER_PLUGIN_URL . 'build/editor/index.css',
                [],
                $this->assetVersion($stylePath)
            );
        }
    }

    private function isBuilderScreen(string $hookSuffix): bool
    {
        return $hookSuffix === 'toplevel_page_' . AdminMenu::MENU_SLUG;
    }

    private function assetVersion(string $filePath): string
    {
        $modifiedTime = filemtime($filePath);

        return $modifiedTime === false ? PAGEMEISTER_VERSION : (string) $modifiedTime;
    }
}