<?php

declare(strict_types=1);

namespace Tangible\WP\Appearance\Tests;

use PHPUnit\Framework\TestCase;
use Tangible\WP\Appearance\AppearancePage;

final class AppearancePageTest extends TestCase {
    protected function setUp(): void {
        unset($GLOBALS['__wp_test_filters'][AppearancePage::DARK_MODE_FILTER]);
    }

    protected function tearDown(): void {
        unset($GLOBALS['__wp_test_filters'][AppearancePage::DARK_MODE_FILTER]);
    }

    public function testDarkModeSettingsAreHiddenUntilSomethingOptsIn(): void {
        $this->assertFalse(AppearancePage::showsDarkMode());

        add_filter(AppearancePage::DARK_MODE_FILTER, static fn (): bool => true);

        $this->assertTrue(AppearancePage::showsDarkMode());
    }
}
