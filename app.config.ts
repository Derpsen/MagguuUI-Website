export default defineAppConfig({
  ui: {
    icons: {
      loading: 'i-heroicons-arrow-path',
      close: 'i-heroicons-x-mark',
    },
    colors: {
      primary: 'brand',
      neutral: 'slate',
    },
    button: {
      defaultVariants: {
        size: 'md',
      },
    },
    input: {
      slots: {
        root: 'w-full',
      },
    },
    modal: {
      slots: {
        overlay: 'bg-black/50',
        content: 'rounded-xl shadow-xl border border-[var(--admin-border)]',
      },
    },
    badge: {
      defaultVariants: {
        size: 'sm',
      },
    },
  },
})
