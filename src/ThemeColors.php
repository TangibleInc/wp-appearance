<?php

declare(strict_types=1);

namespace Tangible\WP\Appearance;

/**
 * The colours the site's WordPress theme brings, so that Tangible plugins
 * match a theme that has some.
 *
 * A theme offers them through a filter, in the stored theme's own shape:
 *
 *   add_filter('tangible_appearance_theme_colors', fn (): array => [
 *       'colors'      => ['primary' => ['mode' => 'custom', 'ladder' => [ … all seven … ]],
 *                         'neutral' => ['bg' => '#ffffff', …],
 *                         'focus_ring' => '#2563eb'],
 *       'colors_dark' => [ … the same, for dark … ],
 *   ]);
 *
 * They are never stored: a colour edited in the theme shows up here at once.
 * What the site owner set in Tangible Appearance wins over them, unless
 * `prefer_theme_colors` is stored, which turns that round. Either way the
 * losing side still fills in what the winning one leaves out.
 */
final class ThemeColors {
    public const FILTER = 'tangible_appearance_theme_colors';

    private const KEYS = ['colors', 'colors_dark'];

    /**
     * What the active theme offers. A value that isn't a colour is dropped on
     * its own, since it may be something the site owner typed, and so is a
     * ladder without all seven rungs: the gaps would show another colour's.
     *
     * @return array{colors?: array<string, mixed>, colors_dark?: array<string, mixed>}
     */
    public static function offered(): array {
        $raw = apply_filters(self::FILTER, []); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.DynamicHooknameFound -- a class constant, tangible_appearance_theme_colors, not a dynamic name.
        if (!\is_array($raw)) {
            return [];
        }

        $raw = array_intersect_key($raw, array_flip(self::KEYS));
        try {
            $offered = Appearance::normalize($raw);
        } catch (InvalidAppearance $e) {
            foreach (array_keys($e->errors) as $path) {
                self::remove($raw, explode('.', $path));
            }
            try {
                $offered = Appearance::normalize($raw);
            } catch (InvalidAppearance) {
                return [];
            }
        }

        unset($offered['version']);
        foreach (self::KEYS as $key) {
            foreach (Appearance::LADDERS as $name) {
                if (\count($offered[$key][$name]['ladder'] ?? []) < \count(Appearance::RUNGS)) {
                    unset($offered[$key][$name]);
                }
            }
        }

        return array_filter($offered);
    }

    /**
     * The stored theme with the site's WordPress theme taken into account:
     * what the front end prints.
     *
     * @param array<string, mixed> $stored a stored theme (Appearance::load())
     *
     * @return array<string, mixed> the same shape
     */
    public static function applyTo(array $stored): array {
        $offered = self::offered();
        if ([] === $offered) {
            return $stored;
        }

        [$under, $over] = true === ($stored['prefer_theme_colors'] ?? false)
            ? [$stored, $offered]
            : [$offered, $stored];

        $out = $stored;
        foreach (self::KEYS as $key) {
            $out[$key] = array_replace_recursive($under[$key] ?? [], $over[$key] ?? []);
        }

        // A ladder's two halves come from the same side. Without this, a light
        // ladder that has no dark half would turn into the other side's colour
        // in dark mode.
        foreach (Appearance::LADDERS as $name) {
            if (isset($over['colors'][$name]) && !isset($over['colors_dark'][$name])) {
                unset($out['colors_dark'][$name]);
            }
        }

        return $out;
    }

    /**
     * @param array<string, mixed> $values
     * @param non-empty-list<string> $path
     */
    private static function remove(array &$values, array $path): void {
        $key = array_shift($path);
        if ([] === $path) {
            unset($values[$key]);
        } elseif (\is_array($values[$key] ?? null)) {
            self::remove($values[$key], $path);
        }
    }
}
