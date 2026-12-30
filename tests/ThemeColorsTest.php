<?php

declare(strict_types=1);

namespace Tangible\WP\Appearance\Tests;

use PHPUnit\Framework\TestCase;
use Tangible\WP\Appearance\Appearance;
use Tangible\WP\Appearance\CssEmitter;
use Tangible\WP\Appearance\InvalidAppearance;
use Tangible\WP\Appearance\ThemeColors;

final class ThemeColorsTest extends TestCase {
    protected function setUp(): void {
        unset($GLOBALS['__wp_test_filters'][ThemeColors::FILTER]);
    }

    protected function tearDown(): void {
        unset($GLOBALS['__wp_test_filters'][ThemeColors::FILTER]);
    }

    /** @return array<string, mixed> */
    private static function ladder(string $color): array {
        return ['mode' => 'custom', 'ladder' => array_fill_keys(Appearance::RUNGS, $color)];
    }

    private static function offer(mixed $colors): void {
        add_filter(ThemeColors::FILTER, static fn (): mixed => $colors);
    }

    public function testNothingChangesWithoutAThemeThatOffersColours(): void {
        $stored = ['version' => 1, 'prefer_theme_colors' => true, 'colors' => ['primary' => self::ladder('#111111')]];

        $this->assertSame([], ThemeColors::offered());
        $this->assertSame($stored, ThemeColors::applyTo($stored));
    }

    public function testTheThemeFillsInWhatIsNotSet(): void {
        self::offer([
            'colors' => ['primary' => self::ladder('#aaaaaa'), 'neutral' => ['bg' => '#fefefe', 'fg' => '#010101']],
            'colors_dark' => ['neutral' => ['bg' => '#020202']],
        ]);

        $applied = ThemeColors::applyTo(['version' => 1, 'colors' => ['neutral' => ['bg' => '#eeeeee']], 'layout' => ['spacing_base' => 5]]);

        $this->assertSame('#aaaaaa', $applied['colors']['primary']['ladder']['base']);
        $this->assertSame(['bg' => '#eeeeee', 'fg' => '#010101'], $applied['colors']['neutral']);
        $this->assertSame('#020202', $applied['colors_dark']['neutral']['bg']);
        $this->assertSame(['spacing_base' => 5], $applied['layout']);
    }

    public function testThePreferenceTurnsItRoundAndKeepsTheRest(): void {
        self::offer(['colors' => ['primary' => self::ladder('#aaaaaa')], 'colors_dark' => ['primary' => self::ladder('#bbbbbb')]]);
        $stored = [
            'version' => 1,
            'prefer_theme_colors' => true,
            'colors' => ['primary' => self::ladder('#111111'), 'danger' => self::ladder('#222222')],
            'colors_dark' => ['primary' => self::ladder('#333333')],
            'layout' => ['spacing_base' => 5],
        ];

        $applied = ThemeColors::applyTo($stored);

        $this->assertSame('#aaaaaa', $applied['colors']['primary']['ladder']['base']);
        $this->assertSame('#bbbbbb', $applied['colors_dark']['primary']['ladder']['base']);
        $this->assertSame('#222222', $applied['colors']['danger']['ladder']['base']);
        $this->assertSame(['spacing_base' => 5], $applied['layout']);
    }

    /** A brand saved without a dark half must not turn into the theme's colour in dark. */
    public function testALaddersTwoHalvesComeFromTheSameSide(): void {
        self::offer(['colors' => ['primary' => self::ladder('#aaaaaa')], 'colors_dark' => ['primary' => self::ladder('#bbbbbb')]]);

        $applied = ThemeColors::applyTo(['version' => 1, 'colors' => ['primary' => self::ladder('#111111')]]);

        $this->assertArrayNotHasKey('primary', $applied['colors_dark']);
        $this->assertStringNotContainsString('#bbbbbb', CssEmitter::css($applied));
    }

    public function testBadValuesAreDroppedOnTheirOwn(): void {
        self::offer([
            'colors' => [
                'primary' => ['mode' => 'custom', 'ladder' => ['base' => '#aaaaaa']],
                'neutral' => ['bg' => 'var(--mine)', 'fg' => '#010101', 'border' => '#fff; } body { display: none'],
            ],
            'layout' => ['spacing_base' => 9],
        ]);

        $this->assertSame(['colors' => ['neutral' => ['fg' => '#010101']]], ThemeColors::offered());
    }

    public function testAnOfferThatIsNotAnArrayIsNone(): void {
        self::offer('blue');
        $this->assertSame([], ThemeColors::offered());
    }

    public function testThePreferenceIsStoredOnlyWhenOn(): void {
        $this->assertSame(['version' => 1, 'prefer_theme_colors' => true], Appearance::normalize(['prefer_theme_colors' => true]));
        $this->assertSame(['version' => 1], Appearance::normalize(['prefer_theme_colors' => false]));

        $this->expectException(InvalidAppearance::class);
        Appearance::normalize(['prefer_theme_colors' => 'yes']);
    }
}
