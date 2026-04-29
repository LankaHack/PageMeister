<?php
/**
 * Uninstall routine for PageMeister.
 */

declare(strict_types=1);

if (! defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

$administrator = get_role('administrator');

if ($administrator instanceof WP_Role) {
    $administrator->remove_cap('pagemeister_manage_builder');
}

delete_option('pagemeister_version');
delete_option('pagemeister_installed_at');