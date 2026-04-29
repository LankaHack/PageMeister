<?php

declare(strict_types=1);

namespace PageMeister\Rest;

use PageMeister\Admin\Capabilities;
use PageMeister\Builder\PageModelValidator;
use PageMeister\Export\HtmlExportService;
use WP_Error;
use WP_Post;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class HtmlExportController
{
    private HtmlExportService $exportService;

    private PageModelValidator $pageValidator;

    public function __construct(?HtmlExportService $exportService = null, ?PageModelValidator $pageValidator = null)
    {
        $this->exportService = $exportService ?? new HtmlExportService();
        $this->pageValidator = $pageValidator ?? new PageModelValidator();
    }

    public function registerRoutes(): void
    {
        register_rest_route(
            PageModelController::REST_NAMESPACE,
            '/exports/html',
            [
                [
                    'methods' => WP_REST_Server::CREATABLE,
                    'callback' => [$this, 'exportHtml'],
                    'permission_callback' => [$this, 'permissionsCheck'],
                ],
            ]
        );
    }

    public function permissionsCheck(WP_REST_Request $request): bool|WP_Error
    {
        if (! Capabilities::currentUserCanAccessBuilder()) {
            return new WP_Error(
                'pagemeister_forbidden',
                __('You are not allowed to use the PageMeister builder.', 'pagemeister'),
                ['status' => 403]
            );
        }

        $postId = $this->resolvePostId($request);

        if ($postId < 1) {
            return true;
        }

        $post = get_post($postId);

        if (! $post instanceof WP_Post) {
            return new WP_Error(
                'pagemeister_post_not_found',
                __('Target post was not found.', 'pagemeister'),
                ['status' => 404]
            );
        }

        if (! current_user_can('edit_post', $postId)) {
            return new WP_Error(
                'pagemeister_cannot_edit_post',
                __('You are not allowed to edit this post.', 'pagemeister'),
                ['status' => 403]
            );
        }

        return true;
    }

    public function exportHtml(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $params = $request->get_json_params();

        if (! is_array($params)) {
            return new WP_Error(
                'pagemeister_export_invalid_payload',
                __('Invalid HTML export payload.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $validatedPage = $this->pageValidator->validateForSave($params['page'] ?? null);

        if ($validatedPage instanceof WP_Error) {
            return $validatedPage;
        }

        $result = $this->exportService->export($validatedPage);

        if ($result instanceof WP_Error) {
            return $result;
        }

        return new WP_REST_Response([
            'fileName' => $result['fileName'],
            'archiveBase64' => $result['archiveBase64'],
            'report' => $result['report'],
            'generatedAt' => gmdate('c'),
        ]);
    }

    private function resolvePostId(WP_REST_Request $request): int
    {
        $params = $request->get_json_params();

        if (! is_array($params)) {
            return 0;
        }

        $postId = $params['postId'] ?? $params['page']['meta']['postId'] ?? null;

        if (is_int($postId)) {
            return $postId;
        }

        if (is_string($postId) && is_numeric($postId)) {
            return (int) $postId;
        }

        return 0;
    }
}