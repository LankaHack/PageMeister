<?php

declare(strict_types=1);

namespace PageMeister\Core;

final class Deactivator
{
    public static function deactivate(): void
    {
        update_option('pagemeister_version', PAGEMEISTER_VERSION);
    }
}