<script lang="ts">
  let {
    label,
    checked,
    change,
    disabled = false
  }: {
    label: string
    checked: boolean
    change: (active: boolean) => void
    disabled?: boolean
  } = $props()
</script>

<button
  type="button"
  aria-label={label}
  role="switch"
  aria-checked={checked}
  {disabled}
  onclick={() => change(!checked)}><span></span></button
>

<style>
  button {
    display: flex;
    align-items: center;
    width: 49px;
    flex: none;
    height: 29px;
    border: 1px solid var(--hover);
    padding: 3px;
    border-radius: 20px;
    background: #ffffff16;
  }
  button[aria-checked='true'] {
    background: var(--aqua);
    border-color: transparent;
  }
  span {
    width: 21px;
    height: 21px;
    background: white;
    border-radius: 50%;
    box-shadow: 0 2px 6px #0004;
    transition:
      transform var(--motion),
      background-color var(--quick);
  }
  button[aria-checked='true'] span {
    transform: translateX(20px);
    background: var(--ink);
  }
  button:hover {
    box-shadow: 0 0 0 4px #ffffff0b;
  }
</style>
