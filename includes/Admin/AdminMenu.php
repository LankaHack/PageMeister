<?php

declare(strict_types=1);

namespace PageMeister\Admin;

final class AdminMenu
{
    public const MENU_SLUG = 'pagemeister-builder';

    private BuilderPage $builderPage;

    public function __construct(?BuilderPage $builderPage = null)
    {
        $this->builderPage = $builderPage ?? new BuilderPage();
    }

    public function register(): void
    {
        $capability = $this->resolveMenuCapability();

        add_menu_page(
            esc_html__('PageMeister', 'pagemeister'),
            esc_html__('PageMeister', 'pagemeister'),
            $capability,
            self::MENU_SLUG,
            [$this->builderPage, 'render'],
            'dashicons-layout',
            58
        );
    }

    private function resolveMenuCapability(): string
    {
        $capability = Capabilities::builderCapability();

        if (current_user_can($capability)) {
            return $capability;
        }

        return 'manage_options';
    }
}