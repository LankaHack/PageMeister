<?php

declare(strict_types=1);

namespace PageMeister\Rest;

use PageMeister\Admin\Capabilities;
use PageMeister\Builder\PageModelValidator;
use PageMeister\Builder\ReusableLibraryRepository;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_REST_Server;

final class ReusableLibraryController
{
    private ReusableLibraryRepository $repository;

    private PageModelValidator $pageValidator;

    public function __construct(
        ?ReusableLibraryRepository $repository = null,
        ?PageModelValidator $pageValidator = null
    ) {
        $this->repository = $repository ?? new ReusableLibraryRepository();
        $this->pageValidator = $pageValidator ?? new PageModelValidator();
    }

    public function registerRoutes(): void
    {
        register_rest_route(
            PageModelController::REST_NAMESPACE,
            '/library',
            [
                [
                    'methods' => WP_REST_Server::READABLE,
                    'callback' => [$this, 'listEntries'],
                    'permission_callback' => [$this, 'permissionsCheck'],
                ],
                [
                    'methods' => WP_REST_Server::CREATABLE,
                    'callback' => [$this, 'createEntry'],
                    'permission_callback' => [$this, 'permissionsCheck'],
                ],
            ]
        );

        register_rest_route(
            PageModelController::REST_NAMESPACE,
            '/library/(?P<itemId>[A-Za-z0-9_\-]+)',
            [
                [
                    'methods' => WP_REST_Server::EDITABLE,
                    'callback' => [$this, 'updateEntry'],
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

        return true;
    }

    public function listEntries(WP_REST_Request $request): WP_REST_Response
    {
        $kind = $request->get_param('kind');
        $entries = $this->repository->listEntries(is_string($kind) ? sanitize_key($kind) : null);

        return new WP_REST_Response([
            'items' => $entries,
        ]);
    }

    public function createEntry(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $payload = $this->parseAndValidatePayload($request);

        if ($payload instanceof WP_Error) {
            return $payload;
        }

        $result = $this->repository->createEntry(
            $payload['kind'],
            $payload['title'],
            $payload['payload'],
            [
                'scope' => $payload['scope'],
                'description' => $payload['description'],
            ]
        );

        if ($result instanceof WP_Error) {
            return $result;
        }

        return new WP_REST_Response(['item' => $result], 201);
    }

    public function updateEntry(WP_REST_Request $request): WP_REST_Response|WP_Error
    {
        $payload = $this->parseAndValidatePayload($request);

        if ($payload instanceof WP_Error) {
            return $payload;
        }

        $itemId = $request->get_param('itemId');
        $existing = is_string($itemId) ? $this->repository->loadEntryByLibraryId($itemId) : null;

        if (! is_array($existing)) {
            return new WP_Error(
                'pagemeister_library_not_found',
                __('Library item was not found.', 'pagemeister'),
                ['status' => 404]
            );
        }

        $result = $this->repository->updateEntry(
            (int) ($existing['wpId'] ?? 0),
            $payload['kind'],
            $payload['title'],
            $payload['payload'],
            [
                'scope' => $payload['scope'],
                'description' => $payload['description'],
            ]
        );

        if ($result instanceof WP_Error) {
            return $result;
        }

        return new WP_REST_Response(['item' => $result]);
    }

    /**
     * @return array{kind:string,title:string,scope:string,description:string,payload:array<string,mixed>}|WP_Error
     */
    private function parseAndValidatePayload(WP_REST_Request $request): array|WP_Error
    {
        $params = $request->get_json_params();

        if (! is_array($params)) {
            return new WP_Error(
                'pagemeister_library_invalid_payload',
                __('Invalid reusable library payload.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $kind = is_string($params['kind'] ?? null) ? sanitize_key($params['kind']) : '';
        $title = is_string($params['title'] ?? null) ? sanitize_text_field($params['title']) : '';
        $scope = is_string($params['scope'] ?? null) ? sanitize_key($params['scope']) : 'personal';
        $description = is_string($params['description'] ?? null) ? sanitize_textarea_field($params['description']) : '';
        $payload = $params['payload'] ?? null;

        if (! $this->repository->isValidKind($kind)) {
            return new WP_Error(
                'pagemeister_library_invalid_kind',
                __('Invalid reusable library kind.', 'pagemeister'),
                ['status' => 400]
            );
        }

        if ($title === '') {
            return new WP_Error(
                'pagemeister_library_missing_title',
                __('A title is required for reusable entries.', 'pagemeister'),
                ['status' => 400]
            );
        }

        if (! is_array($payload)) {
            return new WP_Error(
                'pagemeister_library_invalid_content',
                __('Reusable library payload must be an object.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $validatedPayload = $this->validateLibraryContent($kind, $payload);

        if ($validatedPayload instanceof WP_Error) {
            return $validatedPayload;
        }

        return [
            'kind' => $kind,
            'title' => $title,
            'scope' => $scope,
            'description' => $description,
            'payload' => $validatedPayload,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>|WP_Error
     */
    private function validateLibraryContent(string $kind, array $payload): array|WP_Error
    {
        if ($kind === 'page-template') {
            $page = $payload['page'] ?? null;
            $validated = $this->pageValidator->validateForSave($page);

            if ($validated instanceof WP_Error) {
                return $validated;
            }

            return [
                'page' => $validated,
            ];
        }

        $validatedFragment = $this->pageValidator->validateFragment($payload['fragment'] ?? null);

        if ($validatedFragment instanceof WP_Error) {
            return $validatedFragment;
        }

        if ($kind === 'global-component' && count($validatedFragment['rootNodeIds']) !== 1) {
            return new WP_Error(
                'pagemeister_library_invalid_global_component',
                __('Global components must contain exactly one root node.', 'pagemeister'),
                ['status' => 400]
            );
        }

        return [
            'fragment' => [
                'rootNodeIds' => $validatedFragment['rootNodeIds'],
                'nodes' => $validatedFragment['nodes'],
            ],
        ];
    }
}
