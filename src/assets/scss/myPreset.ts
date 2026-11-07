import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const statusColors = {
  success: { background: 'var(--bg-success-soft)', color: 'var(--text-success-dark)' },
  info: { background: 'var(--bg-info-soft)', color: 'var(--color-secondary-dark)' },
  warn: { background: 'var(--bg-warning-soft)', color: 'var(--text-warning)' },
  danger: { background: 'var(--bg-danger-soft)', color: 'var(--text-danger-strong)' },
};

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
    disabledOpacity: '1',
    focusRing: {
      width: 'var(--focus-width)',
      offset: 'var(--focus-offset)',
      color: 'var(--focus-ring)',
    },
    formField: {
      borderRadius: 'var(--radius-field)',
      focusRing: {
        width: 'var(--focus-width)',
        style: 'solid',
        color: 'var(--focus-ring)',
        offset: 'calc(-1 * var(--focus-width))',
      },
    },
    overlay: {
      select: { shadow: 'var(--shadow-md)' },
      popover: { shadow: 'var(--shadow-md)' },
      modal: {
        borderRadius: 'var(--radius-panel)',
        padding: 'var(--space-6)',
        shadow: 'var(--shadow-panel-lg)',
      },
    },
    colorScheme: {
      light: {
        primary: {
          color: 'var(--color-primary)',
          contrastColor: 'var(--text-inverse)',
          hoverColor: 'var(--color-primary-dark)',
          activeColor: 'var(--color-primary-dark)',
        },
        highlight: {
          background: 'var(--bg-highlight-soft)',
          focusBackground: 'var(--bg-highlight-soft)',
          color: 'var(--color-primary)',
          focusColor: 'var(--color-primary-dark)',
        },
        formField: {
          background: 'var(--bg-surface)',
          disabledBackground: 'var(--bg-app)',
          borderColor: 'var(--border-control)',
          hoverBorderColor: 'var(--color-primary)',
          focusBorderColor: 'var(--focus-ring)',
          invalidBorderColor: 'var(--text-danger-strong)',
          color: 'var(--text-main)',
          disabledColor: 'var(--text-muted)',
          placeholderColor: 'var(--text-placeholder)',
          iconColor: 'var(--text-muted)',
          shadow: 'none',
        },
        text: {
          color: 'var(--text-main)',
          hoverColor: 'var(--text-main)',
          mutedColor: 'var(--text-muted)',
        },
        content: {
          background: 'var(--bg-surface)',
          hoverBackground: 'var(--bg-muted)',
          borderColor: 'var(--border-soft)',
        },
      },
    },
  },
  components: {
    datepicker: {
      colorScheme: { light: datePickerColors },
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
            borderColor: 'var(--border-soft)',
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
    dialog: {
      title: { fontSize: '1.5rem', fontWeight: '700' },
    },
    tag: {
      root: { fontSize: '0.75rem', borderRadius: '999px' },
      colorScheme: { light: statusColors },
    },
    toast: {
      colorScheme: {
        light: {
          success: statusColors.success,
          info: statusColors.info,
          warn: statusColors.warn,
          error: statusColors.danger,
        },
      },
    },
    button: {
      root: {
        borderRadius: 'var(--radius-button)',
        iconOnlyWidth: 'var(--size-target)',
        label: { fontWeight: '700' },
      },
      colorScheme: {
        light: {
          root: {
            primary: { focusRing: { color: 'var(--focus-ring)' } },
            danger: {
              background: 'var(--text-danger-strong)',
              borderColor: 'var(--text-danger-strong)',
              hoverBackground: 'var(--text-danger-strong)',
              hoverBorderColor: 'var(--text-danger-strong)',
              activeBackground: 'var(--text-danger-strong)',
              activeBorderColor: 'var(--text-danger-strong)',
              focusRing: { color: 'var(--focus-ring)' },
            },
          },
          outlined: {
            primary: {
              hoverBackground: 'var(--bg-highlight-soft)',
              activeBackground: 'var(--bg-highlight-soft)',
              borderColor: 'var(--color-primary)',
            },
          },
          text: {
            primary: {
              hoverBackground: 'var(--bg-highlight-soft)',
              activeBackground: 'var(--bg-highlight-soft)',
            },
          },
        },
      },
    },
  },
});

export default MyPreset;
