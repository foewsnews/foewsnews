<script lang="ts">
  import CircleQuestionMark from '@lucide/svelte/icons/circle-question-mark'
  import Shield from '@lucide/svelte/icons/shield'
  import BadgeCheck from '@lucide/svelte/icons/badge-check'
  import Feather from '@lucide/svelte/icons/feather'
  import Ban from '@lucide/svelte/icons/ban'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import Lock from '@lucide/svelte/icons/lock-keyhole'
  import { roleNames, type Role } from '../domain'

  let {
    kind,
    variant = 'label'
  }: {
    kind: Role | 'reader' | 'private' | 'anonymous'
    variant?: 'label' | 'circle' | 'responsive'
  } = $props()

  const icons = {
    anonymous: CircleQuestionMark,
    admin: Shield,
    checker: BadgeCheck,
    guest: Feather,
    banned: Ban,
    reader: BookOpen,
    private: Lock
  }
  const labels = {
    ...roleNames,
    anonymous: 'Signed out',
    reader: 'Reader',
    private: 'Account roles are private'
  }
  const Icon = $derived(icons[kind])
</script>

<span
  class={['role-badge', 'role-' + kind, variant]}
  role="img"
  aria-label={labels[kind]}
  title={variant === 'label' ? undefined : labels[kind]}
>
  <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
  <span>{labels[kind]}</span>
</span>

<style>
  .role-badge {
    --tint: var(--role-color, var(--muted));
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 29px;
    width: var(--diameter, auto);
    height: var(--diameter, auto);
    padding: var(--badge-padding, 5px 11px 5px 9px);
    border-radius: 100px;
    border: 1px solid color-mix(in srgb, var(--tint) 32%, var(--surface));
    background:
      radial-gradient(
        ellipse at 18% 0%,
        color-mix(in srgb, var(--tint) 13%, transparent),
        transparent 76%
      ),
      linear-gradient(
        175deg,
        color-mix(in srgb, var(--tint) 13%, var(--surface)),
        color-mix(in srgb, var(--tint) 6%, var(--page))
      );
    box-shadow:
      inset 0 1px 0 #ffffff17,
      inset 0 -1px 1px #0002,
      0 2px 4px #0002;
    color: color-mix(in srgb, var(--tint) 65%, white);
    font: 500 11px/1.35 var(--mono);
    letter-spacing: 0;
    white-space: nowrap;
    vertical-align: middle;
    transition:
      border-color var(--quick),
      box-shadow var(--quick),
      color var(--quick);
  }
  .role-badge :global(svg) {
    color: var(--tint);
    width: var(--glyph, 14px);
    height: var(--glyph, 14px);
  }
  .role-badge span {
    display: var(--label-display, inline);
  }
  :global(.role-trigger:is(:hover, :focus-visible)) .role-badge,
  :global(.role-choice:not(:has(:disabled)):is(:hover, :focus-within)) .role-badge,
  :global(.person:is(:hover, :focus-visible)) .circle {
    color: color-mix(in srgb, var(--tint) 42%, white);
    border-color: color-mix(in srgb, var(--tint) 67%, var(--surface));
    box-shadow:
      inset 0 1px 0 #ffffff24,
      inset 0 0 14px color-mix(in srgb, var(--tint) 15%, transparent),
      0 2px 11px color-mix(in srgb, var(--tint) 12%, transparent);
  }
  .circle {
    --diameter: var(--person-size);
    --glyph: 19px;
    --badge-padding: 0;
    --label-display: none;
  }
  @media (max-width: 600px) {
    .responsive {
      --diameter: var(--person-size);
      --glyph: 19px;
      --badge-padding: 0;
      --label-display: none;
    }
  }
</style>
