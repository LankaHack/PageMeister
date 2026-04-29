<?php

declare(strict_types=1);

namespace PageMeister\Tests\Unit\Builder;

use PageMeister\Builder\PageModelSchema;
use PageMeister\Builder\PageModelValidator;
use PHPUnit\Framework\TestCase;
use WP_Error;

final class PageModelValidatorTest extends TestCase
{
    public function testValidateForSaveAcceptsCanonicalPageModel(): void
    {
        $validator = new PageModelValidator();
        $page = PageModelSchema::createPage();

        $result = $validator->validateForSave($page);

        self::assertIsArray($result);
        self::assertSame($page['id'], $result['id']);
        self::assertSame($page['rootNodeIds'], $result['rootNodeIds']);
    }

    public function testValidateForSaveRejectsMissingRootNodeReference(): void
    {
        $validator = new PageModelValidator();
        $page = PageModelSchema::createPage([
            'rootNodeIds' => ['node_missing'],
        ]);

        $result = $validator->validateForSave($page);

        self::assertInstanceOf(WP_Error::class, $result);
        self::assertSame('root_node_missing', $result->get_error_code());
    }

    public function testValidateFragmentRejectsInvalidVisibilityShape(): void
    {
        $validator = new PageModelValidator();
        $page = PageModelSchema::createPage();
        $rootNodeId = $page['rootNodeIds'][0];

        $page['nodes'][$rootNodeId]['visibility']['desktop'] = 'yes';

        $result = $validator->validateFragment([
            'rootNodeIds' => [$rootNodeId],
            'nodes' => $page['nodes'],
        ]);

        self::assertInstanceOf(WP_Error::class, $result);
        self::assertSame('invalid_node_visibility_breakpoint', $result->get_error_code());
    }

    public function testValidateForSaveRejectsUnsafeExportAssetBasePath(): void
    {
        $validator = new PageModelValidator();
        $page = PageModelSchema::createPage();
        $page['export']['assetBasePath'] = '../outside';

        $result = $validator->validateForSave($page);

        self::assertInstanceOf(WP_Error::class, $result);
        self::assertSame('invalid_export_asset_base_path', $result->get_error_code());
    }
}