import { useId } from '@wordpress/element';
import { __, _x, sprintf } from '@wordpress/i18n';
import { SegmentedControl, Slider } from '@tangible/ui';
import { RADIUS_STEPS } from '../defaults';
import {
  effectiveLayout,
  RADIUS_PRESETS,
  withLayoutNumber,
  withoutRadius,
  withRadiusPreset,
  withRadiusStep,
} from '../theme-draft';
import { PxInput } from './px-input';
import { ResetButton } from './reset-button';
import { SettingsRow } from './settings-row';

/**
 * Display density is one variable: --tui-spacing-base, 4px by default,
 * from which every spacing alias derives. Five stops with the default in
 * the middle.
 */
const DENSITY_STOPS = [
  { value: 3, label: () => _x('Compact', 'display density', 'tangible-wp-appearance') },
  { value: 3.5, label: () => _x('Cozy', 'display density', 'tangible-wp-appearance') },
  { value: 4, label: () => _x('Default', 'display density', 'tangible-wp-appearance') },
  { value: 5, label: () => _x('Comfortable', 'display density', 'tangible-wp-appearance') },
  { value: 6, label: () => _x('Spacious', 'display density', 'tangible-wp-appearance') },
];

/** The medium radius step the Rounded slider chooses; TUI's 8 in the middle. */
const ROUNDED_STOPS = [4, 6, 8, 12, 16];

const nearestStop = (stops, value) =>
  stops.reduce((best, stop, index) => (Math.abs(stop - value) < Math.abs(stops[best] - value) ? index : best), 0);

/**
 * @param {Object}   props
 * @param {Object}   props.draft
 * @param {Function} props.onChange (theme => theme) => void
 * @param {Object}   props.errors   path => message
 */
export function LayoutSection({ draft, onChange, errors }) {
  const layout = effectiveLayout(draft);
  const densityId = useId();
  const roundedId = useId();
  const styleId = useId();

  const densityIndex = nearestStop(
    DENSITY_STOPS.map((stop) => stop.value),
    layout.spacing_base
  );
  const roundedIndex = nearestStop(ROUNDED_STOPS, layout.radius.md);

  const presetLabels = {
    squared: _x('Squared', 'border style', 'tangible-wp-appearance'),
    rounded: _x('Rounded', 'border style', 'tangible-wp-appearance'),
    pill: _x('Pill Shaped', 'border style', 'tangible-wp-appearance'),
    custom: _x('Custom', 'border style', 'tangible-wp-appearance'),
  };
  const stepLabels = {
    xs: _x('Extra-small', 'radius step', 'tangible-wp-appearance'),
    sm: _x('Small', 'radius step', 'tangible-wp-appearance'),
    md: _x('Medium', 'radius step', 'tangible-wp-appearance'),
    lg: _x('Large', 'radius step', 'tangible-wp-appearance'),
    xl: _x('Extra-large', 'radius step', 'tangible-wp-appearance'),
  };

  return (
    <div className="tangible-appearance-section">
      <SettingsRow
        title={__('Display density', 'tangible-wp-appearance')}
        description={__(
          'How much breathing room the interface has. Spacing throughout scales together.',
          'tangible-wp-appearance'
        )}
      >
        <div className="tangible-appearance-scale">
          <div className="tangible-appearance-control__head">
            <span id={densityId} className="tangible-appearance-control__label">
              {__('Density', 'tangible-wp-appearance')}
            </span>
            <ResetButton
              label={__('Display density', 'tangible-wp-appearance')}
              overridden={layout.overridden.spacing_base}
              onReset={() => onChange((theme) => withLayoutNumber(theme, 'spacing_base', null))}
            />
          </div>
          <Slider
            min={0}
            max={DENSITY_STOPS.length - 1}
            step={1}
            segments={DENSITY_STOPS.length - 1}
            value={densityIndex}
            onValueChange={(index) =>
              onChange((theme) =>
                withLayoutNumber(theme, 'spacing_base', DENSITY_STOPS[index].value)
              )
            }
            getValueText={(index) =>
              sprintf(
                /* translators: 1: density name, 2: spacing base in pixels */
                __('%1$s, %2$s pixel spacing base', 'tangible-wp-appearance'),
                DENSITY_STOPS[index].label(),
                DENSITY_STOPS[index].value
              )
            }
            aria-labelledby={densityId}
            className="tangible-appearance-scale__slider"
          />
          <div className="tangible-appearance-scale__labels" aria-hidden="true">
            {DENSITY_STOPS.map((stop, index) => (
              <span
                key={stop.value}
                className={index === densityIndex ? 'is-current' : undefined}
              >
                {stop.label()}
              </span>
            ))}
          </div>
          {errors['layout.spacing_base'] && (
            <p className="tangible-appearance-control__error">{errors['layout.spacing_base']}</p>
          )}
        </div>
      </SettingsRow>

      <SettingsRow
        title={__('Base font size', 'tangible-wp-appearance')}
        description={__(
          'For a better display experience, this should match the body font size of your theme or page builder. All other text sizes scale proportionally.',
          'tangible-wp-appearance'
        )}
      >
        <div className="tangible-appearance-control tangible-appearance-control--px">
          <div className="tangible-appearance-control__head">
            <span className="tangible-appearance-control__label">
              {__('Size', 'tangible-wp-appearance')}
            </span>
            <ResetButton
              label={__('Base font size', 'tangible-wp-appearance')}
              overridden={layout.overridden.base_font_size}
              onReset={() =>
                onChange((theme) => withLayoutNumber(theme, 'base_font_size', null))
              }
            />
          </div>
          <PxInput
            label={__('Base font size', 'tangible-wp-appearance')}
            hideLabel
            value={layout.base_font_size}
            min={8}
            max={48}
            onChange={(px) => onChange((theme) => withLayoutNumber(theme, 'base_font_size', px))}
            error={errors['layout.base_font_size']}
          />
        </div>
      </SettingsRow>

      <SettingsRow
        title={__('Border width sizes', 'tangible-wp-appearance')}
        description={__(
          'Normal is used for inputs, cards and dividers. Bold is used where a border should stand out, like notices.',
          'tangible-wp-appearance'
        )}
      >
        <div className="tangible-appearance-control tangible-appearance-control--group">
          <div className="tangible-appearance-control__head">
            <span className="tangible-appearance-control__label">
              {__('Widths', 'tangible-wp-appearance')}
            </span>
            <ResetButton
              label={__('Border widths', 'tangible-wp-appearance')}
              overridden={layout.overridden.border_width || layout.overridden.border_width_bold}
              onReset={() =>
                onChange((theme) =>
                  withLayoutNumber(withLayoutNumber(theme, 'border_width', null), 'border_width_bold', null)
                )
              }
            />
          </div>
          <div className="tangible-appearance-px-group">
            <PxInput
              label={_x('Normal', 'border width', 'tangible-wp-appearance')}
              value={layout.border_width}
              min={0}
              max={8}
              step={0.5}
              onChange={(px) => onChange((theme) => withLayoutNumber(theme, 'border_width', px))}
              error={errors['layout.border_width']}
            />
            <PxInput
              label={_x('Bold', 'border width', 'tangible-wp-appearance')}
              value={layout.border_width_bold}
              min={0}
              max={12}
              step={0.5}
              onChange={(px) =>
                onChange((theme) => withLayoutNumber(theme, 'border_width_bold', px))
              }
              error={errors['layout.border_width_bold']}
            />
          </div>
        </div>
      </SettingsRow>

      <SettingsRow
        title={__('Border style', 'tangible-wp-appearance')}
        description={__('The shape of buttons, inputs and cards.', 'tangible-wp-appearance')}
      >
        <div className="tangible-appearance-control tangible-appearance-control--group">
          <div className="tangible-appearance-control__head">
            <span id={styleId} className="tangible-appearance-control__label">
              {__('Style', 'tangible-wp-appearance')}
            </span>
            <ResetButton
              label={__('Border style', 'tangible-wp-appearance')}
              overridden={layout.overridden.radius}
              onReset={() => onChange((theme) => withoutRadius(theme))}
            />
          </div>
          {/* The pill variant: it is the one the kit's wp-admin theme
              restyles (dark active segment, WP metrics), and the mockup
              draws exactly that. */}
          <SegmentedControl
            variant="pill"
            size="md"
            value={layout.radius_preset}
            onValueChange={(preset) =>
              onChange((theme) => withRadiusPreset(theme, String(preset)))
            }
            aria-labelledby={styleId}
          >
            {RADIUS_PRESETS.map((preset) => (
              <SegmentedControl.Item key={preset} value={preset}>
                {presetLabels[preset]}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl>
          {errors['layout.radius_preset'] && (
            <p className="tangible-appearance-control__error">{errors['layout.radius_preset']}</p>
          )}
        </div>
      </SettingsRow>

      {layout.radius_preset === 'rounded' && (
        <SettingsRow
          title={__('Rounded radius', 'tangible-wp-appearance')}
          description={__(
            'How rounded would you like radii to be? The selected value is used for buttons and inputs; larger and smaller radii are calculated from it.',
            'tangible-wp-appearance'
          )}
        >
          <div className="tangible-appearance-scale">
            <span id={roundedId} className="screen-reader-text">
              {__('Rounded radius', 'tangible-wp-appearance')}
            </span>
            <Slider
              min={0}
              max={ROUNDED_STOPS.length - 1}
              step={1}
              segments={ROUNDED_STOPS.length - 1}
              value={roundedIndex}
              onValueChange={(index) =>
                onChange((theme) => withRadiusPreset(theme, 'rounded', ROUNDED_STOPS[index]))
              }
              getValueText={(index) =>
                sprintf(
                  /* translators: %s: radius in pixels */
                  __('%s pixel radius', 'tangible-wp-appearance'),
                  ROUNDED_STOPS[index]
                )
              }
              startLabel={__('Less rounded', 'tangible-wp-appearance')}
              endLabel={__('More rounded', 'tangible-wp-appearance')}
              aria-labelledby={roundedId}
              className="tangible-appearance-scale__slider"
            />
          </div>
        </SettingsRow>
      )}

      {layout.radius_preset === 'custom' && (
        <SettingsRow
          title={__('Border radius sizes', 'tangible-wp-appearance')}
          description={__(
            'Set each step independently. Buttons and inputs use the smaller steps, cards and panels the larger ones.',
            'tangible-wp-appearance'
          )}
        >
          <div className="tangible-appearance-px-group">
            {RADIUS_STEPS.map((step) => (
              <PxInput
                key={step}
                label={stepLabels[step]}
                value={layout.radius[step]}
                min={0}
                max={9999}
                onChange={(px) => onChange((theme) => withRadiusStep(theme, step, px))}
                error={errors[`layout.radius.${step}`]}
              />
            ))}
          </div>
        </SettingsRow>
      )}
    </div>
  );
}
