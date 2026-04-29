<?php

declare(strict_types=1);

namespace PageMeister\Admin;

use WP_Role;

final class Capabilities
{
    public const ACCESS_BUILDER = 'pagemeister_manage_builder';

    public static function builderCapability(): string
    {
        $capability = apply_filters('pagemeister_builder_capability', self::ACCESS_BUILDER);

        return is_string($capability) && $capability !== ''
            ? $capability
            : self::ACCESS_BUILDER;
    }

    public static function currentUserCanAccessBuilder(): bool
    {
        return current_user_can(self::builderCapability()) || current_user_can('manage_options');
    }

    public static function grantDefaultCapabilities(): void
    {
        $administrator = get_role('administrator');

        if (! $administrator instanceof WP_Role) {
            return;
        }

        $administrator->add_cap(self::ACCESS_BUILDER);
    }

    public static function revokeDefaultCapabilities(): void
    {
        $administrator = get_role('administrator');

        if (! $administrator instanceof WP_Role) {
            return;
        }

        $administrator->remove_cap(self::ACCESS_BUILDER);
    }
}