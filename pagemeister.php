<?php
/**
 * Plugin Name: PageMeister
 * Plugin URI: https://example.com/pagemeister
 * Description: Foundation for the PageMeister visual page builder plugin.
 * Version: 0.1.0
 * Requires at least: 6.5
 * Requires PHP: 8.1
 * Author: PageMeister
 * Text Domain: pagemeister
 * Domain Path: /languages
 */

declare(strict_types=1);

if (! defined('ABSPATH')) {
    exit;
}

define('PAGEMEISTER_VERSION', '0.1.0');
define('PAGEMEISTER_PLUGIN_FILE', __FILE__);
define('PAGEMEISTER_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('PAGEMEISTER_PLUGIN_URL', plugin_dir_url(__FILE__));
define('PAGEMEISTER_PLUGIN_BASENAME', plugin_basename(__FILE__));

require_once PAGEMEISTER_PLUGIN_DIR . 'includes/Core/Autoloader.php';

PageMeister\Core\Autoloader::register(PAGEMEISTER_PLUGIN_DIR . 'includes');

register_activation_hook(__FILE__, [PageMeister\Core\Activator::class, 'activate']);
register_deactivation_hook(__FILE__, [PageMeister\Core\Deactivator::class, 'deactivate']);

PageMeister\Core\Plugin::bootstrap();