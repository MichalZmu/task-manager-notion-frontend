import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const datePickerColors = {
  panel: {
    background: 'var(--bg-surface)',
    borderColor: 'var(--border-soft)',
    color: 'var(--text-main)',
  },
  header: {
    background: 'var(--bg-surface)',
    borderColor: 'var(--border-soft)',
    color: 'var(--text-main)',
  },
  selectMonth: {
    color: 'var(--text-main)',
    hoverBackground: 'var(--bg-highlight-soft)',
    hoverColor: 'var(--color-primary)',
  },
  selectYear: {
    color: 'var(--text-main)',
    hoverBackground: 'var(--bg-highlight-soft)',
    hoverColor: 'var(--color-primary)',
  },
  weekDay: { color: 'var(--text-muted)' },
  date: {
    color: 'var(--text-main)',
    hoverBackground: 'var(--bg-highlight-soft)',
    hoverColor: 'var(--color-primary)',
    selectedBackground: 'var(--color-primary)',
    selectedColor: 'var(--text-inverse)',
  },
  today: { background: 'var(--bg-highlight-soft)', color: 'var(--color-primary)' },
};

const MyPreset = definePreset(Aura, {
  semantic: {
    primary: {
      500: 'var(--color-primary)',
      600: 'var(--color-primary-dark)',
    },
    borderRadius: {
      md: 'var(--border-radius)',
    },
  },
  components: {
    datepicker: {
      colorScheme: { light: datePickerColors, dark: datePickerColors },
    },
    confirmpopup: {
      root: {
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-soft)',
        color: 'var(--text-main)',
        borderRadius: 'var(--border-radius)',
        shadow: 'var(--shadow-panel-lg)',
      },
      content: { padding: '0.75rem 1rem' },
      footer: { padding: '0 1rem 0.75rem', gap: '0.5rem' },
    },
    drawer: {
      colorScheme: {
        light: {
          root: {
            background: 'var(--bg-surface)',
            color: 'var(--text-main)',
            borderColor: 'var(--border-color)',
          },
        },
      },
    },
    menu: {
      root: {
        borderRadius: 'var(--border-radius)',
        shadow: 'var(--shadow-md)',
      },
      colorScheme: {
        light: {
          root: {
            background: 'var(--bg-surface)',
            borderColor: 'none',
            color: 'var(--text-main)',
          },
          item: {
            color: 'var(--text-main)',
            focusBackground: 'var(--bg-app)',
            focusColor: 'var(--color-primary)',
            icon: {
              color: 'var(--text-muted)',
              focusColor: 'var(--color-primary)',
            },
          },
        },
      },
      css: `
      .p-menu-separator {
        margin: 10px 0;
        border-color: var(--border-color);
      }`,
    },
    toolbar: {
      root: {
        borderRadius: '0',
        padding: '1rem',
        gap: '1rem',
      },
      colorScheme: {
        light: {
          root: {
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-main)',
          },
        },
      },
    },
    button: {
      css: `
        .p-button {
          background: var(--bg-surface);
          border-color: var(--color-primary);
        }

        .p-button:not(:disabled):hover {
          background: var(--bg-app);
          border-color: var(--color-primary);
        }
      `,
    },
  },
});

export default MyPreset;
