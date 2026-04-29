<?php

declare(strict_types=1);

namespace PageMeister\Core;

use PageMeister\Admin\Capabilities;

final class Activator
{
    public static function activate(): void
    {
        if (! self::meetsRequirements()) {
            deactivate_plugins(PAGEMEISTER_PLUGIN_BASENAME);

            wp_die(
                esc_html__('PageMeister requires PHP 8.1 or newer.', 'pagemeister'),
                esc_html__('Plugin activation failed', 'pagemeister'),
                ['back_link' => true]
            );
        }

        Capabilities::grantDefaultCapabilities();

        add_option('pagemeister_version', PAGEMEISTER_VERSION);
        add_option('pagemeister_installed_at', current_time('mysql'));
    }

    private static function meetsRequirements(): bool
    {
        return version_compare(PHP_VERSION, '8.1', '>=');
    }
}