<?php

declare(strict_types=1);

namespace PageMeister\Rest;

use PageMeister\Admin\Capabilities;
use PageMeister\Builder\PageModelValidator;
use PageMeister\Import\HtmlImportService;
use WP_Error;
use WP_Post;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class HtmlImportController
{
    private HtmlImportService $importService;

    private PageModelValidator $pageValidator;

    public function __construct(?HtmlImportService $importService = null, ?PageModelValidator $pageValidator = null)
    {
        $this->importService = $importService ?? new HtmlImportService();
        $this->pageValidator = $pageValidator ?? new PageModelValidator();
    }

    public function registerRoutes(): void
    {
        register_rest_route(
            PageModelController::REST_NAMESPACE,
            '/imports/html',
            [
                [
                    'methods' => WP_REST_Server::CREATABLE,
                    'callback' => [$this, 'importHtml'],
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

    public function importHtml(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $params = $request->get_json_params();

        if (! is_array($params)) {
            return new WP_Error(
                'pagemeister_import_invalid_payload',
                __('Invalid HTML import payload.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $html = $params['html'] ?? null;

        if (! is_string($html)) {
            return new WP_Error(
                'pagemeister_import_missing_html',
                __('HTML input must be provided as a string.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $postId = $this->resolvePostId($request);
        $result = $this->importService->import($html, $postId);

        if ($result instanceof WP_Error) {
            return $result;
        }

        $validatedPage = $this->pageValidator->validateForSave($result['page']);

        if ($validatedPage instanceof WP_Error) {
            return $validatedPage;
        }

        return new WP_REST_Response([
            'page' => $validatedPage,
            'report' => $result['report'],
            'importedAt' => gmdate('c'),
        ]);
    }

    private function resolvePostId(WP_REST_Request $request): int
    {
        $postId = $request->get_param('postId');

        if (is_int($postId)) {
            return $postId;
        }

        if (is_string($postId) && is_numeric($postId)) {
            return (int) $postId;
        }

        return 0;
    }
}