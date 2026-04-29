<?php

declare(strict_types=1);

namespace PageMeister\Core;

use PageMeister\Admin\AdminMenu;
use PageMeister\Admin\BuilderPage;
use PageMeister\Admin\EditorAssets;
use PageMeister\Builder\ReusableLibraryRepository;
use PageMeister\Rendering\FrontendAssetLoader;
use PageMeister\Rest\PageModelController;
use PageMeister\Rest\ReusableLibraryController;

final class Plugin
{
    private static ?self $instance = null;

    private AdminMenu $adminMenu;

    private EditorAssets $editorAssets;

    private PageModelController $pageModelController;

    private ReusableLibraryController $reusableLibraryController;

    private ReusableLibraryRepository $reusableLibraryRepository;

    private FrontendAssetLoader $frontendAssetLoader;

    private function __construct(
        ?AdminMenu $adminMenu = null,
        ?EditorAssets $editorAssets = null,
        ?PageModelController $pageModelController = null,
        ?ReusableLibraryController $reusableLibraryController = null,
        ?ReusableLibraryRepository $reusableLibraryRepository = null,
        ?FrontendAssetLoader $frontendAssetLoader = null
    )
    {
        $builderPage = new BuilderPage();

        $this->adminMenu = $adminMenu ?? new AdminMenu($builderPage);
        $this->editorAssets = $editorAssets ?? new EditorAssets();
        $this->pageModelController = $pageModelController ?? new PageModelController();
        $this->reusableLibraryController = $reusableLibraryController ?? new ReusableLibraryController();
        $this->reusableLibraryRepository = $reusableLibraryRepository ?? new ReusableLibraryRepository();
        $this->frontendAssetLoader = $frontendAssetLoader ?? new FrontendAssetLoader();
    }

    public static function bootstrap(): self
    {
        if (self::$instance === null) {
            self::$instance = new self();
            self::$instance->registerHooks();
        }

        return self::$instance;
    }

    private function registerHooks(): void
    {
        add_action('init', [$this, 'loadTextDomain']);
        add_action('init', [$this->reusableLibraryRepository, 'registerPostType']);
        add_action('admin_menu', [$this->adminMenu, 'register']);
        add_action('admin_enqueue_scripts', [$this->editorAssets, 'enqueue']);
        add_action('wp_enqueue_scripts', [$this->frontendAssetLoader, 'enqueue']);
        add_action('rest_api_init', [$this->pageModelController, 'registerRoutes']);
        add_action('rest_api_init', [$this->reusableLibraryController, 'registerRoutes']);
    }

    public function loadTextDomain(): void
    {
        load_plugin_textdomain(
            'pagemeister',
            false,
            dirname(PAGEMEISTER_PLUGIN_BASENAME) . '/languages'
        );
    }
}