export function formatFormFieldError(
  visible: boolean,
  errors: Record<string, unknown> | null | undefined,
  messages: Readonly<Record<string, string>>,
  additionalMessages: readonly string[] = [],
): string {
  if (!visible) return '';

  return [
    ...Object.entries(messages)
      .filter(([key]) => Boolean(errors?.[key]))
      .map(([, message]) => message),
    ...additionalMessages,
  ].join(' ');
}
