<?php

declare(strict_types=1);

namespace PageMeister\Rest;

use PageMeister\Admin\Capabilities;
use PageMeister\Builder\PageModelRepository;
use PageMeister\Builder\PageModelValidator;
use WP_Error;
use WP_Post;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class PageModelController
{
    public const REST_NAMESPACE = 'pagemeister/v1';

    private PageModelRepository $repository;

    private PageModelValidator $validator;

    public function __construct(?PageModelRepository $repository = null, ?PageModelValidator $validator = null)
    {
        $this->repository = $repository ?? new PageModelRepository();
        $this->validator = $validator ?? new PageModelValidator();
    }

    public function registerRoutes(): void
    {
        register_rest_route(
            self::REST_NAMESPACE,
            '/pages/(?P<postId>\d+)',
            [
                [
                    'methods' => WP_REST_Server::READABLE,
                    'callback' => [$this, 'loadPageModel'],
                    'permission_callback' => [$this, 'permissionsCheck'],
                ],
                [
                    'methods' => WP_REST_Server::CREATABLE,
                    'callback' => [$this, 'savePageModel'],
                    'permission_callback' => [$this, 'permissionsCheck'],
                ],
                'args' => [
                    'postId' => [
                        'required' => true,
                        'type' => 'integer',
                        'minimum' => 1,
                    ],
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
            return new WP_Error(
                'pagemeister_invalid_post',
                __('Missing or invalid post ID.', 'pagemeister'),
                ['status' => 400]
            );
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

    public function loadPageModel(WP_REST_Request $request): WP_REST_Response
    {
        $postId = $this->resolvePostId($request);
        $page = $this->repository->load($postId);

        return new WP_REST_Response([
            'postId' => $postId,
            'page' => $page,
        ]);
    }

    public function savePageModel(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $postId = $this->resolvePostId($request);
        $params = $request->get_json_params();
        $rawPage = is_array($params) ? ($params['page'] ?? null) : null;

        $validatedPage = $this->validator->validateForSave($rawPage);

        if ($validatedPage instanceof WP_Error) {
            return $validatedPage;
        }

        $savedPage = $this->repository->save($postId, $validatedPage);

        return new WP_REST_Response([
            'postId' => $postId,
            'page' => $savedPage,
            'savedAt' => gmdate('c'),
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